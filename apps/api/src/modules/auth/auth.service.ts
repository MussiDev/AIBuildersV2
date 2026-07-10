import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "@prisma/client";
import type {
  RegisterInput,
  LoginInput,
  ChangeCurrencyInput,
} from "@app/shared";
import { PrismaService } from "../../prisma/prisma.service";
import {
  UnauthorizedException,
  ValidationException,
} from "../../common/errors/app-exception";
import { generateOpaqueToken, hashToken } from "../../common/crypto";
import { PasswordService } from "./password.service";
import { TokenService, type TokenPair } from "./token.service";
import { EmailService } from "./email/email.service";
import { PREDEFINED_CATEGORIES } from "../categories/predefined-categories";

export interface PublicUser {
  id: string;
  email: string;
  defaultCurrency: string;
}

export interface AuthResult extends TokenPair {
  user: PublicUser;
}

const RESET_TTL_MS = 60 * 60 * 1000; // 1h (data-model)

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  /** FR-001/004/011: create account, seed predefined categories, issue tokens. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      const user = await this.prisma.user.create({
        data: {
          email: input.email.toLowerCase(),
          passwordHash,
          defaultCurrency: input.defaultCurrency,
          categories: {
            create: PREDEFINED_CATEGORIES.map((name) => ({
              name,
              isPredefined: true,
            })),
          },
        },
        select: { id: true, email: true, defaultCurrency: true },
      });
      const tokens = await this.tokens.issueTokens(user.id);
      return { user, ...tokens };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ValidationException("Ya existe una cuenta con ese email.");
      }
      throw err;
    }
  }

  /** FR-002: authenticate and issue tokens. */
  async login(input: LoginInput): Promise<TokenPair> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true, passwordHash: true },
    });
    // Verify even when the user is missing? We short-circuit but keep the
    // generic message so we don't reveal which accounts exist.
    const ok = user ? await this.passwords.verify(user.passwordHash, input.password) : false;
    if (!user || !ok) {
      throw new UnauthorizedException("Email o contraseña incorrectos.");
    }
    return this.tokens.issueTokens(user.id);
  }

  /** FR-002: revoke the presented refresh token. */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revokeRefreshToken(refreshToken);
  }

  /** FR-003: always 202; never reveal whether the email exists. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, email: true },
    });
    if (!user) return;

    const token = generateOpaqueToken();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      },
    });
    await this.email.sendPasswordReset(user.email, token);
  }

  /**
   * FR-003 / NFR-013: consume a single-use reset token, set the new password,
   * bump passwordChangedAt and revoke all refresh tokens — atomically.
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      throw new ValidationException("El enlace de recuperación es inválido o expiró.");
    }
    const passwordHash = await this.passwords.hash(newPassword);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash, passwordChangedAt: now },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }
}

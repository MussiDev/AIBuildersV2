import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../../prisma/prisma.service";
import { generateOpaqueToken, hashToken } from "../../common/crypto";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Issues short-lived access JWTs and opaque, persisted+hashed refresh tokens
 * (R4/R13/NFR-013). A refresh token is valid only if it exists, is not revoked,
 * not expired, and was issued at/after the user's passwordChangedAt.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async issueTokens(userId: string): Promise<TokenPair> {
    const accessTtl = Number(this.config.get("JWT_ACCESS_TTL") ?? 900);
    const accessToken = await this.jwt.signAsync(
      { sub: userId },
      {
        secret: this.config.getOrThrow<string>("JWT_SECRET"),
        expiresIn: accessTtl,
      },
    );

    const refreshToken = generateOpaqueToken();
    const refreshTtl = Number(this.config.get("JWT_REFRESH_TTL") ?? 1209600);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  /** Revoke a single refresh token on logout (FR-002). Idempotent. */
  async revokeRefreshToken(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

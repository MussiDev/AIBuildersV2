import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../../prisma/prisma.service";
import { UnauthorizedException } from "../../../common/errors/app-exception";

export interface JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedUser {
  userId: string;
}

/**
 * Validates the access JWT and enforces NFR-013: a token issued before the
 * user's last password change is rejected, even if not yet expired.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>("JWT_SECRET"),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, passwordChangedAt: true },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    // JWT iat is whole seconds; compare at the same granularity so a token
    // minted in the same second as the change is not spuriously rejected.
    // A token issued strictly before the password change second is invalid
    // (NFR-013).
    const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (payload.iat < changedAtSeconds) {
      throw new UnauthorizedException("La sesión expiró. Iniciá sesión nuevamente.");
    }
    return { userId: user.id };
  }
}

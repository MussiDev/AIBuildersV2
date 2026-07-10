import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { PasswordService } from "./password.service";
import { TokenService } from "./token.service";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { EmailService } from "./email/email.service";
import { EMAIL_PORT } from "./email/email.port";
import { ConsoleEmailAdapter } from "./email/console-email.adapter";

@Module({
  imports: [ConfigModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    JwtStrategy,
    EmailService,
    { provide: EMAIL_PORT, useClass: ConsoleEmailAdapter },
  ],
  exports: [PasswordService, TokenService, EmailService],
})
export class AuthModule {}

import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type RegisterInput,
  type LoginInput,
} from "@app/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @HttpCode(201)
  register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput) {
    return this.auth.login(body);
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Body() body: { refreshToken?: string }): Promise<void> {
    if (body?.refreshToken) {
      await this.auth.logout(body.refreshToken);
    }
  }

  @Post("password/forgot")
  @HttpCode(202)
  async forgot(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: { email: string },
  ): Promise<void> {
    await this.auth.forgotPassword(body.email);
  }

  @Post("password/reset")
  @HttpCode(204)
  async reset(
    @Body(new ZodValidationPipe(resetPasswordSchema))
    body: { token: string; newPassword: string },
  ): Promise<void> {
    await this.auth.resetPassword(body.token, body.newPassword);
  }
}

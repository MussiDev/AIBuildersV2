import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { changeCurrencySchema, type ChangeCurrencyInput } from "@app/shared";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../auth/strategies/jwt.strategy";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("me")
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.users.me(user.userId);
  }

  @Patch("me/currency")
  changeCurrency(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(changeCurrencySchema)) body: ChangeCurrencyInput,
  ) {
    return this.users.changeCurrency(user.userId, body.defaultCurrency);
  }
}

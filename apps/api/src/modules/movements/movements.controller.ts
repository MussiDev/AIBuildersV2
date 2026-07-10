import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  createMovementSchema,
  updateMovementSchema,
  paginationSchema,
  type CreateMovementInput,
  type UpdateMovementInput,
} from "@app/shared";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../auth/strategies/jwt.strategy";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { MovementsService } from "./movements.service";
import { BalanceService } from "./balance.service";

@Controller("movements")
@UseGuards(JwtAuthGuard)
export class MovementsController {
  constructor(
    private readonly movements: MovementsService,
    private readonly balance: BalanceService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const parsed = paginationSchema.parse({ page, pageSize });
    return this.movements.list(user.userId, parsed.page, parsed.pageSize);
  }

  // Declared before any ':id' route so "balance" is not captured as an id.
  @Get("balance")
  getBalance(@CurrentUser() user: AuthenticatedUser) {
    return this.balance.personalBalance(user.userId);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createMovementSchema)) body: CreateMovementInput,
  ) {
    return this.movements.create(user.userId, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateMovementSchema)) body: UpdateMovementInput,
  ) {
    return this.movements.update(user.userId, id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.movements.remove(user.userId, id);
  }
}

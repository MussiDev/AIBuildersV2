import { Module } from "@nestjs/common";
import { MovementsController } from "./movements.controller";
import { MovementsService } from "./movements.service";
import { BalanceService } from "./balance.service";

@Module({
  controllers: [MovementsController],
  providers: [MovementsService, BalanceService],
  exports: [MovementsService, BalanceService],
})
export class MovementsModule {}

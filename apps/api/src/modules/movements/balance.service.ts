import { Injectable } from "@nestjs/common";
import { subtract, toStorageString } from "@app/shared";
import { PrismaService } from "../../prisma/prisma.service";

export interface PersonalBalance {
  balance: string;
  currencyCode: string;
}

/**
 * Personal balance = Σ income − Σ expense (FR-008), computed with exact
 * decimal arithmetic (RNF-11). Never uses float.
 */
@Injectable()
export class BalanceService {
  constructor(private readonly prisma: PrismaService) {}

  async personalBalance(userId: string): Promise<PersonalBalance> {
    const [user, grouped] = await this.prisma.$transaction([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { defaultCurrency: true },
      }),
      this.prisma.movement.groupBy({
        by: ["type"],
        where: { userId },
        _sum: { amount: true },
        orderBy: { type: "asc" },
      }),
    ]);

    let income = "0";
    let expense = "0";
    for (const row of grouped) {
      const value = row._sum?.amount?.toString() ?? "0";
      if (row.type === "INCOME") income = value;
      else expense = value;
    }

    return {
      balance: toStorageString(subtract(income, expense)),
      currencyCode: user.defaultCurrency,
    };
  }
}

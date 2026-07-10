import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CurrencyLockedException } from "../../common/errors/app-exception";

export interface UserProfile {
  id: string;
  email: string;
  defaultCurrency: string;
  canChangeCurrency: boolean;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, email: true, defaultCurrency: true },
    });
    return { ...user, canChangeCurrency: await this.hasNoFinancialData(userId) };
  }

  /**
   * FR-004b: change the default currency ONLY when the account has no
   * movements and no group memberships (active or historical). Any financial
   * data locks it, with no conversion ever.
   */
  async changeCurrency(userId: string, defaultCurrency: string): Promise<UserProfile> {
    if (!(await this.hasNoFinancialData(userId))) {
      throw new CurrencyLockedException();
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { defaultCurrency },
      select: { id: true, email: true, defaultCurrency: true },
    });
    return { ...user, canChangeCurrency: true };
  }

  private async hasNoFinancialData(userId: string): Promise<boolean> {
    const [movements, memberships] = await this.prisma.$transaction([
      this.prisma.movement.count({ where: { userId } }),
      this.prisma.groupMember.count({ where: { userId } }),
    ]);
    return movements === 0 && memberships === 0;
  }
}

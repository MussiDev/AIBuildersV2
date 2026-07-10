import { Injectable } from "@nestjs/common";
import { toStorageString } from "@app/shared";
import type { CreateMovementInput, UpdateMovementInput } from "@app/shared";
import { PrismaService } from "../../prisma/prisma.service";
import {
  ForbiddenException,
  NotFoundException,
  ValidationException,
} from "../../common/errors/app-exception";

const MAX_PAGE_SIZE = 50;

@Injectable()
export class MovementsService {
  constructor(private readonly prisma: PrismaService) {}

  /** FR-031: paginated, date DESC, max 50 per page. Scoped by userId. */
  async list(userId: string, page = 1, pageSize = MAX_PAGE_SIZE) {
    const take = Math.min(Math.max(pageSize, 1), MAX_PAGE_SIZE);
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.movement.findMany({
        where: { userId },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        skip,
        take,
      }),
      this.prisma.movement.count({ where: { userId } }),
    ]);
    return { items, total, page: Math.max(page, 1) };
  }

  /** FR-005/007: create a MANUAL movement in the user's default currency. */
  async create(userId: string, dto: CreateMovementInput) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { defaultCurrency: true },
    });
    await this.assertCategoryOwned(userId, dto.categoryId);

    return this.prisma.movement.create({
      data: {
        userId,
        type: dto.type,
        amount: toStorageString(dto.amount),
        currencyCode: user.defaultCurrency,
        date: new Date(dto.date),
        categoryId: dto.categoryId,
        note: dto.note ?? null,
        origin: "MANUAL",
      },
    });
  }

  /**
   * FR-006: only MANUAL movements are editable. A DERIVED movement (generated
   * by a shared expense) is read-only from personal finances -> 403.
   */
  async update(userId: string, id: string, dto: UpdateMovementInput) {
    const movement = await this.getOwned(userId, id);
    if (movement.origin === "DERIVED") {
      throw new ForbiddenException(
        "Este egreso proviene de un gasto compartido y no puede editarse desde tus finanzas personales.",
      );
    }
    if (dto.categoryId) {
      await this.assertCategoryOwned(userId, dto.categoryId);
    }
    return this.prisma.movement.update({
      where: { id },
      data: {
        type: dto.type,
        amount: dto.amount !== undefined ? toStorageString(dto.amount) : undefined,
        date: dto.date !== undefined ? new Date(dto.date) : undefined,
        categoryId: dto.categoryId,
        note: dto.note === undefined ? undefined : dto.note,
      },
    });
  }

  /** FR-006: DERIVED movements cannot be deleted directly -> 403. */
  async remove(userId: string, id: string): Promise<void> {
    const movement = await this.getOwned(userId, id);
    if (movement.origin === "DERIVED") {
      throw new ForbiddenException(
        "Este egreso proviene de un gasto compartido; eliminá el gasto de origen.",
      );
    }
    await this.prisma.movement.delete({ where: { id } });
  }

  private async getOwned(userId: string, id: string) {
    const movement = await this.prisma.movement.findFirst({
      where: { id, userId },
    });
    if (!movement) {
      throw new NotFoundException("El movimiento no existe.");
    }
    return movement;
  }

  private async assertCategoryOwned(userId: string, categoryId: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true },
    });
    if (!category) {
      throw new ValidationException("La categoría seleccionada no es válida.");
    }
  }
}

import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CategoryInUseException,
  NotFoundException,
  ValidationException,
} from "../../common/errors/app-exception";

/**
 * Categories are per-user (FR-009/010/011). Every query is scoped by userId so
 * a user can never see or touch another user's categories (NFR-003).
 */
@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: { name: "asc" },
    });
  }

  async create(userId: string, name: string) {
    try {
      return await this.prisma.category.create({
        data: { userId, name, isPredefined: false },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ValidationException("Ya tenés una categoría con ese nombre.");
      }
      throw err;
    }
  }

  async update(userId: string, id: string, name: string) {
    await this.getOwned(userId, id);
    try {
      return await this.prisma.category.update({
        where: { id },
        data: { name },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ValidationException("Ya tenés una categoría con ese nombre.");
      }
      throw err;
    }
  }

  /** FR-010: delete only if no movement references it. */
  async remove(userId: string, id: string): Promise<void> {
    await this.getOwned(userId, id);
    const inUse = await this.prisma.movement.count({ where: { categoryId: id } });
    if (inUse > 0) {
      throw new CategoryInUseException();
    }
    await this.prisma.category.delete({ where: { id } });
  }

  /** Ownership check: a foreign/missing id is 404, never revealing existence. */
  private async getOwned(userId: string, id: string) {
    const category = await this.prisma.category.findFirst({
      where: { id, userId },
    });
    if (!category) {
      throw new NotFoundException("La categoría no existe.");
    }
    return category;
  }
}

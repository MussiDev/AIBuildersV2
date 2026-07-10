import { PipeTransform } from "@nestjs/common";
import { ZodSchema } from "zod";
import { ValidationException } from "../errors/app-exception";

/**
 * Validates a payload against a shared Zod schema (R11). On failure it raises
 * a ValidationException whose message is the first readable Zod message
 * (FR-032), so front and back reject the same inputs with the same wording.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const first = result.error.issues[0];
      throw new ValidationException(first?.message ?? "Datos inválidos.");
    }
    return result.data;
  }
}

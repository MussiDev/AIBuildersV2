import { z } from "zod";
import { isValidAmount } from "../money/decimal";

/**
 * Shared Zod schemas — the single source of truth for input validation,
 * consumed by the NestJS pipe (backend) and the Next.js forms (frontend),
 * so rules never diverge (R11). Messages are readable Spanish for FR-032.
 */

/** Amount as decimal string: > 0 and <= 2 decimals (FR-028 / FR-030). */
export const amountSchema = z
  .string({ required_error: "El monto es obligatorio." })
  .refine(isValidAmount, {
    message: "El monto debe ser mayor a cero y tener como máximo dos decimales.",
  });

/** Required ISO-8601 date (FR-029). */
export const isoDateSchema = z
  .string({ required_error: "La fecha es obligatoria." })
  .refine((v) => v.trim() !== "" && !Number.isNaN(Date.parse(v)), {
    message: "La fecha es obligatoria y debe ser válida.",
  });

/** ISO 4217 currency code (RNF-17). */
export const currencyCodeSchema = z
  .string()
  .regex(/^[A-Z]{3}$/, "Moneda inválida (código ISO 4217 de 3 letras).");

export const movementTypeSchema = z.enum(["INCOME", "EXPENSE"], {
  errorMap: () => ({ message: "El tipo debe ser ingreso o egreso." }),
});

export const uuidSchema = z.string().uuid("Identificador inválido.");

export const createMovementSchema = z.object({
  type: movementTypeSchema,
  amount: amountSchema,
  date: isoDateSchema,
  categoryId: uuidSchema.describe("categoría"),
  note: z.string().max(500, "La nota no puede superar 500 caracteres.").optional(),
});

export const updateMovementSchema = z
  .object({
    type: movementTypeSchema,
    amount: amountSchema,
    date: isoDateSchema,
    categoryId: uuidSchema,
    note: z.string().max(500).nullable().optional(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "No hay cambios para aplicar.",
  });

export const createCategorySchema = z.object({
  name: z.string().min(1, "El nombre de la categoría es obligatorio.").max(60),
});

export const updateCategorySchema = createCategorySchema;

export const registerSchema = z.object({
  email: z.string().email("El email no tiene un formato válido."),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres."),
  defaultCurrency: currencyCodeSchema,
});

export const loginSchema = z.object({
  email: z.string().email("El email no tiene un formato válido."),
  password: z.string().min(1, "La contraseña es obligatoria."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("El email no tiene un formato válido."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "El token es obligatorio."),
  newPassword: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
});

export const changeCurrencySchema = z.object({
  defaultCurrency: currencyCodeSchema,
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(50),
});

export type CreateMovementInput = z.infer<typeof createMovementSchema>;
export type UpdateMovementInput = z.infer<typeof updateMovementSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ChangeCurrencyInput = z.infer<typeof changeCurrencySchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type MovementType = z.infer<typeof movementTypeSchema>;

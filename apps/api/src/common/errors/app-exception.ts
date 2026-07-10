import { HttpException, HttpStatus } from "@nestjs/common";

/**
 * Domain exception carrying a stable machine `code` plus a reader-friendly
 * Spanish `message` (FR-032). The global filter renders it in the uniform
 * error envelope. Never leak internals (stack, driver text) to the client.
 */
export class AppException extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: HttpStatus,
  ) {
    super({ code, message }, status);
  }
}

export class ValidationException extends AppException {
  constructor(message: string) {
    super("VALIDATION_ERROR", message, HttpStatus.BAD_REQUEST);
  }
}

export class UnauthorizedException extends AppException {
  constructor(message = "No autenticado.") {
    super("UNAUTHORIZED", message, HttpStatus.UNAUTHORIZED);
  }
}

export class ForbiddenException extends AppException {
  constructor(message = "No tenés permiso para esta acción.") {
    super("FORBIDDEN", message, HttpStatus.FORBIDDEN);
  }
}

export class NotFoundException extends AppException {
  constructor(message = "No encontrado.") {
    super("NOT_FOUND", message, HttpStatus.NOT_FOUND);
  }
}

export class ConflictException extends AppException {
  constructor(code: string, message: string) {
    super(code, message, HttpStatus.CONFLICT);
  }
}

/** Category still referenced by movements (FR-010). */
export class CategoryInUseException extends ConflictException {
  constructor() {
    super("CATEGORY_IN_USE", "La categoría está en uso y no puede eliminarse.");
  }
}

/** Default currency change blocked because financial data exists (FR-004b). */
export class CurrencyLockedException extends ConflictException {
  constructor() {
    super(
      "CURRENCY_LOCKED",
      "No podés cambiar la moneda: la cuenta ya tiene movimientos o membresías de grupo.",
    );
  }
}

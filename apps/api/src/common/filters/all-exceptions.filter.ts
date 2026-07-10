import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";

interface ErrorBody {
  error: { code: string; message: string; requestId: string };
}

/**
 * Renders every error in the uniform envelope (FR-032 / contract):
 *   { error: { code, message, requestId } }
 * Readable Spanish messages only — never a stack trace, driver text or
 * internal id. All 5xx are logged with the requestId (NFR-010).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Http");

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = req.requestId ?? "req_unknown";

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";
    let message = "Ocurrió un error inesperado. Intentá nuevamente.";

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === "object" && response !== null) {
        const body = response as Record<string, unknown>;
        code = typeof body.code === "string" ? body.code : codeFromStatus(status);
        message = typeof body.message === "string" ? body.message : message;
      } else if (typeof response === "string") {
        code = codeFromStatus(status);
        message = response;
      }
    }

    if (status >= 500) {
      // Log full detail server-side only; client sees a generic message.
      this.logger.error(
        `[${requestId}] ${req.method} ${req.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const payload: ErrorBody = { error: { code, message, requestId } };
    res.status(status).json(payload);
  }
}

function codeFromStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return "VALIDATION_ERROR";
    case HttpStatus.UNAUTHORIZED:
      return "UNAUTHORIZED";
    case HttpStatus.FORBIDDEN:
      return "FORBIDDEN";
    case HttpStatus.NOT_FOUND:
      return "NOT_FOUND";
    case HttpStatus.CONFLICT:
      return "CONFLICT";
    case HttpStatus.GONE:
      return "GONE";
    default:
      return "INTERNAL_ERROR";
  }
}

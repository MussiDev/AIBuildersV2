import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import type { Request, Response } from "express";
import { Observable } from "rxjs";

/**
 * Assigns a unique requestId to every request and echoes it back in a header.
 * The error filter includes it in the payload so 5xx logs can be correlated
 * (NFR-010).
 */
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request & { requestId?: string }>();
    const res = http.getResponse<Response>();
    const requestId = `req_${randomUUID()}`;
    req.requestId = requestId;
    res.setHeader("x-request-id", requestId);
    return next.handle();
  }
}

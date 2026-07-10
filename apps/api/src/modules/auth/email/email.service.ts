import { Inject, Injectable, Logger } from "@nestjs/common";
import { EMAIL_PORT, type EmailPort } from "./email.port";

export interface EmailDispatchResult {
  delivered: boolean;
}

/**
 * Wraps the EmailPort so a provider failure is reported but never blocks the
 * rest of the operation nor leaks provider detail to the client (FR-032d).
 * Callers decide how to surface `delivered: false` (e.g. a soft warning).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger("Email");

  constructor(@Inject(EMAIL_PORT) private readonly email: EmailPort) {}

  async sendPasswordReset(to: string, token: string): Promise<EmailDispatchResult> {
    return this.dispatch(() => this.email.sendPasswordReset(to, token), "password-reset");
  }

  async sendGroupInvitation(
    to: string,
    token: string,
    groupName: string,
  ): Promise<EmailDispatchResult> {
    return this.dispatch(
      () => this.email.sendGroupInvitation(to, token, groupName),
      "group-invitation",
    );
  }

  private async dispatch(
    send: () => Promise<void>,
    kind: string,
  ): Promise<EmailDispatchResult> {
    try {
      await send();
      return { delivered: true };
    } catch (err) {
      // Log detail server-side only; the operation continues (FR-032d).
      this.logger.warn(
        `Email dispatch failed (${kind}): ${err instanceof Error ? err.message : "unknown"}`,
      );
      return { delivered: false };
    }
  }
}

import { Injectable, Logger } from "@nestjs/common";
import type { EmailPort } from "./email.port";

/**
 * Development email adapter: logs instead of sending. A real SMTP/API adapter
 * would implement the same port and be swapped in by configuration, with
 * credentials from env only (Const. IV). Never logs full secrets in prod.
 */
@Injectable()
export class ConsoleEmailAdapter implements EmailPort {
  private readonly logger = new Logger("Email");

  async sendPasswordReset(to: string, token: string): Promise<void> {
    this.logger.log(`[dev] Password reset for ${to}: token=${token}`);
  }

  async sendGroupInvitation(to: string, token: string, groupName: string): Promise<void> {
    this.logger.log(`[dev] Invitation to "${groupName}" for ${to}: token=${token}`);
  }
}

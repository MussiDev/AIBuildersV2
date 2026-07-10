/** Abstraction over the transactional email provider (R8). */
export interface EmailPort {
  sendPasswordReset(to: string, token: string): Promise<void>;
  sendGroupInvitation(to: string, token: string, groupName: string): Promise<void>;
}

export const EMAIL_PORT = Symbol("EMAIL_PORT");

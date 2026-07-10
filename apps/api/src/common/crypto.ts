import { createHash, randomBytes } from "crypto";

/** Opaque high-entropy token (>=128 bits) for refresh/reset/invitations. */
export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

/**
 * SHA-256 of an opaque token for at-rest storage. The token itself is random
 * and high-entropy, so a fast hash is sufficient and lets us look it up by
 * hash without ever persisting the plaintext (NFR-013).
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

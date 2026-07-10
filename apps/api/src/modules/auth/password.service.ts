import { Injectable } from "@nestjs/common";
import * as argon2 from "argon2";

/**
 * Password hashing with Argon2id (NFR-001). Never stores or logs the plaintext;
 * the hash is salted internally by argon2.
 */
@Injectable()
export class PasswordService {
  hash(plain: string): Promise<string> {
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  verify(hash: string, plain: string): Promise<boolean> {
    return argon2.verify(hash, plain).catch(() => false);
  }
}

import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionService {
  private algorithm = 'aes-256-cbc';

  private key = crypto
    .createHash('sha256')
    .update(process.env.ENCRYPTION_SECRET || 'certisure-secret')
    .digest();

  encrypt(buffer: Buffer): Buffer {
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(
      this.algorithm,
      this.key,
      iv,
    );

    const encrypted = Buffer.concat([
      cipher.update(buffer),
      cipher.final(),
    ]);

    // prepend IV to encrypted data
    return Buffer.concat([iv, encrypted]);
  }

  decrypt(buffer: Buffer): Buffer {
    const iv = buffer.subarray(0, 16);
    const encryptedData = buffer.subarray(16);

    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.key,
      iv,
    );

    return Buffer.concat([
      decipher.update(encryptedData),
      decipher.final(),
    ]);
  }
}

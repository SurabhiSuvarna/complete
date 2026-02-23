import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import * as FormData from 'form-data';
import { Repository } from 'typeorm';
import { Asset } from '../assets/asset.entity';
import { randomBytes } from 'crypto';

@Injectable()
export class IpfsService {
  private ipfsApiUrl: string;

  constructor(
    @InjectRepository(Asset)
    private readonly assetRepo: Repository<Asset>,
  ) {
    this.ipfsApiUrl = process.env.IPFS_API_URL || 'http://127.0.0.1:5001';
  }

  // Fetch raw file bytes from IPFS by CID
  async getFromIpfs(cid: string): Promise<Buffer> {
    try {
      // Use IPFS HTTP API cat endpoint (requires POST, not GET)
      const res = await axios.post(
        `${this.ipfsApiUrl}/api/v0/cat?arg=${cid}`,
        null,
        {
          responseType: 'arraybuffer',
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        },
      );

      return Buffer.from(res.data);
    } catch (err: any) {
      console.error('IPFS cat error:', err?.response?.status, err?.message);
      throw new InternalServerErrorException(
        `Failed to fetch content from IPFS: ${err?.message || err}`,
      );
    }
  }

  private generateShareToken(): string {
    return randomBytes(32).toString('hex');
  }

  async checkConnection() {
    try {
      const res = await axios.post(
        `${this.ipfsApiUrl}/api/v0/version`,
      );
      return {
        connected: true,
        apiUrl: this.ipfsApiUrl,
        version: res.data,
      };
    } catch (err: any) {
      return {
        connected: false,
        apiUrl: this.ipfsApiUrl,
        error: err?.message || 'IPFS connection failed',
      };
    }
  }

  private async uploadToIpfs(
    buffer: Buffer,
    filename = 'file.bin',
  ): Promise<string> {
    try {
      const form = new FormData();
      form.append('file', buffer, { filename });

      const res = await axios.post(
        `${this.ipfsApiUrl}/api/v0/add`,
        form,
        {
          headers: form.getHeaders(),
          maxBodyLength: Infinity,
        },
      );

      return res.data.Hash;
    } catch (err: any) {
      throw new InternalServerErrorException(
        `IPFS upload failed: ${err?.message || err}`,
      );
    }
  }

  private async addToMfs(cid: string, fileName: string) {
    try {
      await axios.post(
        `${this.ipfsApiUrl}/api/v0/files/mkdir?arg=/certisure&parents=true`,
      );

      await axios.post(
        `${this.ipfsApiUrl}/api/v0/files/cp?arg=/ipfs/${cid}&arg=/certisure/${fileName}`,
      );

      console.log(`✅ Added to MFS: /certisure/${fileName}`);
    } catch (err: any) {
      console.warn(
        '⚠️ Failed to add file into MFS (optional):',
        err?.message || err,
      );
    }
  }

  async storePublicAsset(params: {
    owner_id: string;
    buffer: Buffer;
    title: string;
    type?: string;
    content_hash?: string;
    assigned_nominee_id?: string;
  }) {
    try {
      const shareToken = this.generateShareToken();

      const cid = await this.uploadToIpfs(
        params.buffer,
        params.title,
      );

      const safeTitle = (params.title || 'public_certificate')
        .replace(/\s+/g, '_')
        .replace(/[^a-zA-Z0-9._-]/g, '');

      const mfsFileName = `${Date.now()}_${safeTitle}`;
      await this.addToMfs(cid, mfsFileName);

      const asset = this.assetRepo.create({
        owner_id: params.owner_id,
        title: params.title,
        type: params.type ?? null,
        encrypted_cid: cid,
        content_hash: params.content_hash ?? null,
        assigned_nominee_id: params.assigned_nominee_id ?? null,
        share_token: shareToken,
      });

      return await this.assetRepo.save(asset);
    } catch (err) {
      console.error('IPFS store public error', err);
      throw new InternalServerErrorException(
        'Failed to store public asset',
      );
    }
  }

  async storeEncryptedAsset(params: {
    owner_id: string;
    buffer: Buffer;
    title: string;
    type?: string;
    content_hash?: string;
    assigned_nominee_id?: string;
    asset_id?: string;
    wrapped_key?: string;
  }) {
    try {
      const cid = await this.uploadToIpfs(
        params.buffer,
        params.title,
      );

      const safeTitle = (params.title || 'encrypted_certificate')
        .replace(/\s+/g, '_')
        .replace(/[^a-zA-Z0-9._-]/g, '');

      const mfsFileName = `${Date.now()}_${safeTitle}`;
      await this.addToMfs(cid, mfsFileName);

      if (params.asset_id) {
        const existing = await this.assetRepo.findOne({
          where: { asset_id: params.asset_id },
        });

        if (!existing) {
          throw new InternalServerErrorException(
            'Asset not found to attach encrypted CID',
          );
        }

        existing.encrypted_cid = cid;
        if (params.content_hash)
          existing.content_hash = params.content_hash;
        if (params.wrapped_key)
          existing.wrapped_key = params.wrapped_key;

        return await this.assetRepo.save(existing);
      }

      const shareToken = this.generateShareToken();

      const asset = this.assetRepo.create({
        owner_id: params.owner_id,
        title: params.title,
        type: params.type ?? null,
        encrypted_cid: cid,
        content_hash: params.content_hash ?? null,
        assigned_nominee_id:
          params.assigned_nominee_id ?? null,
        share_token: shareToken,
        wrapped_key: params.wrapped_key ?? null,
      });

      return await this.assetRepo.save(asset);
    } catch (err) {
      console.error('IPFS store encrypted error', err);
      throw new InternalServerErrorException(
        'Failed to store encrypted asset',
      );
    }
  }
}

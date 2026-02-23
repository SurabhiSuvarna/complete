import { Controller, Get, Param, Query, Res } from "@nestjs/common";
import { BadRequestException, NotFoundException, Redirect } from "@nestjs/common";
import { Response } from "express";
import * as crypto from 'crypto';
import { CertificateRegistryService } from "../ethereum/contracts/certificate-registry.service";
import { AssetService } from "../assets/asset.service";
import { IpfsService } from '../ipfs/ipfs.service';
import { EncryptionService } from '../common/encryption.service';
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { Certificate } from "./certificate.entity";
import { SummaryAgentService } from "../summary-agent/summary-agent.service";

// DTOs
class CertificateStateDto {
  certificateId: string;
  state: any;
}

class CertificateDto {
  id: string;
  hash: string;
  state: number;
}

interface CertificateWithShareLink {
  asset_id: string;
  title: string;
  encrypted_cid: string | null;
  created_at: string;
  type: string | null;
  share_token: string | null;
  share_link: string | null;
}

@Controller("certificates")
export class CertificateController {
  constructor(
    private readonly certificates: CertificateRegistryService,
    private readonly assetService: AssetService,
    private readonly ipfsService: IpfsService,
    private readonly encryptionService: EncryptionService,
    @InjectRepository(Certificate)
    private readonly certificateRepo: Repository<Certificate>,
    private readonly summaryAgent: SummaryAgentService,
  ) {}

  @Get()
  async getAllCertificates(): Promise<CertificateDto[]> {
    const certs = await this.certificates.getAllCertificates();
    return certs.map(cert => ({
      id: cert.id.toString(),
      hash: cert.hash,
      state: cert.state,
    }));
  }

  @Get("metadata/recent")
  async getRecentCertificateMetadata(): Promise<{ asset_id: string | null; metadata: Record<string, any>; created_at: string }[]> {
    const recent = await this.certificateRepo.find({
      order: { created_at: "DESC" },
      take: 10,
    });
    return recent.map(c => ({
      asset_id: c.asset_id,
      metadata: c.metadata || {},
      created_at: c.created_at.toISOString(),
    }));
  }

  @Get("metadata/my")
  async getMyCertificateMetadata(
    @Query("wallet") wallet: string,
  ): Promise<{ asset_id: string | null; metadata: Record<string, any>; created_at: string }[]> {
    if (!wallet) {
      throw new BadRequestException("Wallet address is required");
    }

    const assets = await this.assetService.getAssetsByOwner(wallet);
    const assetIds = assets.map(a => a.asset_id);

    const linkedCerts = assetIds.length
      ? await this.certificateRepo.find({
          where: { asset_id: In(assetIds) },
          order: { created_at: "DESC" },
        })
      : [];

    // Include issuance-only rows tagged with wallet in metadata
    const issuedCerts = await this.certificateRepo
      .createQueryBuilder("c")
      .where("LOWER(c.metadata ->> 'wallet_address') = LOWER(:wallet)", { wallet })
      .orderBy("c.created_at", "DESC")
      .getMany();

    const byId = new Map<string, Certificate>();
    for (const c of [...linkedCerts, ...issuedCerts]) {
      byId.set(c.id, c);
    }
    const merged = Array.from(byId.values()).sort(
      (a, b) => b.created_at.getTime() - a.created_at.getTime()
    );

    if (merged.length === 0) {
      const recent = await this.certificateRepo.find({
        order: { created_at: "DESC" },
        take: 10,
      });
      return recent.map(c => ({
        asset_id: c.asset_id,
        metadata: c.metadata || {},
        created_at: c.created_at.toISOString(),
      }));
    }

    return merged.map(c => ({
      asset_id: c.asset_id,
      metadata: c.metadata || {},
      created_at: c.created_at.toISOString(),
    }));
  }

  @Get("metadata/all")
  async getAllCertificateMetadata(): Promise<{ asset_id: string | null; metadata: Record<string, any>; created_at: string }[]> {
    const rows = await this.certificateRepo.find({
      order: { created_at: "DESC" },
    });
    return rows.map(c => ({
      asset_id: c.asset_id,
      metadata: c.metadata || {},
      created_at: c.created_at.toISOString(),
    }));
  }

  @Get(":assetId/metadata")
  async getCertificateMetadataByAsset(
    @Param("assetId") assetId: string,
  ): Promise<{ asset_id: string; metadata: Record<string, any>; created_at: string }> {
    const cert = await this.certificateRepo.findOne({ where: { asset_id: assetId } });
    if (!cert) {
      throw new NotFoundException("Certificate metadata not found");
    }
    return {
      asset_id: cert.asset_id as string,
      metadata: cert.metadata || {},
      created_at: cert.created_at.toISOString(),
    };
  }

  @Get("summary/my")
  async getMyExecutiveProfile(
    @Query("wallet") wallet: string,
  ): Promise<any> {
    const metadataList = await this.getMyCertificateMetadata(wallet);
    const profile = await this.summaryAgent.generateSummary(metadataList);
    return profile;
  }

  @Get("summary/all")
  async getGlobalExecutiveProfile(): Promise<any> {
    const metadataList = await this.getAllCertificateMetadata();
    const profile = await this.summaryAgent.generateSummary(metadataList);
    return profile;
  }

  /**
   * Get all certificates for a user (issued and uploaded)
   */
  @Get("my")
  async getUserCertificates(
    @Query("wallet") wallet: string,
  ): Promise<CertificateWithShareLink[]> {
    if (!wallet) {
      throw new BadRequestException("Wallet address is required");
    }

    // Fetch all assets for this wallet
    const assets = await this.assetService.getAssetsByOwner(wallet);

    // Return assets with share link information
    return assets.map(asset => ({
      asset_id: asset.asset_id,
      title: asset.title,
      encrypted_cid: asset.encrypted_cid || null,
      created_at: asset.created_at.toISOString(),
      type: asset.type,
      share_token: asset.share_token || null,
      share_link: asset.share_token
        ? `${process.env.APP_URL}/api/certificates/view/${asset.share_token}?ngrok-skip-browser-warning=1`
        : null,
    }));
  }

  /**
   * Get a certificate by share token (metadata only)
   */
  @Get("public/:shareToken")
  async getPublicCertificate(
    @Param("shareToken") shareToken: string,
  ): Promise<CertificateWithShareLink> {
    const asset = await this.assetService.getAssetByShareToken(shareToken);
    
    if (!asset) {
      throw new BadRequestException("Certificate not found or invalid share link");
    }

    return {
      asset_id: asset.asset_id,
      title: asset.title,
      encrypted_cid: asset.encrypted_cid || null,
      created_at: asset.created_at.toISOString(),
      type: asset.type,
      share_token: asset.share_token,
      share_link: `${process.env.APP_URL}/api/certificates/view/${asset.share_token}?ngrok-skip-browser-warning=1`,
    };
  }

  /**
   * Decrypt and stream the certificate to viewer
   */
  @Get("view/:shareToken")
  async viewCertificate(
    @Param("shareToken") shareToken: string,
    @Res() res: Response,
  ) {
    console.log(`[viewCertificate] Loading asset for token: ${shareToken}`);
    
    const asset = await this.assetService.getAssetByShareToken(shareToken);
    
    if (!asset || !asset.encrypted_cid) {
      console.error('[viewCertificate] Asset not found for token:', shareToken);
      throw new NotFoundException("Certificate not found");
    }

    console.log(`[viewCertificate] Asset found: ${asset.asset_id}, CID: ${asset.encrypted_cid}, has wrapped_key: ${!!asset.wrapped_key}`);

    // Fetch encrypted bytes from IPFS
    const cid = asset.encrypted_cid;
    let encryptedBuf: Buffer;
    try {
      console.log(`[viewCertificate] Fetching from IPFS: ${cid}`);
      encryptedBuf = await this.ipfsService.getFromIpfs(cid);
      console.log(`[viewCertificate] Fetched ${encryptedBuf.length} bytes from IPFS`);
    } catch (err) {
      console.error('[viewCertificate] IPFS fetch failed:', err);
      throw err;
    }

    // Decrypt using the stored wrapped key
    let decrypted: Buffer;
    try {
      if (!asset.wrapped_key) {
        console.warn('[viewCertificate] No wrapped key stored for asset, attempting fallback');
        // Fallback: try to read without decryption (for public/non-encrypted files)
        decrypted = encryptedBuf;
      } else {
        console.log('[viewCertificate] Decrypting with stored wrapped key');
        
        // Parse the wrapped key (it's base64 encoded JSON)
        const wrappedKeyData = JSON.parse(Buffer.from(asset.wrapped_key, 'base64').toString('utf-8'));
        console.log('[viewCertificate] Wrapped key parsed, owner:', wrappedKeyData.owner);
        
        // Extract the raw key hex from "sig_locked_<hex>"
        const rawKeyHex = wrappedKeyData.ciphertext.replace('sig_locked_', '');
        const rawKey = Buffer.from(rawKeyHex, 'hex');

        console.log('[viewCertificate] Raw key extracted, length:', rawKey.length);
        
        // Extract IV (first 12 bytes for AES-GCM) and ciphertext (rest)
        const iv = encryptedBuf.subarray(0, 12);
        const ciphertextAndTag = encryptedBuf.subarray(12);
        // GCM tag is last 16 bytes
        const tag = ciphertextAndTag.subarray(ciphertextAndTag.length - 16);
        const ciphertext = ciphertextAndTag.subarray(0, ciphertextAndTag.length - 16);

        console.log('[viewCertificate] IV length:', iv.length, 'Ciphertext length:', ciphertext.length, 'Tag length:', tag.length);

        // Decrypt using AES-256-GCM (matching client-side encryption)
        const decipher = crypto.createDecipheriv(
          'aes-256-gcm',
          rawKey,
          iv,
        );
        decipher.setAuthTag(tag);

        decrypted = Buffer.concat([
          decipher.update(ciphertext),
          decipher.final(),
        ]);
        
        console.log('[viewCertificate] Decryption successful, decrypted size:', decrypted.length);
      }
    } catch (err) {
      console.error('[viewCertificate] Decryption failed for asset', asset.asset_id, err);
      throw new NotFoundException('Certificate content not available or decryption failed');
    }

    // Stream decrypted bytes inline
    const contentType = asset.type || 'application/pdf';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${asset.title || 'certificate'}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    
    console.log(`[viewCertificate] Streaming ${decrypted.length} bytes as ${contentType}`);
    return res.send(decrypted);
  }

  
  /**
   * Generate a share link for a certificate
   */
  @Get(":assetId/generate-share-link")
  async generateShareLink(
    @Param("assetId") assetId: string,
  ): Promise<{ share_link: string; share_token: string }> {
    const shareToken = await this.assetService.getOrCreateShareLink(assetId);
    const shareLink =`${process.env.APP_URL}/api/certificates/view/${shareToken}?ngrok-skip-browser-warning=1`;
    
    return {
      share_token: shareToken,
      share_link: shareLink,
    };
  }

  @Get(":id/state")
  async getCertificateState(
    @Param("id") id: string,
    @Query("block") block?: string,
  ): Promise<CertificateStateDto> {
    const certId = BigInt(id);

    const state = block
      ? await this.certificates.getCertificateStateAtBlock(
          certId,
          Number(block),
        )
      : await this.certificates.getCertificateState(certId);

      try {
        const state = await this.certificates.getCertificateState(BigInt(id));
        return { certificateId: id, state };
      } catch (err: any) {
        if (err.message === "InvalidInput") {
          throw new BadRequestException(err.message);
        }
        throw err;
      }
  }

  @Get(":id/valid")
  async isCertificateValid(
    @Param("id") id: string,
    @Query("block") block?: string,
  ): Promise<{ certificateId: string; valid: boolean }> {
    const certId = BigInt(id);
  
    const valid = block
      ? await this.certificates.isCertificateValidAtBlock(
          certId,
          Number(block),
        )
      : await this.certificates.isCertificateValid(certId);
  
      try {
        const state = await this.certificates.getCertificateState(BigInt(id));
        return { certificateId: id, valid };
      } catch (err: any) {
        if (err.message === "InvalidInput") {
          throw new BadRequestException(err.message);
        }
        throw err;
      }
  }
  
}

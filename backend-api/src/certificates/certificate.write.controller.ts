import {
  Controller,
  Post,
  Param,
  Body,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { Logger } from "@nestjs/common";

import { CertificateRegistryWriteService } from "../ethereum/contracts/certificate-registry.write.service";
import {
  IssueCertificateDto,
  CertificateTxResponseDto,
} from "./dto/certificate-write.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Certificate } from "./certificate.entity";

@Controller("certificates")
export class CertificateWriteController {
  constructor(
    private readonly writer: CertificateRegistryWriteService,
    @InjectRepository(Certificate)
    private readonly certificateRepo: Repository<Certificate>,
  ) {}
  private readonly logger = new Logger(CertificateWriteController.name);

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async issue(
    @Body() dto: IssueCertificateDto & { metadata?: Record<string, any> },
  ): Promise<CertificateTxResponseDto> {
    const baseMeta: Record<string, any> = {};
    if (dto.metadata && typeof dto.metadata === "object") {
      Object.assign(baseMeta, dto.metadata);
    }
    if (dto.commitmentHash) {
      baseMeta.commitmentHash = dto.commitmentHash;
    }
    const cert = this.certificateRepo.create({
      metadata: baseMeta,
      asset_id: null,
    });
    try {
      await this.certificateRepo.save(cert);
    } catch (e: any) {
      this.logger.warn(`Certificate pre-save failed: ${e?.message || e}`);
    }
    return this.writer.issue(dto.commitmentHash);
  }

  @Post(":id/activate")
  @HttpCode(HttpStatus.OK)
  activate(
    @Param("id") id: string,
  ): Promise<CertificateTxResponseDto> {
    const certificateId = this.parseCertificateId(id);
    return this.writer.activate(certificateId);
  }

  @Post(":id/revoke")
  @HttpCode(HttpStatus.OK)
  revoke(
    @Param("id") id: string,
  ): Promise<CertificateTxResponseDto> {
    const certificateId = this.parseCertificateId(id);
    return this.writer.revoke(certificateId);
  }

  private parseCertificateId(id: string): bigint {
    try {
      return BigInt(id);
    } catch {
      throw new BadRequestException("Invalid certificate id");
    }
  }
}

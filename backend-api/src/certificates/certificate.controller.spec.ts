import { Test } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { BadRequestException } from "@nestjs/common";

import { EthersRevertFilter } from "../common/filters/ethers-revert.filter";
import { CertificateController } from "./certificate.controller";
import { CertificateRegistryService } from "../ethereum/contracts/certificate-registry.service";

describe("CertificateController (read-only)", () => {
  let app: INestApplication;

  const EXISTING_CERT_ID = "1";

  const mockRegistry: Partial<CertificateRegistryService> = {
    getCertificateState: jest.fn().mockResolvedValue(1),
    getCertificateStateAtBlock: jest.fn().mockResolvedValue(1),
    isCertificateValid: jest.fn().mockResolvedValue(true),
    isCertificateValidAtBlock: jest.fn().mockResolvedValue(true),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CertificateController],
      providers: [
        {
          provide: CertificateRegistryService,
          useValue: mockRegistry,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new EthersRevertFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("mirrors certificate state from chain", async () => {
    const res = await request(app.getHttpServer())
      .get(`/certificates/${EXISTING_CERT_ID}/state`)
      .expect(200);

    expect(res.body).toEqual({
      certificateId: EXISTING_CERT_ID,
      state: 1,
    });
  });

  it("supports block-pinned certificate reads", async () => {
    const res = await request(app.getHttpServer())
      .get(`/certificates/${EXISTING_CERT_ID}/valid`)
      .query({ block: 10 })
      .expect(200);

    expect(res.body.valid).toBe(true);
  });

  it("propagates revert for non-existent certificate", async () => {
    (mockRegistry.getCertificateState as jest.Mock).mockRejectedValueOnce(
      new Error("InvalidInput"),
    );

    await request(app.getHttpServer())
      .get(`/certificates/999999/state`)
      .expect(400);
  });
});

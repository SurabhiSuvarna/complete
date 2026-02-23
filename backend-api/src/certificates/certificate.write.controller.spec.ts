/// <reference types="jest" />

import { Test } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { CertificateWriteController } from "./certificate.write.controller";
import { CertificateRegistryWriteService } from "../ethereum/contracts/certificate-registry.write.service";

describe("CertificateWriteController", () => {
  let app: INestApplication;

  const mockWriter: Partial<CertificateRegistryWriteService> = {
    issue: jest.fn().mockResolvedValue({
      certificateId: "1",
      txHash: "0xabc",
    }),
    activate: jest.fn().mockResolvedValue({
      certificateId: "1",
      txHash: "0xdef",
    }),
    revoke: jest.fn().mockResolvedValue({
      certificateId: "1",
      txHash: "0xghi",
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CertificateWriteController],
      providers: [
        {
          provide: CertificateRegistryWriteService,
          useValue: mockWriter,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  /*//////////////////////////////////////////////////////////////
                              ISSUE
  //////////////////////////////////////////////////////////////*/

  it("issues a certificate", async () => {
    const res = await request(app.getHttpServer())
      .post("/certificates")
      .send({ commitmentHash: "0x123" })
      .expect(201);

    expect(res.body).toEqual({
      certificateId: "1",
      txHash: "0xabc",
    });
  });

  /*//////////////////////////////////////////////////////////////
                            ACTIVATE
  //////////////////////////////////////////////////////////////*/

  it("activates a certificate", async () => {
    const res = await request(app.getHttpServer())
      .post("/certificates/1/activate")
      .expect(200);

    expect(res.body).toEqual({
      certificateId: "1",
      txHash: "0xdef",
    });
  });

  /*//////////////////////////////////////////////////////////////
                             REVOKE
  //////////////////////////////////////////////////////////////*/

  it("revokes a certificate", async () => {
    const res = await request(app.getHttpServer())
      .post("/certificates/1/revoke")
      .expect(200);

    expect(res.body).toEqual({
      certificateId: "1",
      txHash: "0xghi",
    });
  });

  /*//////////////////////////////////////////////////////////////
                        INPUT VALIDATION
  //////////////////////////////////////////////////////////////*/

  it("rejects invalid certificate id", async () => {
    await request(app.getHttpServer())
      .post("/certificates/not-a-number/activate")
      .expect(400);
  });
});

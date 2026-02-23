/// <reference types="jest" />

import { Test } from "@nestjs/testing";
import { CertificateRegistryWriteService } from "../ethereum/contracts/certificate-registry.write.service";
import { EthereumSignerService } from "../ethereum/provider/ethereum-signer.service";
import { ConfigService } from "@nestjs/config";

describe("CertificateRegistryWriteService", () => {
  let service: CertificateRegistryWriteService;
  let mockContract: any;

  const mockReceipt = {
    hash: "0xabc123",
    blockNumber: 123,
    logs: [
      {
        topics: ["0xtopic1"],
        data: "0xdata",
      },
    ],
  };

  const mockTx = {
    hash: "0xabc123",
    wait: jest.fn().mockResolvedValue(mockReceipt),
  };

  const mockSigner = {
    signer: { address: "0xSignerAddress" },
    assertNetwork: jest.fn().mockResolvedValue(undefined),
  };

  const mockConfig = {
    get: jest.fn((key: string) => {
      if (key === "CERTIFICATE_REGISTRY_ADDRESS") {
        return "0xRegistryAddress";
      }
      return null;
    }),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Create a fresh mock contract for each test
    mockContract = {
      issueCertificate: jest.fn().mockResolvedValue(mockTx),
      activateCertificate: jest.fn().mockResolvedValue(mockTx),
      revokeCertificate: jest.fn().mockResolvedValue(mockTx),
      interface: {
        parseLog: jest.fn().mockReturnValue({
          name: "CertificateIssued",
          args: {
            certificateId: BigInt(42),
          },
        }),
      },
    };
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CertificateRegistryWriteService,
        {
          provide: EthereumSignerService,
          useValue: mockSigner,
        },
        {
          provide: ConfigService,
          useValue: mockConfig,
        },
      ],
    }).compile();

    service = moduleRef.get(CertificateRegistryWriteService);

    // Skip onModuleInit - directly inject the mock contract and set initialized flag
    // This avoids ethers trying to validate the signer
    (service as any).contract = null;
    (service as any).initialized = false;
  });

  // Helper to set up the service with mock contract before each test
  function initializeServiceWithMock() {
    (service as any).contract = mockContract;
    (service as any).initialized = true;
  }

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  it("issues certificate and extracts ID from event", async () => {
    initializeServiceWithMock();

    const commitment = "0x" + "22".repeat(32);
    const res = await service.issue(commitment);

    expect(res.certificateId).toBe("42");
    expect(res.txHash).toBe("0xabc123");
    expect(mockContract.issueCertificate).toHaveBeenCalledWith(commitment);
    expect(mockTx.wait).toHaveBeenCalled();
    expect(mockContract.interface.parseLog).toHaveBeenCalled();
  });

  it("throws error if CertificateIssued event not found", async () => {
    initializeServiceWithMock();

    mockContract.interface.parseLog.mockReturnValue({
      name: "SomeOtherEvent",
      args: {},
    });

    const commitment = "0x" + "22".repeat(32);

    await expect(service.issue(commitment)).rejects.toThrow(
      "CertificateIssued event not found",
    );
  });

  it("throws error for invalid commitment hash", async () => {
    initializeServiceWithMock();

    await expect(service.issue("0xinvalid")).rejects.toThrow(
      "Invalid commitment hash",
    );
  });

  it("activates certificate", async () => {
    initializeServiceWithMock();

    const res = await service.activate(1n);

    expect(res.certificateId).toBe("1");
    expect(res.txHash).toBe("0xabc123");
    expect(mockContract.activateCertificate).toHaveBeenCalledWith(1n);
    expect(mockTx.wait).toHaveBeenCalled();
  });

  it("revokes certificate", async () => {
    initializeServiceWithMock();

    const res = await service.revoke(99n);

    expect(res.certificateId).toBe("99");
    expect(res.txHash).toBe("0xabc123");
    expect(mockContract.revokeCertificate).toHaveBeenCalledWith(99n);
    expect(mockTx.wait).toHaveBeenCalled();
  });

  it("throws error if methods called before initialization", async () => {
    // Create a fresh service without initialization
    const uninitializedService = new CertificateRegistryWriteService(
      mockSigner as any,
      mockConfig as any,
    );

    await expect(
      uninitializedService.issue("0x" + "22".repeat(32)),
    ).rejects.toThrow("CertificateRegistryWriteService not initialized");

    await expect(uninitializedService.activate(1n)).rejects.toThrow(
      "CertificateRegistryWriteService not initialized",
    );

    await expect(uninitializedService.revoke(1n)).rejects.toThrow(
      "CertificateRegistryWriteService not initialized",
    );
  });
});

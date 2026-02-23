export type CertificateEventType =
  | "ISSUED"
  | "ACTIVATED"
  | "REVOKED";

export interface CertificateEvent {
  certificateId: bigint;
  type: CertificateEventType;
  commitmentHash?: string;
  actor: string;
  txHash: string;
  blockNumber: number;
  timestamp: number;
}

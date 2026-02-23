import { CertificateEvent } from "./certificate.types";

export class CertificateEventStore {
  async save(event: CertificateEvent): Promise<void> {
    console.log("[CERT EVENT]", {
      ...event,
      certificateId: event.certificateId.toString(),
    });
  }
}

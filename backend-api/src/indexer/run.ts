import * as dotenv from "dotenv";

dotenv.config({ path: ".env" });

import { startCertificateIndexer } from "./certificate.indexer";

startCertificateIndexer().catch((err) => {
  console.error("[INDEXER FATAL]", err);
  process.exit(1);
});

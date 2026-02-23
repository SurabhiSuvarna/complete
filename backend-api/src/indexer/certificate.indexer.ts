import { JsonRpcProvider, Contract, Log } from "ethers";
import { CertificateEventStore } from "./certificate.store";
import type { CertificateEvent } from "./certificate.types";
import * as path from 'path';
import * as fs from 'fs';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const CertificateRegistryAbi = require("../ethereum/abis/CertificateRegistry.json");

function loadConfig() {
  const configPath = path.join(process.cwd(), 'config', 'sepolia.json');
  const configData = fs.readFileSync(configPath, 'utf-8');
  return JSON.parse(configData);
}

const config = loadConfig();

/*──────────────── CONFIG ────────────────*/
const { rpcUrl, contracts } = config;
const {
  address: registryAddress,
  deployBlock,
} = contracts.CertificateRegistry;

const LOG_CHUNK_SIZE = 1000;

/*──────────────── INDEXER ────────────────*/
export async function startCertificateIndexer() {
  /*──────────── BOOT ────────────*/
  console.log("[INDEXER:BOOT]");
  console.log("  pid        :", process.pid);
  console.log("  rpc        :", rpcUrl);
  console.log("  registry   :", registryAddress);

  /*──────────── PROVIDER ────────────*/
  const provider = new JsonRpcProvider(rpcUrl);

  /*──────────── STORE ────────────*/
  const store = new CertificateEventStore();

  /*──────────── CONTRACT ────────────*/
  const registry = new Contract(
    registryAddress,
    CertificateRegistryAbi,
    provider,
  );

  const issuedEvent = registry.interface.getEvent("CertificateIssued");
  if (issuedEvent) {
    console.log("[INDEXER:ABI]");
    console.log(
      "  CertificateIssued inputs:",
      issuedEvent.inputs.map((i) => i.type),
    );
  }

  console.log("[INDEXER] listener started");

  /*──────────── STATE ────────────*/
  let lastProcessedBlock = deployBlock - 1;

  console.log("[INDEXER:STATE]");
  console.log("  startBlock :", lastProcessedBlock);

  /*──────────── LOG REPLAY ────────────*/
  async function processLogs(fromBlock: number, toBlock: number) {
    for (let start = fromBlock; start <= toBlock; start += LOG_CHUNK_SIZE) {
      const end = Math.min(start + LOG_CHUNK_SIZE - 1, toBlock);

      console.log("[INDEXER:REPLAY]");
      console.log("  chunk      :", `${start} → ${end}`);

      const logs = await provider.getLogs({
        address: registryAddress,
        fromBlock: start,
        toBlock: end,
      });

      for (const log of logs) {
        await processLog(log);
      }
    }
  }

  async function processLog(log: Log) {
    const parsed = registry.interface.parseLog({
      topics: log.topics as string[],
      data: log.data,
    });

    if (!parsed) return;

    const block = await provider.getBlock(log.blockNumber);
    if (!block) {
      console.error("[INDEXER:ERROR]");
      console.error("  block lookup failed:", log.blockNumber);
      return;
    }

    const baseRecord = {
      txHash: log.transactionHash,
      blockNumber: log.blockNumber,
      timestamp: block.timestamp,
    };

    switch (parsed.name) {
      case "CertificateIssued": {
        const record: CertificateEvent = {
          ...baseRecord,
          certificateId: parsed.args.certificateId as bigint,
          type: "ISSUED",
          commitmentHash: parsed.args.commitmentHash as string,
          actor: parsed.args.issuer as string,
        };

        console.log("[INDEXER:EVENT] CertificateIssued");
        console.log("  certId     :", record.certificateId.toString());
        console.log("  tx         :", record.txHash);
        console.log("  block      :", record.blockNumber);
        console.log("  actor      :", record.actor);
        console.log("  hash       :", record.commitmentHash);
        console.log("  timestamp  :", record.timestamp);

        await store.save(record);
        break;
      }

      case "CertificateActivated": {
        const record: CertificateEvent = {
          ...baseRecord,
          certificateId: parsed.args.certificateId as bigint,
          type: "ACTIVATED",
          actor: parsed.args.actor as string,
        };

        console.log("[INDEXER:EVENT] CertificateActivated");
        console.log("  certId     :", record.certificateId.toString());
        console.log("  tx         :", record.txHash);
        console.log("  block      :", record.blockNumber);
        console.log("  actor      :", record.actor);
        console.log("  timestamp  :", record.timestamp);

        await store.save(record);
        break;
      }

      case "CertificateRevoked": {
        const record: CertificateEvent = {
          ...baseRecord,
          certificateId: parsed.args.certificateId as bigint,
          type: "REVOKED",
          actor: parsed.args.actor as string,
        };

        console.log("[INDEXER:EVENT] CertificateRevoked");
        console.log("  certId     :", record.certificateId.toString());
        console.log("  tx         :", record.txHash);
        console.log("  block      :", record.blockNumber);
        console.log("  actor      :", record.actor);
        console.log("  timestamp  :", record.timestamp);

        await store.save(record);
        break;
      }
    }
  }

  /*──────────── BLOCK POLLING ────────────*/
  provider.on("block", async (blockNumber: number) => {
    try {
      if (blockNumber > lastProcessedBlock + 1) {
        console.log("[INDEXER:REPLAY]");
        console.log("  from       :", lastProcessedBlock + 1);
        console.log("  to         :", blockNumber);
      }

      await processLogs(lastProcessedBlock + 1, blockNumber);
      lastProcessedBlock = blockNumber;
    } catch (error) {
      console.error("[INDEXER:ERROR]");
      console.error("  block      :", blockNumber);
      console.error("  message    :", (error as Error).message);
    }
  });
}



// import { JsonRpcProvider, Contract, Log } from "ethers";
// import { CertificateEventStore } from "./certificate.store";
// import type { CertificateEvent } from "./certificate.types";

// import * as fs from "fs";
// import * as path from "path";

// /*──────────────── ENV ─────────────────*/
// const RPC_URL = process.env.ETH_RPC_URL;
// const CERTIFICATE_REGISTRY_ADDRESS = process.env.CERTIFICATE_REGISTRY_ADDRESS;

// if (!RPC_URL || !CERTIFICATE_REGISTRY_ADDRESS) {
//   throw new Error("Certificate indexer env not configured");
// }

// const rpcUrl: string = RPC_URL;
// const registryAddress: string = CERTIFICATE_REGISTRY_ADDRESS;

// /*──────────────── LOAD ABI SAFELY ─────────────────*/
// const abiPath = path.join(
//   __dirname,
//   "../../ethereum/ethereum/abis/CertificateRegistry.json"
// );

// const CertificateRegistryAbi = JSON.parse(
//   fs.readFileSync(abiPath, "utf8")
// );

// /*──────────────── INDEXER ─────────────────*/
// export async function startCertificateIndexer() {
//   console.log("[INDEXER:BOOT]");
//   console.log("  pid        :", process.pid);
//   console.log("  rpc        :", rpcUrl);
//   console.log("  registry   :", registryAddress);

//   const provider = new JsonRpcProvider(rpcUrl);
//   const store = new CertificateEventStore();

//   const registry = new Contract(
//     registryAddress,
//     CertificateRegistryAbi,
//     provider
//   );

//   const issuedEvent = registry.interface.getEvent("CertificateIssued");
//   if (issuedEvent) {
//     console.log("[INDEXER:ABI]");
//     console.log(
//       "  CertificateIssued inputs:",
//       issuedEvent.inputs.map((i) => i.type)
//     );
//   }

//   console.log("[INDEXER] listener started");

//   let lastProcessedBlock = await provider.getBlockNumber();
//   console.log("[INDEXER:STATE]");
//   console.log("  startBlock :", lastProcessedBlock);

//   async function processLogs(fromBlock: number, toBlock: number) {
//     const logs = await provider.getLogs({
//       address: registryAddress,
//       fromBlock,
//       toBlock,
//     });

//     for (const log of logs) {
//       await processLog(log);
//     }
//   }

//   async function processLog(log: Log) {
//     const parsed = registry.interface.parseLog({
//       topics: log.topics as string[],
//       data: log.data,
//     });

//     if (!parsed) return;

//     const block = await provider.getBlock(log.blockNumber);
//     if (!block) return;

//     const baseRecord = {
//       txHash: log.transactionHash,
//       blockNumber: log.blockNumber,
//       timestamp: block.timestamp,
//     };

//     switch (parsed.name) {
//       case "CertificateIssued": {
//         const record: CertificateEvent = {
//           ...baseRecord,
//           certificateId: parsed.args.certificateId as bigint,
//           type: "ISSUED",
//           commitmentHash: parsed.args.commitmentHash as string,
//           actor: parsed.args.issuer as string,
//         };
//         await store.save(record);
//         break;
//       }

//       case "CertificateActivated": {
//         const record: CertificateEvent = {
//           ...baseRecord,
//           certificateId: parsed.args.certificateId as bigint,
//           type: "ACTIVATED",
//           actor: parsed.args.actor as string,
//         };
//         await store.save(record);
//         break;
//       }

//       case "CertificateRevoked": {
//         const record: CertificateEvent = {
//           ...baseRecord,
//           certificateId: parsed.args.certificateId as bigint,
//           type: "REVOKED",
//           actor: parsed.args.actor as string,
//         };
//         await store.save(record);
//         break;
//       }
//     }
//   }

//   provider.on("block", async (blockNumber: number) => {
//     await processLogs(lastProcessedBlock + 1, blockNumber);
//     lastProcessedBlock = blockNumber;
//   });
// }

import fs from "fs";
import path from "path";

const CONTRACTS = [
  "CaseRegistry",
  "RoleRegistry",
  "CertificateRegistry",
];

const SRC = path.join(process.cwd(), "artifacts/contracts");

const DEST = path.join(
  process.cwd(),
  "../backend-api/backend/src/ethereum/abis"
);

if (!fs.existsSync(DEST)) {
  fs.mkdirSync(DEST, { recursive: true });
}

for (const name of CONTRACTS) {
  const artifactPath = path.join(
    SRC,
    `${name}.sol`,
    `${name}.json`
  );

  const artifact = JSON.parse(
    fs.readFileSync(artifactPath, "utf-8")
  );

  fs.writeFileSync(
    path.join(DEST, `${name}.json`),
    JSON.stringify(artifact.abi, null, 2)
  );
}

console.log("ABIs exported successfully");

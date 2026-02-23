import { useState, useCallback, useRef } from "react";
import { Upload, AlertCircle, Key, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAccount, useConnect } from "wagmi";
import { toast } from "sonner";
import { apiService } from "@/lib/api";

interface EncryptedUploadProps {
  onUploadComplete?: (payload: {
    hash: string;
    wrappedKey: string;
    fileName: string;
    asset?: any;
    extracted?: Record<string, unknown> | null;
  }) => void;
  className?: string;
}

type UploadState = "idle" | "encrypting" | "signing" | "error";

export function EncryptedUpload({ onUploadComplete, className }: EncryptedUploadProps) {
  const { address } = useAccount();
  const { connectors } = useConnect();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [extracted, setExtracted] = useState<Record<string, unknown> | null>(null);

  const generateKey = async () =>
    crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);

  const wrapKeyWithSignature = async (aesKey: CryptoKey, name: string) => {
    if (!address) throw new Error("Wallet not connected");

    const connector = connectors.find(c => c.id === "web3auth") || connectors[0];
    const provider = await connector.getProvider();

    const raw = await crypto.subtle.exportKey("raw", aesKey);
    const rawHex = Array.from(new Uint8Array(raw)).map(b => b.toString(16).padStart(2, "0")).join("");

    const ts = Date.now();
    const sig = await (provider as any).request({
      method: "personal_sign",
      params: [`Certisure Handshake\n${ts}\n${name}`, address],
    });

    const sigBuf = new TextEncoder().encode(sig);
    const hash = await crypto.subtle.digest("SHA-256", sigBuf);

    return btoa(JSON.stringify({
      owner: address,
      ciphertext: rawHex,
      vaultId: Array.from(new Uint8Array(hash)).slice(0, 8).join(""),
      ts
    }));
  };

  const reset = () => {
    setState("idle");
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const performEncryptionAndUpload = useCallback(async (file: File) => {
    if (!address) return toast.error("Connect wallet first");

    try {
      setState("encrypting");
      setProgress(20);

      const buffer = await file.arrayBuffer();
      const key = await generateKey();
      const iv = crypto.getRandomValues(new Uint8Array(12));

      const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buffer);
      setProgress(60);

      const hashBuf = await crypto.subtle.digest("SHA-256", encrypted);
      const hashHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("");

      setState("signing");
      setProgress(80);

      const wrappedKey = await wrapKeyWithSignature(key, file.name);

      const merged = new Uint8Array(iv.length + encrypted.byteLength);
      merged.set(iv);
      merged.set(new Uint8Array(encrypted), iv.length);

      const blob = new Blob([merged]);

      const asset = await apiService.uploadEncryptedAsset(blob, {
        title: file.name,
        type: file.type || "application/octet-stream",
        content_hash: hashHex,
        wallet_address: address,
      });

      toast.success("Encrypted & uploaded");

      // 🔥 CALL BACKEND EXTRACTION
      let extractionResult: any = null;
      try {
        const fd = new FormData();
        fd.append("file", file);

        const res = await fetch("http://localhost:4000/api/extract", {
          method: "POST",
          body: fd
        });

        if (!res.ok) throw new Error("Extract API failed");

        extractionResult = await res.json();
        setExtracted(extractionResult.extracted || null);
      } catch (e) {
        toast.error("Extraction failed");
      }

      onUploadComplete?.({
        hash: `0x${hashHex}`,
        wrappedKey,
        fileName: file.name,
        asset: asset.asset,
        extracted: extractionResult?.extracted || null
      });

      reset();

    } catch (e) {
      console.error(e);
      toast.error("Upload failed");
      setState("error");
    }
  }, [address, connectors, onUploadComplete]);

  return (
    <Card className={cn("bg-black/40 border-dashed border-2", dragActive && "border-primary", className)}>
      <CardContent className="p-8">

        {state === "idle" && (
          <label className="flex flex-col items-center gap-6 cursor-pointer">
            <Upload className="w-10 h-10 text-primary" />
            <input ref={fileInputRef} type="file" hidden onChange={e => e.target.files && performEncryptionAndUpload(e.target.files[0])} />
            <Button>Select Document</Button>
          </label>
        )}

        {state === "encrypting" && <Progress value={progress} />}
        {state === "signing" && <p className="text-center">Sign in wallet…</p>}

        {state === "error" && (
          <div className="text-center">
            <AlertCircle className="mx-auto text-red-500" />
            <Button onClick={reset}>Retry</Button>
          </div>
        )}

        {extracted && (
          <div className="mt-6 bg-white/10 rounded p-4">
            <h3 className="font-bold mb-2">Extracted Fields</h3>
            <ul className="text-sm">
              {Object.entries(extracted).map(([k, v]) => (
                <li key={k}><b>{k}:</b> {typeof v === "string" ? v : JSON.stringify(v)}</li>
              ))}
            </ul>
          </div>
        )}

      </CardContent>
    </Card>
  );
}

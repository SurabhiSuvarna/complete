import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Plus, Sparkles } from "lucide-react";
import { EncryptedUpload } from "@/components/EncryptedUpload";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface VaultedAsset {
  hash: string;
  wrappedKey: string;
  fileName: string;
  timestamp: string;
  asset?: {
    asset_id: string;
    encrypted_cid: string;
    title: string;
    created_at: string;
  };
}

export function Dashboard() {
  const navigate = useNavigate();
  const [caseState, setCaseState] = useState<CaseState>("draft");
  const [vaultedAssets, setVaultedAssets] = useState<VaultedAsset[]>([]);
  // AI Profile removed from dashboard per request

  // Load simulated assets from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("certisure_vault");
    if (saved) {
      try {
        setVaultedAssets(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse vault", e);
      }
    }
  }, []);

  const handleUploadComplete = (payload: { hash: string; wrappedKey: string; fileName: string; asset?: any }) => {
    const newAsset: VaultedAsset = {
      ...payload,
      timestamp: new Date().toLocaleString(),
      asset: payload.asset,
    };
    const updatedVault = [newAsset, ...vaultedAssets];
    setVaultedAssets(updatedVault);
    localStorage.setItem("certisure_vault", JSON.stringify(updatedVault));
  };

  return (
    <section id="dashboard" className="py-20 bg-gradient-mesh min-h-screen">
      <div className="container mx-auto px-4 relative">
        

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Upload Section */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase">
                Upload & Encrypt
              </CardTitle>
              <CardDescription>
                Your files are encrypted in your browser before storage
              </CardDescription>
            </CardHeader>

            <CardContent>
              <EncryptedUpload onUploadComplete={handleUploadComplete} />
            </CardContent>
          </Card>

          {/* Vault Section */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase">
                Your Vault
              </CardTitle>
              <CardDescription>
                Securely stored documents
              </CardDescription>
            </CardHeader>

            <CardContent>
              {vaultedAssets.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No documents yet. Upload one to get started.
                </p>
              ) : (
                <div className="space-y-3">
                  {vaultedAssets.map((asset, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-lg bg-white/5 border border-white/10"
                    >
                      <p className="font-medium text-white truncate">
                        {asset.fileName}
                      </p>

                      <p className="text-xs text-gray-400 mt-1 font-mono truncate">
                        {asset.hash.substring(0, 32)}...
                      </p>

                      <p className="text-xs text-gray-500 mt-2">
                        {asset.timestamp}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

        </div>
        
      </div>
    </section>
  );
}

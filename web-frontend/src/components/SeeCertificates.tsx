import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Copy, Check, Share2, Eye } from "lucide-react";
import { apiService } from "@/lib/api";

interface Certificate {
  asset_id: string;
  title: string;
  encrypted_cid: string;
  created_at: string;
  type: string | null;
  share_token: string | null;
  share_link?: string;
}

export default function SeeCertificates() {
  const { address } = useAccount();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatingLink, setGeneratingLink] = useState<string | null>(null);
  const [profile, setProfile] = useState<any | null>(null);

  useEffect(() => {
    if (!address) return;

    const load = async () => {
      const token = localStorage.getItem("authToken");

      const base = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
      const res = await fetch(`${base}/certificates/my?wallet=${address}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(base.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
        },
      });

      const data = await res.json();

      setCertificates(Array.isArray(data) ? data : []);
      setLoading(false);

      try {
        const p = await apiService.getExecutiveProfile(address);
        setProfile(p);
      } catch (err) {
        console.warn("Failed to load executive profile", err);
      }
    };

    load();
  }, [address]);

  const copyToClipboard = (text: string, assetId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(assetId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateShareLink = async (assetId: string) => {
    const token = localStorage.getItem("authToken");
    setGeneratingLink(assetId);

    try {
      const base = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
      const res = await fetch(`${base}/certificates/${assetId}/generate-share-link`, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(base.includes('ngrok') ? { 'ngrok-skip-browser-warning': 'true' } : {}),
        },
      });

      if (res.ok) {
        const data = await res.json();
        setCertificates(certs =>
          certs.map(cert =>
            cert.asset_id === assetId
              ? {
                  ...cert,
                  share_token: data.share_token,
                  share_link: data.share_link,
                }
              : cert
          )
        );
      }
    } catch (error) {
      console.error("Failed to generate share link:", error);
    } finally {
      setGeneratingLink(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto mt-24 px-4 mb-8">
      <h1 className="text-2xl font-bold mb-6">Your Certificates</h1>

      {profile && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Executive Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-gray-700">
              <div className="mb-2">{profile.profileSummary}</div>
              {"totalCertificates" in profile && (
                <div className="text-xs text-gray-500">Total Certificates: {profile.totalCertificates}</div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {certificates.length === 0 ? (
        <p className="text-gray-500">No certificates found.</p>
      ) : (
        <div className="grid gap-4">
          {certificates.map((cert) => (
            <Card key={cert.asset_id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">{cert.title}</CardTitle>
                  {cert.type && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      {cert.type}
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* View Certificate Button */}
                {cert.share_token && (
                  <div className="border-t pt-4">
                    <p className="text-sm font-semibold text-gray-700 mb-3">
                      <Eye className="inline mr-2 h-4 w-4" />
                      View Certificate:
                    </p>
                    <a
                      href={cert.share_link || `/view/${cert.share_token}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                      Open Certificate
                    </a>
                  </div>
                )}

                {/* Share Link Section */}
                <div className={cert.share_token ? "border-t pt-4" : ""}>
                  <p className="text-sm font-semibold text-gray-700 mb-3">
                    <Share2 className="inline mr-2 h-4 w-4" />
                    Sharable Link:
                  </p>

                  {cert.share_link ? (
                    <div className="flex gap-2 items-center bg-black text-white p-3 rounded border border-gray-700">
                      <input
                        type="text"
                        value={cert.share_link}
                        readOnly
                        className="flex-1 text-xs bg-transparent border-none outline-none font-mono overflow-hidden text-ellipsis text-green-300"
                      />
                      <button
                        onClick={() => copyToClipboard(cert.share_link!, cert.asset_id)}
                        className="p-2 hover:bg-gray-800 rounded flex-shrink-0"
                        title="Copy link"
                      >
                        {copiedId === cert.asset_id ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-white" />
                        )}
                      </button>
                      <a
                        href={cert.share_link}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 hover:bg-gray-800 rounded flex-shrink-0"
                        title="Open link"
                      >
                        <Eye className="h-4 w-4 text-white" />
                      </a>
                    </div>
                  ) : (
                    <button
                      onClick={() => generateShareLink(cert.asset_id)}
                      disabled={generatingLink === cert.asset_id}
                      className="text-sm px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400 transition-colors"
                    >
                      {generatingLink === cert.asset_id ? (
                        <>
                          <Loader2 className="inline h-3 w-3 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        "Generate Share Link"
                      )}
                    </button>
                  )}
                </div>

                {/* Created Date */}
                <div className="border-t pt-4 text-xs text-gray-500">
                  Created: {new Date(cert.created_at).toLocaleString()}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle, Copy, Check } from "lucide-react";

interface Certificate {
  asset_id: string;
  title: string;
  encrypted_cid: string;
  created_at: string;
  type: string | null;
  share_token: string;
  share_link: string;
}

export default function PublicCertificate() {
  const { shareToken } = useParams();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!shareToken) {
      setError("Invalid share link");
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
        const res = await fetch(`${base}/certificates/public/${shareToken}`, {
          headers: base.includes('ngrok')
            ? { 'ngrok-skip-browser-warning': 'true' }
            : undefined,
        });

        if (!res.ok) {
          setError("Certificate not found or invalid share link");
          setLoading(false);
          return;
        }

        const data = await res.json();
        setCertificate(data);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load certificate:", err);
        setError("Failed to load certificate");
        setLoading(false);
      }
    };

    load();
  }, [shareToken]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Card className="max-w-md border-red-300">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="font-semibold text-red-900">Error</h2>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-500">Certificate not found</p>
      </div>
    );
  }

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
      <div className="container mx-auto px-4 mb-8 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Certificate</h1>
          <p className="text-gray-600">Shared publicly via secure link</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-b">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl text-white">
                  {certificate.title}
                </CardTitle>

                {certificate.type && (
                  <p className="text-sm text-blue-100 mt-2">
                    Type:{" "}
                    <span className="bg-blue-700 px-2 py-1 rounded text-blue-50">
                      {certificate.type}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {/* Certificate Details */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">
                Certificate Details
              </h3>

              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded">
                <div>
                  <p className="text-sm text-gray-600">Issued</p>
                  <p className="font-medium text-gray-900">
                    {new Date(
                      certificate.created_at
                    ).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Time</p>
                  <p className="font-medium text-gray-900">
                    {new Date(
                      certificate.created_at
                    ).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>

            {/* View Certificate */}
            <div className="border-t pt-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                View Certificate
              </h3>

              <div className="w-full h-[800px] border rounded overflow-hidden">
                <iframe
                  src={`${(import.meta.env.VITE_API_URL || "http://localhost:4000/api")}/certificates/view/${certificate.share_token}?ngrok-skip-browser-warning=1`}
                  title={certificate.title}
                  className="w-full h-full"
                />
              </div>
            </div>

            {/* Share Link Section */}
            <div className="border-t pt-6">
              <h3 className="font-semibold text-gray-900 mb-3">
                Share This Certificate
              </h3>

              <div className="flex gap-2 items-center bg-gray-50 p-3 rounded border">
                <input
                  type="text"
                  value={window.location.href}
                  readOnly
                  className="flex-1 text-sm bg-transparent border-none outline-none text-gray-700 font-mono"
                />

                <button
                  onClick={copyShareLink}
                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Security Info */}
            <div className="border-t pt-6 bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-sm text-blue-900">
                ✓ This certificate has been securely shared. Only those with
                this link can access it.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

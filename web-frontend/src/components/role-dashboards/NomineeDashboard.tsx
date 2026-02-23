import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, Download, Lock, CheckCircle2, AlertCircle, Clock } from "lucide-react";

interface NomineeDashboardProps {
  caseState: string;
}

export function NomineeDashboard({ caseState }: NomineeDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Nominee Role Description */}
      <Card variant="gradient" className="border-success/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-success" />
            Nominee Portal
          </CardTitle>
          <CardDescription>
            View assigned assets and complete inheritance claims once released
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-success/5 rounded-lg border border-success/10">
              <p className="text-xs text-gray-400 mb-2">Nomination Status</p>
              <p className="text-sm font-bold text-success capitalize">{caseState === "released" ? "✓ Released" : "⏳ Pending"}</p>
            </div>
            <div className="p-4 bg-blue/5 rounded-lg border border-blue/10">
              <p className="text-xs text-gray-400 mb-2">Available Assets</p>
              <p className="text-sm font-bold text-blue-400">5</p>
            </div>
            <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
              <p className="text-xs text-gray-400 mb-2">Claim Status</p>
              <p className="text-sm font-bold text-warning">{caseState === "released" ? "Ready" : "Locked"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Asset Viewing */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Assigned Assets</CardTitle>
          <CardDescription>View documents left for you by the owner</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { name: "Will & Testament", status: "released", size: "2.4 MB" },
              { name: "Bank Account Details", status: "locked", size: "1.2 MB" },
              { name: "Investment Portfolio", status: "released", size: "3.8 MB" },
              { name: "Property Deeds", status: "locked", size: "5.1 MB" },
              { name: "Insurance Policies", status: "released", size: "1.9 MB" },
            ].map((asset, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition">
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{asset.name}</p>
                  <p className="text-xs text-gray-400">{asset.size}</p>
                </div>
                <div className="flex items-center gap-2">
                  {asset.status === "released" ? (
                    <>
                      <span className="text-xs px-2 py-1 bg-green/10 text-green-400 rounded">Unlocked</span>
                      <Button size="sm" variant="outline">
                        <Download className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-xs px-2 py-1 bg-warning/10 text-warning rounded">Locked</span>
                      <Lock className="w-4 h-4 text-gray-500" />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Claim Process */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">How to Claim</CardTitle>
          <CardDescription>Step-by-step process to access your inheritance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { step: 1, title: "Await Release", desc: "Owner's plan must reach 'Released' state", active: caseState !== "released" },
            { step: 2, title: "Download Keys", desc: "Retrieve decryption keys for assets", active: false },
            { step: 3, title: "Verify Ownership", desc: "Sign message with your wallet", active: false },
            { step: 4, title: "Access Assets", desc: "Decrypt and download your documents", active: false },
          ].map((item, i) => (
            <div key={i} className={`p-4 rounded-lg border ${item.active ? 'bg-primary/10 border-primary/30' : 'bg-white/5 border-white/10'}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${item.active ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-gray-400'}`}>
                  {item.step}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="text-xs text-gray-400">{item.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Verification */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Asset Verification</CardTitle>
          <CardDescription>Verify authenticity of inherited documents</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" variant="outline" disabled={caseState !== "released"}>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Verify All Assets
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

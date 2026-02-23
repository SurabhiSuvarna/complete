import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BadgeCheck, FileCheck, Award, TrendingUp, Shield } from "lucide-react";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface VerifierDashboardProps {
  caseState: CaseState;
  onStateChange: (state: CaseState) => void;
}

export function VerifierDashboard({ caseState, onStateChange }: VerifierDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Verifier Role Description */}
      <Card variant="gradient" className="border-primary/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 text-primary" />
            Verifier Authentication Panel
          </CardTitle>
          <CardDescription>
            Authenticate approved cases and issue official verification certificates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs text-gray-400 mb-2">Pending Verification</p>
              <p className="text-sm font-bold text-primary">8</p>
            </div>
            <div className="p-4 bg-success/5 rounded-lg border border-success/10">
              <p className="text-xs text-gray-400 mb-2">Verified This Month</p>
              <p className="text-sm font-bold text-success">124</p>
            </div>
            <div className="p-4 bg-info/5 rounded-lg border border-info/10">
              <p className="text-xs text-gray-400 mb-2">Avg Verification Time</p>
              <p className="text-sm font-bold text-info">45 min</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Queue of Cases to Verify */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Verification Queue</CardTitle>
          <CardDescription>Cases reviewed and approved, waiting for your verification</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { id: "C-001", owner: "John Doe", evidence: 3, risk: "low", checklist: "4/4" },
              { id: "C-002", owner: "Jane Smith", evidence: 5, risk: "medium", checklist: "3/4" },
              { id: "C-003", owner: "Alice Johnson", evidence: 2, risk: "high", checklist: "2/4" },
              { id: "C-004", owner: "Bob Wilson", evidence: 4, risk: "low", checklist: "4/4" },
            ].map((caseItem, i) => (
              <div key={i} className="p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">{caseItem.id} - {caseItem.owner}</p>
                    <div className="flex gap-4 mt-1 text-xs text-gray-400">
                      <span>{caseItem.evidence} documents</span>
                      <span>Checks: {caseItem.checklist}</span>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded font-medium ${
                    caseItem.risk === "low" ? "bg-success/10 text-success" :
                    caseItem.risk === "medium" ? "bg-warning/10 text-warning" :
                    "bg-danger/10 text-danger"
                  }`}>
                    {caseItem.risk.toUpperCase()}
                  </span>
                </div>
                <Button size="sm" variant="outline" className="w-full">
                  <BadgeCheck className="w-3 h-3 mr-1" />
                  Verify & Authenticate
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Verification Checklist */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Current Verification</CardTitle>
          <CardDescription>Case #C-001 - John Doe Estate Authentication</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Authenticity Checks */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Authentication Checklist</h3>
            {[
              { check: "Document Signatures Valid", done: true, timestamp: "2025-01-29 14:20" },
              { check: "Digital Signatures Verified", done: true, timestamp: "2025-01-29 14:21" },
              { check: "Chain of Custody Intact", done: false, timestamp: null },
              { check: "No Evidence of Tampering", done: false, timestamp: null },
            ].map((item, i) => (
              <div key={i} className={`p-3 rounded-lg border ${item.done ? "bg-success/10 border-success/20" : "bg-white/5 border-white/10"}`}>
                <div className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded border flex items-center justify-center ${item.done ? "bg-success/30 border-success" : "bg-gray-600/20 border-gray-600"}`}>
                    {item.done && <FileCheck className="w-3 h-3 text-success" />}
                  </div>
                  <span className={`text-sm ${item.done ? "text-success" : "text-gray-400"}`}>{item.check}</span>
                  {item.timestamp && <span className="text-xs text-gray-600 ml-auto">{item.timestamp}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Verification Notes */}
          <div className="space-y-2">
            <label className="text-xs text-gray-400">Authentication Notes</label>
            <textarea
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white placeholder-gray-600"
              placeholder="Enter your verification findings and cryptographic analysis..."
              rows={4}
            />
          </div>

          {/* Final Verification */}
          <Button
            className="w-full"
            onClick={() => onStateChange("release_authorized")}
            disabled={caseState !== "verified"}
          >
            <BadgeCheck className="w-4 h-4 mr-2" />
            Complete Verification & Authorize Release
          </Button>
        </CardContent>
      </Card>

      {/* Certificates Issued */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Issued Certificates</CardTitle>
          <CardDescription>Authentication certificates you've issued</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { caseId: "C-020", owner: "Sarah Chen", type: "Estate", date: "2025-01-29", hash: "0x4a2b..." },
              { caseId: "C-019", owner: "David Brown", type: "Assets", date: "2025-01-28", hash: "0x7f39..." },
              { caseId: "C-018", owner: "Emma Wilson", type: "Estate", date: "2025-01-27", hash: "0x9c1d..." },
            ].map((cert, i) => (
              <div key={i} className="p-3 bg-white/5 rounded border border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{cert.caseId} - {cert.owner}</p>
                    <div className="flex gap-3 mt-1 text-xs text-gray-500">
                      <span>{cert.type}</span>
                      <span>{cert.date}</span>
                      <span className="font-mono">{cert.hash}</span>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    Download
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Stats */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Your Verification Stats</CardTitle>
          <CardDescription>Monthly performance metrics</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
            <p className="text-xs text-gray-400">Verified</p>
            <p className="text-2xl font-bold text-primary mt-2">127</p>
          </div>
          <div className="p-4 bg-success/5 rounded-lg border border-success/10">
            <p className="text-xs text-gray-400">Accuracy</p>
            <p className="text-2xl font-bold text-success mt-2">99.2%</p>
          </div>
          <div className="p-4 bg-info/5 rounded-lg border border-info/10">
            <p className="text-xs text-gray-400">Avg Time</p>
            <p className="text-2xl font-bold text-info mt-2">38m</p>
          </div>
          <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
            <p className="text-xs text-gray-400">Grade</p>
            <p className="text-2xl font-bold text-warning mt-2">A+</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

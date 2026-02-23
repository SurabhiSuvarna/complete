import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, FileText, Users, Lock, BarChart3, Settings } from "lucide-react";
import { EncryptedUpload } from "@/components/EncryptedUpload";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface OwnerDashboardProps {
  caseState: CaseState;
  onStateChange: (state: CaseState) => void;
  onUploadComplete?: (payload: any) => void;
}

export function OwnerDashboard({ caseState, onStateChange, onUploadComplete }: OwnerDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Owner Role Description */}
      <Card variant="gradient" className="border-primary/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Owner Control Panel
          </CardTitle>
          <CardDescription>
            Create succession plans, nominate beneficiaries, and manage your digital legacy
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs text-gray-400 mb-2">Current State</p>
              <p className="text-sm font-bold text-primary capitalize">{caseState}</p>
            </div>
            <div className="p-4 bg-blue/5 rounded-lg border border-blue/10">
              <p className="text-xs text-gray-400 mb-2">Assigned Nominees</p>
              <p className="text-sm font-bold text-blue-400">2</p>
            </div>
            <div className="p-4 bg-green/5 rounded-lg border border-green/10">
              <p className="text-xs text-gray-400 mb-2">Assets Secured</p>
              <p className="text-sm font-bold text-green-400">5</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Owner Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload & Encrypt Assets */}
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase">Secure Your Assets</CardTitle>
            <CardDescription>Encrypt and store documents for your nominees</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <EncryptedUpload onUploadComplete={onUploadComplete} />
          </CardContent>
        </Card>

        {/* Workflow Controls */}
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase">Succession Actions</CardTitle>
            <CardDescription>Control your legacy plan progression</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="w-full justify-start gap-2"
              variant={caseState === "draft" ? "default" : "outline"}
              disabled={caseState !== "draft"}
              onClick={() => onStateChange("active")}
            >
              <Plus className="w-4 h-4" />
              Create Succession Plan
            </Button>
            <Button
              className="w-full justify-start gap-2"
              variant="outline"
              disabled={caseState !== "active"}
            >
              <Users className="w-4 h-4" />
              Nominate Beneficiaries
            </Button>
            <Button
              className="w-full justify-start gap-2"
              variant="outline"
              disabled={caseState !== "verified"}
              onClick={() => onStateChange("release_authorized")}
            >
              <FileText className="w-4 h-4" />
              Authorize Release
            </Button>
            <Button
              className="w-full justify-start gap-2"
              variant="outline"
              disabled={caseState !== "release_authorized"}
            >
              <Lock className="w-4 h-4" />
              Finalize Plan
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Key Management */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Key Management</CardTitle>
          <CardDescription>Manage encryption keys and access permissions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 bg-warning/5 rounded-lg border border-warning/10">
            <p className="text-xs text-gray-400">Wallet Signature Required</p>
            <p className="text-sm font-mono text-warning mt-1 truncate">0x7f39...4f2c</p>
          </div>
          <Button className="w-full" variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Configure Key Recovery
          </Button>
        </CardContent>
      </Card>

      {/* Audit Log */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Activity Log</CardTitle>
          <CardDescription>Track all changes to your succession plan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-400 py-2 border-b border-white/5">
              <span>Plan Created</span>
              <span className="text-green-400">✓ 2025-01-29 15:32</span>
            </div>
            <div className="flex justify-between text-gray-400 py-2 border-b border-white/5">
              <span>Asset #1 Uploaded</span>
              <span className="text-green-400">✓ 2025-01-29 14:15</span>
            </div>
            <div className="flex justify-between text-gray-400 py-2">
              <span>Nominees Assigned</span>
              <span className="text-yellow-400">⏳ Pending Review</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

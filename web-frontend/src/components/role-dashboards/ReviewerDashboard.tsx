import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, CheckCircle2, XCircle, MessageCircle, Clock } from "lucide-react";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface ReviewerDashboardProps {
  caseState: CaseState;
  onStateChange: (state: CaseState) => void;
}

export function ReviewerDashboard({ caseState, onStateChange }: ReviewerDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Reviewer Role Description */}
      <Card variant="gradient" className="border-info/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-info" />
            Reviewer Approval Panel
          </CardTitle>
          <CardDescription>
            Review submitted evidence and approve or reject inheritance claims
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-info/5 rounded-lg border border-info/10">
              <p className="text-xs text-gray-400 mb-2">Cases Pending</p>
              <p className="text-sm font-bold text-info">12</p>
            </div>
            <div className="p-4 bg-success/5 rounded-lg border border-success/10">
              <p className="text-xs text-gray-400 mb-2">Approved Today</p>
              <p className="text-sm font-bold text-success">8</p>
            </div>
            <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
              <p className="text-xs text-gray-400 mb-2">Requiring Review</p>
              <p className="text-sm font-bold text-warning">4</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cases Pending Review */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Cases Pending Review</CardTitle>
          <CardDescription>Evidence waiting for your approval decision</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { id: "C-001", owner: "John Doe", evidence: 3, days: 1, risk: "low" },
              { id: "C-002", owner: "Jane Smith", evidence: 5, days: 2, risk: "medium" },
              { id: "C-003", owner: "Alice Johnson", evidence: 2, days: 3, risk: "high" },
              { id: "C-004", owner: "Bob Wilson", evidence: 4, days: 1, risk: "low" },
            ].map((caseItem, i) => (
              <div key={i} className="p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">{caseItem.id} - {caseItem.owner}</p>
                    <p className="text-xs text-gray-400 mt-1">{caseItem.evidence} documents • Submitted {caseItem.days}d ago</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded font-medium ${
                    caseItem.risk === "low" ? "bg-success/10 text-success" :
                    caseItem.risk === "medium" ? "bg-warning/10 text-warning" :
                    "bg-danger/10 text-danger"
                  }`}>
                    {caseItem.risk.toUpperCase()} RISK
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1">
                    <Eye className="w-3 h-3 mr-1" />
                    Review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Review Panel */}
      {caseState === "under_review" && (
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase">Case Detail Review</CardTitle>
            <CardDescription>Case #C-001 - John Doe Estate</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Evidence Checklist */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">Evidence Verification</h3>
              {[
                { item: "Death Certificate Authentic", verified: true },
                { item: "Medical Report Matches", verified: true },
                { item: "Timeline Consistent", verified: false },
                { item: "Identity Verified", verified: true },
              ].map((check, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded border border-white/10">
                  <div className={`w-5 h-5 rounded border flex items-center justify-center ${check.verified ? "bg-success/20 border-success" : "bg-warning/20 border-warning"}`}>
                    {check.verified ? <CheckCircle2 className="w-3 h-3 text-success" /> : <Clock className="w-3 h-3 text-warning" />}
                  </div>
                  <span className="text-sm text-gray-300">{check.item}</span>
                </div>
              ))}
            </div>

            {/* Reviewer Notes */}
            <div className="space-y-2">
              <label className="text-xs text-gray-400">Add Review Notes</label>
              <textarea
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white placeholder-gray-600"
                placeholder="Enter your findings and recommendations..."
                rows={4}
              />
            </div>

            {/* Decision Buttons */}
            <div className="flex gap-2">
              <Button
                className="flex-1"
                variant="default"
                onClick={() => onStateChange("verified")}
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Approve & Verify
              </Button>
              <Button variant="outline" className="flex-1">
                <XCircle className="w-4 h-4 mr-2" />
                Request More Evidence
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Approval History */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Today's Decisions</CardTitle>
          <CardDescription>Cases approved and rejected</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { caseId: "C-010", decision: "approved", time: "14:30" },
              { caseId: "C-009", decision: "approved", time: "13:15" },
              { caseId: "C-008", decision: "rejected", time: "12:45" },
              { caseId: "C-007", decision: "approved", time: "11:20" },
            ].map((record, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <span className="text-sm text-gray-300">{record.caseId}</span>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded ${record.decision === "approved" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                    {record.decision === "approved" ? "✓ Approved" : "✗ Rejected"}
                  </span>
                  <span className="text-xs text-gray-600">{record.time}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quality Metrics */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Review Metrics</CardTitle>
          <CardDescription>Your approval statistics</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-success/5 rounded-lg border border-success/10">
            <p className="text-xs text-gray-400">Approval Rate</p>
            <p className="text-2xl font-bold text-success mt-2">94%</p>
          </div>
          <div className="p-4 bg-info/5 rounded-lg border border-info/10">
            <p className="text-xs text-gray-400">Avg Review Time</p>
            <p className="text-2xl font-bold text-info mt-2">2.5h</p>
          </div>
          <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
            <p className="text-xs text-gray-400">Cases This Month</p>
            <p className="text-2xl font-bold text-warning mt-2">46</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

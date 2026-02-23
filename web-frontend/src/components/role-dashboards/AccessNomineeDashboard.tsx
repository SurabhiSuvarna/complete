import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Upload, FileText, Send, Clock, CheckCircle2 } from "lucide-react";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface AccessNomineeDashboardProps {
  caseState: CaseState;
  onStateChange: (state: CaseState) => void;
}

export function AccessNomineeDashboard({ caseState, onStateChange }: AccessNomineeDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Access Nominee Role Description */}
      <Card variant="gradient" className="border-warning/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-warning" />
            Access Nominee Trigger Panel
          </CardTitle>
          <CardDescription>
            Submit death proof and upload evidence to unlock the inheritance process
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
              <p className="text-xs text-gray-400 mb-2">Trigger Status</p>
              <p className="text-sm font-bold text-warning capitalize">{caseState === "active" ? "Ready" : "Submitted"}</p>
            </div>
            <div className="p-4 bg-blue/5 rounded-lg border border-blue/10">
              <p className="text-xs text-gray-400 mb-2">Evidence Uploaded</p>
              <p className="text-sm font-bold text-blue-400">3</p>
            </div>
            <div className="p-4 bg-info/5 rounded-lg border border-info/10">
              <p className="text-xs text-gray-400 mb-2">Review Status</p>
              <p className="text-sm font-bold text-info">{caseState === "under_review" ? "In Progress" : "Pending"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trigger Submission */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Submit Death Trigger</CardTitle>
          <CardDescription>Provide initial death proof to start the verification process</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="p-4 bg-white/5 rounded-lg border border-white/10">
              <label className="text-xs text-gray-400">Select Proof Type</label>
              <select className="w-full mt-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white">
                <option>Death Certificate</option>
                <option>Obituary Notice</option>
                <option>Medical Report</option>
                <option>Government Document</option>
              </select>
            </div>
            <Button
              className="w-full"
              variant={caseState === "active" ? "default" : "outline"}
              disabled={caseState !== "active"}
              onClick={() => onStateChange("trigger_submitted")}
            >
              <AlertCircle className="w-4 h-4 mr-2" />
              Submit Death Trigger
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Evidence Upload */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Upload Supporting Evidence</CardTitle>
          <CardDescription>Provide documents to support the death claim</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {caseState === "trigger_submitted" && (
            <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
              <p className="text-sm text-success font-medium">✓ Trigger submitted. Now upload evidence for review.</p>
            </div>
          )}
          
          <div className="border-2 border-dashed border-white/20 rounded-lg p-8 text-center hover:border-primary/50 transition cursor-pointer">
            <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
            <p className="text-sm text-gray-400">Drop evidence files or click to browse</p>
            <p className="text-xs text-gray-600 mt-1">Accepts PDF, JPG, PNG, DOC (max 10MB)</p>
          </div>

          <Button
            className="w-full"
            disabled={caseState !== "trigger_submitted"}
            onClick={() => onStateChange("under_review")}
          >
            <Send className="w-4 h-4 mr-2" />
            Submit Evidence for Review
          </Button>
        </CardContent>
      </Card>

      {/* Uploaded Evidence */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Evidence Archive</CardTitle>
          <CardDescription>Documents submitted for verification</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { name: "Death Certificate.pdf", date: "2025-01-29", status: "verified" },
              { name: "Hospital Report.pdf", date: "2025-01-28", status: "verified" },
              { name: "Obituary Clipping.jpg", date: "2025-01-27", status: "pending" },
            ].map((doc, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded border border-white/10">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-gray-500" />
                  <div>
                    <p className="text-sm text-white">{doc.name}</p>
                    <p className="text-xs text-gray-500">{doc.date}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${doc.status === "verified" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
                  {doc.status === "verified" ? "✓ Verified" : "⏳ Pending"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Review Timeline */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Verification Timeline</CardTitle>
          <CardDescription>Track progress through the review process</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { step: "Trigger Submitted", date: "Now", done: caseState !== "active" },
              { step: "Evidence Under Review", date: "24 hours", done: ["under_review", "verified", "release_authorized", "released"].includes(caseState) },
              { step: "Verification Complete", date: "48 hours", done: ["verified", "release_authorized", "released"].includes(caseState) },
              { step: "Release Authorized", date: "72 hours", done: ["release_authorized", "released"].includes(caseState) },
            ].map((item, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className={`w-3 h-3 rounded-full ${item.done ? "bg-success" : "bg-gray-600"}`} />
                  {i < 3 && <div className={`w-0.5 h-12 ${item.done ? "bg-success" : "bg-gray-600"}`} />}
                </div>
                <div className="pt-1">
                  <p className={`text-sm font-medium ${item.done ? "text-success" : "text-gray-400"}`}>{item.step}</p>
                  <p className="text-xs text-gray-600">{item.date}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Send, Trophy, TrendingUp, QrCode } from "lucide-react";

type CaseState =
  | "draft"
  | "active"
  | "trigger_submitted"
  | "under_review"
  | "verified"
  | "release_authorized"
  | "released";

interface IssuerDashboardProps {
  caseState: CaseState;
  onStateChange: (state: CaseState) => void;
}

export function IssuerDashboard({ caseState, onStateChange }: IssuerDashboardProps) {
  return (
    <div className="space-y-8">
      {/* Issuer Role Description */}
      <Card variant="gradient" className="border-success/20 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-success" />
            Certificate Issuer Control
          </CardTitle>
          <CardDescription>
            Issue and manage official inheritance certificates and credentials
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-success/5 rounded-lg border border-success/10">
              <p className="text-xs text-gray-400 mb-2">Ready to Issue</p>
              <p className="text-sm font-bold text-success">5</p>
            </div>
            <div className="p-4 bg-info/5 rounded-lg border border-info/10">
              <p className="text-xs text-gray-400 mb-2">Issued This Month</p>
              <p className="text-sm font-bold text-info">156</p>
            </div>
            <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs text-gray-400 mb-2">Total Issued</p>
              <p className="text-sm font-bold text-primary">2,847</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cases Ready for Certificate */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Ready to Issue</CardTitle>
          <CardDescription>Verified cases awaiting certificate issuance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { id: "C-001", owner: "John Doe", nominee: "Sarah Doe", amount: "$250,000", type: "Estate Certificate" },
              { id: "C-002", owner: "Jane Smith", nominee: "Michael Smith", amount: "$180,500", type: "Asset Certificate" },
              { id: "C-004", owner: "Bob Wilson", nominee: "Emma Wilson", amount: "$420,000", type: "Estate Certificate" },
              { id: "C-005", owner: "Carol Davis", nominee: "James Davis", amount: "$95,000", type: "Asset Certificate" },
              { id: "C-006", owner: "David Martin", nominee: "Lisa Martin", amount: "$310,000", type: "Estate Certificate" },
            ].map((caseItem, i) => (
              <div key={i} className="p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">{caseItem.id} - {caseItem.owner}</p>
                    <div className="flex gap-4 mt-1 text-xs text-gray-400">
                      <span>To: {caseItem.nominee}</span>
                      <span className="text-success font-medium">{caseItem.amount}</span>
                      <span>{caseItem.type}</span>
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="w-full">
                  <Zap className="w-3 h-3 mr-1" />
                  Issue Certificate
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Certificate Editor */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Certificate Creator</CardTitle>
          <CardDescription>Customize and generate official certificates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400">Certificate Type</label>
              <select className="w-full mt-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white">
                <option>Estate Certificate</option>
                <option>Asset Certificate</option>
                <option>Trust Certificate</option>
                <option>Custom Certificate</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400">Recipient Name</label>
              <input type="text" className="w-full mt-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white placeholder-gray-600" placeholder="Enter recipient name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400">Issue Date</label>
                <input type="date" className="w-full mt-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-400">Expiration</label>
                <input type="date" className="w-full mt-2 px-3 py-2 bg-white/5 border border-white/10 rounded text-sm text-white" />
              </div>
            </div>
          </div>

          <Button className="w-full" onClick={() => onStateChange("released")}>
            <Send className="w-4 h-4 mr-2" />
            Issue Certificate & Release Assets
          </Button>
        </CardContent>
      </Card>

      {/* Certificate Preview */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Preview</CardTitle>
          <CardDescription>How your certificate will appear</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="p-8 bg-gradient-to-br from-primary/10 to-info/10 border border-primary/20 rounded-lg text-center space-y-6">
            <div className="text-4xl font-bold text-gradient">CERTIFICATE</div>
            <div>
              <p className="text-xs text-gray-400 mb-2">This Certifies That</p>
              <p className="text-xl font-bold text-white">Sarah Doe</p>
              <p className="text-xs text-gray-400 mt-2">Is the Rightful Beneficiary of the Estate of</p>
              <p className="text-xl font-bold text-primary">John Doe</p>
            </div>
            <div className="py-4 border-t border-b border-white/10">
              <p className="text-sm text-gray-300">Official Certificate of Authority</p>
              <p className="text-xs text-gray-500 mt-2 font-mono">Serial: #2025-001456</p>
            </div>
            <div className="flex items-center justify-center gap-4">
              <div className="w-16 h-16 bg-white/5 rounded flex items-center justify-center border border-white/10">
                <QrCode className="w-10 h-10 text-gray-600" />
              </div>
              <div className="text-left">
                <p className="text-xs text-gray-400">Verified & Sealed</p>
                <p className="text-xs font-mono text-primary">Certificate ID</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issued Certificates */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Recent Issuances</CardTitle>
          <CardDescription>Certificates issued this month</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { serial: "#2025-001492", recipient: "Emma Wilson", issueDate: "2025-01-29", status: "delivered" },
              { serial: "#2025-001491", recipient: "Michael Smith", issueDate: "2025-01-29", status: "delivered" },
              { serial: "#2025-001490", recipient: "James Martin", issueDate: "2025-01-28", status: "delivered" },
              { serial: "#2025-001489", recipient: "Lisa Johnson", issueDate: "2025-01-28", status: "viewed" },
              { serial: "#2025-001488", recipient: "David Brown", issueDate: "2025-01-27", status: "pending" },
            ].map((cert, i) => (
              <div key={i} className="p-3 bg-white/5 rounded border border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{cert.serial} - {cert.recipient}</p>
                    <p className="text-xs text-gray-500">{cert.issueDate}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded font-medium ${
                    cert.status === "delivered" ? "bg-success/10 text-success" :
                    cert.status === "viewed" ? "bg-info/10 text-info" :
                    "bg-warning/10 text-warning"
                  }`}>
                    {cert.status === "delivered" ? "✓ Delivered" : cert.status === "viewed" ? "👁️ Viewed" : "⏳ Pending"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Distribution Statistics */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-sm font-bold uppercase">Distribution Analytics</CardTitle>
          <CardDescription>Certificate issuance metrics</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-success/5 rounded-lg border border-success/10">
            <p className="text-xs text-gray-400">Delivered</p>
            <p className="text-2xl font-bold text-success mt-2">156</p>
          </div>
          <div className="p-4 bg-info/5 rounded-lg border border-info/10">
            <p className="text-xs text-gray-400">Viewed</p>
            <p className="text-2xl font-bold text-info mt-2">142</p>
          </div>
          <div className="p-4 bg-warning/5 rounded-lg border border-warning/10">
            <p className="text-xs text-gray-400">Pending</p>
            <p className="text-2xl font-bold text-warning mt-2">8</p>
          </div>
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/10">
            <p className="text-xs text-gray-400">Engagement</p>
            <p className="text-2xl font-bold text-primary mt-2">91%</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

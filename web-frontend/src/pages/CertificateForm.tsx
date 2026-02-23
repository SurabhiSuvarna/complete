import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Award, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiService } from "@/lib/api";

export default function CertificateForm() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    category: "",
    title: "",
    description: "",
    recipientType: "",
    recipientId: "",
    certificateDetails: [{ label: "", value: "" }],
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDetailChange = (index: number, field: "label" | "value", value: string) => {
    const newDetails = [...formData.certificateDetails];
    newDetails[index] = { ...newDetails[index], [field]: value };
    setFormData((prev) => ({
      ...prev,
      certificateDetails: newDetails,
    }));
  };

  const addDetail = () => {
    setFormData((prev) => ({
      ...prev,
      certificateDetails: [...prev.certificateDetails, { label: "", value: "" }],
    }));
  };

  const removeDetail = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      certificateDetails: prev.certificateDetails.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.category ||
      !formData.title ||
      !formData.description ||
      !formData.recipientType ||
      !formData.recipientId
    ) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsLoading(true);
    try {
      // --- Generate AES-256-GCM key and wrapped_key ---
      const key = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );
      const rawKey = await window.crypto.subtle.exportKey("raw", key);
      const rawKeyHex = Array.from(new Uint8Array(rawKey))
        .map(b => b.toString(16).padStart(2, '0')).join('');
      // Use a pseudo vaultId for now (8 chars from random values)
      const vaultId = Array.from(window.crypto.getRandomValues(new Uint8Array(4))).map(b => b.toString(16).padStart(2, '0')).join('');
      const timestamp = Date.now();
      const wrappedKey = btoa(JSON.stringify({
        algo: "aes-256-gcm-wrapped",
        owner: "certificate-issuer",
        ciphertext: `sig_locked_${rawKeyHex}`,
        vaultId,
        ts: timestamp
      }));
      console.log('[CertificateForm] Generated wrappedKey:', { length: wrappedKey.length, sample: wrappedKey.substring(0, 50) });

      // Create certificate data with user info and current date
      const certificateData = {
        content: formData.description,
        title: formData.title,
        category: formData.category,
        description: formData.description,
        recipientType: formData.recipientType,
        recipientId: formData.recipientId,
        certificateDetails: formData.certificateDetails,
        wrapped_key: wrappedKey,
      };

      // Call backend API
      const response = await apiService.createCertificate(certificateData);

      console.log("Certificate creation response:", response);
      toast.success("Certificate created successfully!");

      // Reset form
      setFormData({
        category: "",
        title: "",
        description: "",
        recipientType: "",
        recipientId: "",
        certificateDetails: [{ label: "", value: "" }],
      });

      // Navigate back to dashboard
      setTimeout(() => navigate("/dashboard"), 1500);
    } catch (error) {
      console.error("Certificate creation error:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create certificate"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      {/* Header with Back Button */}
      <div className="max-w-4xl mx-auto mb-8">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        {/* Title Section */}
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg">
            <Award className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Create Certificate</h1>
            <p className="text-gray-400 mt-1">Issue a new verifiable certificate with complete details</p>
          </div>
        </div>
      </div>

      {/* Main Form Container */}
      <div className="max-w-4xl mx-auto">
        <Card className="border-white/10 bg-white/5 backdrop-blur-xl">
          <CardHeader className="border-b border-white/10">
            <CardTitle className="text-white">Certificate Details</CardTitle>
            <CardDescription>Fill in all the information below to create a new certificate</CardDescription>
          </CardHeader>

          <CardContent className="pt-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Section 1: Basic Information */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-cyan-400/20 flex items-center justify-center text-cyan-400 text-sm font-bold">
                    1
                  </span>
                  Certificate Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Certificate Category */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 font-medium">
                      Certificate Category <span className="text-red-400">*</span>
                    </Label>
                    <select
                      value={formData.category}
                      onChange={(e) => handleInputChange("category", e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition"
                    >
                      <option value="" className="text-gray-400 bg-slate-900">Select a category</option>
                      <option value="Course Completion" className="text-white bg-slate-900">Course Completion</option>
                      <option value="Achievement" className="text-white bg-slate-900">Achievement</option>
                      <option value="Certification" className="text-white bg-slate-900">Certification</option>
                      <option value="Participation" className="text-white bg-slate-900">Participation</option>
                      <option value="Award" className="text-white bg-slate-900">Award</option>
                    </select>
                  </div>

                  {/* Certificate Title */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 font-medium">
                      Certificate Title <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      type="text"
                      placeholder="e.g., Certificate of Completion"
                      value={formData.title}
                      onChange={(e) => handleInputChange("title", e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder-gray-500 focus:ring-cyan-400"
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2 mt-6">
                  <Label className="text-gray-300 font-medium">
                    Certificate Description <span className="text-red-400">*</span>
                  </Label>
                  <textarea
                    placeholder="e.g., Awarded for successful completion of the Data Analytics course"
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition resize-none h-24"
                  />
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-white/10"></div>

              {/* Section 2: Recipient Information */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-purple-400/20 flex items-center justify-center text-purple-400 text-sm font-bold">
                    2
                  </span>
                  Recipient Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Recipient Type */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 font-medium">
                      Recipient Type <span className="text-red-400">*</span>
                    </Label>
                    <select
                      value={formData.recipientType}
                      onChange={(e) => handleInputChange("recipientType", e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition"
                    >
                      <option value="" className="text-gray-400 bg-slate-900">Select recipient type</option>
                      <option value="Student" className="text-white bg-slate-900">Student</option>
                      <option value="Employee" className="text-white bg-slate-900">Employee</option>
                      <option value="Participant" className="text-white bg-slate-900">Participant</option>
                      <option value="Member" className="text-white bg-slate-900">Member</option>
                      <option value="Individual" className="text-white bg-slate-900">Individual</option>
                    </select>
                  </div>

                  {/* Recipient ID/Name */}
                  <div className="space-y-2">
                    <Label className="text-gray-300 font-medium">
                      Recipient ID/Name <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      type="text"
                      placeholder="e.g., PES2021DA045 or John Doe"
                      value={formData.recipientId}
                      onChange={(e) => handleInputChange("recipientId", e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder-gray-500 focus:ring-cyan-400"
                    />
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-white/10"></div>

              {/* Section 3: Certificate Details */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-blue-400/20 flex items-center justify-center text-blue-400 text-sm font-bold">
                      3
                    </span>
                    Certificate Details
                  </h3>
                  <Button
                    type="button"
                    onClick={addDetail}
                    size="sm"
                    className="bg-cyan-500 hover:bg-cyan-600 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Detail
                  </Button>
                </div>

                <div className="space-y-4">
                  {formData.certificateDetails.map((detail, index) => (
                    <div key={index} className="p-4 bg-white/5 border border-white/10 rounded-lg flex gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label className="text-gray-400 text-xs font-medium">Detail Label</Label>
                          <Input
                            type="text"
                            placeholder="e.g., Course Name"
                            value={detail.label}
                            onChange={(e) => handleDetailChange(index, "label", e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder-gray-600 text-sm focus:ring-cyan-400"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-400 text-xs font-medium">Detail Value</Label>
                          <Input
                            type="text"
                            placeholder="e.g., Data Analytics"
                            value={detail.value}
                            onChange={(e) => handleDetailChange(index, "value", e.target.value)}
                            className="bg-white/5 border-white/20 text-white placeholder-gray-600 text-sm focus:ring-cyan-400"
                          />
                        </div>
                      </div>
                      {formData.certificateDetails.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDetail(index)}
                          className="mt-6 p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-4 p-4 bg-blue-400/10 border border-blue-400/20 rounded-lg">
                  <p className="text-blue-300 text-sm">
                    💡 <strong>Example:</strong> Add details like "Course Name: Data Analytics", "Grade: A", "Duration: 2021-2025"
                  </p>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex gap-4 pt-6 border-t border-white/10">
                <Button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  variant="outline"
                  disabled={isLoading}
                  className="flex-1 border-white/20 text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-500 hover:to-blue-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Award className="w-4 h-4 mr-2" />
                  {isLoading ? "Creating..." : "Create Certificate"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-8 border-white/10 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 backdrop-blur-xl">
          <CardContent className="pt-6">
            <div className="space-y-3 text-sm text-gray-300">
              <p>
                <strong className="text-cyan-400">📋 What is this form?</strong> This form allows you to create a new verifiable certificate with all necessary information.
              </p>
              <p>
                <strong className="text-purple-400">✅ All fields marked with * are required.</strong> Fill them carefully to ensure certificate validity.
              </p>
              <p>
                <strong className="text-blue-400">📝 Certificate Details</strong> can be customized with any information relevant to the certificate (grades, duration, achievements, etc.).
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

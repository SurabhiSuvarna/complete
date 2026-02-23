import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";
import { toast } from "sonner";
import { apiService } from "@/lib/api";
import { useWalletClient } from 'wagmi';

interface AuthModalProps {
  isOpen: boolean;
  walletAddress: string;
  onClose: () => void;
  onAuthComplete: (user: any, token: string) => void;
}

export function AuthModal({ isOpen, walletAddress, onClose, onAuthComplete }: AuthModalProps) {
  const [step, setStep] = useState<"nonce" | "sign" | "profile">("nonce");
  const [nonce, setNonce] = useState("");
  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({ full_name: "", email: "", phone: "" });
  const { data: walletClient } = useWalletClient();

  // Disable request nonce until full_name and email are provided
  const canRequestNonce = Boolean(profileData.full_name && profileData.email);

  if (!isOpen) return null;

  const requestNonce = async () => {
    if (!canRequestNonce) {
      toast.error('Please provide your full name and email before continuing.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.walletAuth(walletAddress, undefined, {
        full_name: profileData.full_name,
        email: profileData.email,
        phone_number: profileData.phone || undefined
      });
      if (response.nonce) {
        setNonce(response.nonce);
        setStep("sign");
        toast.success("Nonce received. Please sign in your wallet.");
      }
    } catch (err: any) {
      console.error('Nonce request error:', err);
      toast.error(err.message || "Failed to request nonce");
    } finally {
      setLoading(false);
    }
  }; 

  const verifySignature = async (signature: string) => {
    setLoading(true);
    try {
      const response = await apiService.walletAuth(walletAddress, signature);
      if (response.token && response.user) {
        // Check if profile is complete
        if (!response.user.email && !response.user.phone_number) {
          setStep("profile");
        } else {
          onAuthComplete(response.user, response.token);
          onClose();
        }
      }
    } catch (err: any) {
      console.error('Signature verification error:', err);
      toast.error(err.message || "Failed to verify signature");
      setStep("nonce"); // Reset to request nonce again
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    setLoading(true);
    try {
      if (!walletClient) {
        throw new Error("Wallet not connected. Please connect your wallet first.");
      }

      // Sign the message using the wallet client
      const signature = await walletClient.signMessage({
        account: walletClient.account,
        message: nonce,
      });

      await verifySignature(signature);
    } catch (err: any) {
      console.error('Sign handler error:', err);
      toast.error(err.message || "Failed to sign message");
      setLoading(false);
    }
  };

  const handleProfileSubmit = async () => {
    if (!profileData.email && !profileData.phone) {
      toast.error("Please provide either email or phone number");
      return;
    }

    setLoading(true);
    try {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        throw new Error("Not authenticated");
      }

      const response = await fetch('http://localhost:4000/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          email: profileData.email || undefined,
          phone_number: profileData.phone || undefined
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update profile');
      }

      const result = await response.json();
      localStorage.setItem('user', JSON.stringify(result.user));
      
      toast.success("Profile completed successfully!");
      const token = localStorage.getItem('authToken');
      if (token) {
        onAuthComplete(result.user, token);
      }
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4 bg-black/80 border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">
              {step === "nonce" && "Connect Wallet"}
              {step === "sign" && "Sign Message"}
              {step === "profile" && "Complete Profile"}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {step === "nonce" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-300">
                Provide your name and email, then click to generate a nonce for wallet authentication
              </p>
              <div>
                <label className="block text-sm text-gray-300 mb-2">Full Name</label>
                <Input
                  type="text"
                  placeholder="Your full name"
                  value={profileData.full_name}
                  onChange={(e) => setProfileData(prev => ({ ...prev, full_name: e.target.value }))}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-2">Email Address</label>
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={profileData.email}
                  onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                />
              </div>
              <Button
                onClick={requestNonce}
                className="w-full"
                disabled={loading || !canRequestNonce}
              >
                {loading ? "Requesting..." : "Request Nonce"}
              </Button>
            </div>
          )}

          {step === "sign" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-300">
                Sign this message in your wallet to authenticate:
              </p>
              <div className="bg-white/5 border border-white/10 rounded p-3 max-h-24 overflow-auto">
                <p className="text-xs text-gray-400 font-mono break-all">{nonce}</p>
              </div>
              <Button
                onClick={handleSign}
                className="w-full"
                disabled={loading}
              >
                {loading ? "Processing..." : "Sign & Verify"}
              </Button>
            </div>
          )}

          {step === "profile" && (
            <div className="space-y-4">
              <p className="text-sm text-gray-300">
                Please provide your contact information
              </p>
              <div>
                <label className="block text-sm text-gray-300 mb-2">Email Address</label>
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={profileData.email}
                  onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-2">Phone Number</label>
                <Input
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={profileData.phone}
                  onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                />
              </div>
              <Button
                onClick={handleProfileSubmit}
                className="w-full"
                disabled={loading || (!profileData.email && !profileData.phone)}
              >
                {loading ? "Saving..." : "Complete Profile"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { useState, useEffect } from "react";
import { X, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { apiService } from "@/lib/api";

interface ProfileCompletionWidgetProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileCompletionWidget({ visible, onClose }: ProfileCompletionWidgetProps) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  // Check if profile is already complete
  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      const userData = JSON.parse(user);
      if (userData.email && userData.phone_number) {
        onClose();
      }
    }
  }, [onClose]);

  const handleSubmit = async () => {
    if (!email && !phone) {
      toast.error("Please enter email or phone number");
      return;
    }

    setLoading(true);
    try {
      const authToken = localStorage.getItem('auth_token') || localStorage.getItem('authToken');
      console.log('[ProfileCompletionWidget] Auth token present:', !!authToken);
      if (!authToken) {
        toast.error("Not authenticated");
        console.error('[ProfileCompletionWidget] No auth token found');
        return;
      }

      console.log('[ProfileCompletionWidget] Submitting profile:', { email, phone_number: phone });
      const result = await apiService.updateProfile({
        email: email || undefined,
        phone_number: phone || undefined
      });

      localStorage.setItem('user', JSON.stringify(result.user));
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err: any) {
      console.error('[ProfileCompletionWidget] Error:', err);
      toast.error(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed top-20 right-4 z-40 w-96 bg-black/90 border border-white/20 rounded-lg shadow-xl backdrop-blur-xl">
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Complete Your Profile</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-gray-300">
          Add your contact information to complete setup
        </p>

        <div className="space-y-3">
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>

          <div className="relative">
            <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <Input
              type="tel"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={loading || (!email && !phone)}
          className="w-full"
        >
          {loading ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </div>
  );
}

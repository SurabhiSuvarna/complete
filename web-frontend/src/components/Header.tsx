import { Shield } from "lucide-react";
import React from "react";
import { useState, useEffect } from "react";
import { WalletConnect } from "@/components/WalletConnect";
import { CertificateIssuance } from "@/components/CertificateIssuance";
import { AuthModal } from "@/components/AuthModal";
import { useAccount } from 'wagmi';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AIProfilePanel } from "@/components/AIProfilePanel";
import { Sparkles } from "lucide-react";

interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [previousAddress, setPreviousAddress] = useState<string | null>(null);
  const { address } = useAccount();
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    // Show auth modal when wallet connects for the first time
    if (address && address !== previousAddress) {
      const authToken = localStorage.getItem('authToken');
      if (!authToken) {
        setShowAuthModal(true);
      }
      setPreviousAddress(address);
    }
  }, [address, previousAddress]);

  // Navigation removed per request.

  return (
    <>
      {address && showAuthModal && (
        <AuthModal
          isOpen={showAuthModal}
          walletAddress={address}
          onClose={() => setShowAuthModal(false)}
          onAuthComplete={() => {
            setShowAuthModal(false);
          }}
        />
      )}

      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-40 glass border-b border-border/50",
          className
        )}
      >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-primary">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-gradient">Certisure</span>
          </div>

          {/* Navigation removed */}

          {/* Wallet Connect */}
          <div className="flex items-center gap-2">
            <WalletConnect />
            {/* Certificate Issuance action */}
            <CertificateIssuance />
            <Button
              variant="outline"
              size="sm"
              className="ml-2 hidden md:inline-flex"
              onClick={() => setAiOpen(true)}
              aria-label="Open AI Profile"
            >
              <Sparkles className="w-4 h-4" />
              AI Profile
            </Button>
          </div>
        </div>
      </div>
      <AIProfilePanel open={aiOpen} onOpenChange={setAiOpen} />
    </header>
    </>
  );
}

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { WagmiProvider } from "wagmi";
import { RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import { config } from "./lib/wagmi";
import { AuthProvider } from "./contexts/AuthContext";
import SeeCertificates from "@/components/SeeCertificates";
import PublicCertificate from "@/components/PublicCertificate";


// Pages
import Login from "./pages/Login";
import Index from "./pages/Index";
import { Dashboard } from "./components/Dashboard";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import CertificateCreate from "./pages/CertificateCreate";
import CertificatePreview from "./pages/CertificatePreview";
import CertificateUpload from "./pages/CertificateUpload";
import NotFound from "./pages/NotFound";

// Styles
import "@rainbow-me/rainbowkit/styles.css";

const queryClient = new QueryClient();

const App = () => {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={darkTheme()} modalSize="wide">
          <AuthProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />

              <BrowserRouter>
                <Routes>

                  {/* LOGIN = ROOT (VERY STABLE) */}
                  <Route path="/" element={<Login />} />

                  {/* HOME */}
                  <Route path="/home" element={<Index />} />

                  {/* DASHBOARD */}
                  <Route path="/dashboard" element={<Dashboard />} />

                  {/* CERTIFICATES */}
                  <Route path="/certificates/new" element={<CertificateCreate />} />
                  <Route path="/certificates/preview" element={<CertificatePreview />} />
                  <Route path="/certificates/upload" element={<CertificateUpload />} />
                  <Route path="/certificate-form" element={<CertificateCreate />} />
                  <Route path="/seecertificates" element={<SeeCertificates />} />
                  <Route path="/view/:shareToken" element={<PublicCertificate />} />


                  {/* LEGAL */}
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/privacy" element={<Privacy />} />

                  {/* OPTIONAL 404 */}
                  <Route path="/not-found" element={<NotFound />} />

                  {/* CATCH ALL */}
                  <Route path="*" element={<Navigate to="/" replace />} />

                </Routes>
              </BrowserRouter>

            </TooltipProvider>
          </AuthProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
};

export default App;

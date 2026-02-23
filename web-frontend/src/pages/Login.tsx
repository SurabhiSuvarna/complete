import { useConnect, useAccount, useSignMessage } from 'wagmi';
import { useNavigate } from "react-router-dom"; 
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldCheck, Wallet, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const navigate = useNavigate();
  const { isConnected, address } = useAccount();
  const [isVerifying, setIsVerifying] = useState(false);
  const [awaitingAuth, setAwaitingAuth] = useState(false);

  // Profile fields to collect before wallet connect
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  const { connect, connectors } = useConnect({
    mutation: {
      onSuccess: () => {
        toast.success("Wallet Connected!");
      },
      onError: (error) => {
        setIsVerifying(false);
        setAwaitingAuth(false);
        toast.error(`Connection Failed: ${error.message}`);
      }
    }
  });

  const { signMessageAsync } = useSignMessage();

  // When wallet is connected and we initiated the auth flow, perform nonce/sign/verify
  useEffect(() => {
    if (!isConnected || !awaitingAuth) return;

    const runAuth = async () => {
      try {
        // Step 1: Request a nonce with profile data
        const response = await (await import('@/lib/api')).apiService.walletAuth(address, undefined, {
          full_name: fullName,
          email: email,
        });

        if (!response.nonce) {
          throw new Error('No nonce received from server');
        }

        // Step 2: Sign the nonce with MetaMask
        if (!signMessageAsync) {
          throw new Error('Sign message function not available');
        }

        const signature = await signMessageAsync({ message: response.nonce });

        // Step 3: Verify signature and get JWT token
        const verify = await (await import('@/lib/api')).apiService.walletAuth(address, signature, { 
          full_name: fullName, 
          email: email 
        });

        if (verify.token) {
          localStorage.setItem('authToken', verify.token);
          localStorage.setItem('user', JSON.stringify(verify.user));
          setIsVerifying(false);
          setAwaitingAuth(false);
          navigate('/home');
        } else {
          throw new Error('Verification failed');
        }
      } catch (err: any) {
        setIsVerifying(false);
        setAwaitingAuth(false);
        console.error('Auth flow error:', err);
        toast.error(err.message || 'Authentication failed');
      }
    };

    runAuth();
  }, [isConnected, awaitingAuth, address, fullName, email, navigate, signMessageAsync]);

  const handleWeb3AuthLogin = () => {
    // Validate required fields
    if (!fullName || !email) {
      toast.error('Please provide your name and email');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error('Please provide a valid email address');
      return;
    }

    setIsVerifying(true);
    setAwaitingAuth(true);

    // Initiate wallet connection (MetaMask or other injected wallet)
    const availableConnector = connectors.find((c) => c.id !== "web3auth" && c.id !== "walletConnect");
    
    if (availableConnector) {
      connect({ connector: availableConnector });
    } else {
      // Fallback to first available connector
      connect({ connector: connectors[0] });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-mesh p-4">
      <Card className="w-full max-w-md bg-glass/60 backdrop-blur-xl border-primary/20 shadow-2xl overflow-hidden">
        <CardHeader className="text-center pt-8">
          <div className="mx-auto p-3 rounded-full bg-primary/10 text-primary w-fit mb-4">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <CardTitle className="text-2xl font-bold text-white">Certisure</CardTitle>
          <CardDescription className="text-gray-400">Web3 Wallet Authentication</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 pb-10">
          {/* Profile capture: Full name + Email */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                disabled={isVerifying}
                className="w-full px-4 py-2.5 rounded-lg bg-black/30 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 transition-colors disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                disabled={isVerifying}
                className="w-full px-4 py-2.5 rounded-lg bg-black/30 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 transition-colors disabled:opacity-50"
              />
            </div>
          </div>

          {/* Sign in with Wallet Button */}
          <Button 
            onClick={handleWeb3AuthLogin} 
            disabled={isVerifying || !fullName || !email}
            size="lg"
            className="w-full gap-2 py-6 text-base font-semibold shadow-lg hover:shadow-primary/20 transition-all active:scale-95"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Wallet className="w-5 h-5" />
                Sign in with Wallet
              </>
            )}
          </Button>

          <p className="text-xs text-gray-500 text-center">
            {isVerifying ? 'Awaiting wallet confirmation...' : 'Connect your MetaMask or preferred Web3 wallet'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
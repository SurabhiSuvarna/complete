import { useState, useRef, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { useNavigate, useLocation } from 'react-router-dom';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { apiService } from '@/lib/api';


// ⭐ FIXED SIGNATURE PAD
function SignaturePad({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (d: string | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    if (!canvas) return;

    // ⭐ HIGH DPI = sharper PDF signatures
    const ratio = Math.max(window.devicePixelRatio || 1, 2);

    const w = canvas.clientWidth;
    const h = 120; // ⭐ increased height

    canvas.width = w * ratio;
    canvas.height = h * ratio;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(ratio, ratio);

    ctx.lineWidth = 3; // ⭐ thicker stroke
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';

    // redraw if value exists
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
      };
      img.src = value;
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  }, [value]);

  const getPos = (e: any) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    let clientX = 0,
      clientY = 0;

    if (e.touches?.[0]) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const start = (e: any) => {
    drawing.current = true;
    lastPoint.current = getPos(e);
  };

  const move = (e: any) => {
    if (!drawing.current) return;

    const pos = getPos(e);
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;

    ctx.beginPath();

    if (lastPoint.current) {
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    }

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    lastPoint.current = pos;
  };

  // ⭐ CRITICAL FIX — NO CROPPING
  const end = () => {
    drawing.current = false;
    lastPoint.current = null;

    const canvas = canvasRef.current!;

    // ALWAYS export fixed-size image
    const dataUrl = canvas.toDataURL('image/png');

    onChange(dataUrl);
  };

  const clear = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onChange(null);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        className="w-full rounded bg-white"
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.((e as any).pointerId);
          start(e.nativeEvent);
        }}
        onPointerMove={(e) => move(e.nativeEvent)}
        onPointerUp={end}
        onPointerCancel={end}
        onTouchStart={(e) => start(e.nativeEvent)}
        onTouchMove={(e) => move(e.nativeEvent)}
        onTouchEnd={end}
      />

      <div className="flex gap-2 mt-2">
        <Button variant="ghost" size="sm" onClick={clear}>
          Clear
        </Button>
      </div>
    </div>
  );
}

export default function CertificateCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { address } = useAccount();

  const [title, setTitle] = useState('');
  const [recipient, setRecipient] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [issuerName, setIssuerName] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] =
    useState<string | null>(null);
  const [claimType, setClaimType] = useState('');
  const [claimId, setClaimId] = useState('');
  const [outputFormat, setOutputFormat] =
    useState<'PNG' | 'JPG' | 'PDF' | 'WebP'>('PDF');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s: any = location.state;

    if (!s) return;

    if (s.title) setTitle(s.title);
    if (s.recipient) setRecipient(s.recipient);
    if (s.description) setDescription(s.description);
    if (s.date) setDate(s.date);
    if (s.issuerName) setIssuerName(s.issuerName);
    if (s.signature) setSignatureDataUrl(s.signature);
    if (s.outputFormat) setOutputFormat(s.outputFormat);
    if (s.claimType) setClaimType(s.claimType);
    if (s.claimId) setClaimId(s.claimId);
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title || !recipient) {
      alert('Please fill Title and Recipient');
      return;
    }

    setBusy(true);
    try {
      // IMPORTANT: Keep your existing system order:
      // 1) Generate content/commitment hash + store on-chain (backend waits for tx/block)
      // 2) Only then navigate to preview/download/IPFS
      const certificateData = {
  content: description || '',
  title,
  category: claimType || 'Certificate',
  description: description || '',
  recipientType: 'Individual',
  recipientId: recipient,

  metadata: {
    title,
    category: claimType || '',
    recipient,
    issuerName,
    description,
    issueDate: date,
    wallet_address: address || '',
  },
};


      // recompute the same commitment hash used by backend call for linking IPFS later
      const { ethers } = await import('ethers');
      const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const commitmentHash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["address", "string", "string", "string", "string", "string", "string", "string"],
          [
            "0x0000000000000000000000000000000000000000", // placeholder address
            certificateData.content,
            certificateData.title,
            certificateData.category,
            certificateData.description,
            certificateData.recipientType,
            certificateData.recipientId,
            currentDate,
          ]
        )
      );

      const chain = await apiService.createCertificate(certificateData);

      if (!chain?.certificateId || !chain?.txHash) {
        throw new Error('On-chain issuance returned unexpected response');
      }

      toast.success(`On-chain issued (Certificate ID: ${chain.certificateId})`);

      navigate('/certificates/preview', {
  state: {
    metadata: certificateData.metadata,
    title,
    recipient,
    description,
    date,
    issuerName,
          signature: signatureDataUrl,
          claimType,
          claimId,
          outputFormat,
          // pass chain info forward so preview can display it
          chainResult: chain,
          commitmentHash,
        },
      });
    } catch (err: any) {
      console.error('On-chain issuance failed', err);
      toast.error(err?.message || 'On-chain issuance failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-20 bg-gradient-mesh min-h-screen">
      <div className="container mx-auto px-4 relative">
        <div className="max-w-2xl mx-auto bg-white/5 p-8 rounded shadow">
          <h2 className="text-2xl font-bold mb-4">
            Create Certificate
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <Label>Select date and time</Label>
              <Input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <Label>Recipient</Label>
              <Input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>

            <div>
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <Label>Issuer name</Label>
              <Input
                value={issuerName}
                onChange={(e) => setIssuerName(e.target.value)}
              />
            </div>

            <div>
              <Label>Issuer signature</Label>
              <div className="mt-2 border border-white/10 rounded bg-white/5 p-2">
                <SignaturePad
                  value={signatureDataUrl}
                  onChange={setSignatureDataUrl}
                />
                <div className="mt-2 text-xs text-gray-400">
                  Draw your signature above
                </div>
              </div>
            </div>

            <div>
              <Label>Output format</Label>
              <select
                className="w-full mt-2 px-3 py-2 bg-white text-black border border-white/10 rounded text-sm"
                value={outputFormat}
                onChange={(e) =>
                  setOutputFormat(e.target.value as any)
                }
              >
                <option value="PNG">PNG</option>
                <option value="JPG">JPG</option>
                <option value="PDF">PDF</option>
                <option value="WebP">WebP</option>
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/dashboard')}
              >
                Cancel
              </Button>

              <Button type="submit">
                {busy ? 'Generating on-chain...' : 'Preview & Generate'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

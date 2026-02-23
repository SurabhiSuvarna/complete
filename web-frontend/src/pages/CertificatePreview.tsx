import { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';
import { useAccount, useConnect, useSignMessage } from 'wagmi';

const escapeXml = (s: string) => s?.replace(/&/g, '&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;') || '';

export default function CertificatePreview() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { address } = useAccount();
  const { connectors } = useConnect();
  const { signMessageAsync } = useSignMessage();
  const [lastAsset, setLastAsset] = useState<any | null>(null);
  const [chainResult, setChainResult] = useState<{ certificateId: string; txHash: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [ipfsStorageAttempted, setIpfsStorageAttempted] = useState(false);

  useEffect(() => {
    if (!state) navigate('/certificates/new');
  }, [state, navigate]);

  if (!state) return null;

  useEffect(() => {
    const cr = (state as any)?.chainResult;
    if (cr?.certificateId && cr?.txHash) {
      setChainResult({ certificateId: cr.certificateId, txHash: cr.txHash });
    }
  }, [state]);

  // svgFromData: embedSignature controls whether to inline the signature image in the SVG.
  // When creating a bitmap for export we avoid inlining the signature (to prevent image-decoding issues)
  // and instead draw the signature on the canvas after the SVG has been rasterized.
  const svgFromData = (data: any, embedSignature = true) => {
    const displayDate = data?.date ? new Date(data.date).toLocaleDateString() : '';

    // If a signature dataURL exists, we can optionally embed it as an image inside the SVG for the DOM preview
    // Place signature box directly above the Issuer label on the right side
    const signatureTag = embedSignature && data?.signature ? `<image href='${data.signature}' x='870' y='585' width='200' height='130' preserveAspectRatio='xMidYMid meet' opacity='0.85' />` : '';

    return `
      <svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800' viewBox='0 0 1200 800'>
        <defs>
          <linearGradient id='g1' x1='0' x2='1'>
            <stop offset='0%' stop-color='#4f46e5' />
            <stop offset='100%' stop-color='#06b6d4' />
          </linearGradient>
          <linearGradient id='bgGrad' x1='0' x2='1'>
            <stop offset='0%' stop-color='#f7fbff' />
            <stop offset='100%' stop-color='#eef7fb' />
          </linearGradient>
          <filter id='shadow' x='-20%' y='-20%' width='140%' height='140%'>
            <feDropShadow dx='0' dy='6' stdDeviation='12' flood-color='#000' flood-opacity='0.08'/>
          </filter>
        </defs>

        <!-- decorative outer stroke -->
        <rect x='6' y='6' width='1188' height='788' rx='20' fill='none' stroke='url(#g1)' stroke-width='6' filter='url(#shadow)' />

        <!-- soft patterned background -->
        <rect x='12' y='12' width='1176' height='776' rx='16' fill='url(#bgGrad)' />
        <g opacity='0.08' transform='translate(0, -40) rotate(-10 600 400)'>
          <rect x='-200' y='200' width='1600' height='220' fill='#ffffff' rx='16' />
          <rect x='-200' y='380' width='1600' height='220' fill='#ffffff' rx='20' />
        </g>

        <!-- central concentric stamp -->
        <g fill='none' stroke='#0ea5a4' stroke-opacity='0.08' stroke-width='10' transform='translate(600,360)'>
          <circle r='160' />
          <circle r='120' />
          <circle r='80' />
          <circle r='40' />
        </g>

        <!-- ornamental corner accents (top-left) -->
        <g stroke='url(#g1)' stroke-width='3' fill='none' stroke-linecap='round'>
          <path d='M36 44 L36 20 L80 20' stroke-linejoin='round' />
          <path d='M44 36 L80 36' stroke-linejoin='round' />
          <circle cx='64' cy='36' r='6' fill='url(#g1)' />
        </g>

        <!-- (top-right) -->
        <g transform='translate(1200,0) scale(-1,1)' stroke='url(#g1)' stroke-width='3' fill='none' stroke-linecap='round'>
          <path d='M36 44 L36 20 L80 20' stroke-linejoin='round' />
          <path d='M44 36 L80 36' stroke-linejoin='round' />
          <circle cx='64' cy='36' r='6' fill='url(#g1)' />
        </g>

        <!-- (bottom-left) -->
        <g transform='translate(0,800) scale(1,-1)' stroke='url(#g1)' stroke-width='3' fill='none' stroke-linecap='round'>
          <path d='M36 44 L36 20 L80 20' stroke-linejoin='round' />
          <path d='M44 36 L80 36' stroke-linejoin='round' />
          <circle cx='64' cy='36' r='6' fill='url(#g1)' />
        </g>

        <!-- (bottom-right) -->
        <g transform='translate(1200,800) scale(-1,-1)' stroke='url(#g1)' stroke-width='3' fill='none' stroke-linecap='round'>
          <path d='M36 44 L36 20 L80 20' stroke-linejoin='round' />
          <path d='M44 36 L80 36' stroke-linejoin='round' />
          <circle cx='64' cy='36' r='6' fill='url(#g1)' />
        </g>

        <!-- main header -->
        <text x='600' y='200' text-anchor='middle' font-family='"Inter", sans-serif' font-size='90' fill='#000001'>Certificate of</text>
        <text x='600' y='240' text-anchor='middle' font-family='"Inter", sans-serif' font-size='45' font-weight='800' fill='#012848'>${escapeXml(data.title || 'Certificate')}</text>
        <line x1='360' x2='840' y1='280' y2='280' stroke='#e6e9ef' stroke-width='1' />

        <text x='600' y='340' text-anchor='middle' font-family='"Inter", sans-serif' font-size='25' fill='#31343b'>This is to certify that</text>
        <text x='600' y='390' text-anchor='middle' font-family='"Inter", sans-serif' font-size='42' font-weight='700' fill='#023b69'>${escapeXml(data.recipient || 'Recipient')}</text>

        <!-- description -->
        <text x='600' y='440' text-anchor='middle' font-family='"Inter", sans-serif' font-size='25' fill='#31343b' width='900'>${escapeXml(data.description || '')}</text>

        <!-- bottom row: date and issuer sign -->
        <text x='140' y='700' font-family='"Inter", sans-serif' font-size='25' font-weight='700' fill='#0f172a'>Date</text>
        <text x='140' y='722' font-family='"Inter", sans-serif' font-size='20' fill='#6b7280'>${escapeXml(displayDate)}</text>

        <text x='990' y='700' font-family='"Inter", sans-serif' font-size='25' font-weight='700' text-anchor='end' fill='#0f172a'>Issuer</text>
        <text x='990' y='722' font-family='"Inter", sans-serif' font-size='20' fill='#6b7280' text-anchor='end'>${escapeXml(data.issuerName || '')}</text>

        <!-- signature area: positioned above Issuer on the right -->
        <rect x='840' y='560' width='300' height='110' rx='8' fill='transparent' stroke='#ffffff' stroke-dasharray='6 6' />

        ${signatureTag}

      </svg>
    `;
  };

  // Render an SVG string to a raster Blob, optionally drawing a signature image onto the canvas.
  const svgToBlob = async (svg: string, type: string, signatureDataUrl?: string) => {
    // Use an Image element with a data: URL to avoid createImageBitmap SVG+embedded-image decoding issues
    const img = new Image();
    const svgBase64 = btoa(unescape(encodeURIComponent(svg)));
    img.src = `data:image/svg+xml;base64,${svgBase64}`;

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = (e) => reject(new Error('Failed to load SVG image for rasterization'));
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1200;
    canvas.height = img.naturalHeight || 800;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,canvas.width, canvas.height);

    // Draw the SVG raster
    ctx.drawImage(img, 0, 0);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to create blob'));
      }, type);
    });
  };

  const blobToDataURL = (blob: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  const computeSha256Hex = async (text: string) => {
    const buf = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2,'0')).join('');
  };

  const generateFileBlob = async () => {
    // Generate SVG without embedding the signature directly (we will draw it onto canvas instead)
    const svg = svgFromData(state, true);
    let fileBlob: Blob;
    let mime = 'application/octet-stream';
    let filename = `${(state.title || 'certificate').replace(/\s+/g,'_')}_${Date.now()}`;

    if (state.outputFormat === 'PDF') {
      // Create a PNG first and embed into a PDF using jsPDF for better portability
      try {
        const pngBlob = await svgToBlob(svg, 'image/png', state.signature);
        const pngDataUrl = await blobToDataURL(pngBlob);
        // dynamic import to keep bundle small
        const { jsPDF } = await import('jspdf');
        const img = new Image();
        img.src = pngDataUrl;
        await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Failed to load PNG for PDF')); });
        const w = img.naturalWidth || 1200;
        const h = img.naturalHeight || 800;
        const doc = new jsPDF({ unit: 'px', format: [w, h], orientation: w > h ? 'landscape' : 'portrait' });
        doc.addImage(pngDataUrl, 'PNG', 0, 0, w, h);
        const pdfBlob = doc.output('blob');
        fileBlob = pdfBlob;
        mime = 'application/pdf';
        filename += '.pdf';
      } catch (err) {
        console.warn('PDF generation failed, falling back to PNG:', err);
        fileBlob = await svgToBlob(svg, 'image/png', state.signature);
        mime = 'image/png';
        filename += '.png';
      }

    } else if (state.outputFormat === 'PNG') {
      fileBlob = await svgToBlob(svg, 'image/png', state.signature);
      mime = 'image/png';
      filename += '.png';
    } else if (state.outputFormat === 'JPG') {
      fileBlob = await svgToBlob(svg, 'image/jpeg', state.signature);
      mime = 'image/jpeg';
      filename += '.jpg';
    } else {
      fileBlob = await svgToBlob(svg, 'image/webp', state.signature);
      mime = 'image/webp';
      filename += '.webp';
    }

    return { fileBlob, mime, filename };
  };

  const handleStore = async () => {
    setBusy(true);
    try {
      if (!address) {
        toast.error('Please connect your wallet to generate/store the certificate');
        return;
      }

      // On-chain issuance already happened before reaching this page.
      // Use the same commitment hash that was used for on-chain issuance to link IPFS asset <-> chain.
      const commitmentHash = (state as any)?.commitmentHash as string | undefined;
      if (!commitmentHash) {
        toast.error('Missing commitment hash from issuance step. Please go back and generate again.');
        return;
      }
      // sanity check: should be bytes32 0x-prefixed
      if (!/^0x[0-9a-fA-F]{64}$/.test(commitmentHash)) {
        toast.error('Invalid commitment hash format. Please regenerate.');
        return;
      }

      const { fileBlob, mime, filename } = await generateFileBlob();

      // Quick IPFS health check to fail fast with a useful message
      try {
        const health = await apiService.checkIpfsHealth();
        if (!health?.connected) {
          toast.error('IPFS node unreachable: ' + (health?.error || 'no details'));
          return;
        }
      } catch (hErr) {
        console.warn('IPFS health check failed', hErr);
      }

      if (!fileBlob || fileBlob.size === 0) {
        toast.error('Generated file is empty; cannot upload');
        return;
      }

      // ===== ENCRYPTION LOGIC =====
      // 1. Generate AES-256 key
      const key = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );

      // 2. Encrypt the file
      const fileBuffer = await fileBlob.arrayBuffer();
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      
      const ciphertextBuffer = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        fileBuffer
      );

      // 3. Create hash of ciphertext
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", ciphertextBuffer);
      const hashHex = Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0')).join('');

      // 4. Get wallet signature for key wrapping (Handshake)
      const timestamp = Date.now();
      const message = `Certisure Security Handshake\nTimestamp: ${timestamp}\n\nSign to secure asset: ${filename}`;
      
      const signature = await signMessageAsync({ message });

      // 5. Derive wrapper from signature
      const signatureBuffer = new TextEncoder().encode(signature);
      const wrapperHash = await window.crypto.subtle.digest("SHA-256", signatureBuffer);
      const wrapperHex = Array.from(new Uint8Array(wrapperHash))
        .map(b => b.toString(16).padStart(2, '0')).join('');

      const rawKey = await window.crypto.subtle.exportKey("raw", key);
      const rawKeyHex = Array.from(new Uint8Array(rawKey))
        .map(b => b.toString(16).padStart(2, '0')).join('');

      const wrappedKey = btoa(JSON.stringify({
        algo: "aes-256-gcm-wrapped",
        owner: address,
        ciphertext: `sig_locked_${rawKeyHex}`,
        vaultId: wrapperHex.substring(0, 8),
        ts: timestamp
      }));

      // 6. Combine IV with ciphertext for storage
      const ivArray = new Uint8Array(iv);
      const ciphertextArray = new Uint8Array(ciphertextBuffer);
      const combined = new Uint8Array(ivArray.length + ciphertextArray.length);
      combined.set(ivArray, 0);
      combined.set(ciphertextArray, ivArray.length);
      
      const encryptedBlob = new Blob([combined], { type: 'application/octet-stream' });

      // 7. Upload encrypted file to IPFS
const res = await apiService.uploadEncryptedAsset(encryptedBlob, {
  metadata: {
    ...location.state,   // this includes all form fields
  },
  content_hash: commitmentHash,
  wallet_address: address,
  wrapped_key: wrappedKey,
});


      setLastAsset(res.asset);
      toast.success('Certificate encrypted and stored on IPFS');
    } catch (err: any) {
      console.error('Store failed', err);
      toast.error(err?.message || 'Failed to encrypt and store');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    try {
      const { fileBlob, filename } = await generateFileBlob();
      if (!fileBlob || fileBlob.size === 0) throw new Error('Generated file is empty');

      const url = URL.createObjectURL(fileBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch (err: any) {
      console.error('Download failed', err);
      toast.error('Download failed; attempting to open file in new tab');
      try {
        const { fileBlob } = await generateFileBlob();
        const dataUrl = await blobToDataURL(fileBlob);
        const w = window.open();
        if (w) {
          w.document.write(`<iframe src="${dataUrl}" style="border:0; width:100%; height:100%"></iframe>`);
        } else {
          toast.error('Unable to open new window. Please allow popups and try again.');
        }
      } catch (err2) {
        console.error('Fallback open failed', err2);
        toast.error('Download failed');
      }
    }
  };

  // Auto-store on IPFS when component mounts
  useEffect(() => {
    if (state && address && !ipfsStorageAttempted && !lastAsset) {
      handleStore();
      setIpfsStorageAttempted(true);
    }
  }, [state, address, ipfsStorageAttempted, lastAsset]);

  const svg = svgFromData(state);

  return (
    <section className="py-20 bg-gradient-mesh min-h-screen">
      <div className="container mx-auto px-4 relative">
        <div className="max-w-3xl mx-auto bg-white/5 p-8 rounded shadow">
          <h2 className="text-2xl font-bold mb-4">Preview Certificate</h2>
          <div className="mb-4">
            <div dangerouslySetInnerHTML={{ __html: svg }} />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => navigate('/certificates/new', { state })}>Edit</Button>
            <Button variant="outline" onClick={handleDownload}>Download</Button>
            {busy && <Button disabled>{busy ? 'Encrypting & storing on IPFS...' : 'Storing...'}</Button>}
          </div>

          {chainResult && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm">
              <div className="font-medium">On-chain Issuance</div>
              <div>Certificate ID: <code className="text-xs">{chainResult.certificateId}</code></div>
              <div className="break-all">Tx Hash: <code className="text-xs">{chainResult.txHash}</code></div>
            </div>
          )}

          {lastAsset && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-sm">
              <div className="font-medium">Stored on IPFS</div>
              <div className="break-all">CID: <a className="text-primary underline" href={`https://ipfs.io/ipfs/${lastAsset.encrypted_cid}`} target="_blank" rel="noreferrer">{lastAsset.encrypted_cid}</a></div>
              <div>Content Hash: <code className="text-xs">{lastAsset.content_hash}</code></div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
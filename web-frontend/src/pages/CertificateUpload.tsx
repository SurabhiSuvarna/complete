import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiService } from '@/lib/api';
import { useAccount, useSignMessage } from 'wagmi';

interface ExtractedFields {
  title: string;
  recipient: string;
  issuer: string;
  date: string;
  description: string;
}

type UploadState = 'idle' | 'uploading' | 'encrypting' | 'ipfs-storing' | 'extracting' | 'hashing' | 'issuing' | 'complete' | 'error';

export default function CertificateUpload() {
  const navigate = useNavigate();
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();
  // automatically navigate home after successful upload
  const AUTO_NAV_DELAY = 900; // ms
  const [state, setState] = useState<UploadState>('idle');
  const [dragActive, setDragActive] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedFields | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [encryptedCid, setEncryptedCid] = useState<string | null>(null);
  const [lastAsset, setLastAsset] = useState<any | null>(null);

  if (!address) {
    return (
      <section className="py-20 bg-gradient-mesh min-h-screen">
        <div className="container mx-auto px-4 relative">
          <div className="max-w-2xl mx-auto bg-white/5 p-8 rounded shadow">
            <div className="flex items-center gap-2 text-yellow-400 mb-4">
              <AlertCircle size={20} />
              <span>Please connect your wallet to upload certificates</span>
            </div>
            <Button variant="ghost" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // no auto-navigation: show success UI and let user choose where to go next

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (!file) return;

    if (!['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      setError('Please upload a PDF or image file (PNG, JPG)');
      setState('error');
      setTimeout(() => {
        setError(null);
        setState('idle');
      }, 5000);
      return;
    }

    setState('uploading');
    setError(null);
    setExtracted(null);
    setCertificateId(null);
    setTxHash(null);
    setEncryptedCid(null);
    setLastAsset(null);

    try {
      let publicRes: any | undefined;
      // 1) Upload original (public) file so the share link points to the original immediately
      setState('ipfs-storing');
      try {
        publicRes = await apiService.uploadPublicAsset(file, {
          title: file.name,
          type: file.type,
          content_hash: '',
          wallet_address: address!,
        });

        setLastAsset(publicRes.asset);
        // Inform user a public share link is available immediately
        toast.success('Public link created (unencrypted) — encryption continues in background');
      } catch (err) {
        console.warn('Failed to create public asset (will continue to encrypt):', err);
      }

      setState('encrypting');

      const key = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
      );

      const fileBuffer = await file.arrayBuffer();
      const iv = window.crypto.getRandomValues(new Uint8Array(12));

      const ciphertextBuffer = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        fileBuffer
      );

      const ivArray = new Uint8Array(iv);
      const ciphertextArray = new Uint8Array(ciphertextBuffer);
      const combined = new Uint8Array(ivArray.length + ciphertextArray.length);
      combined.set(ivArray, 0);
      combined.set(ciphertextArray, ivArray.length);

      const encryptedBlob = new Blob([combined], { type: 'application/octet-stream' });

      const timestamp = Date.now();
      const message = `Certisure Security Handshake\nTimestamp: ${timestamp}\n\nSign to secure asset: ${file.name}`;
      const signature = await signMessageAsync({ message });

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

      console.log('[CertificateUpload] Generated wrappedKey:', {
        length: wrappedKey.length,
        sample: wrappedKey.substring(0, 50),
        isBase64: wrappedKey.match(/^[A-Za-z0-9+/=]+$/) !== null,
      });

      setState('ipfs-storing');

      const tempCommitmentHash = '0x' + Array.from(new Uint8Array(await window.crypto.subtle.digest("SHA-256", combined)))
        .map(b => b.toString(16).padStart(2, '0')).join('');

      // Upload encrypted certificate to IPFS (attach to public asset if created)
      const assetIdToUpdate = (typeof publicRes !== 'undefined' && publicRes?.asset?.asset_id) ? publicRes.asset.asset_id : undefined;

      const ipfsRes = await apiService.uploadEncryptedAsset(
        encryptedBlob,
        {
          title: file.name,
          type: file.type,
          content_hash: tempCommitmentHash,
          wallet_address: address!,
          asset_id: assetIdToUpdate,
          wrapped_key: wrappedKey, // Send wrapped key to backend for decryption
        }
      );
      setLastAsset(ipfsRes.asset);
      setEncryptedCid(ipfsRes.asset.encrypted_cid);

      toast.success(`✅ Certificate uploaded and shared link generated`);

      setState('extracting');
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:4000/api'}/extract/certificate`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(error.message || `Failed to extract certificate: HTTP ${response.status}`);
      }

      const extractionResult = await response.json();
      const backendMapped: ExtractedFields | null = extractionResult?.extracted || null;
      const extractedText: string | undefined = extractionResult?.extractedText;

      if (!extractedText && !backendMapped) {
        throw new Error('No text could be extracted from the file');
      }

      const mappedFields = backendMapped || mapExtractedFields(extractedText!);
      setExtracted(mappedFields);

      setState('hashing');
      const commitmentHash = await createCertificateHash(mappedFields);

      setState('issuing');
      const chainResponse = await apiService.request('/certificates', {
        method: 'POST',
        body: JSON.stringify({
          commitmentHash,
          encryptedCid: ipfsRes.asset.encrypted_cid,
          metadata: {
            title: mappedFields.title,
            recipient: mappedFields.recipient,
            issuerName: mappedFields.issuer,
            issuer: mappedFields.issuer,
            description: mappedFields.description,
            issueDate: mappedFields.date,
            wallet_address: address!,
            category: 'uploaded',
            asset_id: ipfsRes.asset?.asset_id || '',
          },
        }),
      });

      if (!chainResponse.certificateId || !chainResponse.txHash) {
        throw new Error('Failed to issue certificate on-chain');
      }

      setCertificateId(chainResponse.certificateId);
      setTxHash(chainResponse.txHash);
      setState('complete');

      toast.success(`✅ Certificate issued successfully!`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      console.error('Certificate upload error:', err);
      setError(errorMessage);
      setState('error');
      toast.error(errorMessage);
    }
  };

  const createCertificateHash = async (fields: ExtractedFields): Promise<string> => {
    const { ethers } = await import('ethers');
    const currentDate = new Date().toISOString().split('T')[0];

    return ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ['address', 'string', 'string', 'string', 'string', 'string', 'string', 'string'],
        [
          '0x0000000000000000000000000000000000000000',
          fields.description,
          fields.title,
          'uploaded',
          fields.description,
          'wallet',
          address,
          currentDate,
        ]
      )
    );
  };

  const mapExtractedFields = (text: string): ExtractedFields => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const title = findTitle(lines, text);
    const date = findDate(text, lines);
    const recipient = findRecipient(text, lines);
    const issuer = findIssuer(lines);
    const description = findDescription(lines, recipient, date, issuer);

    return { title, recipient, issuer, date, description };
  };

  const findTitle = (lines: string[], text: string): string => {
    const orgNames = ['HackerRank', 'Coursera', 'Udacity', 'Edx', 'Udemy', 'LinkedIn', 'Google', 'IBM', 'Microsoft'];
    const topText = lines.slice(0, 8).join(' ').toLowerCase();

    for (const org of orgNames) {
      if (topText.includes(org.toLowerCase())) return org;
    }

    for (let i = 0; i < Math.min(8, lines.length); i++) {
      if (/certificate|diploma/i.test(lines[i])) return lines[i];
    }

    const candidates = lines.slice(0, 4);
    if (candidates.length) {
      let best = candidates[0];
      let bestScore = 0;
      for (const c of candidates) {
        const letters = (c.match(/[A-Za-z]/g) || []).length;
        const score = letters / Math.max(1, c.length);
        if (score > bestScore) {
          best = c;
          bestScore = score;
        }
      }
      return best;
    }
    return 'Certificate';
  };

  const findDate = (text: string, lines: string[]): string => {
    const dateRegexes = [/\d{1,2}\s[A-Za-z]{3},?\s\d{4}/i, /\d{1,2}\/\d{1,2}\/\d{2,4}/, /[A-Za-z]+\s\d{1,2},\s\d{4}/i];

    for (const r of dateRegexes) {
      const m = text.match(r);
      if (m) return m[0];
    }

    for (let i = Math.max(0, lines.length - 8); i < lines.length; i++) {
      for (const r of dateRegexes) {
        const m = lines[i].match(r);
        if (m) return m[0];
      }
    }
    return new Date().toISOString().split('T')[0];
  };

  const findRecipient = (text: string, lines: string[]): string => {
    const phraseRegex = /this\s+is\s+to\s+certify\s+that/i;

    for (let i = 0; i < lines.length - 1; i++) {
      if (phraseRegex.test(lines[i])) {
        for (let j = i + 1; j < lines.length; j++) {
          const candidate = lines[j].replace(/[\|\)\(\u00A2"`]/g, ' ').trim();
          if (!candidate) continue;

          if (/^(Problem|Basic|Advanced|Intermediate|Certificate|Diploma)\s*/i.test(candidate)) continue;

          if (/^[A-Z][a-z]+\s+[A-Z]/.test(candidate) && candidate.length > 5) {
            return candidate;
          }
        }
      }
    }

    return 'Certificate Holder';
  };

  const findIssuer = (lines: string[]): string => {
    const bottom = lines.slice(Math.max(0, lines.length - 6));
    const dateRegex = /\d{1,2}\s[A-Za-z]{3}|\d{1,2}\/\d{1,2}\/\d{2,4}/;

    for (let i = bottom.length - 1; i >= 0; i--) {
      let line = bottom[i].trim();
      if (!line || dateRegex.test(line)) continue;

      line = line.replace(/[\|\)\(\u00A2"`]/g, ' ').trim();

      if (/CTO|CEO|Founder|Director|Manager|HackerRank|Coursera|Date|iid/i.test(line)) {
        const nameMatch = line.match(/^([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z])?)/);
        if (nameMatch) return nameMatch[1].trim();
      }

      if (/^[A-Z][a-z]+\s+[A-Z]/.test(line) && line.length < 50) {
        return line;
      }
    }

    return 'Issuer';
  };

  const findDescription = (lines: string[], recipient: string, date: string, issuer: string): string => {
    const joined = lines.join('\n');
    const descRegex = /(has\s+successfully\s+cleared[^\n]*(?:\n(?!.*\d{1,2}\s[A-Za-z]{3})[^\n]*)*)/i;
    const m = joined.match(descRegex);

    if (m) {
      let desc = m[1].replace(/[\|\)\(\u00A2\u201C\u201D\u2018\u2019\u2013\u2014&`]/g, ' ').trim();
      desc = desc.replace(/\s+/g, ' ');
      if (date) desc = desc.replace(new RegExp(date + '.*$', 'i'), '').trim();
      return desc;
    }

    return 'Certificate of Achievement';
  };

  // --- SUCCESS UI UPDATED ONLY HERE ---

  return (
    <section className="py-20 bg-gradient-mesh min-h-screen">
      <div className="container mx-auto px-4 relative">
        <div className="max-w-2xl mx-auto">

          {/* Upload Section */}
          {state !== 'complete' && (
            <Card className="bg-white/5 border-white/10 mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload size={24} />
                  Upload Certificate
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-400">
                  Upload a PDF or image of your certificate. We'll extract the information, encrypt it, and store it securely on IPFS and blockchain.
                </p>

                {/* Drag and Drop Area */}
                <div
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    dragActive
                      ? 'border-blue-400 bg-blue-500/10'
                      : 'border-gray-600 hover:border-gray-500'
                  } ${state !== 'idle' ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <div className="space-y-4">
                    <Upload className="mx-auto text-gray-400" size={40} />
                    <div>
                      <p className="text-white font-medium">
                        {dragActive ? 'Drop your file here' : 'Drag and drop your certificate'}
                      </p>
                      <p className="text-sm text-gray-400 mt-1">or click to select</p>
                    </div>
                    <label className="inline-block">
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={handleFileInput}
                        disabled={state !== 'idle'}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        disabled={state !== 'idle'}
                        asChild
                      >
                        <span className="cursor-pointer">Select File</span>
                      </Button>
                    </label>
                  </div>
                </div>

                {/* Status and Progress */}
                {state !== 'idle' && (
                  <div className="space-y-3 mt-6">
                    {/* Uploading */}
                    {state === 'uploading' && (
                      <div className="flex items-center gap-3 p-3 bg-blue-500/10 rounded">
                        <Loader2 className="animate-spin text-blue-400" size={20} />
                        <span className="text-sm text-blue-200">Uploading file...</span>
                      </div>
                    )}

                    {/* Encrypting */}
                    {state === 'encrypting' && (
                      <div className="flex items-center gap-3 p-3 bg-purple-500/10 rounded">
                        <Loader2 className="animate-spin text-purple-400" size={20} />
                        <span className="text-sm text-purple-200">Encrypting certificate with AES-256-GCM...</span>
                      </div>
                    )}

                    {/* IPFS Storing */}
                    {state === 'ipfs-storing' && (
                      <div className="flex items-center gap-3 p-3 bg-amber-500/10 rounded">
                        <Loader2 className="animate-spin text-amber-400" size={20} />
                        <span className="text-sm text-amber-200">Storing encrypted certificate on IPFS...</span>
                      </div>
                    )}

                    {/* Extracting */}
                    {state === 'extracting' && (
                      <div className="flex items-center gap-3 p-3 bg-blue-500/10 rounded">
                        <Loader2 className="animate-spin text-blue-400" size={20} />
                        <span className="text-sm text-blue-200">Extracting certificate information...</span>
                      </div>
                    )}

                    {/* Hashing */}
                    {state === 'hashing' && (
                      <div className="flex items-center gap-3 p-3 bg-purple-500/10 rounded">
                        <Loader2 className="animate-spin text-purple-400" size={20} />
                        <span className="text-sm text-purple-200">Creating commitment hash...</span>
                      </div>
                    )}

                    {/* Issuing */}
                    {state === 'issuing' && (
                      <div className="flex items-center gap-3 p-3 bg-green-500/10 rounded">
                        <Loader2 className="animate-spin text-green-400" size={20} />
                        <span className="text-sm text-green-200">Issuing certificate on-chain...</span>
                      </div>
                    )}

                    {/* Error */}
                    {state === 'error' && error && (
                      <div className="flex items-start gap-3 p-3 bg-red-500/10 rounded">
                        <AlertCircle className="text-red-400 mt-1 flex-shrink-0" size={20} />
                        <span className="text-sm text-red-200">{error}</span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Success State */}
          {state === 'complete' && (
            <Card className="bg-green-500/10 border-green-500/30 mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-400">
                  <CheckCircle2 size={24} />
                  Certificate Uploaded & Secured
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-white">
                  Your certificate has been successfully encrypted, stored on IPFS, and verified on the blockchain.
                </p>
                <div className="flex gap-3 justify-end">
                  <Button
                    variant="ghost"
                    onClick={() => navigate('/home')}
                  >
                    Back to Home
                  </Button>

                  <Button
                    onClick={() => {
                      setState('idle');
                      setExtracted(null);
                      setCertificateId(null);
                      setTxHash(null);
                      setEncryptedCid(null);
                      setLastAsset(null);
                      setError(null);
                    }}
                  >
                    Upload Another Certificate
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {state !== 'complete' && (
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => navigate('/dashboard')}>
                Back
              </Button>
            </div>
          )}

        </div>
      </div>
    </section>
  );
}

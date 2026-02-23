import { useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { apiService } from "@/lib/api";
import { Sparkles } from "lucide-react";

export function AIProfilePanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { address } = useAccount();

  const [loading, setLoading] = useState(false);
  const [backendSummary, setBackendSummary] = useState<string>("");
  const [typedSummary, setTypedSummary] = useState(""); // typing animation
  const [meta, setMeta] = useState<
    Array<{ asset_id: string | null; created_at: string; metadata: Record<string, any> }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  // Load profile
  useEffect(() => {
    if (!open) return;

    const run = async () => {
      setLoading(true);
      setError(null);

      // Try summary first, but don't block metadata fallback
      try {
        const respAll = await apiService.getExecutiveProfileAll();
        if (typeof respAll === "string") {
          setBackendSummary(respAll);
        } else if (respAll && typeof respAll === "object") {
          const s = respAll.summary || respAll.profile || respAll.text || "";
          setBackendSummary(typeof s === "string" ? s : "");
        } else {
          setBackendSummary("");
        }
      } catch (e: any) {
        setBackendSummary("");
        setError(e?.message || "Failed to load AI Profile");
      }

      // Always attempt to fetch metadata for fallback
      try {
        const m = await apiService.getAllCertificateMetadata();
        setMeta(Array.isArray(m) ? m : []);
      } catch {
        setMeta([]);
      }

      setLoading(false);
    };

    run();
  }, [open, address]);

  // Fallback summary (unchanged)
  const fallbackSummary = useMemo(() => {
    if (!meta.length) return "";

    const items = meta.map((m) => ({
      title: m.metadata?.title || "",
      description: m.metadata?.description || "",
      recipient: m.metadata?.recipient || "",
      issueDate: m.metadata?.issueDate || m.created_at,
    }));

    const name = items.find((i) => i.recipient)?.recipient || "The candidate";
    const titles = items.map((i) => i.title).filter(Boolean);

    const certText = titles.length ? ` with certifications in ${titles.join(", ")}` : "";
    const assess = items.some((i) => /assessment|exam|test/i.test(i.description))
      ? " They have demonstrated proficiency in technical assessments"
      : "";
    const prog = items.some((i) => /program|course|bootcamp|training/i.test(i.description))
      ? " and completed multiple industry-recognized programs"
      : "";
    const desc = items.find((i) => i.description)?.description || "";
    const extra = desc ? ` ${desc}` : "";

    return `${name} is a skilled professional${certText}.${assess}${prog}.${extra}`
      .replace(/\s+/g, " ")
      .trim();
  }, [meta]);

  const summary = backendSummary || fallbackSummary || "No certificates found to generate profile.";

  // Typing animation effect
  useEffect(() => {
    if (!summary) return;

    let i = 0;
    setTypedSummary("");

    const interval = setInterval(() => {
      setTypedSummary((prev) => prev + summary.charAt(i));
      i++;

      if (i >= summary.length) clearInterval(interval);
    }, 20); // typing speed

    return () => clearInterval(interval);
  }, [summary]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Profile
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="h-full mt-4">
          {loading ? (
            <div className="text-sm text-muted-foreground">Analyzing your certificates…</div>
          ) : error ? (
            <div className="text-sm text-red-500">{error}</div>
          ) : (
            <div className="space-y-6">
              <pre className="whitespace-pre-wrap text-sm leading-7">
                {typedSummary}
              </pre>
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

import { useEffect, useMemo, useState } from "react";
import { X, Gift, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

/**
 * Types coming from your API
 */
interface OfferDTO {
  id: number;
  title: string;
  short_text: string;
  body: string;
  image?: string | null;
  discount_percent?: number | null;
  coupon_code?: string | null;
  show_on_homepage?: boolean;
  is_active?: boolean;
  start_date?: string | null; // ISO
  end_date?: string | null;   // ISO
  priority?: number | null;   // lower = higher priority
  created_at?: string;
  updated_at?: string;
}

interface OfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * API endpoint that returns an array of OfferDTO
   * e.g. "http://127.0.0.1:8000/api/offers/"
   */
  apiUrl?: string;
}

const DEFAULT_API =
  import.meta.env.VITE_OFFERS_API ??
  "http://127.0.0.1:8000/api/offers/";


function withinWindow(start?: string | null, end?: string | null) {
  const now = new Date();
  const okStart = !start || new Date(start) <= now;
  const okEnd = !end || now <= new Date(end);
  return okStart && okEnd;
}

function pickBestOffer(list: OfferDTO[]): OfferDTO | null {
  if (!list?.length) return null;
  // Only homepage-visible + time-window-active + is_active
  const eligible = list.filter((o) =>
    (o.show_on_homepage ?? true) &&
    (o.is_active ?? true) &&
    withinWindow(o.start_date, o.end_date)
  );
  const pool = eligible.length ? eligible : list; // fall back to anything
  return pool
    .slice()
    .sort((a, b) => {
      const pa = a.priority ?? Number.MAX_SAFE_INTEGER;
      const pb = b.priority ?? Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb; // lower priority first
      const ca = a.created_at ? new Date(a.created_at).getTime() : 0;
      const cb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return cb - ca; // newest first
    })[0];
}

export default function OfferModal({ isOpen, onClose, apiUrl = DEFAULT_API }: OfferModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offers, setOffers] = useState<OfferDTO[] | null>(null);

  useEffect(() => {
    if (!isOpen) return; // lazy load when first opened

    const ctrl = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(apiUrl, { signal: ctrl.signal, headers: { "Accept": "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: OfferDTO[] = await res.json();
        setOffers(Array.isArray(data) ? data : []);
      } catch (e: any) {
        if (e.name !== "AbortError") setError(e?.message || "Failed to load offers");
      } finally {
        setLoading(false);
      }
    })();

    return () => ctrl.abort();
  }, [apiUrl, isOpen]);

  const offer = useMemo(() => pickBestOffer(offers || []), [offers]);

  const couponCode = offer?.coupon_code || "";
  const discountPercent = offer?.discount_percent ?? undefined;

  const copyToClipboard = async () => {
    try {
      if (!couponCode) throw new Error("No coupon code available");
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      toast({
        title: "Coupon Copied!",
        description: discountPercent ? `Use this code at checkout to get ${discountPercent}% off` : "Use this code at checkout.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err: any) {
      toast({
        title: "Copy Failed",
        description: `Please copy the code manually${couponCode ? ": " + couponCode : ""}`,
        variant: "destructive",
      });
    }
  };

  // Hide entirely if not open
  if (!isOpen) return null;

  const showContent = !loading && !error && offer;

  // Render
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop with animated gradient */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20 animate-pulse" />
      </div>

      {/* Modal */}
      <div className="relative bg-background border border-border rounded-2xl p-8 max-w-md mx-4 shadow-2xl animate-scale-in">
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-4 right-4 hover:bg-muted"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>

        {/* Content */}
        <div className="text-center space-y-6">
          {/* Gift icon with animation */}
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center animate-bounce">
            <Gift className="h-8 w-8 text-white" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {showContent ? (offer!.title || "Special Offer") : "🎁 Loading Offer..."}
            </h2>
            <p className="text-muted-foreground">
              {showContent ? (offer!.short_text || "Grab this limited-time discount") : loading ? "Fetching the best deal for you" : error ? "Couldn\'t load offers" : "No offers available"}
            </p>
          </div>

          {/* Optional hero image */}
          {showContent && offer!.image ? (
            <img
              src={offer!.image}
              alt={offer!.title || "Offer image"}
              className="w-full h-40 object-cover rounded-xl border border-border"
            />
          ) : null}

          {/* Offer details */}
          <div className="bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg p-4 border border-primary/20">
            <div className="text-3xl font-bold text-primary mb-2">
              {showContent && discountPercent ? `${discountPercent}% OFF` : "✨"}
            </div>
            <p className="text-sm text-muted-foreground">
              {showContent ? (offer!.body || "Enjoy savings on your next order") : "Please wait..."}
            </p>
          </div>

          {/* Coupon code */}
          {showContent && couponCode ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">Use coupon code:</p>
              <div className="flex items-center gap-2 bg-muted p-3 rounded-lg">
                <code className="flex-1 text-lg font-mono font-bold text-primary">
                  {couponCode}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyToClipboard}
                  className="hover:bg-primary hover:text-primary-foreground"
                  aria-label="Copy coupon code"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{loading ? "" : error ? "" : "No coupon code required."}</p>
          )}

          {/* CTA Button */}
          <Button 
            className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            onClick={() => {
              onClose();
              // Navigate to upload or collections
              window.location.href = '/upload';
            }}
          >
            Start Creating Now
          </Button>

          {/* Terms */}
          {showContent && offer?.end_date ? (
            <p className="text-xs text-muted-foreground">
              Valid until {new Date(offer.end_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}. Cannot be combined with other offers.
            </p>
          ) : null}

          {/* Loading / Error states */}
          {!showContent && (
            <div className="text-xs text-muted-foreground">
              {loading && "Loading..."}
              {!loading && error && `Error: ${error}`}
              {!loading && !error && "No active offers right now."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

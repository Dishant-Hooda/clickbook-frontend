import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, CreditCard, Truck, Shield } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000/"




type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

interface AlbumWithPhotos extends Album {
  photos: AlbumPhoto[];
  photoCount: number;
}

interface OrderSummaryProps {
  selectedAlbums: AlbumWithPhotos[];
  totalPrice: number;
  onCheckout: () => void;
}

export const OrderSummary = ({ selectedAlbums, totalPrice, onCheckout }: OrderSummaryProps) => {
  const { toast } = useToast();
  const shipping = selectedAlbums.length > 0 ? 200 : 0;
  const tax = totalPrice * 0.08; // 8% tax
  const finalTotal = totalPrice + shipping + tax;
  const safeTotal = Number(totalPrice) || 0;
const safeShipping = Number(shipping) || 0;
const safeTax = Number(tax) || 0;
const safeFinal = Number(finalTotal) || 0;


  const handleCheckout = () => {
    console.log('Checkout button clicked');
    console.log('Selected albums:', selectedAlbums);
    console.log('Final total:', finalTotal);

    if (selectedAlbums.length === 0) {
      toast({
        title: "No albums selected",
        description: "Please select at least one album to checkout.",
        variant: "destructive",
      });
      return;
    }

    // Check if Razorpay is loaded
    if (typeof (window as any).Razorpay === 'undefined') {
      console.error('Razorpay not loaded');
      toast({
        title: "Payment Error",
        description: "Payment system is loading. Please try again in a moment.",
        variant: "destructive",
      });
      return;
    }

    console.log('Razorpay found, initializing checkout');

    // Initialize Razorpay with your real test key
    const options = {
      key: "rzp_test_RN30ddhJW2VZdH", // Your actual test key
      amount: Math.round(finalTotal * 100), // Amount in paise (rounded to avoid decimal issues)
      currency: "INR",
      name: "PhotoAlbum Store",
      description: `${selectedAlbums.length} Photo Album${selectedAlbums.length > 1 ? 's' : ''}`,
      image: "/favicon.ico",
      handler: async function (response: any) {
        console.log('Payment successful:', response);

        try {
          const res = await fetch(`${API_BASE}/api/payment-success/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              payment_id: response.razorpay_payment_id,
              album_ids: selectedAlbums.map(a => a.id),
              email: "customer@example.com",
            }),
          });

          const result = await res.json();
          console.log("Backend result:", result);
        } catch (err) {
          console.error("Error posting payment success:", err);
        }

        toast({
          title: "Payment Successful! 🎉",
          description: `Payment ID: ${response.razorpay_payment_id}. Your albums will be printed and shipped.`,
        });
      }
      ,
      prefill: {
        name: "Customer",
        email: "customer@example.com",
        contact: "9999999999"
      },
      notes: {
        albums: selectedAlbums.map(album => album.title).join(", "),
        order_total: finalTotal
      },
      theme: {
        color: "#3B82F6"
      },
      modal: {
        ondismiss: function () {
          console.log('Payment modal dismissed');
          toast({
            title: "Payment Cancelled",
            description: "You can complete the payment anytime.",
            variant: "destructive",
          });
        }
      }
    };

    try {
      console.log('Creating Razorpay instance with options:', options);
      const rzp = new (window as any).Razorpay(options);
      console.log('Opening Razorpay checkout');
      rzp.open();
    } catch (error) {
      console.error('Error creating Razorpay instance:', error);
      toast({
        title: "Payment Error",
        description: "There was an error initializing the payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          Order Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Selected Albums */}
        {selectedAlbums.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Selected Albums ({selectedAlbums.length})</h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {selectedAlbums.map((album) => (
                <div key={album.id} className="flex items-center justify-between text-sm">
                  <span className="truncate flex-1 mr-2">{album.title}</span>
                  <span className="font-medium">₹2499</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedAlbums.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No albums selected</p>
            <p className="text-xs">Select albums to see order summary</p>
          </div>
        )}

        {selectedAlbums.length > 0 && (
          <>
            <Separator />

            {/* Pricing Breakdown */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Albums ({selectedAlbums.length})</span>
                <span>₹{safeTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Shipping</span>
                <span>₹{safeShipping.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax</span>
                <span>₹{safeTax.toFixed(2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>₹{safeFinal.toFixed(2)}</span>
              </div>
            </div>

            <Separator />

            {/* Features */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4 text-green-600" />
                <span>Premium quality printing</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Truck className="h-4 w-4 text-blue-600" />
                <span>Free shipping on orders over ₹3000</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CreditCard className="h-4 w-4 text-purple-600" />
                <span>Secure payment processing</span>
              </div>
            </div>

            {/* Checkout Button */}
            <Button
              onClick={handleCheckout}
              className="w-full"
              size="lg"
              disabled={selectedAlbums.length === 0}
            >
              <CreditCard className="h-5 w-5 mr-2" />
              Proceed to Checkout
            </Button>

            {/* Additional Info */}
            <div className="text-xs text-muted-foreground space-y-1">
              <p>• 8" × 8" premium photo books</p>
              <p>• High-quality paper and binding</p>
              <p>• Delivery in 5-7 business days</p>
              <p>• 30-day satisfaction guarantee</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
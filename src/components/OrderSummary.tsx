import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, CreditCard, Truck, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import AddressConfirmModal from "@/components/AddressConfirmModal";
import { useNavigate } from "react-router-dom";
import { fireConfetti } from "@/utils/confetti";



interface AlbumWithPhotos {
  cartId: number;
  title: string;
  photoCount: number;
  photos: string[];
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface OrderSummaryProps {
  selectedAlbums: AlbumWithPhotos[];
}

export const OrderSummary: React.FC<OrderSummaryProps> = ({ selectedAlbums }) => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);

  const [coupon, setCoupon] = useState("");
  const [couponApplying, setCouponApplying] = useState(false);
  const [couponValid, setCouponValid] = useState<
    null | { code: string; discount: number }
  >(null);

  // NEW STATE
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressConfirmed, setAddressConfirmed] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  // ---------------------------
  // PRICE CALCULATIONS
  // ---------------------------
  const subtotal = selectedAlbums.reduce((sum, a) => sum + a.lineTotal, 0);
  const discount = couponValid?.discount || 0;

const taxableAmount = subtotal - discount;
const gst = taxableAmount * 0.18;
const finalTotal = taxableAmount + gst;

  // ---------------------------
  // COUPON APPLY
  // ---------------------------
  const applyCoupon = async () => {
    if (!coupon.trim()) {
      toast({
        title: "Enter coupon",
        description: "Please type a coupon code.",
        variant: "destructive",
      });
      return;
    }

    setCouponApplying(true);

    try {
      const res = await api.post("/api/coupons/validate/", {
        coupon_code: coupon,
        cart_item_ids: selectedAlbums.map((a) => a.cartId),
      });

      if (res.data?.valid) {
        setCouponValid({
          code: coupon,
          discount: Number(res.data.discount || 0),
        });

        toast({
          title: "Coupon Applied",
          description: `₹${res.data.discount} discount applied.`,
        });
      } else {
        setCouponValid(null);
        toast({
          title: "Invalid Coupon",
          description: res.data?.error || "This coupon is not valid",
          variant: "destructive",
        });
      }
    } catch (err) {
      setCouponValid(null);
      toast({
        title: "Cannot validate coupon",
        description: "We'll try applying it during checkout.",
      });
    } finally {
      setCouponApplying(false);
    }
  };

  const removeCoupon = () => {
    setCouponValid(null);
    setCoupon("");
  };

  // ---------------------------
  // MAIN CHECKOUT ENTRY
  // ---------------------------
  const startCheckout = async () => {
    if (!addressConfirmed) {
      setShowAddressModal(true);
      return;
    }

    proceedToPayment();
  };

  // ---------------------------
  // PAYMENT FLOW
  // ---------------------------
  const proceedToPayment = async () => {
    if (selectedAlbums.length === 0) {
      toast({
        title: "No albums selected",
        description: "Select at least one album.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const createRes = await api.post("/api/orders/create/", {
        cart_item_ids: selectedAlbums.map((a) => a.cartId),
        coupon_code: couponValid?.code || coupon || undefined,
      });

      const data = createRes.data;

      const backendOrderId = data.order_id;
      const razorpayOrderId = data.razorpay_order_id;
      const amountPaise = data.amount;
      const razorpayKeyId = data.razorpay_key_id;

      if (!window.Razorpay) {
        toast({
          title: "Payment Error",
          description: "Razorpay SDK not loaded.",
          variant: "destructive",
        });
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount: amountPaise,
        currency: "INR",
        name: "ClickBook",
        description: `${selectedAlbums.length} Album(s)`,
        order_id: razorpayOrderId,

        handler: async (response: any) => {
          try {
            await api.post("/api/orders/verify/", {
              order_id: backendOrderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });




            fireConfetti();

            toast({
              title: "Order Confirmed 🎉",
              description: "Preparing your album for print",
            });

      
            // update cart UI
            window.dispatchEvent(new CustomEvent("cart-updated"));

            setTimeout(() => {
              navigate("/profile"); // or /track-order?order=XXXX
            }, 1200);

          } catch (err) {
            toast({
              title: "Verification Failed",
              description: "Payment complete but verification failed.",
              variant: "destructive",
            });
          }
        },

        modal: {
          ondismiss: () => {
            toast({
              title: "Payment Cancelled",
              description: "You closed the payment window.",
              variant: "destructive",
            });
          },
        },

        theme: { color: "#10B981" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({
        title: "Checkout Failed",
        description: err?.response?.data?.error || "Unable to create order",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------------------
  // UI
  // ---------------------------
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Order Summary
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* NO ALBUMS */}
          {selectedAlbums.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 mx-auto opacity-50" />
              <p>No albums selected</p>
            </div>
          )}

          {selectedAlbums.length > 0 && (
            <>
              {/* SELECTED ALBUMS */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">
                  Albums ({selectedAlbums.length})
                </h4>

                <div className="max-h-40 overflow-y-auto space-y-2">
                  {selectedAlbums.map((album) => (
                    <div
                      key={album.cartId}
                      className="flex justify-between text-sm"
                    >
                      <span>
                        {album.title}
                        <span className="text-muted-foreground">
                          {" "}
                          (x{album.quantity})
                        </span>
                      </span>

                      <span>₹{Number(album.lineTotal).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* COUPON */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Coupon code"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded"
                />

                {!couponValid ? (
                  <button
                    onClick={applyCoupon}
                    className="px-3 py-2 bg-green-600 text-white rounded"
                    disabled={couponApplying}
                  >
                    {couponApplying ? "Checking..." : "Apply"}
                  </button>
                ) : (
                  <button
                    className="px-3 py-2 bg-red-500 text-white rounded"
                    onClick={removeCoupon}
                  >
                    Remove
                  </button>
                )}
              </div>

              <Separator />

              {/* PRICES */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
  <span>GST (18%)</span>
  <span>₹{gst.toFixed(2)}</span>
</div>


                {couponValid && (
                  <div className="flex justify-between text-green-700">
                    <span>Coupon ({couponValid.code})</span>
                    <span>-₹{discount.toFixed(2)}</span>
                  </div>
                )}

                <Separator />

                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>₹{finalTotal.toFixed(2)}</span>
                </div>

                <p className="text-xs text-muted-foreground text-right mt-1">
                  * GST (18%) applied at checkout
                </p>
              </div>

              <Separator />

              {/* ICON ROW */}
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-green-600" />
                  Premium Quality Printing
                </div>

                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-blue-600" />
                  Fast Delivery in 5–7 Days
                </div>
              </div>

              {/* CHECKOUT BUTTON */}
              <Button
                onClick={startCheckout}
                disabled={isLoading}
                className="w-full mt-3"
                size="lg"
              >
                <CreditCard className="h-5 w-5 mr-2" />
                {isLoading ? "Processing..." : "Proceed to Checkout"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* ADDRESS CONFIRMATION MODAL */}
      <AddressConfirmModal
        open={showAddressModal}
        onClose={() => setShowAddressModal(false)}
        onConfirmed={() => {
          setAddressConfirmed(true);
          setShowAddressModal(false);
          proceedToPayment();
        }}
      />
    </>
  );
};

export default OrderSummary;



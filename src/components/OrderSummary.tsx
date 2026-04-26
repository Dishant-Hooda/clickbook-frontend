import React, { useState } from "react";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, CreditCard, Truck, Shield, Tag, X, BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import AddressConfirmModal from "@/components/AddressConfirmModal";
import { useNavigate } from "react-router-dom";
import { fireConfetti } from "@/utils/confetti";

interface AlbumWithPhotos {
  cartId: number;
  title: string;
  photoCount: number;
  pageCount: number;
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
  const [couponValid, setCouponValid] = useState<null | { code: string; discount: number }>(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressConfirmed, setAddressConfirmed] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const subtotal = selectedAlbums.reduce((sum, a) => sum + a.lineTotal, 0);
  const discount = couponValid?.discount || 0;
  const taxableAmount = subtotal - discount;
  const gst = taxableAmount * 0.18;
  const finalTotal = taxableAmount + gst;

  const applyCoupon = async () => {
    if (!coupon.trim()) {
      toast({ title: "Enter coupon", description: "Please type a coupon code.", variant: "destructive" });
      return;
    }
    setCouponApplying(true);
    try {
      const res = await api.post("/api/coupons/validate/", {
        coupon_code: coupon,
        cart_item_ids: selectedAlbums.map((a) => a.cartId),
      });
      if (res.data?.valid) {
        setCouponValid({ code: coupon, discount: Number(res.data.discount || 0) });
        toast({ title: "Coupon Applied 🎉", description: `₹${res.data.discount} discount applied.` });
      } else {
        setCouponValid(null);
        toast({ title: "Invalid Coupon", description: res.data?.error || "This coupon is not valid", variant: "destructive" });
      }
    } catch {
      setCouponValid(null);
      toast({ title: "Cannot validate coupon", description: "We'll try applying it during checkout." });
    } finally {
      setCouponApplying(false);
    }
  };

  const removeCoupon = () => { setCouponValid(null); setCoupon(""); };

  const startCheckout = async () => {
    if (!addressConfirmed) { setShowAddressModal(true); return; }
    proceedToPayment();
  };

  const proceedToPayment = async () => {
    if (selectedAlbums.length === 0) {
      toast({ title: "No albums selected", description: "Select at least one album.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      const createRes = await api.post("/api/orders/create/", {
        cart_item_ids: selectedAlbums.map((a) => a.cartId),
        coupon_code: couponValid?.code || coupon || undefined,
      });
      const data = createRes.data;
      if (!window.Razorpay) {
        toast({ title: "Payment Error", description: "Razorpay SDK not loaded.", variant: "destructive" });
        return;
      }
      const options = {
        key: data.razorpay_key_id,
        amount: data.amount,
        currency: "INR",
        name: "ClickBook",
        description: `${selectedAlbums.length} Album(s)`,
        order_id: data.razorpay_order_id,
        handler: async (response: any) => {
          try {
            await api.post("/api/orders/verify/", {
              order_id: data.order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });
            fireConfetti();
            toast({ title: "Order Confirmed 🎉", description: "Preparing your album for print" });
            window.dispatchEvent(new CustomEvent("cart-updated"));
            setTimeout(() => navigate("/profile"), 1200);
          } catch {
            toast({ title: "Verification Failed", description: "Payment complete but verification failed.", variant: "destructive" });
          }
        },
        modal: { ondismiss: () => toast({ title: "Payment Cancelled", description: "You closed the payment window.", variant: "destructive" }) },
        theme: { color: "#3DAB5D" },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({ title: "Checkout Failed", description: err?.response?.data?.error || "Unable to create order", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-[#3DAB5D]" />
            Order Summary
          </h2>
        </div>

        <div className="p-5 space-y-5">
          {selectedAlbums.length === 0 ? (
            <div className="text-center py-8">
              <div className="h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-3">
                <ShoppingCart className="h-5 w-5 text-gray-300" />
              </div>
              <p className="text-sm text-gray-400">Select albums to see pricing</p>
            </div>
          ) : (
            <>
              {/* Album list */}
              <div className="space-y-2">
                {selectedAlbums.map((album) => {
                  const leaves = Math.ceil((album.pageCount ?? 0) / 2);
                  const extraLeaves = Math.max(0, leaves - 20);
                  return (
                    <div key={album.cartId} className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{album.title}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <BookOpen className="h-3 w-3 text-[#3DAB5D]" />
                          <span className="text-xs text-gray-400">
                            {leaves} leaves
                            {extraLeaves > 0 && (
                              <span className="text-amber-500 ml-1">· +{extraLeaves} extra</span>
                            )}
                            {album.quantity > 1 && (
                              <span className="text-gray-400 ml-1">× {album.quantity}</span>
                            )}
                          </span>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                        ₹{Number(album.lineTotal).toLocaleString("en-IN")}
                      </span>
                    </div>
                  );
                })}
              </div>

              <Separator className="bg-gray-100" />

              {/* Coupon */}
              {!couponValid ? (
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 focus-within:border-[#3DAB5D] transition-colors">
                    <Tag className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Coupon code"
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                      className="flex-1 text-sm bg-transparent outline-none placeholder-gray-400"
                    />
                  </div>
                  <button
                    onClick={applyCoupon}
                    disabled={couponApplying}
                    className="px-4 py-2 bg-[#3DAB5D] hover:bg-[#2d9150] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
                  >
                    {couponApplying ? "..." : "Apply"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-[#3DAB5D]" />
                    <span className="text-sm font-semibold text-[#3DAB5D]">{couponValid.code}</span>
                    <span className="text-xs text-green-600">-₹{discount.toFixed(0)} off</span>
                  </div>
                  <button onClick={removeCoupon} className="text-gray-400 hover:text-gray-600 transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <Separator className="bg-gray-100" />

              {/* Price breakdown */}
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>

                {/* Collapsible per-album breakdown */}
                {selectedAlbums.length > 0 && (
                  <button
                    onClick={() => setShowBreakdown((p) => !p)}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showBreakdown ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    {showBreakdown ? "Hide" : "Show"} breakdown
                  </button>
                )}

                {showBreakdown && (
                  <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
                    {selectedAlbums.map((album) => {
                      const leaves = Math.ceil((album.pageCount ?? 0) / 2);
                      const extraLeaves = Math.max(0, leaves - 20);
                      return (
                        <div key={album.cartId} className="flex justify-between text-xs text-gray-500">
                          <span className="truncate pr-2">
                            {album.title}
                            <span className="text-gray-400 ml-1">
                              ({leaves}L{extraLeaves > 0 ? ` +${extraLeaves}` : ""})
                            </span>
                          </span>
                          <span className="font-medium shrink-0">₹{Number(album.unitPrice).toLocaleString("en-IN")}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {couponValid && (
                  <div className="flex justify-between text-sm text-[#3DAB5D] font-medium">
                    <span>Discount</span>
                    <span>−₹{discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-sm text-gray-600">
                  <span>GST (18%)</span>
                  <span>₹{gst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>

                <Separator className="bg-gray-100" />

                <div className="flex justify-between items-center">
                  <span className="text-base font-bold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-gray-900">
                    ₹{finalTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <p className="text-[10px] text-gray-400 text-right">Inclusive of 18% GST</p>
              </div>

              {/* Trust badges */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
                  <Shield className="h-4 w-4 text-[#3DAB5D] shrink-0" />
                  <span className="text-[11px] font-medium text-gray-600 leading-tight">Premium Quality Print</span>
                </div>
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
                  <Truck className="h-4 w-4 text-blue-500 shrink-0" />
                  <span className="text-[11px] font-medium text-gray-600 leading-tight">5–7 Day Delivery</span>
                </div>
              </div>

              {/* Checkout button */}
              <button
                onClick={startCheckout}
                disabled={isLoading}
                className="w-full h-12 bg-[#3DAB5D] hover:bg-[#2d9150] disabled:opacity-60 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg hover:shadow-green-200 active:scale-[0.98]"
              >
                <CreditCard className="h-4 w-4" />
                {isLoading ? "Processing…" : "Proceed to Checkout"}
              </button>
            </>
          )}
        </div>
      </div>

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
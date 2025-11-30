// TrackOrder.tsx (FINAL WITH TOTAL NOTE)
import { useState, useEffect } from "react";
import { Search, Package, Truck, CheckCircle, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSearchParams } from "react-router-dom";

const STATUS_STEPS = [
  { key: "pending", label: "Pending", icon: Search },
  { key: "created", label: "Order Created", icon: Package },
  { key: "paid", label: "Payment Received", icon: CheckCircle },
  { key: "shipped", label: "Shipped", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCircle },
];

const getStatusIndex = (status: string) => {
  return STATUS_STEPS.findIndex((s) => s.key === status);
};

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<any | undefined>();
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchParams] = useSearchParams();

  const fetchOrder = async () => {
    const num = orderNumber?.trim();
    if (!num) {
      setOrder(undefined);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const res = await api.get(`/api/orders/track/${encodeURIComponent(num)}/`);
      setOrder(res.data);
    } catch (err) {
      setOrder(null);
      console.error("Track order error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  const order = searchParams.get("order");
  if (order) {
    setOrderNumber(order);
    // fetchOrder(order);
  }
}, []);

  const handleKeyDown = (e: any) => {
    if (e.key === "Enter") fetchOrder();
  };

  return (
    <>
    <Navbar />
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-white shadow-lg rounded-2xl p-6 md:p-8">

        {/* HEADER */}
        <h1 className="text-2xl md:text-3xl font-extrabold text-center mb-6">
          Track Your Order
        </h1>

        {/* SEARCH */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <input
            type="text"
            placeholder="Enter your Order Number (e.g., CB20250101-XXXX)"
            value={orderNumber}
            onChange={(e) => {
              const v = e.target.value;
              setOrderNumber(v);
              if (!v.trim()) {
                setOrder(undefined);
                setSearched(false);
              }
            }}
            onKeyDown={handleKeyDown}
            className="flex-1 h-12 px-4 border rounded-lg text-base md:text-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          />

          <Button
            onClick={fetchOrder}
            disabled={loading}
            className="h-12 px-6 flex items-center justify-center gap-2 text-base"
          >
            <Search className="h-5 w-5" />
            {loading ? "Searching..." : "Track"}
          </Button>
        </div>

        {/* RESULTS */}
        {searched && (
          <>
            {/* FOUND */}
            {order && order !== null && (
              <div className="mt-4 border rounded-xl p-5 bg-neutral-50">

                <h2 className="font-semibold text-lg md:text-xl mb-3">
                  Order: {order.order_number}
                </h2>

                {/* CANCELLED */}
                {order.status === "cancelled" ? (
                  <div className="flex items-center gap-3 my-4">
                    <div className="h-10 w-10 flex items-center justify-center rounded-full bg-red-600 text-white">
                      <X size={20} />
                    </div>
                    <span className="text-red-600 font-semibold text-lg">
                      Order Cancelled
                    </span>
                  </div>
                ) : (
                  <div className="space-y-4 mt-3">
                    {STATUS_STEPS.map((step, index) => {
                      const Icon = step.icon;
                      const activeIndex = getStatusIndex(order.status);
                      const active = index <= activeIndex;

                      return (
                        <div key={step.key} className="flex items-center gap-3">
                          <div
                            className={`h-9 w-9 flex items-center justify-center rounded-full border
                              ${
                                active
                                  ? "bg-green-600 border-green-600 text-white"
                                  : "bg-neutral-100 border-neutral-300 text-neutral-500"
                              }
                            `}
                          >
                            <Icon size={16} />
                          </div>

                          <span
                            className={`text-sm md:text-base font-medium ${
                              active ? "text-green-700" : "text-neutral-500"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <hr className="my-5" />

                {/* ORDER SUMMARY */}
                <div>
                  <h3 className="font-medium text-lg mb-3">Order Summary</h3>

                  {Array.isArray(order.items) && order.items.length > 0 ? (
                    order.items.map((item: any) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm md:text-base py-1"
                      >
                        <span>
                          {item.album?.title || "Album"} (x{item.quantity})
                        </span>
                        <span>₹{item.line_total}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-neutral-500">No items found.</p>
                  )}

                  <div className="flex justify-between font-semibold mt-4 text-lg">
                    <span>Total</span>
                    <span>₹{order.total}</span>
                  </div>

                  {/* ⭐ ADDED THIS NOTE BELOW TOTAL */}
                  <p className="text-xs md:text-sm text-neutral-500 mt-1">
                    ★ Total includes all taxes & delivery charges.
                  </p>
                </div>
              </div>
            )}

            {/* NOT FOUND */}
            {order === null && !loading && (
              <p className="text-center text-red-600 mt-4 text-sm md:text-base">
                Order not found. Please check your order number.
              </p>
            )}
          </>
        )}
      </div>
    </div>
    <Footer />
    </>
  );
}

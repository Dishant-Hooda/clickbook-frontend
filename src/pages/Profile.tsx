// Profile.tsx (UPDATED WITH PAGINATION + CLEAN SEPARATION)

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface UserProfile {
  full_name: string;
  email: string;
  phone_number: string;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

const Profile = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [sortOrder, setSortOrder] = useState("newest");
  const [statusFilter, setStatusFilter] = useState("all");


  const ORDERS_PER_PAGE = 5;

  const navigate = useNavigate();
  const { toast } = useToast();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  // -----------------------------------------------------
  // LOAD PROFILE + ORDERS
  // -----------------------------------------------------
  useEffect(() => {
    if (!user?.phoneNumber) {
      navigate("/auth");
      return;
    }

    async function loadAll() {
      try {
        const profileRes = await api.get(`/api/user/${user.phoneNumber}/`);
        setProfile(profileRes.data);

        const ordersRes = await api.get(`/api/orders/my/${user.phoneNumber}/`);
        setOrders(ordersRes.data);
      } catch (err) {
        console.error(err);
        toast({
          title: "Error",
          description: "Unable to load your profile or orders.",
          variant: "destructive",
        });
      }
    }

    loadAll();
  }, [navigate]);

  // -----------------------------------------------------
  // PAGINATION LOGIC
  // -----------------------------------------------------
  const totalPages = Math.ceil(orders.length / ORDERS_PER_PAGE);
  const startIndex = (page - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = orders.slice(startIndex, startIndex + ORDERS_PER_PAGE);

  // -----------------------------------------------------
  // Save Profile
  // -----------------------------------------------------
  const handleChange = (field: keyof UserProfile, value: string) => {
    if (!profile) return;
    setProfile({ ...profile, [field]: value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setLoading(true);
    try {
      await api.patch(`/api/user/${user.phoneNumber}/`, profile);

      toast({
        title: "Profile Updated",
        description: "Your information has been saved successfully.",
      });
    } catch {
      toast({
        title: "Failed to Save",
        description: "Couldn't update profile. Try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------
  // Logout
  // -----------------------------------------------------
  const handleLogout = () => {
    localStorage.clear();
    toast({
      title: "Logged out",
      description: "You have been signed out.",
    });
    navigate("/");
  };

  if (!profile) return null;

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10 px-3 py-8 flex justify-center">
        <div className="w-full max-w-2xl">
          <Card className="shadow-xl border-0 bg-card/60 backdrop-blur-sm">

            {/* HEADER */}
            <CardHeader className="pb-5">
              <div className="flex justify-between items-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/")}
                  className="flex items-center gap-1 text-muted-foreground"
                >
                  <ArrowLeft className="h-4 w-4" /> Home
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="text-xs sm:text-sm"
                >
                  Logout
                </Button>
              </div>

              <CardTitle className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-green-500 bg-clip-text text-transparent text-center mt-2">
                My Profile
              </CardTitle>

              <p className="text-muted-foreground text-sm text-center">
                Manage your personal details & orders
              </p>
            </CardHeader>

            {/* BODY */}
            <CardContent>
              {/* PROFILE FORM */}
              <form onSubmit={handleSave} className="space-y-6">
                {/* NAME + EMAIL */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <Label>Full Name</Label>
                    <Input
                      value={profile.full_name}
                      onChange={(e) => handleChange("full_name", e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Email</Label>
                    <Input
                      value={profile.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                    />

                  </div>
                </div>

                {/* PHONE */}
                <div className="flex flex-col gap-2">
                  <Label>Phone Number</Label>
                  <Input value={profile.phone_number} disabled />
                </div>

                {/* ADDRESS */}
                <div className="flex flex-col gap-2">
                  <Label>Address Line 1</Label>
                  <Input
                    value={profile.address_line_1 || ""}
                    onChange={(e) => handleChange("address_line_1", e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Address Line 2</Label>
                  <Input
                    value={profile.address_line_2 || ""}
                    onChange={(e) => handleChange("address_line_2", e.target.value)}
                  />
                </div>

                {/* CITY - STATE - PINCODE */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-2">
                    <Label>City</Label>
                    <Input
                      value={profile.city || ""}
                      onChange={(e) => handleChange("city", e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>State</Label>
                    <Input
                      value={profile.state || ""}
                      onChange={(e) => handleChange("state", e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label>Pincode</Label>
                    <Input
                      value={profile.pincode || ""}
                      onChange={(e) => handleChange("pincode", e.target.value)}
                    />
                  </div>
                </div>

                {/* SAVE BUTTON */}
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="gradient"
                    disabled={loading}
                    className="px-8 py-2"
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>

              {/* -----------------------------------------------------
    USER ORDERS SECTION
----------------------------------------------------- */}
              <div className="my-10 border-t border-neutral-300"></div>

              <h2 className="text-2xl font-semibold mb-3">My Orders</h2>

              {/* FILTERS */}
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between mb-4">

                {/* Sort Filter */}
                <select
                  className="border px-3 py-2 rounded-md text-sm"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>

                {/* Status Filter */}
                <select
                  className="border px-3 py-2 rounded-md text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="created">Created</option>
                  <option value="paid">Paid</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* FILTER + SORT + PAGINATION LOGIC */}
              {(() => {
                let filtered = [...orders];

                // Status Filter
                if (statusFilter !== "all") {
                  filtered = filtered.filter((o) => o.status === statusFilter);
                }

                // Sort Filter
                filtered.sort((a, b) => {
                  if (sortOrder === "newest") {
                    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                  }
                  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                });

                const totalPages = Math.ceil(filtered.length / ORDERS_PER_PAGE);
                const pageOrders = filtered.slice(
                  (page - 1) * ORDERS_PER_PAGE,
                  page * ORDERS_PER_PAGE
                );

                return (
                  <>
                    {filtered.length === 0 ? (
                      <p className="text-muted-foreground text-sm">No orders found for this filter.</p>
                    ) : (
                      <>
                        {/* ORDERS LIST */}
                        <div className="space-y-4">
                          {pageOrders.map((order: any) => (
                            <div
                              key={order.id}
                              className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md cursor-pointer"
                              onClick={() =>
                                navigate(`/track-order?order=${order.order_number}`)
                              }
                            >
                              <div className="flex justify-between items-center">
                                <p className="font-medium">Order #{order.order_number}</p>

                                <span
                                  className={`text-xs px-2 py-1 rounded-full ${order.status === "delivered"
                                    ? "bg-green-100 text-green-700"
                                    : order.status === "shipped"
                                      ? "bg-blue-100 text-blue-700"
                                      : order.status === "cancelled"
                                        ? "bg-red-100 text-red-600"
                                        : "bg-yellow-100 text-yellow-700"
                                    }`}
                                >
                                  {order.status.toUpperCase()}
                                </span>
                              </div>

                              <p className="text-sm text-muted-foreground mt-1">
                                {new Date(order.created_at).toLocaleDateString()}
                              </p>

                              <div className="flex justify-between mt-2 text-sm">
                                <p>{order.items.length} item(s)</p>
                                <p className="font-semibold">₹{order.total}</p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* PAGINATION */}
                        <div className="flex justify-between items-center mt-6">
                          <Button
                            variant="outline"
                            disabled={page === 1}
                            onClick={() => setPage(page - 1)}
                          >
                            Previous
                          </Button>

                          <p className="text-sm text-muted-foreground">
                            Page {page} of {totalPages}
                          </p>

                          <Button
                            variant="outline"
                            disabled={page === totalPages}
                            onClick={() => setPage(page + 1)}
                          >
                            Next
                          </Button>
                        </div>
                      </>
                    )}
                  </>
                );
              })()}

            </CardContent>
          </Card>
        </div>
      </div>

      <Footer />
    </>
  );
};

export default Profile;

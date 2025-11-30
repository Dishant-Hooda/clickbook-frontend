import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShoppingCart, ArrowLeft, Trash2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { OrderSummary } from "@/components/OrderSummary";
import CartItem from "@/components/CartItem";
import { api } from "@/lib/api"; // IMPORTANT ✅ using axios instance

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [albums, setAlbums] = useState<any[]>([]);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [pricing, setPricing] = useState({
    base_price: 2100,
    base_pages: 20,
    extra_page_price: 150,
  });

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isLoggedIn = user?.phoneNumber; // Your login system

  // -------------------------
  // LOAD CART + ALBUMS
  // -------------------------
  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    loadEverything();
  }, []);

const loadEverything = async () => {
  try {
    const [albumsRes, cartRes] = await Promise.all([
      api.get("/api/albums/my/"),
      api.get("/api/cart/"),
    ]);

    setAlbums(albumsRes.data);
    setCartItems(cartRes.data.items || []);

  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};


  // -------------------------
  // LOAD PRICING
  // -------------------------
  useEffect(() => {
    api.get("/api/pricing/")
      .then((res) => setPricing(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
  const handler = () => {
    loadEverything();   // reload albums + cart items
  };

  window.addEventListener("cart-updated", handler);
  return () => window.removeEventListener("cart-updated", handler);
}, []);

  const calculatePrice = (album: any) => {
  const count = album.photoCount || album.photos?.length || 0;
  const extraPages = Math.max(0, count - pricing.base_pages);
  return Number(pricing.base_price) + extraPages * Number(pricing.extra_page_price);
};


const selectedAlbums = cartItems
  .filter((it) => selected.includes(it.album))
  .map((it) => {
  const unit = calculatePrice(it.album_detail);
  return {
    cartId: it.id,                      // ✅ REAL CART ITEM ID
    albumId: it.album,                  // optional
    ...it.album_detail,
    quantity: it.quantity,
    unitPrice: unit,
    lineTotal: unit * it.quantity,
  };
});


  const updateQuantity = async (cartId: number, newQty: number) => {
  try {
    await api.post(`/api/cart/update/${cartId}/`, { quantity: newQty });

    setCartItems(prev =>
      prev.map(item =>
        item.id === cartId ? { ...item, quantity: newQty } : item
      )
    );
  } catch (err) {
    console.error(err);
    toast({
      title: "Error",
      description: "Unable to update quantity.",
      variant: "destructive",
    });
  }
};




  const totalPrice = selectedAlbums.reduce(
    (sum, a) => sum + calculatePrice(a),
    0
  );

  const toggleSelect = (albumId: number) => {
    setSelected((prev) =>
      prev.includes(albumId)
        ? prev.filter((id) => id !== albumId)
        : [...prev, albumId]
    );
  };

  const handleDelete = async (cartId: number, albumId: number) => {
    try {
      await api.delete(`/api/cart/remove/${cartId}/`);

      setCartItems((prev) => prev.filter((c) => c.id !== cartId));
      setSelected((prev) => prev.filter((id) => id !== albumId));

      toast({ title: "Removed", description: "Album removed from cart." });
    } catch (err) {
      toast({
        title: "Error",
        description: "Unable to remove album.",
        variant: "destructive",
      });
    }
  };

  // -------------------------
  // RENDER
  // -------------------------

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <ShoppingCart className="h-10 w-10 text-muted-foreground" />
        <p>Please login to view your cart.</p>
        <Button onClick={() => navigate("/auth")}>Login</Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading your cart…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      
      {/* Header */}
      <div className="border-b bg-background/60 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>

            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" /> My Cart
              </h1>
              <p className="text-xs text-muted-foreground">
                {cartItems.length} item(s)
              </p>
            </div>
          </div>

          <Button variant="outline" onClick={() => navigate("/upload")}>
            <Plus className="h-4 w-4 mr-2" /> Create New
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="container mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT: CART ITEMS */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 mx-auto mb-3" />
              <p>Your cart is empty</p>
            </div>
          ) : (
            cartItems.map((entry) => (
             <CartItem
  key={entry.id}
  album={entry.album_detail}
  quantity={entry.quantity}                            // 🔥 NEW
  isSelected={selected.includes(entry.album)}
  onSelect={() => toggleSelect(entry.album)}
  onDelete={() => handleDelete(entry.id, entry.album)}
  onEdit={() => navigate(`/editor/${entry.album}`)}
  onQuantityChange={(newQty) => updateQuantity(entry.id, newQty)}   // 🔥 NEW
/>
            ))
          )}
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <OrderSummary selectedAlbums={selectedAlbums} />



      </div>
    </div>
  );
};

export default Cart;

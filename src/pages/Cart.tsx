import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, ShoppingCart, Edit3, Eye, Trash2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { CartItem } from "@/components/CartItem";
import { OrderSummary } from "@/components/OrderSummary";

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000/"

type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

interface AlbumWithPhotos extends Album {
  photos: AlbumPhoto[];
  photoCount: number;
}

const Cart = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [albums, setAlbums] = useState<AlbumWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlbums, setSelectedAlbums] = useState<string[]>([]);

  useEffect(() => {
    loadCartAlbums();
  }, []);

  const loadCartAlbums = async () => {
    try {
      // Check authentication
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      // Load user's albums
      const { data: albumsData, error: albumsError } = await supabase
        .from('photo_albums')
        .select('*')
        .eq('user_id', session.user.id)
        .order('updated_at', { ascending: false });

      if (albumsError) throw albumsError;

      // Load photos for each album
      const albumsWithPhotos = await Promise.all(
        (albumsData || []).map(async (album) => {
          const { data: photosData, error: photosError } = await supabase
            .from('album_photos')
            .select('*')
            .eq('album_id', album.id)
            .order('sort_order', { ascending: true });

          if (photosError) throw photosError;

          return {
            ...album,
            photos: photosData || [],
            photoCount: photosData?.length || 0
          };
        })
      );

      setAlbums(albumsWithPhotos);
    } catch (error) {
      console.error('Error loading cart:', error);
      toast({
        title: "Error loading cart",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAlbum = (albumId: string, selected: boolean) => {
    if (selected) {
      setSelectedAlbums(prev => [...prev, albumId]);
    } else {
      setSelectedAlbums(prev => prev.filter(id => id !== albumId));
    }
  };

  const handleSelectAll = () => {
    if (selectedAlbums.length === albums.length) {
      setSelectedAlbums([]);
    } else {
      setSelectedAlbums(albums.map(album => album.id));
    }
  };

  const handleDeleteAlbum = async (albumId: string) => {
    try {
      const { error } = await supabase
        .from('photo_albums')
        .delete()
        .eq('id', albumId);

      if (error) throw error;

      setAlbums(prev => prev.filter(album => album.id !== albumId));
      setSelectedAlbums(prev => prev.filter(id => id !== albumId));
      
      toast({
        title: "Album deleted",
        description: "Album has been removed from your cart.",
      });
    } catch (error) {
      console.error('Error deleting album:', error);
      toast({
        title: "Delete failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const selectedAlbumsData = albums.filter(album => selectedAlbums.includes(album.id));
  const [pricing, setPricing] = useState({ base_price: 2100, base_pages: 20, extra_page_price: 150 });

useEffect(() => {
  fetch(`${API_BASE}/api/pricing/`)
    .then(res => res.json())
    .then(setPricing)
    .catch(() => console.warn("Using default pricing"));
}, []);

const calculatePrice = (album: AlbumWithPhotos) => {
  const extraPages = Math.max(0, (album.photoCount || 0) - pricing.base_pages);
  return pricing.base_price + (extraPages * pricing.extra_page_price);
};

const totalPrice = selectedAlbumsData.reduce(
  (sum, album) => sum + calculatePrice(album),
  0
);


  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  };

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    checkAuth().then(setIsAuthenticated);
  }, [albums]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated === false) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
        <div className="border-b bg-background/50 backdrop-blur-sm">
          <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
            <div className="flex items-center gap-2 sm:gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="px-2 sm:px-4">
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back to Home</span>
              </Button>
              <div>
                <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
                  My Cart
                </h1>
              </div>
            </div>
          </div>
        </div>
        
        <div className="container mx-auto px-4 py-16 max-w-2xl">
          <div className="text-center">
            <ShoppingCart className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-4">Please Login to View Your Cart</h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              You need to be logged in to view and manage your photo albums in the cart.
            </p>
            <Button onClick={() => navigate('/auth')} size="lg">
              Login / Sign Up
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <div className="border-b bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 sm:gap-4">
              <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="px-2 sm:px-4">
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back to Home</span>
              </Button>
              <div>
                <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
                  My Cart
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {albums.length} album{albums.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => navigate('/upload')} className="flex-1 sm:flex-none">
                <Plus className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Create New</span>
                <span className="sm:hidden">New</span>
              </Button>
              {selectedAlbums.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    selectedAlbums.forEach(albumId => handleDeleteAlbum(albumId));
                  }}
                  className="flex-1 sm:flex-none"
                >
                  <Trash2 className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Delete Selected</span>
                  <span className="sm:hidden">Delete</span> ({selectedAlbums.length})
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-7xl overflow-x-hidden">
        {albums.length === 0 ? (
          // Empty Cart State
          <div className="text-center py-16">
            <ShoppingCart className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Start creating beautiful photo albums to add them to your cart and order high-quality printed books.
            </p>
            <Button onClick={() => navigate('/upload')} size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Create Your First Album
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-xl font-semibold">Your Albums</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="text-xs sm:text-sm"
                >
                  {selectedAlbums.length === albums.length ? 'Deselect' : 'Select All'}
                </Button>
              </div>

              <div className="space-y-3 sm:space-y-4">
                {albums.map((album) => (
                  <CartItem
                    key={album.id}
                    album={album}
                    isSelected={selectedAlbums.includes(album.id)}
                    onSelect={(selected) => handleSelectAlbum(album.id, selected)}
                    onEdit={() => navigate(`/editor/${album.id}`)}
                    onDelete={() => handleDeleteAlbum(album.id)}
                  />
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24">
                <OrderSummary
                  selectedAlbums={selectedAlbumsData}
                  totalPrice={totalPrice}
                  onCheckout={() => {}}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
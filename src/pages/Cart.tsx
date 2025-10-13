import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShoppingCart, Trash2, Plus, Calendar, Image as ImageIcon, Eye, Edit3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { OrderSummary } from "@/components/OrderSummary";

/** Types */
type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

interface AlbumWithPhotos extends Album {
  photos: AlbumPhoto[];
  photoCount: number;
}

/** Inline, responsive CartItem (vertical on mobile, horizontal on desktop) */
function CartItem({
  album,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  onPreview,
}: {
  album: AlbumWithPhotos;
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  onPreview?: () => void;
}) {
  const cover = album.photos?.[0]?.image_url;

  return (
    <Card
      className={`relative p-4 flex flex-col sm:flex-row sm:items-center gap-4 border hover:shadow-md transition-all ${
        isSelected ? "ring-2 ring-primary" : ""
      }`}
    >
      {/* Checkbox (absolute on mobile to keep card tidy) */}
      <div className="absolute top-3 left-3 sm:static">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e.target.checked)}
          className="h-4 w-4 sm:h-5 sm:w-5 accent-primary"
          aria-label={isSelected ? "Deselect album" : "Select album"}
        />
      </div>

      {/* Cover image */}
      <div className="w-full sm:w-32 md:w-36 aspect-[4/3] rounded-md overflow-hidden flex-shrink-0">
        {cover ? (
          <img src={cover} alt={album.title ?? "Album cover"} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <ImageIcon className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        {/* Title & meta */}
        <div className="pr-8 sm:pr-0">
          <h3 className="text-base sm:text-lg font-semibold truncate">{album.title || "Untitled Album"}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <ImageIcon className="h-3.5 w-3.5" />
              {album.photoCount} photos
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {album.created_at ? new Date(album.created_at).toLocaleDateString() : "—"}
            </span>
          </div>
        </div>

        {/* Badges */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {album.collection_type ? (
            <Badge variant="outline" className="text-[11px] px-2">
              {album.collection_type}
            </Badge>
          ) : null}
          <Badge variant="secondary" className="text-[11px] px-2">Theme</Badge>
        </div>

        {/* Actions */}
        <div className="mt-3 flex flex-col xs:flex-row flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="xs:flex-1"
            onClick={onPreview}
          >
            <Eye className="h-4 w-4 mr-1.5" /> Preview
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="xs:flex-1"
            onClick={onEdit}
          >
            <Edit3 className="h-4 w-4 mr-1.5" /> Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="xs:flex-1"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4 mr-1.5" /> Delete
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function Cart() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [albums, setAlbums] = useState<AlbumWithPhotos[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlbums, setSelectedAlbums] = useState<string[]>([]);

  useEffect(() => {
    loadCartAlbums();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadCartAlbums() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: albumsData, error: albumsError } = await supabase
        .from("photo_albums")
        .select("*")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false });

      if (albumsError) throw albumsError;

      const albumsWithPhotos = await Promise.all(
        (albumsData || []).map(async (album) => {
          const { data: photosData, error: photosError } = await supabase
            .from("album_photos")
            .select("*")
            .eq("album_id", album.id)
            .order("sort_order", { ascending: true });

          if (photosError) throw photosError;

          return {
            ...(album as Album),
            photos: photosData || [],
            photoCount: photosData?.length || 0,
          } as AlbumWithPhotos;
        })
      );

      setAlbums(albumsWithPhotos);
    } catch (error) {
      console.error("Error loading cart:", error);
      toast({
        title: "Error loading cart",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  const handleSelectAlbum = (albumId: string, selected: boolean) => {
    setSelectedAlbums((prev) => (selected ? [...prev, albumId] : prev.filter((id) => id !== albumId)));
  };

  const handleSelectAll = () => {
    setSelectedAlbums((prev) => (prev.length === albums.length ? [] : albums.map((a) => a.id)));
  };

  const handleDeleteAlbum = async (albumId: string) => {
    try {
      const { error } = await supabase.from("photo_albums").delete().eq("id", albumId);
      if (error) throw error;
      setAlbums((prev) => prev.filter((a) => a.id !== albumId));
      setSelectedAlbums((prev) => prev.filter((id) => id !== albumId));
      toast({ title: "Album deleted", description: "Removed from your cart." });
    } catch (error) {
      console.error("Delete error:", error);
      toast({ title: "Delete failed", description: "Please try again.", variant: "destructive" });
    }
  };

  const selectedAlbumsData = useMemo(() => albums.filter((a) => selectedAlbums.includes(a.id)), [albums, selectedAlbums]);
  const totalPrice = useMemo(() => selectedAlbumsData.length * 29.99, [selectedAlbumsData]);

  const handleCheckout = () => {
    // TODO: integrate your checkout here
    toast({
      title: "Proceeding to checkout",
      description: `${selectedAlbumsData.length} album(s) • $${totalPrice.toFixed(2)}`,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading your cart…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10 pb-[calc(env(safe-area-inset-bottom)+72px)] lg:pb-0">
      {/* Header */}
      <div className="border-b bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/50 sticky top-0 z-40">
        <div className="container mx-auto px-3 sm:px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <Button variant="ghost" size="sm" className="px-2" onClick={() => navigate("/")}> 
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              <span className="hidden xs:inline">Home</span>
            </Button>

            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6 shrink-0" />
                <span className="truncate">My Cart</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {albums.length} album{albums.length === 1 ? "" : "s"} ready to order
              </p>
            </div>

            {/* Desktop actions */}
            <div className="hidden lg:flex items-center gap-2 ml-auto">
              <Button variant="outline" onClick={() => navigate("/upload")} size="sm">
                <Plus className="h-4 w-4 mr-2" /> Create New
              </Button>
              {selectedAlbums.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => selectedAlbums.forEach((id) => handleDeleteAlbum(id))}
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Delete Selected ({selectedAlbums.length})
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-3 sm:px-4 py-6 sm:py-8 max-w-7xl">
        {albums.length === 0 ? (
          <div className="text-center py-14 sm:py-16">
            <ShoppingCart className="h-14 w-14 sm:h-16 sm:w-16 text-muted-foreground mx-auto mb-5" />
            <h2 className="text-xl sm:text-2xl font-bold mb-3">Your cart is empty</h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-6 max-w-md mx-auto px-2">
              Start creating beautiful photo albums to add them to your cart and order high-quality printed books.
            </p>
            <Button onClick={() => navigate("/upload")} size="lg">
              <Plus className="h-5 w-5 mr-2" /> Create Your First Album
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Items */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h2 className="text-lg sm:text-xl font-semibold">Your Albums</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleSelectAll}>
                    {selectedAlbums.length === albums.length ? "Deselect All" : "Select All"}
                  </Button>
                  <Button variant="outline" size="sm" className="sm:hidden" onClick={() => navigate("/upload")}> 
                    <Plus className="h-4 w-4 mr-2" /> New
                  </Button>
                </div>
              </div>

              {albums.map((album) => (
                <CartItem
                  key={album.id}
                  album={album}
                  isSelected={selectedAlbums.includes(album.id)}
                  onSelect={(selected) => handleSelectAlbum(album.id, selected)}
                  onEdit={() => navigate(`/editor/${album.id}`)}
                  onDelete={() => handleDeleteAlbum(album.id)}
                  onPreview={() => navigate(`/preview/${album.id}`)}
                />
              ))}
            </div>

            {/* Summary: sticky only on desktop */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24">
                <OrderSummary selectedAlbums={selectedAlbumsData} totalPrice={totalPrice} onCheckout={handleCheckout} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile bottom checkout bar */}
      {albums.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-50">
          <div className="border-t bg-background/95 supports-[backdrop-filter]:bg-background/80 backdrop-blur px-3 py-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="text-sm font-medium">{selectedAlbumsData.length} selected</div>
                <div className="text-xs text-muted-foreground">Total ${totalPrice.toFixed(2)}</div>
              </div>
              {selectedAlbums.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => selectedAlbums.forEach((id) => handleDeleteAlbum(id))}
                  className="mr-2"
                >
                  <Trash2 className="h-4 w-4 mr-1.5" /> Remove
                </Button>
              )}
              <Button size="sm" onClick={handleCheckout} disabled={selectedAlbums.length === 0}>
                Checkout
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
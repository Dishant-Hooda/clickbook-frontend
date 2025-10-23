import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { 
  ArrowLeft, 
  Eye, 
  Edit3,
  Calendar,
  Palette,
  ShoppingCart,
  Download,
  GripVertical
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { CoverEditor } from "@/components/CoverEditor";
import { BookPreview } from "@/components/BookPreview";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";

type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

const fontOptions = [
  { value: "playfair", label: "Playfair Display", family: "Playfair Display, serif" },
  { value: "montserrat", label: "Montserrat", family: "Montserrat, sans-serif" },
  { value: "dancing", label: "Dancing Script", family: "Dancing Script, cursive" },
  { value: "lora", label: "Lora", family: "Lora, serif" },
  { value: "pacifico", label: "Pacifico", family: "Pacifico, cursive" },
  { value: "roboto", label: "Roboto", family: "Roboto, sans-serif" },
  { value: "crimson", label: "Crimson Text", family: "Crimson Text, serif" },
  { value: "vibes", label: "Great Vibes", family: "Great Vibes, cursive" },
];

const colorOptions = [
  { value: "shield", label: "Shield", color: "#1E40AF" },
  { value: "armor", label: "Armor", color: "#DC2626" },
  { value: "moonlit", label: "Moonlit", color: "#9333EA" },
  { value: "ocean", label: "Ocean", color: "#0EA5E9" },
  { value: "cashmere", label: "Cashmere", color: "#F3F4F6" },
  { value: "lilac", label: "Lilac", color: "#C084FC" },
  { value: "snow", label: "Snow", color: "#FFFFFF" },
  { value: "sage", label: "Sage", color: "#84CC16" },
  { value: "daydream", label: "Daydream", color: "#60A5FA" },
];

// Helper function to create individual pages (1 photo per page initially) + last page
const createIndividualPages = (photos: AlbumPhoto[]) => {
  const photoPages = photos.map(photo => [photo]);
  // Add an empty last page
  photoPages.push([]);
  return photoPages;
};

const Editor = () => {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedFont, setSelectedFont] = useState("playfair");
  const [selectedColor, setSelectedColor] = useState("shield");
  const [albumDate, setAlbumDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [addPageModalOpen, setAddPageModalOpen] = useState(false);
  const [coverEditorOpen, setCoverEditorOpen] = useState(false);
  const [bookPreviewOpen, setBookPreviewOpen] = useState(false);
  const [textColor, setTextColor] = useState("white");
  const [showDate, setShowDate] = useState(true);
  const [pageColor, setPageColor] = useState("#FFFFFF");
  const [coverLayout, setCoverLayout] = useState("classic");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!albumId) {
      navigate('/upload');
      return;
    }

    loadAlbumData();
  }, [albumId]);

  const loadAlbumData = async () => {
    try {
      // Check authentication
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
        return;
      }

      // Load album
      const { data: albumData, error: albumError } = await supabase
        .from('photo_albums')
        .select('*')
        .eq('id', albumId)
        .maybeSingle();

      if (albumError) throw albumError;

      if (!albumData) {
        toast({
          title: "Album not found",
          description: "The album you're looking for doesn't exist.",
          variant: "destructive",
        });
        navigate('/');
        return;
      }

      // Check if user owns this album
      if (albumData.user_id !== session.user.id) {
        toast({
          title: "Access denied",
          description: "You don't have permission to edit this album.",
          variant: "destructive",
        });
        navigate('/');
        return;
      }

      setAlbum(albumData);

      // Parse cover settings from description if available
      if (albumData.description) {
        try {
          const coverSettings = JSON.parse(albumData.description);
          if (coverSettings.font) setSelectedFont(coverSettings.font);
          if (coverSettings.color) setSelectedColor(coverSettings.color);
          if (coverSettings.date) setAlbumDate(coverSettings.date);
          if (coverSettings.textColor) setTextColor(coverSettings.textColor);
          if (coverSettings.showDate !== undefined) setShowDate(coverSettings.showDate);
          if (coverSettings.pageColor) setPageColor(coverSettings.pageColor);
          if (coverSettings.coverLayout) setCoverLayout(coverSettings.coverLayout);
        } catch (error) {
          // Invalid JSON, ignore
        }
      }

      // Load photos
      const { data: photosData, error: photosError } = await supabase
        .from('album_photos')
        .select('*')
        .eq('album_id', albumId)
        .order('sort_order', { ascending: true });

      if (photosError) throw photosError;

      setPhotos(photosData || []);
    } catch (error) {
      console.error('Error loading album:', error);
      toast({
        title: "Error loading album",
        description: "Please try again later.",
        variant: "destructive",
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const updateAlbum = async (updates: Partial<Album>) => {
    if (!album) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('photo_albums')
        .update(updates)
        .eq('id', album.id);

      if (error) throw error;

      setAlbum(prev => prev ? { ...prev, ...updates } : null);
      
      toast({
        title: "Album updated",
        description: "Your changes have been saved.",
      });
    } catch (error) {
      console.error('Error updating album:', error);
      toast({
        title: "Update failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePageClick = (pageIndex: number) => {
    navigate(`/page-editor/${albumId}/${pageIndex}`);
  };

  const handlePhotoSelect = async (photo: AlbumPhoto) => {
    // When a photo is selected from the gallery modal, add it as a new page
    if (!album) return;

    try {
      // Get the current highest sort_order to insert before last page
      const { data: existingPhotos } = await supabase
        .from('album_photos')
        .select('sort_order')
        .eq('album_id', album.id)
        .order('sort_order', { ascending: false })
        .limit(1);

      const nextSortOrder = existingPhotos && existingPhotos.length > 0 
        ? existingPhotos[0].sort_order + 1 
        : 0;

      // Create a new album_photos record for this photo as a new page
      const { error } = await supabase
        .from('album_photos')
        .insert({
          album_id: album.id,
          image_url: photo.image_url,
          sort_order: nextSortOrder
        });

      if (error) throw error;

      toast({
        title: "New page added!",
        description: "The photo has been added as a new page to your album.",
      });

      // Reload album data to show new page
      loadAlbumData();
      
    } catch (error) {
      console.error('Error adding new page:', error);
      toast({
        title: "Failed to add page",
        description: "There was an error adding the new page. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCoverSave = async (coverData: {
    title: string;
    selectedFont: string;
    selectedColor: string;
    albumDate: string;
    spineTitle: string;
    showMonthTag: boolean;
    textColor: string;
    showDate: boolean;
    coverLayout: string;
  }) => {
    if (!album) return;

    try {
      // Update album title
      await updateAlbum({ 
        title: coverData.title,
        description: JSON.stringify({
          font: coverData.selectedFont,
          color: coverData.selectedColor,
          date: coverData.albumDate,
          spineTitle: coverData.spineTitle,
          showMonthTag: coverData.showMonthTag,
          textColor: coverData.textColor,
          showDate: coverData.showDate,
          coverLayout: coverData.coverLayout,
        })
      });
      
      // Update local state
      setSelectedFont(coverData.selectedFont);
      setSelectedColor(coverData.selectedColor);
      setAlbumDate(coverData.albumDate);
      setTextColor(coverData.textColor);
      setShowDate(coverData.showDate);
      setCoverLayout(coverData.coverLayout);

      toast({
        title: "Cover updated",
        description: "Your cover design has been saved.",
      });
    } catch (error) {
      console.error('Error saving cover:', error);
      toast({
        title: "Save failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadPdf = async () => {
    if (!albumId) return;
    
    setGeneratingPdf(true);
    try {
      toast({
        title: "Generating PDF",
        description: "Please wait while we create your album PDF...",
      });

      const { data, error } = await supabase.functions.invoke('generate-album-pdf', {
        body: { albumId },
      });

      if (error) throw error;

      // The edge function returns the PDF as binary data
      // Convert the response to a blob
      const blob = new Blob([new Uint8Array(data)], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      
      // Create download link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = `${album?.title || 'album'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "PDF Downloaded",
        description: "Your album PDF has been downloaded successfully.",
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: "PDF Generation Failed",
        description: "There was an error generating your PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleLongPressStart = (pageIndex: number, e: React.TouchEvent | React.MouseEvent) => {
    // Don't allow dragging the last page (branding page)
    if (pageIndex === pages.length - 1) return;

    longPressTimer.current = setTimeout(() => {
      setIsLongPress(true);
      setDraggedIndex(pageIndex);
      
      // Trigger drag for desktop by simulating dragstart
      if ('touches' in e === false) {
        const target = e.currentTarget as HTMLElement;
        target.setAttribute('draggable', 'true');
        
        // Create and dispatch a drag event
        const dragEvent = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        });
        target.dispatchEvent(dragEvent);
      }
      
      toast({
        title: "Drag to Reorder",
        description: "Move the page to your desired position",
      });
    }, 500); // 500ms long press
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleDragStart = (e: React.DragEvent, pageIndex: number) => {
    // Don't allow dragging the last page
    if (pageIndex === pages.length - 1) {
      e.preventDefault();
      return;
    }
    setDraggedIndex(pageIndex);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, pageIndex: number) => {
    e.preventDefault();
    // Don't allow dropping on the last page
    if (pageIndex === pages.length - 1) return;
    
    setDragOverIndex(pageIndex);
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex || dropIndex === pages.length - 1) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      setIsLongPress(false);
      return;
    }

    await reorderPages(draggedIndex, dropIndex);
    setDraggedIndex(null);
    setDragOverIndex(null);
    setIsLongPress(false);
  };

  const handleTouchMove = (e: React.TouchEvent, pageIndex: number) => {
    if (!isLongPress || draggedIndex !== pageIndex) return;

    const touch = e.touches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    const pageCard = element?.closest('[data-page-index]');
    
    if (pageCard) {
      const newIndex = parseInt(pageCard.getAttribute('data-page-index') || '0');
      if (newIndex !== pages.length - 1) {
        setDragOverIndex(newIndex);
      }
    }
  };

  const handleTouchEnd = async () => {
    if (!isLongPress || draggedIndex === null || dragOverIndex === null) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      setIsLongPress(false);
      return;
    }

    if (draggedIndex !== dragOverIndex && dragOverIndex !== pages.length - 1) {
      await reorderPages(draggedIndex, dragOverIndex);
    }
    
    setDraggedIndex(null);
    setDragOverIndex(null);
    setIsLongPress(false);
  };

  const reorderPages = async (fromIndex: number, toIndex: number) => {
    if (!album) return;

    try {
      const reorderedPhotos = [...photos];
      const [movedPhoto] = reorderedPhotos.splice(fromIndex, 1);
      reorderedPhotos.splice(toIndex, 0, movedPhoto);

      // Update sort_order for all affected photos
      const updates = reorderedPhotos.map((photo, index) => ({
        id: photo.id,
        sort_order: index,
      }));

      // Update in database
      for (const update of updates) {
        const { error } = await supabase
          .from('album_photos')
          .update({ sort_order: update.sort_order })
          .eq('id', update.id);

        if (error) throw error;
      }

      // Update local state
      setPhotos(reorderedPhotos);

      toast({
        title: "Pages Reordered",
        description: "Your pages have been rearranged successfully.",
      });
    } catch (error) {
      console.error('Error reordering pages:', error);
      toast({
        title: "Reorder Failed",
        description: "Failed to reorder pages. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your album...</p>
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Album not found</p>
          <Button onClick={() => navigate('/')} className="mt-4">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  const pages = createIndividualPages(photos);
  const coverPhoto = photos[0];
  const selectedTextColorData = colorOptions.find(c => c.value === textColor);
  const currentTextColor = selectedTextColorData?.color || '#FFFFFF';

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <div className="border-b bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate('/')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{album.title}</h1>
                <p className="text-sm text-muted-foreground">
                  {photos.length} photo{photos.length === 1 ? '' : 's'} • {pages.length} page{pages.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => {
                // Refresh album data before opening preview to show latest edited images
                loadAlbumData().then(() => setBookPreviewOpen(true));
              }}>
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleDownloadPdf}
                disabled={generatingPdf || photos.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                {generatingPdf ? "Generating..." : "Download PDF"}
              </Button>
              <Button 
                size="sm" 
                onClick={() => navigate('/cart')}
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Order Now
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Book Cover Preview */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Book Cover</h2>
            <Button variant="outline" size="sm" onClick={() => setCoverEditorOpen(true)}>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Cover
            </Button>
          </div>
          
          <div className="flex justify-center mb-8">
            <div className="relative">
              {/* Book Cover */}
              <div 
                className="w-96 h-80 rounded-lg shadow-2xl overflow-hidden border-4 border-white"
                style={{
                  background: coverLayout === 'cover' || coverLayout === 'contain'
                    ? '#FFFFFF'
                    : `linear-gradient(135deg, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}dd)`,
                  transform: 'perspective(1000px) rotateY(-5deg)',
                }}
              >
                {/* Classic Layout - Title on Top */}
                {coverLayout === 'classic' && (
                  <div className="p-6 h-full flex flex-col">
                    <div className="text-center mb-4">
                      <h3 
                        className="text-2xl font-bold mb-2"
                        style={{ 
                          color: currentTextColor,
                          fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
                        }}
                      >
                        {album.title}
                      </h3>
                      {showDate && (
                        <p className="text-sm opacity-80" style={{ color: currentTextColor }}>
                          {albumDate}
                        </p>
                      )}
                    </div>
                    
                    {coverPhoto && (() => {
                      let transformData = null;
                      
                      // Parse saved transformation data from caption field
                      if (coverPhoto.caption) {
                        try {
                          const savedData = JSON.parse(coverPhoto.caption);
                          if (savedData.canvasData) {
                            transformData = savedData.canvasData;
                          }
                        } catch {
                          // Not JSON, ignore
                        }
                      }

                      if (transformData) {
                        return (
                          <div className="flex-1 bg-white overflow-hidden shadow-lg relative">
                            <img
                              src={coverPhoto.image_url}
                              alt="Cover"
                              style={{
                                position: 'absolute',
                                left: `${(transformData.left / 576) * 100}%`,
                                top: `${(transformData.top / 384) * 100}%`,
                                width: `${(transformData.width * transformData.scaleX / 576) * 100}%`,
                                height: `${(transformData.height * transformData.scaleY / 384) * 100}%`,
                                transform: `
                                  rotate(${transformData.angle || 0}deg)
                                  scaleX(${transformData.flipX ? -1 : 1})
                                  scaleY(${transformData.flipY ? -1 : 1})
                                `,
                                transformOrigin: 'center center',
                                objectFit: 'cover'
                              }}
                            />
                          </div>
                        );
                      } else {
                        return (
                          <div className="flex-1 bg-white overflow-hidden shadow-lg">
                            <img
                              src={coverPhoto.image_url}
                              alt="Cover"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        );
                      }
                    })()}
                  </div>
                )}

                {/* Cover - Full Cover Image */}
                {coverLayout === 'cover' && coverPhoto && (
                  <div className="h-full">
                    <img
                      src={coverPhoto.image_url}
                      alt="Cover"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Contain - Image Only Without Title */}
                {coverLayout === 'contain' && coverPhoto && (
                  <div className="h-full bg-white p-6">
                    <img
                      src={coverPhoto.image_url}
                      alt="Cover"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Cover Layout Selection */}
          <div className="mb-6">
            <Label className="text-sm font-medium mb-3 block">Cover Layout</Label>
            <div className="grid grid-cols-3 gap-4">
              {/* Classic Layout */}
              <button
                onClick={async () => {
                  setCoverLayout("classic");
                  await updateAlbum({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle: "ClickBook",
                      showMonthTag: false,
                      textColor: textColor,
                      showDate: showDate,
                      coverLayout: "classic",
                    })
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${
                  coverLayout === 'classic' 
                    ? 'border-primary bg-primary/5' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="h-32 bg-gray-100 relative">
                  {coverPhoto && (
                    <div className="h-full flex flex-col" style={{ backgroundColor: colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF' }}>
                      <div className="p-2 text-center">
                        <div className="text-xs font-bold mb-1" style={{ color: currentTextColor }}>Title</div>
                      </div>
                      <div className="flex-1 mx-2 mb-2 bg-white/90">
                        <img src={coverPhoto.image_url} alt="" className="w-full h-full object-contain" />
                      </div>
                    </div>
                  )}
                  {!coverPhoto && (
                    <div className="h-full flex flex-col" style={{ backgroundColor: colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF' }}>
                      <div className="p-2 text-center">
                        <div className="text-xs font-bold mb-1" style={{ color: currentTextColor }}>Title</div>
                      </div>
                      <div className="flex-1 mx-2 mb-2 bg-white/20 border border-dashed border-white/40"></div>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-white">
                  <div className="text-sm font-semibold mb-1">Title on Top</div>
                  <div className="text-xs text-muted-foreground">Title at top, image below</div>
                </div>
              </button>

              {/* Cover Layout */}
              <button
                onClick={async () => {
                  setCoverLayout("cover");
                  await updateAlbum({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle: "ClickBook",
                      showMonthTag: false,
                      textColor: textColor,
                      showDate: showDate,
                      coverLayout: "cover",
                    })
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${
                  coverLayout === 'cover' 
                    ? 'border-primary bg-primary/5' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="h-32 bg-gray-100 relative">
                  {coverPhoto ? (
                    <img src={coverPhoto.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full bg-gray-300 flex items-center justify-center">
                      <span className="text-xs text-gray-500">No image</span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-white">
                  <div className="text-sm font-semibold mb-1">Cover</div>
                  <div className="text-xs text-muted-foreground">Full cover image (fills entire page)</div>
                </div>
              </button>

              {/* Contain Layout */}
              <button
                onClick={async () => {
                  setCoverLayout("contain");
                  await updateAlbum({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle: "ClickBook",
                      showMonthTag: false,
                      textColor: textColor,
                      showDate: showDate,
                      coverLayout: "contain",
                    })
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${
                  coverLayout === 'contain' 
                    ? 'border-primary bg-primary/5' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="h-32 bg-gray-100 relative">
                  {coverPhoto ? (
                    <div className="h-full bg-white p-2">
                      <img src={coverPhoto.image_url} alt="" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="h-full bg-white flex items-center justify-center">
                      <span className="text-xs text-gray-500">No image</span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-white">
                  <div className="text-sm font-semibold mb-1">Contain (No Title)</div>
                  <div className="text-xs text-muted-foreground">Image contained without title</div>
                </div>
              </button>
            </div>
          </div>

          {/* Cover Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block">Book Title ({album.title.length}/50)</Label>
                <Input
                  value={album.title}
                  onChange={(e) => setAlbum(prev => prev ? { ...prev, title: e.target.value.slice(0, 50) } : null)}
                  onBlur={() => updateAlbum({ title: album.title })}
                  className="w-full"
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block">Font Style</Label>
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                  {fontOptions.map((font) => (
                    <Button
                      key={font.value}
                      variant={selectedFont === font.value ? "default" : "outline"}
                      size="sm"
                      onClick={async () => {
                        setSelectedFont(font.value);
                        // Auto-save font selection
                        await updateAlbum({
                          description: JSON.stringify({
                            font: font.value,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle: "ClickBook",
                            showMonthTag: false,
                            textColor: textColor,
                            showDate: showDate,
                            coverLayout: coverLayout,
                          })
                        });
                      }}
                      className="text-xs h-auto py-2"
                      style={{ fontFamily: font.family }}
                    >
                      {font.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date (Optional)
                </Label>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="showDateMain"
                      checked={showDate}
                      onChange={async (e) => {
                        const newShowDate = e.target.checked;
                        setShowDate(newShowDate);
                        // Auto-save show date setting
                        await updateAlbum({
                          description: JSON.stringify({
                            font: selectedFont,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle: "ClickBook",
                            showMonthTag: false,
                            textColor: textColor,
                            showDate: newShowDate,
                            coverLayout: coverLayout,
                          })
                        });
                      }}
                      className="rounded"
                    />
                    <Label htmlFor="showDateMain" className="text-sm">Show Date on Cover</Label>
                  </div>
                  {showDate && (
                    <Input
                      type="date"
                      value={albumDate}
                      onChange={(e) => setAlbumDate(e.target.value)}
                      onBlur={async () => {
                        // Auto-save date when user finishes editing
                        await updateAlbum({
                          description: JSON.stringify({
                            font: selectedFont,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle: "ClickBook",
                            showMonthTag: false,
                            textColor: textColor,
                            showDate: showDate,
                            coverLayout: coverLayout,
                          })
                        });
                      }}
                      className="w-full"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Color Palette */}
          <Card className="mt-4">
            <CardContent className="p-4">
              <Label className="text-sm font-medium mb-3 block flex items-center gap-2">
                <Palette className="h-4 w-4" />
                Color
              </Label>
              <div className="grid grid-cols-9 gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    onClick={async () => {
                      setSelectedColor(color.value);
                      // Auto-save color selection
                      await updateAlbum({
                        description: JSON.stringify({
                          font: selectedFont,
                          color: color.value,
                          date: albumDate,
                          spineTitle: "ClickBook",
                          showMonthTag: false,
                          textColor: textColor,
                          showDate: showDate,
                        })
                      });
                    }}
                    className={`w-12 h-12 rounded-full border-4 transition-all ${
                      selectedColor === color.value ? 'border-gray-800 scale-110' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color.color }}
                    title={color.label}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pages Section */}
        <div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Pages</h2>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <GripVertical className="h-4 w-4" />
                Long press and drag to reorder pages
              </p>
            </div>
          </div>
          
          {pages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No pages yet. Upload some photos to get started.</p>
              <Button onClick={() => navigate('/upload')}>
                Upload Photos
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-6">
              {pages.map((pagePhotos, pageIndex) => {
                const isLastPage = pageIndex === pages.length - 1;
                const isDragging = draggedIndex === pageIndex;
                const isDragOver = dragOverIndex === pageIndex;
                
                return (
                  <Card 
                    key={pageIndex}
                    data-page-index={pageIndex}
                    draggable={!isLastPage}
                    onDragStart={(e) => {
                      // Only allow drag if long press is active
                      if (!isLongPress || isLastPage) {
                        e.preventDefault();
                        return;
                      }
                      handleDragStart(e, pageIndex);
                    }}
                    onDragOver={(e) => handleDragOver(e, pageIndex)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, pageIndex)}
                    onMouseDown={(e) => !isLastPage && handleLongPressStart(pageIndex, e)}
                    onMouseUp={handleLongPressEnd}
                    onMouseLeave={handleLongPressEnd}
                    onTouchStart={(e) => !isLastPage && handleLongPressStart(pageIndex, e)}
                    onTouchMove={(e) => handleTouchMove(e, pageIndex)}
                    onTouchEnd={handleTouchEnd}
                    className={`cursor-pointer hover:shadow-lg transition-all ${
                      isDragging ? 'opacity-50 scale-95' : ''
                    } ${
                      isDragOver && !isLastPage ? 'ring-2 ring-primary scale-105' : ''
                    } ${
                      isLastPage ? '' : 'select-none'
                    }`}
                    onClick={(e) => {
                      // Only navigate if not in drag mode
                      if (!isLongPress) {
                        handlePageClick(pageIndex);
                      }
                    }}
                  >
                    <CardContent className="p-4 relative">
                      {!isLastPage && (
                        <div className="absolute top-2 right-2 z-10 bg-background/80 rounded-full p-1 opacity-60 hover:opacity-100 transition-opacity">
                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="aspect-[3/2] bg-gray-100 overflow-hidden mb-3 border-2 border-gray-200">
                        {isLastPage ? (
                          <div 
                            className="w-full h-full flex flex-col items-center justify-center text-white relative overflow-hidden"
                            style={{
                              background: `linear-gradient(135deg, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}dd)`,
                            }}
                          >
                            <div className="text-center z-10">
                              <div className="text-3xl font-bold mb-2"
                                style={{ fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif' }}
                              >
                                ClickBook
                              </div>
                              <div className="text-sm opacity-90">Creating memories that last forever</div>
                            </div>
                          </div>
                        ) : pagePhotos[0] ? (
                          (() => {
                            const photo = pagePhotos[0];
                            let transformData = null;
                            
                            // Parse saved transformation data from caption field
                            if (photo.caption) {
                              try {
                                const savedData = JSON.parse(photo.caption);
                                if (savedData.canvasData) {
                                  transformData = savedData.canvasData;
                                }
                              } catch {
                                // Not JSON, ignore
                              }
                            }

                            if (transformData) {
                              return (
                                <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: pageColor }}>
                                  <img
                                    src={photo.image_url}
                                    alt={`Page ${pageIndex + 1}`}
                                     style={{
                                      position: 'absolute',
                                      left: `${(transformData.left / 576) * 100}%`,
                                      top: `${(transformData.top / 384) * 100}%`,
                                      width: `${(transformData.width * transformData.scaleX / 576) * 100}%`,
                                      height: `${(transformData.height * transformData.scaleY / 384) * 100}%`,
                                      transform: `
                                        rotate(${transformData.angle || 0}deg)
                                        scaleX(${transformData.flipX ? -1 : 1})
                                        scaleY(${transformData.flipY ? -1 : 1})
                                      `,
                                      transformOrigin: 'center center',
                                      objectFit: 'cover'
                                    }}
                                  />
                                </div>
                              );
                            } else {
                              return (
                                <img
                                  src={photo.image_url}
                                  alt={`Page ${pageIndex + 1}`}
                                  className="w-full h-full object-cover"
                                  style={{ backgroundColor: pageColor }}
                                />
                              );
                            }
                          })()
                        ) : (
                          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                            <span className="text-gray-400">Empty Page</span>
                          </div>
                        )}
                      </div>
                      <p className="text-center text-sm font-medium">
                        {isLastPage ? "Last Page" : `Page ${pageIndex + 1}`}
                      </p>
                      <p className="text-center text-xs text-muted-foreground">
                        {isLastPage ? "ClickBook branding" : `${pagePhotos.length} photo${pagePhotos.length === 1 ? '' : 's'}`}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
              
              {/* Add New Page Option - before last page */}
              <Card 
                className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-primary/30 hover:border-primary/60"
                onClick={() => setAddPageModalOpen(true)}
              >
                <CardContent className="p-4">
                  <div className="aspect-[3/2] bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg overflow-hidden mb-3 border-2 border-dashed border-primary/20 flex items-center justify-center">
                    <div className="text-center text-primary">
                      <div className="text-4xl mb-2">➕</div>
                      <div className="text-sm font-medium">Add New Page</div>
                      <div className="text-xs opacity-70">Upload images</div>
                    </div>
                  </div>
                  <p className="text-center text-sm font-medium text-primary">
                    Add New Page
                  </p>
                  <p className="text-center text-xs text-muted-foreground">
                    Upload images for new pages
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Photo Gallery Modal for Adding New Pages */}
        <PhotoGalleryModal
          isOpen={addPageModalOpen}
          onClose={() => setAddPageModalOpen(false)}
          albumId={albumId || ""}
          onPhotoSelect={handlePhotoSelect}
        />

        {/* Cover Editor */}
        <CoverEditor
          isOpen={coverEditorOpen}
          onClose={() => setCoverEditorOpen(false)}
          album={album}
          coverPhoto={coverPhoto?.image_url}
          onSave={handleCoverSave}
        />

        {/* Book Preview */}
        <BookPreview
          isOpen={bookPreviewOpen}
          onClose={() => setBookPreviewOpen(false)}
          album={album}
          photos={photos}
        />
      </div>
    </div>
  );
};

export default Editor;
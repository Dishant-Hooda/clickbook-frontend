import { useEffect, useState } from "react";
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
  Download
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
  { value: "soft", label: "Soft", color: "#F472B6" },
  { value: "desert", label: "Desert", color: "#A3A3A3" },
  { value: "mint", label: "Mint", color: "#10B981" },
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
  const [generatingPdf, setGeneratingPdf] = useState(false);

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
        })
      });
      
      // Update local state
      setSelectedFont(coverData.selectedFont);
      setSelectedColor(coverData.selectedColor);
      setAlbumDate(coverData.albumDate);
      setTextColor(coverData.textColor);
      setShowDate(coverData.showDate);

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
              {/* <Button 
                variant="outline" 
                size="sm" 
                onClick={handleDownloadPdf}
                disabled={generatingPdf || photos.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                {generatingPdf ? "Generating..." : "Download PDF"}
              </Button> */}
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
                  background: `linear-gradient(135deg, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}, ${colorOptions.find(c => c.value === selectedColor)?.color || '#1E40AF'}dd)`,
                  transform: 'perspective(1000px) rotateY(-5deg)',
                }}
              >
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
                        <div className="flex-1 bg-white rounded-lg overflow-hidden shadow-lg relative">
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
                        <div className="flex-1 bg-white rounded-lg overflow-hidden shadow-lg">
                          <img
                            src={coverPhoto.image_url}
                            alt="Cover"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>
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
          <h2 className="text-2xl font-bold mb-6">Pages</h2>
          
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
                
                return (
                  <Card 
                    key={pageIndex} 
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => handlePageClick(pageIndex)}
                  >
                    <CardContent className="p-4">
                      <div className="aspect-[3/2] bg-gray-100 rounded-lg overflow-hidden mb-3 border-2 border-gray-200">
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
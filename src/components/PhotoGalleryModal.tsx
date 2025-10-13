import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, X, Plus, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";

type AlbumPhoto = Tables<"album_photos">;

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId: string;
  onPhotoSelect: (photo: AlbumPhoto) => void;
  selectedPhotoId?: string;
}

export const PhotoGalleryModal = ({ 
  isOpen, 
  onClose, 
  albumId, 
  onPhotoSelect, 
  selectedPhotoId 
}: PhotoGalleryModalProps) => {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      loadPhotos();
    }
  }, [isOpen, albumId]);

  const loadPhotos = async () => {
    setLoading(true);
    try {
      const { data: photosData, error } = await supabase
        .from('album_photos')
        .select('*')
        .eq('album_id', albumId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPhotos(photosData || []);
    } catch (error) {
      console.error('Error loading photos:', error);
      toast({
        title: "Error loading photos",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length !== files.length) {
      toast({
        title: "Invalid files detected",
        description: "Only image files are allowed.",
        variant: "destructive",
      });
    }
    
    setSelectedFiles(imageFiles);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUploadNewImages = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    try {
      // Check if user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Authentication required",
          description: "Please sign in to upload images.",
          variant: "destructive",
        });
        return;
      }

      // Get the current highest sort_order
      const { data: existingPhotos } = await supabase
        .from('album_photos')
        .select('sort_order')
        .eq('album_id', albumId)
        .order('sort_order', { ascending: false })
        .limit(1);

      const nextSortOrder = existingPhotos && existingPhotos.length > 0 
        ? existingPhotos[0].sort_order + 1 
        : photos.length;

      // Upload files to storage and create album_photos records
      const uploadPromises = selectedFiles.map(async (file, index) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${albumId}/gallery-${Date.now()}-${index}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('album-photos')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('album-photos')
          .getPublicUrl(fileName);

        const { data: photoData, error: dbError } = await supabase
          .from('album_photos')
          .insert({
            album_id: albumId,
            image_url: publicUrl,
            sort_order: nextSortOrder + index
          })
          .select()
          .single();

        if (dbError) throw dbError;
        return photoData;
      });

      const newPhotos = await Promise.all(uploadPromises);

      toast({
        title: "Images uploaded!",
        description: `${selectedFiles.length} image${selectedFiles.length === 1 ? '' : 's'} uploaded successfully.`,
      });

      // Clear selected files and reload photos
      setSelectedFiles([]);
      await loadPhotos();

    } catch (error) {
      console.error('Error uploading images:', error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your images. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoClick = (photo: AlbumPhoto) => {
    onPhotoSelect(photo);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Choose Photo</span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Upload New Images Section */}
          <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Upload New Images
            </h3>
            
            {/* File Upload */}
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-primary/50 transition-colors mb-4">
              <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-medium mb-2">Drag & drop your images here</p>
              <p className="text-xs text-muted-foreground mb-3">or click to browse files</p>
              <Input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                id="gallery-file-upload"
              />
              <Label htmlFor="gallery-file-upload" className="cursor-pointer">
                <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2">
                  Choose Files
                </div>
              </Label>
            </div>

            {/* Selected Files Preview */}
            {selectedFiles.length > 0 && (
              <div className="mb-4">
                <h4 className="font-medium mb-2">Selected Images ({selectedFiles.length})</h4>
                <div className="grid grid-cols-6 gap-2 max-h-32 overflow-y-auto">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-16 object-cover rounded"
                      />
                      <button
                        onClick={() => removeFile(index)}
                        className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <Button 
                  onClick={handleUploadNewImages}
                  disabled={uploading}
                  className="mt-3"
                  size="sm"
                >
                  {uploading ? "Uploading..." : `Upload ${selectedFiles.length} Image${selectedFiles.length === 1 ? '' : 's'}`}
                </Button>
              </div>
            )}
          </div>

          {/* Existing Photos Gallery */}
          <div>
            <h3 className="font-medium mb-4">Choose from Existing Photos ({photos.length})</h3>
            
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No photos uploaded yet.</p>
                <p className="text-sm">Upload some images above to get started.</p>
              </div>
            ) : (
              <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto">
                {photos.map((photo) => (
                  <Card 
                    key={photo.id} 
                    className={`cursor-pointer hover:shadow-md transition-all relative ${
                      selectedPhotoId === photo.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => handlePhotoClick(photo)}
                  >
                    <CardContent className="p-2">
                      <div className="aspect-square rounded overflow-hidden">
                        <img
                          src={photo.image_url}
                          alt={photo.caption || "Photo"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {selectedPhotoId === photo.id && (
                        <div className="absolute top-1 right-1 bg-primary text-primary-foreground rounded-full p-1">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

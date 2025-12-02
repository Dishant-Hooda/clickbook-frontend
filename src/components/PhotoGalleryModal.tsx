import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, X, Plus, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export type PhotoType = {
  id: number | string;
  album_id: number | string;
  image_url: string;
  caption?: string;
  sort_order?: number;
  created_at?: string;
};

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId: string;
  onPhotoSelect: (photo: PhotoType) => void;
  selectedPhotoId?: string | number;
}


const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export const PhotoGalleryModal = ({
  isOpen,
  onClose,
  albumId,
  onPhotoSelect,
  selectedPhotoId,
}: PhotoGalleryModalProps) => {
  const [photos, setPhotos] = useState<PhotoType[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) loadPhotos();
  }, [isOpen, albumId]);

  const authHeader = () => {
    try {
      const userRaw = localStorage.getItem("user");
      if (!userRaw) return {};
      const parsed = JSON.parse(userRaw);
      if (parsed?.token) return { Authorization: `Token ${parsed.token}` };
    } catch { }
    return {};
  };

  const loadPhotos = async () => {
    if (!albumId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/albums/${albumId}/photos/`, {
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
      });
      if (!res.ok) throw new Error(`Failed to fetch photos (${res.status})`);
      const data = await res.json();
      setPhotos(data || []);
    } catch (err: any) {
      console.error("Error loading photos:", err);
      toast({
        title: "Error loading photos",
        description: err.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));

    // filter out files > 5 MB
    const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
    const oversized = imageFiles.filter((file) => file.size > MAX_SIZE);

    if (oversized.length > 0) {
      toast({
        title: "File too large",
        description: `Each image must be under 5 MB. ${oversized.length} file${oversized.length > 1 ? "s are" : " is"
          } too large.`,
        variant: "destructive",
      });
    }

    const validFiles = imageFiles.filter((file) => file.size <= MAX_SIZE);

    if (validFiles.length === 0) {
      setSelectedFiles([]);
      return;
    }

    if (validFiles.length !== imageFiles.length || oversized.length > 0) {
      toast({
        title: "Some files skipped",
        description: "Only images under 5 MB are allowed.",
        variant: "destructive",
      });
    }

    setSelectedFiles(validFiles);
  };


  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadNewImages = async () => {
    if (selectedFiles.length === 0 || !albumId) return;
    setUploading(true);

    try {
      for (const file of selectedFiles) {
        const fd = new FormData();
        fd.append("album_id", albumId);
        fd.append("image", file);

        const res = await fetch(`${API_BASE}/api/upload-photo/`, {
          method: "POST",
          headers: {
            ...authHeader(), // don't manually set Content-Type for FormData
          },
          body: fd,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Upload failed (${res.status}) - ${errText}`);
        }
      }

      toast({
        title: "Upload complete!",
        description: `${selectedFiles.length} image${selectedFiles.length === 1 ? "" : "s"
          } uploaded successfully.`,
      });

      setSelectedFiles([]);
      await loadPhotos();
    } catch (err: any) {
      console.error("Upload error:", err);
      toast({
        title: "Upload failed",
        description: err.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoClick = (photo: PhotoType) => {
    onPhotoSelect(photo);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Choose Photo</span>

          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Upload New Images Section */}
          <div className="border rounded-lg p-4">
            <h3 className="font-medium mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Upload New Images
            </h3>

            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-primary/50 transition-colors mb-4">
              <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-medium mb-2">
                Drag & drop your images here
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                or click to browse files
              </p>
              <Input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                id="gallery-file-upload"
              />
              <Label htmlFor="gallery-file-upload" className="cursor-pointer">
                <div className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2">
                  Choose Files
                </div>
              </Label>
            </div>

            {selectedFiles.length > 0 && (
              <div className="mb-4">
                <h4 className="font-medium mb-2">
                  Selected Images ({selectedFiles.length})
                </h4>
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
                  {uploading
                    ? "Uploading..."
                    : `Upload ${selectedFiles.length} Image${selectedFiles.length === 1 ? "" : "s"
                    }`}
                </Button>
              </div>
            )}
          </div>

          {/* Existing Photos */}
          <div>
            <h3 className="font-medium mb-4">
              Choose from Existing Photos ({photos.length})
            </h3>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No photos uploaded yet.</p>
                <p className="text-sm">
                  Upload some images above to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto">
                {photos.map((photo) => (
                  <Card
                    key={photo.id}
                    className={`cursor-pointer hover:shadow-md transition-all relative ${selectedPhotoId === photo.id ? "ring-2 ring-primary" : ""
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

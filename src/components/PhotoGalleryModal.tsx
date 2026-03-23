import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Upload, X, Plus, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { compressImage } from "@/utils/imageCompression";

export type PhotoType = {
  id: number | string;
  album_id: number | string;
  image_url: string;
  caption?: string;
  sort_order?: number; created_at?: string;
};

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId: string;
  onPhotoSelect: (photo: PhotoType) => void;
  selectedPhotoId?: string | number;
  createPageOnUpload?: boolean;
}

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

// 🔒 HARD LIMITS
const MAX_IMAGES = 200;
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export const PhotoGalleryModal = ({
  isOpen,
  onClose,
  albumId,
  onPhotoSelect,
  selectedPhotoId,
  createPageOnUpload = true,
}: PhotoGalleryModalProps) => {
  const { toast } = useToast();

  const [photos, setPhotos] = useState<PhotoType[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const remainingSlots = MAX_IMAGES - selectedFiles.length;
  const dropDisabled = remainingSlots <= 0;

  // -----------------------
  // AUTH
  // -----------------------
  const authHeader = () => {
    try {
      const raw = localStorage.getItem("user");
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed?.token) return { Authorization: `Token ${parsed.token}` };
    } catch { }
    return {};
  };

  // -----------------------
  // LOAD PHOTOS
  // -----------------------
  useEffect(() => {
    if (isOpen) loadPhotos();
  }, [isOpen, albumId]);

  const loadPhotos = async () => {
    if (!albumId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/albums/${albumId}/photos/`, {
        headers: { ...authHeader() },
      });
      const data = await res.json();
      setPhotos(data || []);
    } catch (e) {
      toast({
        title: "Failed to load photos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // -----------------------
  // FILE VALIDATION (SINGLE SOURCE)
  // -----------------------
  const processFiles = async (files: File[]) => {
    if (remainingSlots <= 0) {
      toast({
        title: "Upload limit reached",
        description: `You can upload up to ${MAX_IMAGES} images at a time.`,
        variant: "destructive",
      });
      return;
    }

    const allowed = files.slice(0, remainingSlots);

    if (files.length > allowed.length) {
      toast({
        title: "Upload limit reached",
        description:
          "You can upload 200 images at a time. Please upload these first, then add more.",
        variant: "destructive",
      });
    }

    const valid: File[] = [];

    for (const file of allowed) {
      if (!file.type.startsWith("image/")) continue;

      if (file.size > MAX_SIZE) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB`,
          variant: "destructive",
        });
        continue;
      }

      valid.push(file);
    }

    // 🔥 NEW: compress images BEFORE storing them
    const compressed = await Promise.all(
      valid.map((file) => compressImage(file))
    );

    setSelectedFiles((prev) => [...prev, ...compressed]);
  };


  // -----------------------
  // INPUT SELECT
  // -----------------------
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(Array.from(e.target.files || []));
  };

  // -----------------------
  // DRAG & DROP
  // -----------------------
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (dropDisabled) return;

    processFiles(Array.from(e.dataTransfer.files));
  };

  // -----------------------
  // UPLOAD
  // -----------------------
  const handleUpload = async () => {
    if (!selectedFiles.length || !albumId) return;
    setUploading(true);

    try {
      for (const file of selectedFiles) {
        const fd = new FormData();
        fd.append("album_id", albumId);
        fd.append("image", file);
        fd.append("create_page", createPageOnUpload ? "true" : "false");

        const res = await fetch(`${API_BASE}/api/upload-photo/`, {
          method: "POST",
          headers: { ...authHeader() },
          body: fd,
        });

        if (!res.ok) throw new Error("Upload failed");
      }

      toast({
        title: "Upload complete",
        description: `${selectedFiles.length} images uploaded`,
      });

      setSelectedFiles([]);
      loadPhotos();
    } catch {
      toast({
        title: "Upload failed",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  // -----------------------
  // RENDER
  // -----------------------
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose Photo</DialogTitle>
        </DialogHeader>

        {/* UPLOAD AREA */}
        <div className="border rounded-lg p-4 space-y-3">
          <h3 className="font-medium flex items-center gap-2">
            <Plus className="h-4 w-4" /> Upload New Images
          </h3>

          <p className="text-xs text-muted-foreground">
            Upload up to <b>200 images at a time</b>
          </p>

          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-all
              ${dropDisabled
                ? "border-destructive bg-destructive/5 cursor-not-allowed"
                : isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50"
              }`}
            onDragOver={(e) => {
              if (dropDisabled) return;
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />

            {dropDisabled ? (
              <p className="text-sm text-destructive font-medium">
                Upload limit reached (200 images)
              </p>
            ) : isDragging ? (
              <p className="text-sm font-semibold text-primary">
                Release to upload
              </p>
            ) : (
              <>
                <p className="text-sm font-medium">Drag & drop images here</p>
                <p className="text-xs text-muted-foreground">
                  or click to browse
                </p>
              </>
            )}

            <Input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              disabled={dropDisabled}
              className="hidden"
              id="gallery-upload"
            />
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={(e) => {
                e.stopPropagation(); // 🔥 important
                document.getElementById("gallery-upload")?.click();
              }}
            >
              Choose Files
            </Button>
          </div>

          {selectedFiles.length > 0 && (
            <>
              <p className="text-sm font-medium">
                Selected Images ({selectedFiles.length} / 200)
              </p>

              <div className="grid grid-cols-6 gap-2 max-h-32 overflow-y-auto">
                {selectedFiles.map((file, i) => (
                  <div key={i} className="relative">
                    <img
                      src={URL.createObjectURL(file)}
                      loading="lazy"
                      crossOrigin="anonymous"
                      className="h-16 w-full object-cover rounded"
                    />
                    <button
                      onClick={() =>
                        setSelectedFiles((p) => p.filter((_, x) => x !== i))
                      }
                      className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-1"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>

              <Button onClick={handleUpload} disabled={uploading} size="sm">
                {uploading ? "Uploading..." : "Upload Images"}
              </Button>
            </>
          )}
        </div>

        {/* EXISTING PHOTOS */}
        <div>
          <h3 className="font-medium mb-3">
            Existing Photos ({photos.length})
          </h3>

          <div className="grid grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto">
            {photos.map((photo) => (
              <Card
                key={photo.id}
                onClick={() => {
                  onPhotoSelect(photo);
                  onClose();
                }}
                className={`cursor-pointer ${selectedPhotoId === photo.id
                  ? "ring-2 ring-primary"
                  : ""
                  }`}
              >
                <CardContent className="p-2">
                  <img
                    src={photo.image_url}
                    crossOrigin="anonymous"
                    loading="lazy"
                    className="aspect-square object-cover rounded"
                  />
                  {selectedPhotoId === photo.id && (
                    <Check className="absolute top-1 right-1 h-4 w-4 text-primary" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

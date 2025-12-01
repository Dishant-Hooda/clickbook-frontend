// Editor.tsx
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
  Image,
  Maximize2,
  Trash2,
  Plus,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CoverEditor } from "@/components/CoverEditor";
import { BookPreview } from "@/components/BookPreview";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { renderPageToImage, parseCaptionData } from "@/lib/pageRenderer";
import type { PhotoType } from "@/components/PhotoGalleryModal";


/**
 * Editor.tsx
 * Rewritten to use Django backend (fetch) instead of Supabase.
 *
 * Endpoints assumed:
 * GET  /api/albums/<album_id>/
 * GET  /api/albums/<album_id>/photos/
 * PATCH /api/albums/<album_id>/update/
 * POST /api/albums/<album_id>/reorder/   { order: [photoId, ...] }
 * POST /api/upload-photo/  (FormData: album_id, image file OR image_url)
 * DELETE /api/photos/<photo_id>/delete/
 * GET /api/albums/<album_id>/download/   -> binary pdf (optional)
 */

const API_BASE = import.meta.env.VITE_API_BASE || "";

type AlbumType = any;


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
  { value: "black", label: "Black", color: "#000000" },
  { value: "navy", label: "Navy", color: "#1E3A8A" },
  { value: "emerald", label: "Emerald", color: "#059669" },
];


// Helper — create pages array (1 photo per page + last branding page)
const createIndividualPages = (photos: PhotoType[]) => {
  const photoPages = photos.map((photo) => [photo]);
  photoPages.push([]); // last page (branding)
  return photoPages;
};

export const Editor = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [album, setAlbum] = useState<AlbumType | null>(null);
  const [photos, setPhotos] = useState<PhotoType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedFont, setSelectedFont] = useState("playfair");
  const [selectedColor, setSelectedColor] = useState("shield");
  const [albumDate, setAlbumDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [addPageModalOpen, setAddPageModalOpen] = useState(false);
  const [coverEditorOpen, setCoverEditorOpen] = useState(false);
  const [bookPreviewOpen, setBookPreviewOpen] = useState(false);
  const [textColor, setTextColor] = useState("white");
  const [showDate, setShowDate] = useState(true);
  const [pageColor, setPageColor] = useState("#FFFFFF");
  const [coverLayout, setCoverLayout] = useState("classic");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [renderedThumbnails, setRenderedThumbnails] = useState<Record<number, string>>({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const [spineTitle, setSpineTitle] = useState("ClickBook");
  const [showMonthTag, setShowMonthTag] = useState(false);

  // Helper for auth header
  const authHeader = () => {
    try {
      const raw = localStorage.getItem("user");
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        // adjust if your backend expects "Token " or "Bearer "
        return { Authorization: `Token ${parsed.token}` };
      }
    } catch (err) {
      // ignore
    }
    return {};
  };

  // Load album when albumId changes
  useEffect(() => {
    if (!albumId) {
      navigate("/upload");
      return;
    }
    loadAlbumData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId]);

  // Render thumbnails when photos change
  useEffect(() => {
    const renderThumbnails = async () => {
      const pages = createIndividualPages(photos);
      const thumbs: Record<number, string> = {};
      for (let i = 0; i < pages.length; i++) {
        const pagePhotos = pages[i];
        const isLastPage = i === pages.length - 1;
        if (isLastPage) {
          const img = await renderPageToImage({
            imageUrl: "",
            pageColor: colorOptions.find((c) => c.value === selectedColor)?.color || "#1E40AF",
            isLastPage: true,
            canvasWidth: 600,
            canvasHeight: 600,
          });
          thumbs[i] = img;
        } else if (pagePhotos.length > 0) {
          const photo = pagePhotos[0];
          const { transformData } = parseCaptionData(photo.caption || "");
          const img = await renderPageToImage({
            imageUrl: photo.image_url,
            transformData,
            caption: photo.caption || "",
            pageColor,
            canvasWidth: 600,
            canvasHeight: 600,
          });
          thumbs[i] = img;
        }
      }
      setRenderedThumbnails(thumbs);
    };

    if (photos.length > 0) renderThumbnails();
  }, [photos, pageColor, selectedColor]);

  // ---------- Backend API Calls (Django) ----------

  // GET album and photos
  // Replace your loadAlbumData with this diagnostic version
  const loadAlbumData = async () => {
    setLoading(true);
    try {
      console.log("[Editor] loadAlbumData start", { albumId });

      // debug: show stored user info
      try {
        const raw = localStorage.getItem("user");
        console.log("[Editor] localStorage.user:", raw);
      } catch { }

      if (!albumId) {
        console.warn("[Editor] No albumId param, redirecting to /upload");
        navigate("/upload");
        return;
      }

      // Primary fetch
      const url = `${API_BASE}/api/albums/${albumId}/`;
      console.log("[Editor] fetching album detail:", url);
      const albumRes = await fetch(url, {
        method: "GET",
        headers: { "Content-Type": "application/json", ...authHeader() },
      });

      console.log("[Editor] albumRes status:", albumRes.status);
      let albumJson: any = null;
      try {
        albumJson = await albumRes.clone().json().catch(() => null);
        console.log("[Editor] albumRes body:", albumJson);
      } catch (err) {
        const txt = await albumRes.clone().text().catch(() => "");
        console.log("[Editor] albumRes text:", txt);
      }

      if (!albumRes.ok) {
        // Helpful debugging messages for common statuses
        if (albumRes.status === 401 || albumRes.status === 403) {
          toast({ title: "Access denied", description: "Please sign in to edit this album.", variant: "destructive" });
          console.warn("[Editor] auth error when fetching album");
          navigate("/auth");
          return;
        }
        if (albumRes.status === 404) {
          toast({ title: "Album not found", description: "The album doesn't exist (404). Trying fallback... ", variant: "destructive" });
          console.warn("[Editor] 404 for album. Trying fallback list search");
          // fallback: try listing user's albums to see if one exists
          const listUrl = `${API_BASE}api/albums/`;
          const listRes = await fetch(listUrl, { method: "GET", headers: { "Content-Type": "application/json", ...authHeader() } });
          console.log("[Editor] listRes status:", listRes.status);
          const listJson = await listRes.clone().json().catch(() => null);
          console.log("[Editor] listRes body:", listJson);
          // if list contains photos, print them
          if (Array.isArray(listJson) && listJson.length) {
            console.log("[Editor] Albums available:", listJson.map((a: any) => ({ id: a.id, title: a.title })));
            // try to find album by some heuristic: same title, same created_at, or any that has photos
            const matched = listJson.find((a: any) => String(a.id) === String(albumId) || (a.photos && a.photos.length));
            if (matched) {
              console.warn("[Editor] Found an album from list that might match. Opening it:", matched.id);
              setAlbum(matched);
              // Load photos for matched.id
              const photosRes2 = await fetch(`${API_BASE}api/albums/${matched.id}/photos/`, { headers: { "Content-Type": "application/json", ...authHeader() } });
              const photosJson2 = await photosRes2.json().catch(() => []);
              setPhotos(Array.isArray(photosJson2) ? photosJson2.sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0)) : []);
              setLoading(false);
              return;
            }
          }
          // if fallback didn't help, redirect
          navigate("/");
          setLoading(false);
          return;
        }
        throw new Error(`Failed to fetch album (${albumRes.status})`);
      }

      // success path
      setAlbum(albumJson);

      // parse description cover settings if any
      if (albumJson?.description) {
        try {
          const coverSettings = JSON.parse(albumJson.description);
          if (coverSettings.font) setSelectedFont(coverSettings.font);
          if (coverSettings.color) setSelectedColor(coverSettings.color);
          if (coverSettings.date) setAlbumDate(coverSettings.date);
          if (coverSettings.textColor) setTextColor(coverSettings.textColor);
          if (coverSettings.showDate !== undefined) setShowDate(coverSettings.showDate);
          if (coverSettings.pageColor) setPageColor(coverSettings.pageColor);
          if (coverSettings.coverLayout) setCoverLayout(coverSettings.coverLayout);
          if (coverSettings.spineTitle) setSpineTitle(coverSettings.spineTitle);
          if (coverSettings.showMonthTag !== undefined) setShowMonthTag(coverSettings.showMonthTag);
        } catch (err) {
          console.warn("[Editor] invalid description JSON", err);
        }
      }

      // now fetch photos
      const photosRes = await fetch(`${API_BASE}api/albums/${albumId}/photos/`, {
        method: "GET",
        headers: { "Content-Type": "application/json", ...authHeader() },
      });
      console.log("[Editor] photosRes status:", photosRes.status);
      const photosJson = await photosRes.json().catch(() => []);
      const sorted = (photosJson || []).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
      setPhotos(sorted);
    } catch (err: any) {
      console.error("[Editor] Error loading album:", err);
      toast({ title: "Error loading album", description: err.message || "Please try again later.", variant: "destructive" });
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  

  // PATCH update album metadata
  const updateAlbum = async (updates: Partial<AlbumType>) => {
    if (!album) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}api/albums/${album.id}/update/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error(`Failed to update album (${res.status})`);

      const updated = await res.json();
      setAlbum((prev) => (prev ? { ...prev, ...updated } : updated));
      toast({ title: "Album updated", description: "Your changes have been saved." });
    } catch (err: any) {
      console.error("Error updating album:", err);
      toast({
        title: "Update failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  function debounce(fn: (...args: any[]) => void, delay: number) {
  let timer: any;
  return (...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const updateAlbumDebounced = debounce(updateAlbum, 500);


  // POST reorder — send new order as array of photo ids
  const reorderPhotosOnServer = async (orderedPhotoIds: number[]) => {
    if (!album) return;
    try {
      const res = await fetch(`${API_BASE}api/albums/${album.id}/reorder/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
        body: JSON.stringify({ order: orderedPhotoIds }),
      });
      if (!res.ok) throw new Error(`Reorder failed (${res.status})`);
      // server might return updated photo list; if so, update
      const json = await res.json().catch(() => null);
      if (Array.isArray(json)) {
        setPhotos(json.sort((a: PhotoType, b: PhotoType) => (a.sort_order ?? 0) - (b.sort_order ?? 0)));
      }
      toast({ title: "Pages Reordered", description: "Order updated successfully." });
    } catch (err: any) {
      console.error("Reorder error:", err);
      toast({ title: "Reorder Failed", description: err.message || "Please try again.", variant: "destructive" });
      // fallback: reload from server
      await loadAlbumData();
    }
  };

  // POST upload photo (file) to backend. Accepts FormData with album_id + image file
  const uploadPhotoFile = async (file: File) => {
    if (!album) {
      toast({ title: "No album", description: "Create or open an album first.", variant: "destructive" });
      return null;
    }
    try {
      const fd = new FormData();
      fd.append("album_id", String(album.id));
      fd.append("image", file);

      const res = await fetch(`${API_BASE}api/upload-photo/`, {
        method: "POST",
        headers: {
          ...authHeader(), // don't set content-type for multipart
        },
        body: fd,
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`Upload failed (${res.status}) ${txt}`);
      }

      const json = await res.json();
      setPhotos((prev) => [...prev, json]);
      // backend should return created photo object
      return json;
    } catch (err: any) {
      console.error("Upload error:", err);
      toast({ title: "Upload failed", description: err.message || "Please try again.", variant: "destructive" });
      return null;
    }
  };

  // POST add image by URL or object (for PhotoGallery selection)
  const addPhotoByUrl = async (imageUrl: string) => {
    if (!album) return null;
    try {
      const fd = new FormData();
      fd.append("album_id", String(album.id));
      fd.append("image_url", imageUrl); // ✅ this matches backend key

      const res = await fetch(`${API_BASE}api/upload-photo/`, {
        method: "POST",
        headers: {
          ...authHeader(),
        },
        body: fd,
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Add photo failed (${res.status}) ${txt}`);
      }

      const json = await res.json();
      setPhotos((prev) => [...prev, json]);
      return json;
    } catch (err: any) {
      console.error("Add by url error:", err);
      toast({
        title: "Add photo failed",
        description: err.message || "Try again.",
        variant: "destructive",
      });
      return null;
    }
  };


  // DELETE photo
  const deletePhoto = async (photoId: number) => {
    try {
      const res = await fetch(`${API_BASE}api/photos/${photoId}/delete/`, {
        method: "DELETE",
        headers: { ...authHeader() },
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      // remove locally
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      toast({ title: "Photo removed", description: "Photo deleted successfully." });
    } catch (err: any) {
      console.error("Delete photo error:", err);
      toast({ title: "Delete failed", description: err.message || "Please try again.", variant: "destructive" });
    }
  };

  // Download PDF (optional endpoint)
  const handleDownloadPdf = async () => {
    if (!albumId) return;
    setGeneratingPdf(true);
    try {
      // If backend returns PDF binary at this route:
      const res = await fetch(`${API_BASE}api/albums/${albumId}/download/`, {
        method: "GET",
        headers: {
          ...authHeader(),
        },
      });
      if (!res.ok) throw new Error(`PDF generation failed (${res.status})`);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${album?.title || "album"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({ title: "PDF Downloaded", description: "Your album PDF has been downloaded." });
    } catch (err: any) {
      console.error("PDF error:", err);
      toast({ title: "PDF Failed", description: err.message || "Try again later.", variant: "destructive" });
    } finally {
      setGeneratingPdf(false);
    }
  };

  // ---------- Editor UI helpers (reorder, drag, add) ----------

  const handlePhotoSelect = async (photo: PhotoType) => {
    if (!album) return;
    const added = await addPhotoByUrl(photo.image_url);
    if (added) await loadAlbumData();
  };


  const reorderPages = async (fromIndex: number, toIndex: number) => {
    if (!album) return;
    try {
      const reordered = [...photos];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(toIndex, 0, moved);
      // optimistic UI
      setPhotos(reordered.map((p, idx) => ({ ...p, sort_order: idx })));
      // build id order
      const idOrder = reordered.map((p) => Number(p.id));
      await reorderPhotosOnServer(idOrder);
    } catch (err) {
      console.error("Error in reorderPages:", err);
      await loadAlbumData();
    }
  };

  // Drag & long-press handlers
  const handleLongPressStart = (pageIndex: number, e: React.TouchEvent | React.MouseEvent) => {
    const pages = createIndividualPages(photos);
    if (pageIndex === pages.length - 1) return;

    const target = e.currentTarget as HTMLElement | null;
    longPressTimer.current = window.setTimeout(() => {
      setIsLongPress(true);
      setDraggedIndex(pageIndex);

      if (target && !("touches" in e)) {
        try {
          target.setAttribute("draggable", "true");
          const dragEvent = new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() });
          target.dispatchEvent(dragEvent);
        } catch (err) {
          console.warn("DragStart simulation failed:", err);
        }
      }

      toast({ title: "Drag to Reorder", description: "Move the page to your desired position" });
    }, 500);
  };


  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleDragStart = (e: React.DragEvent, pageIndex: number) => {
    const pages = createIndividualPages(photos);
    if (pageIndex === pages.length - 1) {
      e.preventDefault();
      return;
    }
    setDraggedIndex(pageIndex);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, pageIndex: number) => {
    e.preventDefault();
    const pages = createIndividualPages(photos);
    if (pageIndex === pages.length - 1) return;
    setDragOverIndex(pageIndex);
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const pages = createIndividualPages(photos);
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
    if (!isLongPress || draggedIndex === null) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const pageCard = el?.closest?.("[data-page-index]");
    if (pageCard) {
      const newIndex = Number(pageCard.getAttribute("data-page-index") || "0");
      const pages = createIndividualPages(photos);
      if (newIndex !== pages.length - 1) setDragOverIndex(newIndex);
    }
  };

  const handleTouchEnd = async () => {
    if (!isLongPress || draggedIndex === null || dragOverIndex === null) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      setIsLongPress(false);
      return;
    }
    if (draggedIndex !== dragOverIndex) {
      await reorderPages(draggedIndex, dragOverIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
    setIsLongPress(false);
  };

  // Add new page by uploading files (from "Add New Page" flow)
  // We'll open file picker in PhotoGalleryModal or here — expose a handler
  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || !album) return;
    const fileArray = Array.from(files);
    // upload sequentially to keep load stable; you can parallelize if desired
    for (const file of fileArray) {
      await uploadPhotoFile(file);
    }
    // reload photos after all uploads
    await loadAlbumData();
  };

  // ---------- UI: loading states ----------
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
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
          <Button onClick={() => navigate("/")} className="mt-4">
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  // pages array for rendering
  const pages = createIndividualPages(photos);
  const coverPhoto = photos[0];
  const selectedTextColorData = colorOptions.find((c) => c.value === textColor);
  const currentTextColor = selectedTextColorData?.color || "#FFFFFF";

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <div className="border-b bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back</span>
              </Button>
              <div className="flex-1">
                <h1 className="text-xl sm:text-2xl font-bold">{album.title}</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {photos.length} photo{photos.length === 1 ? "" : "s"} • {pages.length} page
                  {pages.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  loadAlbumData().then(() => setBookPreviewOpen(true));
                }}
              >
                <Eye className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Preview</span>
              </Button>

              <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={generatingPdf || photos.length === 0}>
                <Download className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{generatingPdf ? "Generating..." : "Download PDF"}</span>
              </Button>

              <Button
                size="sm"
                onClick={() => navigate("/cart")}
                className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 flex-1 sm:flex-none"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Order Now
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-6xl">
        {/* Cover */}
        <div className="mb-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3 sm:gap-0">
            <h2 className="text-xl sm:text-2xl font-bold">Book Cover</h2>
            <Button variant="outline" size="sm" onClick={() => setCoverEditorOpen(true)}>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Cover
            </Button>
          </div>

          <div className="flex justify-center mb-6 sm:mb-8">
            <div className="relative w-full max-w-sm sm:max-w-md">
              <div
                className="w-full aspect-[4/5] sm:w-96 sm:h-80 rounded-lg shadow-2xl overflow-hidden border-4 border-white"
                style={{
                  background:
                    coverLayout === "cover" || coverLayout === "contain"
                      ? "#FFFFFF"
                      : `linear-gradient(135deg, ${colorOptions.find((c) => c.value === selectedColor)?.color || "#1E40AF"}, ${colorOptions.find((c) => c.value === selectedColor)?.color || "#1E40AF"}dd)`,
                  transform: "perspective(1000px) rotateY(-5deg)",
                }}
              >
                {coverLayout === "classic" && (
                  <div className="p-4 sm:p-6 h-full flex flex-col">
                    <div className="text-center mb-3 sm:mb-4">
                      <h3
                        className="text-lg sm:text-2xl font-bold mb-2"
                        style={{ color: currentTextColor, fontFamily: fontOptions.find((f) => f.value === selectedFont)?.family || "serif" }}
                      >
                        {album.title}
                      </h3>
                      {showDate && (
                        <p className="text-xs sm:text-sm opacity-80" style={{ color: currentTextColor }}>
                          {albumDate}
                        </p>
                      )}
                    </div>

                    {coverPhoto && (() => {
                      const coverPhotoIndex = photos.findIndex((p) => p.id === coverPhoto.id);
                      const renderedImage = renderedThumbnails[coverPhotoIndex];
                      if (renderedImage) {
                        return (
                          <div className="flex-1 overflow-hidden shadow-lg relative">
                            <img src={renderedImage} alt="Cover" className="w-full h-full object-contain" />
                          </div>
                        );
                      } else {
                        return (
                          <div className="flex-1 bg-white overflow-hidden shadow-lg">
                            <img src={coverPhoto.image_url} alt="Cover" className="w-full h-full object-contain" />
                          </div>
                        );
                      }
                    })()}
                  </div>
                )}

                {coverLayout === "cover" && coverPhoto && (() => {
                  const coverPhotoIndex = photos.findIndex((p) => p.id === coverPhoto.id);
                  const renderedImage = renderedThumbnails[coverPhotoIndex];
                  return (
                    <div className="h-full">
                      <img src={renderedImage || coverPhoto.image_url} alt="Cover" className="w-full h-full object-cover" />
                    </div>
                  );
                })()}

                {coverLayout === "contain" && coverPhoto && (() => {
                  const coverPhotoIndex = photos.findIndex((p) => p.id === coverPhoto.id);
                  const renderedImage = renderedThumbnails[coverPhotoIndex];
                  return (
                    <div className="h-full bg-white p-6">
                      <img src={renderedImage || coverPhoto.image_url} alt="Cover" className="w-full h-full object-contain" />
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Cover layout controls */}
          <div className="mb-6">
            <Label className="text-sm font-medium mb-3 block">Cover Layout</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <button
                onClick={async () => {
                  setCoverLayout("classic");
                    updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle:{ spineTitle },
                      showMonthTag:{ showMonthTag },
                      textColor,
                      showDate,
                      coverLayout: "classic",
                    }),
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${coverLayout === "classic" ? "border-primary bg-primary/5" : "border-border hover:border-border/60"}`}
              >
                <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-4">
                  <div className="w-full h-full flex flex-col gap-2">
                    <div className="h-8 bg-primary/80 rounded flex items-center justify-center">
                      <span className="text-[10px] font-semibold text-primary-foreground">Title</span>
                    </div>
                    <div className="flex-1 bg-background border-2 border-dashed border-border rounded"></div>
                  </div>
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">Title on Top</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">Title at top, image below</div>
                </div>
              </button>

              <button
                onClick={async () => {
                  setCoverLayout("cover");
                  updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle: "ClickBook",
                      showMonthTag: false,
                      textColor,
                      showDate,
                      coverLayout: "cover",
                    }),
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${coverLayout === "cover" ? "border-primary bg-primary/5" : "border-border hover:border-border/60"}`}
              >
                <div className="h-28 sm:h-32 bg-gradient-to-br from-primary/60 to-primary/40 flex items-center justify-center">
                  <Image className="w-8 h-8 sm:w-10 sm:h-10 text-primary-foreground/80" />
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">Cover</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">Full cover image</div>
                </div>
              </button>

              <button
                onClick={async () => {
                  setCoverLayout("contain");
                  updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle: "ClickBook",
                      showMonthTag: false,
                      textColor,
                      showDate,
                      coverLayout: "contain",
                    }),
                  });
                }}
                className={`border-2 rounded-lg overflow-hidden transition-all ${coverLayout === "contain" ? "border-primary bg-primary/5" : "border-border hover:border-border/60"}`}
              >
                <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-6">
                  <div className="w-full h-full border-2 border-border rounded bg-background flex items-center justify-center">
                    <Maximize2 className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                  </div>
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">Contain</div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">Image contained, no title</div>
                </div>
              </button>
            </div>
          </div>

          {/* Cover settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">Book Title ({(album.title || "").length}/30)</Label>
                <Input
                  value={album.title || ""}
                  onChange={(e) => setAlbum((prev) => (prev ? { ...prev, title: e.target.value.slice(0, 30) } : { ...prev, title: e.target.value.slice(0, 30) }))}
                  onBlur={() => updateAlbum({ title: album.title })}
                  className="w-full"
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">Font Style</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                  {fontOptions.map((font) => (
                    <Button
                      key={font.value}
                      variant={selectedFont === font.value ? "default" : "outline"}
                      size="sm"
                      onClick={async () => {
                        setSelectedFont(font.value);
                        updateAlbumDebounced({ description: JSON.stringify({ font: font.value, color: selectedColor, date: albumDate, spineTitle: "ClickBook", showMonthTag: false, textColor, showDate, coverLayout }) });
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
              <CardContent className="p-3 sm:p-4">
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
                        const newShow = e.target.checked;
                        setShowDate(newShow);
                        updateAlbumDebounced({ description: JSON.stringify({ font: selectedFont, color: selectedColor, date: albumDate, spineTitle: "ClickBook", showMonthTag: false, textColor, showDate: newShow, coverLayout }) });
                      }}
                      className="rounded"
                    />
                    <Label htmlFor="showDateMain" className="text-sm">
                      Show Date on Cover
                    </Label>
                  </div>
                  {showDate && (
                    <Input
                      type="date"
                      value={albumDate}
                      onChange={(e) => setAlbumDate(e.target.value)}
                      onBlur={async () => {
                       updateAlbumDebounced({ description: JSON.stringify({ font: selectedFont, color: selectedColor, date: albumDate, spineTitle: "ClickBook", showMonthTag: false, textColor, showDate, coverLayout }) });
                      }}
                      className="w-full"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Color palette */}
          <Card className="mt-4">
            <CardContent className="p-3 sm:p-4">
              <Label className="text-sm font-medium mb-3 block flex items-center gap-2">
                <Palette className="h-4 w-4" />
                Color
              </Label>
              <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    onClick={async () => {
                      setSelectedColor(color.value);
                      updateAlbumDebounced({ description: JSON.stringify({ font: selectedFont, color: color.value, date: albumDate, spineTitle: "ClickBook", showMonthTag: false, textColor, showDate }) });
                    }}
                    className={`w-12 h-12 rounded-full border-4 transition-all ${selectedColor === color.value ? "border-gray-800 scale-110" : "border-gray-300"}`}
                    style={{ backgroundColor: color.color }}
                    title={color.label}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pages */}
        <div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Pages</h2>
              <p className="text-sm text-muted-foreground">Long press any page to drag and reorder</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAddPageModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Photos
              </Button>
            </div>
          </div>

          {pages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No pages yet. Upload some photos to get started.</p>
              <Button onClick={() => navigate("/upload")}>Upload Photos</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    className={`cursor-pointer hover:shadow-lg transition-all ${isDragging ? "opacity-50 scale-95" : ""} ${isDragOver && !isLastPage ? "ring-2 ring-primary scale-105" : ""} ${isLastPage ? "" : "select-none"}`}
                    onClick={(e) => {
                      if (!isLongPress) {
                        navigate(`/page-editor/${albumId}/${pageIndex}`);
                      }
                    }}
                  >
                    <CardContent className="p-4 relative">
                      <div className="aspect-square bg-white overflow-hidden mb-3 rounded-lg shadow-sm">
                        {renderedThumbnails[pageIndex] ? (
                          <img src={renderedThumbnails[pageIndex]} alt={`Page ${pageIndex + 1}`} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                            <span className="text-gray-400">Loading...</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-center text-sm font-medium">{isLastPage ? "Last Page" : `Page ${pageIndex + 1}`}</p>
                          <p className="text-center text-xs text-muted-foreground">{isLastPage ? "ClickBook branding" : `${pagePhotos.length} photo${pagePhotos.length === 1 ? "" : "s"}`}</p>
                        </div>

                        {!isLastPage && pagePhotos[0] && (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                // open photo in modal or trigger delete
                                deletePhoto(Number(pagePhotos[0].id));
                              }}
                              title="Delete photo"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {/* Add New Page card */}
              <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-primary/30 hover:border-primary/60" onClick={() => setAddPageModalOpen(true)}>
                <CardContent className="p-4">
                  <div className="aspect-[3/2] bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg overflow-hidden mb-3 border-2 border-dashed border-primary/20 flex items-center justify-center">
                    <div className="text-center text-primary">
                      <div className="text-4xl mb-2">➕</div>
                      <div className="text-sm font-medium">Add New Page</div>
                      <div className="text-xs opacity-70">Upload images</div>
                    </div>
                  </div>
                  <p className="text-center text-sm font-medium text-primary">Add New Page</p>
                  <p className="text-center text-xs text-muted-foreground">Upload images for new pages</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Photo Gallery Modal for adding pages */}
        <PhotoGalleryModal isOpen={addPageModalOpen} onClose={() => setAddPageModalOpen(false)} albumId={albumId || ""} onPhotoSelect={handlePhotoSelect} onFileUpload={(files) => handleUploadFiles(files)} />

        {/* Cover Editor */}
        <CoverEditor
          isOpen={coverEditorOpen}
          onClose={() => setCoverEditorOpen(false)}
          album={album}
          coverPhoto={coverPhoto?.image_url}
          selectedColor={selectedColor}
          selectedFont={selectedFont}
          albumDate={albumDate}
          spineTitle={spineTitle}             // ✅ use state value
          showMonthTag={showMonthTag}         // ✅ use state value
          textColor={textColor}
          showDate={showDate}
          coverLayout={coverLayout}
          onLiveChange={(liveData) => {
            if (liveData.selectedColor) setSelectedColor(liveData.selectedColor);
            if (liveData.selectedFont) setSelectedFont(liveData.selectedFont);
            if (liveData.albumDate) setAlbumDate(liveData.albumDate);
            if (liveData.textColor) setTextColor(liveData.textColor);
            if (liveData.showDate !== undefined) setShowDate(liveData.showDate);
            if (liveData.coverLayout) setCoverLayout(liveData.coverLayout);
            if (liveData.spineTitle) setSpineTitle(liveData.spineTitle);        // ✅ add this
            if (liveData.showMonthTag !== undefined) setShowMonthTag(liveData.showMonthTag); // ✅ add this
          }}
          onSave={async (coverData: any) => {
            updateAlbumDebounced({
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
              }),
            });

            // ✅ local state sync after save
            setSelectedFont(coverData.selectedFont);
            setSelectedColor(coverData.selectedColor);
            setAlbumDate(coverData.albumDate);
            setTextColor(coverData.textColor);
            setShowDate(coverData.showDate);
            setCoverLayout(coverData.coverLayout);
            setSpineTitle(coverData.spineTitle);
            setShowMonthTag(coverData.showMonthTag);
          }}
        />



        {/* Book Preview */}
        <BookPreview
          isOpen={bookPreviewOpen}
          onClose={() => setBookPreviewOpen(false)}
          album={album}
          photos={photos as any}
        />

      </div>
    </div>
  );
};

export default Editor;

// Editor.tsx
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "react-router-dom";
import { getSlots } from "@/lib/layoutSlots";
import PageThumbnail from "@/components/PageThumbnail";
import { Text } from "fabric";


import {
  buildCssFilter,
  resolveAdjustments,
  DEFAULT_ADJUSTMENTS,
} from "@/utils/filter";

import {
  ArrowLeft,
  Eye,
  Edit3,
  Calendar,
  Palette,
  ShoppingCart,
  Download,
  Image as ImageIcon,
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
import { Canvas as FabricCanvas, Image as FabricImage, Rect } from "fabric";
import { getCaptionStyles } from "@/lib/renderCaption";

const API_BASE = import.meta.env.VITE_API_BASE || "";

type AlbumType = any;

type VisualPage =
  | { type: "page"; page: AlbumPageType }
  | { type: "branding" };


const normalizeImageUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE}${url}`;
};

// AlbumPage coming from Django backend
type AlbumPageType = {
  id: number;
  page_number: number;
  layout?: {
    template: string;
    backgroundColor: string;
    items: any[];
  } | null;
  preview_image?: string | null;
  preview_image_url?: string | null;
};

const fontOptions = [
  {
    value: "playfair",
    label: "Playfair Display",
    family: "Playfair Display, serif",
  },
  {
    value: "montserrat",
    label: "Montserrat",
    family: "Montserrat, sans-serif",
  },
  {
    value: "dancing",
    label: "Dancing Script",
    family: "Dancing Script, cursive",
  },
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

const PageSkeleton = () => {
  return (
    <div className="absolute inset-0 bg-white">
      <div className="absolute inset-2 bg-muted/30 overflow-hidden rounded-sm animate-pulse">
        {/* Caption skeleton */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2">
          <div className="h-4 w-24 rounded-full bg-muted/60" />
        </div>

        {/* Image slots skeleton */}
        <div className="absolute inset-0 p-2 grid grid-cols-2 gap-2">
          <div className="bg-muted/60 rounded" />
          <div className="bg-muted/60 rounded" />
          <div className="bg-muted/60 rounded col-span-2" />
        </div>
      </div>
    </div>
  );
};

const useInView = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setVisible(true),
      { rootMargin: "200px" }
    );

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
};

function debounce(fn: (...args: any[]) => void, delay: number) {
  let timer: any;
  return (...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const LazyPageThumbnail = ({
  layout,
  photos,
  albumBg,
}: {
  layout: any;
  photos: PhotoType[];
  albumBg?: string;
}) => {
  const { ref, visible } = useInView(); // 👈 NO ARGS

  return (
    <div ref={ref} className="absolute inset-0">
      {visible ? (
        <PageThumbnail layout={layout} photos={photos} albumBg={albumBg} />
      ) : (
        <PageSkeleton />
      )}
    </div>
  );
};

export const Editor = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const location = useLocation();
  const [album, setAlbum] = useState<AlbumType | null>(null);
  const [photos, setPhotos] = useState<PhotoType[]>([]);
  const [albumPages, setAlbumPages] = useState<AlbumPageType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedFont, setSelectedFont] = useState("playfair");
  const [selectedColor, setSelectedColor] = useState("shield");
  const [albumDate, setAlbumDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [addPageModalOpen, setAddPageModalOpen] = useState(false);
  const [coverEditorOpen, setCoverEditorOpen] = useState(false);
  const [bookPreviewOpen, setBookPreviewOpen] = useState(false);
  const [textColor, setTextColor] = useState("white");
  const [showDate, setShowDate] = useState(true);
  const [pageColor, setPageColor] = useState("#FFFFFF");
  const [coverLayout, setCoverLayout] = useState("classic");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [renderedThumbnails, setRenderedThumbnails] = useState<
    Record<number, string>
  >({});
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isLongPress, setIsLongPress] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const [spineTitle, setSpineTitle] = useState("ClickBook");
  const [showMonthTag, setShowMonthTag] = useState(false);

  // Helper for auth header

  const normalizeLayout = (raw: any) => {
    if (!raw) return null;

    // if backend wrapped it
    if (raw.layout && raw.layout.items) {
      return raw.layout;
    }

    // already correct
    if (raw.items) {
      return raw;
    }

    return null;
  };

  const authHeader = () => {
    try {
      const raw = localStorage.getItem("user");
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        return { Authorization: `Token ${parsed.token}` };
      }
    } catch {
      // ignore
    }
    return {};
  };

  const updateAlbum = async (updates: Partial<AlbumType>) => {
    if (!album) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/albums/${album.id}/update/`, {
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
      toast({
        title: "Album updated",
        description: "Your changes have been saved.",
      });
    } catch (err: any) {

      toast({
        title: "Update failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  async function renderLayoutPreviewExactlyLikePageEditor(
    layout: any,
    pageIndex: number,
    albumBg?: string
  ) {
    const size = 600;

    const canvasEl = document.createElement("canvas");
    canvasEl.width = size;
    canvasEl.height = size;

    const canvas = new FabricCanvas(canvasEl, {
      width: size,
      height: size,
      backgroundColor: layout.backgroundColor || albumBg || "#FFFFFF",
    });

    const slots = getSlots(layout.template);

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const item = layout.items[i];
      if (!item) continue;

      const src = resolveItemImageUrl(item, photos, pageIndex);
      if (!src) continue;

      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = src;

      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });

      const slotX = size * slot.x;
      const slotY = size * slot.y;
      const slotW = size * slot.w;
      const slotH = size * slot.h;

      const baseScale = Math.max(slotW / img.width, slotH / img.height);

      const zoom = typeof item.zoom === "number" ? item.zoom : 1;

      const offsetX = typeof item.offsetX === "number" ? item.offsetX : 0;
      const offsetY = typeof item.offsetY === "number" ? item.offsetY : 0;

      const finalScale = baseScale * zoom;

      const fabricImg = new FabricImage(img, {
        left: slotX + slotW / 2,
        top: slotY + slotH / 2,
        originX: "center",
        originY: "center",
        scaleX: finalScale,
        scaleY: finalScale,
        selectable: false,
        evented: false,
      });

      // ===============================
      // CSS FILTER APPROXIMATION
      // ===============================
      if (item.filter) {
        const adjustments = resolveAdjustments(
          item.filter.preset,
          item.filter.adjustments ?? DEFAULT_ADJUSTMENTS
        );

        const cssFilter = buildCssFilter(adjustments);

        // 🔥 Override Fabric render
        const originalRender = fabricImg._render;

        fabricImg._render = function (ctx) {
          ctx.save();
          ctx.filter = cssFilter;
          originalRender.call(this, ctx);
          ctx.restore();
        };
      }


      // ✅ EXACT translate(%)
      // CSS-equivalent transform math
      // translate(%) happens BEFORE scale and % is relative to element size

      const renderedWidth = img.width * finalScale;
      const renderedHeight = img.height * finalScale;

      const translateX = (offsetX / 100) * renderedWidth;
      const translateY = (offsetY / 100) * renderedHeight;

      fabricImg.set({
        left: slotX + slotW / 2 + translateX,
        top: slotY + slotH / 2 + translateY,
      });

      // ✅ EXACT clipping
      fabricImg.clipPath = new Rect({
        left: slotX,
        top: slotY,
        width: slotW,
        height: slotH,
        absolutePositioned: true,
      });
      if (item.filter) {
        const adjustments = resolveAdjustments(
          item.filter.preset,
          item.filter.adjustments ?? DEFAULT_ADJUSTMENTS
        );

        const cssFilter = buildCssFilter(adjustments);

        fabricImg.on("added", () => {
          const ctx = canvas.getContext();
          if (ctx) ctx.filter = cssFilter;
        });
      }

      canvas.add(fabricImg);
    }

    // ===============================
    // CAPTION (MATCH PAGE EDITOR)
    // ===============================
    if (layout.caption) {
      const caption = getCaptionStyles(layout.caption);

      const paddingX = 10;
      const paddingY = 6;

      const tempText = new Text(caption.text, {
        fontSize: caption.fontSize,
        fontFamily: caption.fontFamily,
      });


      const textWidth = tempText.getScaledWidth();

      const bgWidth = Math.min(size * 0.9, textWidth + paddingX * 2);
      const bgHeight = caption.fontSize + paddingY * 2;

      const y =
        caption.position === "top" ? bgHeight / 2 + 8 : size - bgHeight / 2 - 8;

      const hex = caption.backgroundColor.replace("#", "");
      const [r, g, b] = hex.match(/.{2}/g)!.map((h) => parseInt(h, 16));

      const radius =
        caption.borderRadius >= 999 ? bgHeight / 2 : caption.borderRadius;

      const bg = new Rect({
        left: size / 2,
        top: y,
        width: bgWidth,
        height: bgHeight,
        originX: "center",
        originY: "center",
        rx: radius,
        ry: radius,
        fill: `rgba(${r}, ${g}, ${b}, ${caption.backgroundOpacity})`,
        selectable: false,
        evented: false,
      });

      const text = new Text(caption.text, {
        left: size / 2,
        top: y,
        originX: "center",
        originY: "center",
        fill: caption.color,
        fontSize: caption.fontSize,
        fontFamily: caption.fontFamily,
        textAlign: "center",
      });


      canvas.add(bg);
      canvas.add(text);
    }

    canvas.on("after:render", () => {
      const ctx = canvas.getContext();
      if (ctx) ctx.filter = "none";
    });

    canvas.renderAll();

    let out: string;

    try {
      out = canvas.toDataURL({ format: "png", multiplier: 2 });

    } catch (e) {

      throw e; // VERY IMPORTANT
    }

    canvas.dispose();
    return out;
  }

  const updateAlbumDebounced = debounce(updateAlbum, 500);

  // Ensure pages exist on backend: 1 page per photo + last branding page
  const loadAlbumPages = async (
    albumIdNum: number | string,
    sortedPhotos: PhotoType[]
  ) => {
    try {
      const res = await fetch(`${API_BASE}/api/albums/${albumIdNum}/pages/`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
      });

      let pagesJson: AlbumPageType[] = [];
      if (res.ok) {
        pagesJson = (await res.json().catch(() => [])) || [];
      }

      let pages = (Array.isArray(pagesJson) ? pagesJson : []).slice();

      // Pages are authoritative — just sort them
      pages = pages
        .filter((p) => typeof p.page_number === "number")
        .sort((a, b) => (a.page_number ?? 0) - (b.page_number ?? 0));

      setAlbumPages(pages);


      setAlbumPages(pages);
    } catch (err) {

      setAlbumPages([]);
    }
  };

  // GET album + photos + pages
  const loadAlbumData = async () => {
    setLoading(true);
    try {
      if (!albumId) {
        navigate("/upload");
        return;
      }

      // Album
      const albumRes = await fetch(`${API_BASE}/api/albums/${albumId}/`, {
        method: "GET",
        headers: { "Content-Type": "application/json", ...authHeader() },
      });

      if (!albumRes.ok) {
        if (albumRes.status === 401 || albumRes.status === 403) {
          toast({
            title: "Access denied",
            description: "Please sign in to edit this album.",
            variant: "destructive",
          });
          navigate("/auth");
          return;
        }
        if (albumRes.status === 404) {
          toast({
            title: "Album not found",
            description: "The album doesn't exist (404).",
            variant: "destructive",
          });
          navigate("/");
          return;
        }
        throw new Error(`Failed to fetch album (${albumRes.status})`);
      }

      const albumJson: any = await albumRes.json();
      setAlbum(albumJson);

      // parse description cover settings
      if (albumJson?.description) {
        try {
          const coverSettings = JSON.parse(albumJson.description);
          if (coverSettings.font) setSelectedFont(coverSettings.font);
          if (coverSettings.color) setSelectedColor(coverSettings.color);
          if (coverSettings.date) setAlbumDate(coverSettings.date);
          if (coverSettings.textColor) setTextColor(coverSettings.textColor);
          if (coverSettings.showDate !== undefined)
            setShowDate(coverSettings.showDate);
          if (coverSettings.pageColor) setPageColor(coverSettings.pageColor);
          if (coverSettings.coverLayout)
            setCoverLayout(coverSettings.coverLayout);
          if (coverSettings.spineTitle) setSpineTitle(coverSettings.spineTitle);
          if (coverSettings.showMonthTag !== undefined)
            setShowMonthTag(coverSettings.showMonthTag);
        } catch (err) {
    
        }
      }

      // Photos
      const photosRes = await fetch(
        `${API_BASE}/api/albums/${albumId}/photos/`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json", ...authHeader() },
        }
      );
      const photosJson = await photosRes.json().catch(() => []);
      const sortedPhotos: PhotoType[] = (photosJson || []).sort(
        (a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0)
      );
      setPhotos(sortedPhotos);

      // Album pages (1 page per photo + 1 branding)
      await loadAlbumPages(albumJson.id, sortedPhotos);
    } catch (err: any) {

      toast({
        title: "Error loading album",
        description: err.message || "Please try again later.",
        variant: "destructive",
      });
      navigate("/");
    } finally {
      setLoading(false);
    }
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

  // 🔥 REFRESH PAGES WHEN COMING BACK FROM PAGE EDITOR
  useEffect(() => {
    if (!album || !photos.length) return;

    loadAlbumPages(album.id, photos);
  }, [location.key]);

  const resolveItemImageUrl = (
    item: any,
    photos: PhotoType[],
    pageIndex?: number
  ) => {
    if (item?.imageUrl) {
      return normalizeImageUrl(item.imageUrl);
    }

    if (item?.photoId) {
      const photo = photos.find((p) => Number(p.id) === Number(item.photoId));
      if (photo?.image_url) {
        return normalizeImageUrl(photo.image_url);
      }
    }

    // 🔥 CRITICAL FALLBACK
    if (typeof pageIndex === "number") {
      const photo = photos[pageIndex];
      if (photo?.image_url) {
        return normalizeImageUrl(photo.image_url);
      }
    }

    return null;
  };

  useEffect(() => {
    if (!albumPages.length) return;
    if (!photos.length) return; // 🔥 CRITICAL FIX

    let cancelled = false;

    const renderLayoutPreviews = async () => {
      const previews: Record<number, string> = {};

      for (const page of albumPages) {
        if (!page.layout || !page.layout.items?.length) return;

        let layout;
        try {
          const parsed =
            typeof page.layout === "string"
              ? JSON.parse(page.layout)
              : page.layout;

          layout = normalizeLayout(parsed);
        } catch {
          continue;
        }

        if (
          !layout ||
          !Array.isArray(layout.items) ||
          layout.items.length === 0
        ) {
   
          continue;
        }

        try {
          const img = await renderLayoutPreviewExactlyLikePageEditor(
            layout,
            page.page_number,
            album?.page_background_color
          );
          previews[page.page_number] = img;
        } catch (err) {

        }
      }

      if (!cancelled) {
        setRenderedThumbnails(previews);
      }
    };

    renderLayoutPreviews();

    return () => {
      cancelled = true;
    };
  }, [albumPages, photos]); // 🔥 ADD photos HERE

  // POST reorder photos
  const reorderPhotosOnServer = async (orderedPhotoIds: number[]) => {
    if (!album) return;
    try {
      const res = await fetch(`${API_BASE}/api/albums/${album.id}/reorder/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
        body: JSON.stringify({ order: orderedPhotoIds }),
      });
      if (!res.ok) throw new Error(`Reorder failed (${res.status})`);
      const json = await res.json().catch(() => null);
      if (Array.isArray(json)) {
        setPhotos(
          json.sort(
            (a: PhotoType, b: PhotoType) =>
              (a.sort_order ?? 0) - (b.sort_order ?? 0)
          )
        );
      }
      toast({
        title: "Pages Reordered",
        description: "Order updated successfully.",
      });
    } catch (err: any) {

      toast({
        title: "Reorder Failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
      await loadAlbumData();
    }
  };

  const reorderPagesOnServer = async (pageIds: number[]) => {
    if (!album) return;

    const res = await fetch(`${API_BASE}/api/albums/${album.id}/reorder/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader(),
      },
      body: JSON.stringify({ order: pageIds }),
    });

    if (!res.ok) {
      throw new Error(`Reorder failed (${res.status})`);
    }
  };


  // Reorder in UI + server
  const reorderPages = async (fromIndex: number, toIndex: number) => {
    try {
      // work on pages, NOT photos
      const reorderedPages = [...albumPages];

      const [moved] = reorderedPages.splice(fromIndex, 1);
      reorderedPages.splice(toIndex, 0, moved);

      // update UI immediately
      setAlbumPages(
        reorderedPages.map((p, idx) => ({
          ...p,
          page_number: idx,
        }))
      );

      // send page IDs to backend
      const pageIdOrder = reorderedPages.map((p) => p.id);
      await reorderPagesOnServer(pageIdOrder);
    } catch (err) {

      await loadAlbumData();
    }
  };


  // Upload photo file → adds page too because pages auto = photos + 1
  const uploadPhotoFile = async (file: File) => {
    if (!album) {
      toast({
        title: "No album",
        description: "Create or open an album first.",
        variant: "destructive",
      });
      return null;
    }
    try {
      const fd = new FormData();
      fd.append("album_id", String(album.id));
      fd.append("image", file);

      const res = await fetch(`${API_BASE}/api/upload-photo/`, {
        method: "POST",
        headers: {
          ...authHeader(),
        },
        body: fd,
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`Upload failed (${res.status}) ${txt}`);
      }

      const json = await res.json();
      // We reload from server afterwards to sync pages+photos
      return json;
    } catch (err: any) {

      toast({
        title: "Upload failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
      return null;
    }
  };

  // Add photo by URL (from gallery)


  const deletePhoto = async (photoId: number) => {
    try {
      const res = await fetch(`${API_BASE}/api/photos/${photoId}/delete/`, {
        method: "DELETE",
        headers: { ...authHeader() },
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      toast({
        title: "Photo removed",
        description: "Photo deleted successfully.",
      });
      await loadAlbumData();
    } catch (err: any) {

      toast({
        title: "Delete failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const deletePage = async (pageId: number) => {
    if (!album) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/pages/${pageId}/delete/`,
        {
          method: "DELETE",
          headers: { ...authHeader() },
        }
      );

      if (!res.ok) {
        throw new Error(`Delete page failed (${res.status})`);
      }

      toast({
        title: "Page deleted",
        description: "The page was removed successfully.",
      });

      await loadAlbumData();
    } catch (err: any) {

      toast({
        title: "Delete failed",
        description: err.message || "Please try again.",
        variant: "destructive",
      });
    }
  };


  const getPageLayout = (page: AlbumPageType) => {
    const layout = page.layout;
    if (!layout) return null;
    if (!layout.template || !Array.isArray(layout.items)) return null;
    return layout;
  };


  const handlePhotoSelect = async (photo: PhotoType) => {
    await fetch(`${API_BASE}/api/albums/add-existing-photo/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader(),
      },
      body: JSON.stringify({
        album_id: album.id,
        photo_id: photo.id,
      }),
    });

    await loadAlbumData();
  };


  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || !album) return;
    const fileArray = Array.from(files);
    for (const file of fileArray) {
      await uploadPhotoFile(file);
    }
    await loadAlbumData();
  };

  // Drag & long-press handlers (pages still map 1:1 to photo index; last page = branding)
  const handleLongPressStart = (
    pageIndex: number,
    e: React.TouchEvent | React.MouseEvent
  ) => {
    const totalPages = visualPages.length;

    const isLastPage = pageIndex === totalPages - 1;
    if (isLastPage) return;

    const target = e.currentTarget as HTMLElement | null;
    longPressTimer.current = window.setTimeout(() => {
      setIsLongPress(true);
      setDraggedIndex(pageIndex);

      if (target && !("touches" in e)) {
        try {
          target.setAttribute("draggable", "true");
          const dragEvent = new DragEvent("dragstart", {
            bubbles: true,
            cancelable: true,
            dataTransfer: new DataTransfer(),
          });
          target.dispatchEvent(dragEvent);
        } catch (err) {

        }
      }

      toast({
        title: "Drag to Reorder",
        description: "Move the page to your desired position",
      });
    }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleDragStart = (e: React.DragEvent, pageIndex: number) => {
    const totalPages = visualPages.length;

    const isLastPage = pageIndex === totalPages - 1;
    if (isLastPage) {
      e.preventDefault();
      return;
    }
    setDraggedIndex(pageIndex);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, pageIndex: number) => {
    e.preventDefault();
    const totalPages = visualPages.length;

    const isLastPage = pageIndex === totalPages - 1;
    if (isLastPage) return;
    setDragOverIndex(pageIndex);
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverIndex(null);
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const totalPages = visualPages.length;

    const isLastPage = dropIndex === totalPages - 1;

    if (draggedIndex === null || draggedIndex === dropIndex || isLastPage) {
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

  const handleTouchMove = (e: React.TouchEvent, _pageIndex: number) => {
    if (!isLongPress || draggedIndex === null) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const pageCard = el?.closest?.("[data-page-index]");
    if (pageCard) {
      const newIndex = Number(pageCard.getAttribute("data-page-index") || "0");
      const totalPages = visualPages.length;

      const isLastPage = newIndex === totalPages - 1;
      if (!isLastPage) setDragOverIndex(newIndex);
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

  // ---------- UI: loading ----------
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

  // pages: AlbumPage[] (always photos.length + 1 because we ensured that)
  const sortedPages = albumPages
    .slice()
    .sort((a, b) => (a.page_number ?? 0) - (b.page_number ?? 0));

  const visualPages: VisualPage[] = [
    ...sortedPages.map((p) => ({
      type: "page" as const,
      page: p,
    })),
    {
      type: "branding" as const,
    },
  ];


  const pagesCount = sortedPages.length || photos.length + 1;
  const coverPhoto = photos[0];
  const selectedTextColorData = colorOptions.find((c) => c.value === textColor);
  const currentTextColor = selectedTextColorData?.color || "#FFFFFF";

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <div className="border-b bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back</span>
              </Button>
              <div className="flex-1">
                <h1 className="text-xl sm:text-2xl font-bold">{album.title}</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {photos.length} photo{photos.length === 1 ? "" : "s"} •{" "}
                  {pagesCount} page
                  {pagesCount === 1 ? "" : "s"}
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
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 pb-20 sm:pb-8 max-w-6xl">
        {/* Cover */}
        <div className="mb-8 sm:mb-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3 sm:gap-0">
            <h2 className="text-xl sm:text-2xl font-bold">Book Cover</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCoverEditorOpen(true)}
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Cover
            </Button>
          </div>

          <div className="flex justify-center mb-6 sm:mb-8">
            <div className="relative w-full max-w-full sm:max-w-md">
              <div
                className="w-full aspect-[4/5] sm:w-96 sm:h-80 shadow-2xl overflow-hidden border-4 border-white"
                style={{
                  background:
                    coverLayout === "cover" || coverLayout === "contain"
                      ? "#FFFFFF"
                      : `linear-gradient(135deg, ${colorOptions.find((c) => c.value === selectedColor)
                        ?.color || "#1E40AF"
                      }, ${colorOptions.find((c) => c.value === selectedColor)
                        ?.color || "#1E40AF"
                      }dd)`,
                  transform: "perspective(1000px) rotateY(-5deg)",
                }}
              >
                {coverLayout === "classic" && (
                  <div className="p-3 sm:p-6 h-full flex flex-col">
                    <div className="text-center mb-3 sm:mb-4">
                      <h3
                        className="text-lg sm:text-2xl font-bold mb-2"
                        style={{
                          color: currentTextColor,
                          fontFamily:
                            fontOptions.find((f) => f.value === selectedFont)
                              ?.family || "serif",
                        }}
                      >
                        {album.title}
                      </h3>
                      {showDate && (
                        <p
                          className="text-xs sm:text-sm opacity-80"
                          style={{ color: currentTextColor }}
                        >
                          {albumDate}
                        </p>
                      )}
                    </div>

                    {coverPhoto &&
                      (() => {
                        const coverPhotoIndex = photos.findIndex(
                          (p) => p.id === coverPhoto.id
                        );
                        const renderedImage =
                          renderedThumbnails[coverPhotoIndex];
                        if (renderedImage) {
                          return (
                            <div className="flex-1 overflow-hidden  relative">
                              <img
                                crossOrigin="anonymous"
                                src={renderedImage}
                                loading="lazy"
                                alt="Cover"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          );
                        } else {
                          return (
                            <div className="flex-1 bg-white overflow-hidden shadow-lg">
                              <img
                                src={coverPhoto.image_url}
                                loading="lazy"
                                crossOrigin="anonymous"
                                alt="Cover"
                                className="w-full h-full object-contain"
                              />
                            </div>
                          );
                        }
                      })()}
                  </div>
                )}

                {coverLayout === "cover" &&
                  coverPhoto &&
                  (() => {
                    const coverPhotoIndex = photos.findIndex(
                      (p) => p.id === coverPhoto.id
                    );
                    const renderedImage = renderedThumbnails[coverPhotoIndex];
                    return (
                      <div className="h-full">
                        {renderedImage ? (
                          <img
                            src={renderedImage}
                            crossOrigin="anonymous"
                            loading="lazy"
                            alt="Cover"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                            Rendering…
                          </div>
                        )}
                      </div>
                    );
                  })()}

                {coverLayout === "contain" &&
                  coverPhoto &&
                  (() => {
                    const coverPhotoIndex = photos.findIndex(
                      (p) => p.id === coverPhoto.id
                    );
                    const renderedImage = renderedThumbnails[coverPhotoIndex];
                    return (
                      <div className="h-full bg-white p-6">
                        <img
                          src={renderedImage}
                          crossOrigin="anonymous"
                          loading="lazy"
                          alt="Cover"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    );
                  })()}
              </div>
            </div>
          </div>

          {/* Cover layout controls */}
          <div className="mb-6">
            <Label className="text-sm font-medium mb-3 block">
              Cover Layout
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <button
                onClick={() => {
                  setCoverLayout("classic");
                  updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle,
                      showMonthTag,
                      textColor,
                      showDate,
                      coverLayout: "classic",
                    }),
                  });
                }}
                className={`border-2 overflow-hidden transition-all ${coverLayout === "classic"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-border/60"
                  }`}
              >
                <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-4">
                  <div className="w-full h-full flex flex-col gap-2">
                    <div className="h-8 bg-primary/80 rounded flex items-center justify-center">
                      <span className="text-[10px] font-semibold text-primary-foreground">
                        Title
                      </span>
                    </div>
                    <div className="flex-1 bg-background border-2 border-dashed border-border rounded"></div>
                  </div>
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">
                    Title on Top
                  </div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">
                    Title at top, image below
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setCoverLayout("cover");
                  updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle,
                      showMonthTag,
                      textColor,
                      showDate,
                      coverLayout: "cover",
                    }),
                  });
                }}
                className={`border-2 overflow-hidden transition-all ${coverLayout === "cover"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-border/60"
                  }`}
              >
                <div className="h-28 sm:h-32 bg-gradient-to-br from-primary/60 to-primary/40 flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 text-primary-foreground/80" />
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">
                    Cover
                  </div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">
                    Full cover image
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setCoverLayout("contain");
                  updateAlbumDebounced({
                    description: JSON.stringify({
                      font: selectedFont,
                      color: selectedColor,
                      date: albumDate,
                      spineTitle,
                      showMonthTag,
                      textColor,
                      showDate,
                      coverLayout: "contain",
                    }),
                  });
                }}
                className={`border-2 overflow-hidden transition-all ${coverLayout === "contain"
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-border/60"
                  }`}
              >
                <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-6">
                  <div className="w-full h-full border-2 border-border rounded bg-background flex items-center justify-center">
                    <Maximize2 className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                  </div>
                </div>
                <div className="p-2.5 sm:p-3 bg-background">
                  <div className="text-xs sm:text-sm font-semibold mb-0.5">
                    Contain
                  </div>
                  <div className="text-[10px] sm:text-xs text-muted-foreground">
                    Image contained, no title
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Cover settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">
                  Book Title ({(album.title || "").length}/30)
                </Label>
                <Input
                  value={album.title || ""}
                  onChange={(e) =>
                    setAlbum((prev) =>
                      prev
                        ? { ...prev, title: e.target.value.slice(0, 30) }
                        : { ...prev, title: e.target.value.slice(0, 30) }
                    )
                  }
                  onBlur={() => updateAlbum({ title: album.title })}
                  className="w-full"
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">
                  Font Style
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                  {fontOptions.map((font) => (
                    <Button
                      key={font.value}
                      variant={
                        selectedFont === font.value ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => {
                        setSelectedFont(font.value);
                        updateAlbumDebounced({
                          description: JSON.stringify({
                            font: font.value,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle,
                            showMonthTag,
                            textColor,
                            showDate,
                            coverLayout,
                          }),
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
                      onChange={(e) => {
                        const newShow = e.target.checked;
                        setShowDate(newShow);
                        updateAlbumDebounced({
                          description: JSON.stringify({
                            font: selectedFont,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle,
                            showMonthTag,
                            textColor,
                            showDate: newShow,
                            coverLayout,
                          }),
                        });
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
                      onBlur={() => {
                        updateAlbumDebounced({
                          description: JSON.stringify({
                            font: selectedFont,
                            color: selectedColor,
                            date: albumDate,
                            spineTitle,
                            showMonthTag,
                            textColor,
                            showDate,
                            coverLayout,
                          }),
                        });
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
                    onClick={() => {
                      setSelectedColor(color.value);
                      updateAlbumDebounced({
                        description: JSON.stringify({
                          font: selectedFont,
                          color: color.value,
                          date: albumDate,
                          spineTitle,
                          showMonthTag,
                          textColor,
                          showDate,
                          coverLayout,
                        }),
                      });
                    }}
                    className={`w-12 h-12 rounded-full border-4 transition-all ${selectedColor === color.value
                      ? "border-gray-800 scale-110"
                      : "border-gray-300"
                      }`}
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
  <p className="text-xs text-muted-foreground sm:block hidden">
    Long press to reorder
  </p>
  {(() => {
    const sides = sortedPages.length;           // each DB page = 1 side
    const leaves = Math.ceil(sides / 2);        // 2 sides = 1 leaf
    const baseLeaves = 20;                      // 40 sides included
    const extraLeaves = Math.max(0, leaves - baseLeaves);
    const price = 2200 + extraLeaves * 150;
    return (
      <p className="text-xs text-muted-foreground mt-1">
        <span className="font-medium text-foreground">{sides} sides</span>
        {" "}({leaves} leaves) ·{" "}
        {extraLeaves > 0 ? (
          <span className="text-amber-600 font-medium">
            {baseLeaves} included + {extraLeaves} extra × ₹150 = ₹{price.toLocaleString("en-IN")}
          </span>
        ) : (
          <span className="text-[#3DAB5D] font-medium">
            within base ({baseLeaves - leaves} leaves remaining) · ₹2,200
          </span>
        )}
      </p>
    );
  })()}
</div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAddPageModalOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Photos
              </Button>
            </div>
          </div>

          {sortedPages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                No pages yet. Upload some photos to get started.
              </p>
              <Button onClick={() => navigate("/upload")}>Upload Photos</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {visualPages.map((item, idx) => {
                if (item.type === "branding") {
                  return (
                    <Card key="branding" className="cursor-default">
                      <CardContent className="p-4">
                        <div className="aspect-square flex items-center justify-center rounded-lg bg-gradient-to-br from-blue-700 to-blue-500 shadow-xl">
                          <div className="text-center">
                            <h1 className="text-white text-3xl font-serif mb-2">
                              ClickBook
                            </h1>
                            <p className="text-white/80 text-sm">
                              Creating memories that last forever
                            </p>
                          </div>
                        </div>
                        <p className="text-center text-sm mt-3 text-muted-foreground">
                          Branding Page
                        </p>
                      </CardContent>
                    </Card>
                  );
                }
                const page = item.page;
                const pageIndex = page.page_number;

                const isDragging = draggedIndex === pageIndex;
                const isDragOver = dragOverIndex === pageIndex;
                const isLastPage = false;






                let layout: AlbumPageType["layout"] | null = null;

                if (
                  page.layout &&
                  Array.isArray(page.layout.items) &&
                  page.layout.items.length > 0
                ) {
                  layout = page.layout;
                }

                return (
                  <Card
                    key={page.id ?? pageIndex}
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
                    onMouseDown={(e) =>
                      !isLastPage && handleLongPressStart(pageIndex, e)
                    }
                    onMouseUp={handleLongPressEnd}
                    onMouseLeave={handleLongPressEnd}
                    onTouchStart={(e) =>
                      !isLastPage && handleLongPressStart(pageIndex, e)
                    }
                    onTouchMove={(e) => handleTouchMove(e, pageIndex)}
                    onTouchEnd={handleTouchEnd}
                    className={`cursor-pointer hover:shadow-lg transition-all ${isDragging ? "opacity-50 scale-95" : ""
                      } ${isDragOver && !isLastPage
                        ? "ring-2 ring-primary scale-105"
                        : ""
                      } ${isLastPage ? "" : "select-none"}`}
                    onClick={(e) => {
                      if (!isLongPress) {
                        e.preventDefault();
                        navigate(`/page-editor/${albumId}/${pageIndex}`);
                      }
                    }}
                  >
                    <CardContent className="p-3 sm:p-4 relative">
                      {/* PAGE PREVIEW */}
                      <div className="aspect-square overflow-hidden mb-2 sm:mb-3 shadow-sm relative">
                        {(() => {
                          const layout = getPageLayout(page);

                          if (!layout) {
                            return (
                              <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                                No Preview
                              </div>
                            );
                          }

                          return (
                            <LazyPageThumbnail
                              layout={layout}
                              photos={photos}
                              albumBg={album?.page_background_color}
                            />
                          );
                        })()}
                      </div>

                      {/* PAGE META */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-center text-sm font-medium">
                            {isLastPage ? "Last Page" : `Page ${pageIndex + 1}`}
                          </p>
                          <p className="text-center text-xs text-muted-foreground">
                            {isLastPage
                              ? "ClickBook branding"
                              : photos[pageIndex]
                                ? "1 photo"
                                : "Empty"}
                          </p>
                        </div>

                        {!isLastPage && photos[pageIndex] && (
                          <div className="flex items-center gap-2">
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                deletePage(page.id);
                              }}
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



              {/* Add New Page / Add Photos card */}
              <Card
                className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-primary/30 hover:border-primary/60"
                onClick={() => setAddPageModalOpen(true)}
              >
                <CardContent className="p-4">
                  <div className="aspect-[4/3] sm:aspect-[3/2] bg-gradient-to-br from-primary/5 to-accent/5  overflow-hidden mb-3 border-2 border-dashed border-primary/20 flex items-center justify-center">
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

        {/* Photo Gallery Modal for adding pages / photos */}
        <PhotoGalleryModal
          isOpen={addPageModalOpen}
          createPageOnUpload={false} 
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
          selectedColor={selectedColor}
          selectedFont={selectedFont}
          albumDate={albumDate}
          spineTitle={spineTitle}
          showMonthTag={showMonthTag}
          textColor={textColor}
          showDate={showDate}
          coverLayout={coverLayout}
          onLiveChange={(liveData) => {
            if (liveData.selectedColor)
              setSelectedColor(liveData.selectedColor);
            if (liveData.selectedFont) setSelectedFont(liveData.selectedFont);
            if (liveData.albumDate) setAlbumDate(liveData.albumDate);
            if (liveData.textColor) setTextColor(liveData.textColor);
            if (liveData.showDate !== undefined) setShowDate(liveData.showDate);
            if (liveData.coverLayout) setCoverLayout(liveData.coverLayout);
            if (liveData.spineTitle) setSpineTitle(liveData.spineTitle);
            if (liveData.showMonthTag !== undefined)
              setShowMonthTag(liveData.showMonthTag);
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
          pages={sortedPages}
          photos={photos}
        // renderedThumbnails={renderedThumbnails}
        />


      </div>
    </div>
  );
};

export default Editor;

import React from "react";

// src/pages/PageEditor.tsx
import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  LayoutTemplate, Grid2x2, Grid3x3, LayoutGrid,
  Image as ZoomIn, ZoomOut, Trash2
} from "lucide-react";
import { PageEditorHeader } from "@/components/editor/PageEditorHeader";
import CropModal from "@/components/CropModal";
import { api } from "@/lib/api";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import PageCaption from "@/components/PageCaption";
import CaptionModal from "@/components/CaptionModal";
import {
  FilterPreset,
  FILTER_PRESETS,
  FilterAdjustments,
  DEFAULT_ADJUSTMENTS,
} from "@/utils/filter";
import { applySoftSnap } from "@/utils/applySoftSnap";
import { PageLayout } from "@/types/pageLayout";



import { useUndoRedo } from "@/hooks/useUndoRedo";


import Slot from "@/components/editor/Slot";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.VITE_API_BASE || "";

const token = localStorage.getItem("access");


import { useLayoutEffect, } from "react";

type SlotImageProps = {
  src: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  onMove: (dxPercent: number, dyPercent: number) => void;
};



export function SlotImage({
  src,
  zoom,
  offsetX,
  offsetY,
  onMove,
}: SlotImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [transform, setTransform] = useState("");
  const isDraggingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);



  useLayoutEffect(() => {
    const img = imgRef.current;
    const container = containerRef.current;
    if (!img || !container || !isLoaded) return;

    const slotW = container.clientWidth;
    const slotH = container.clientHeight;

    const baseScale = Math.max(
      slotW / img.naturalWidth,
      slotH / img.naturalHeight
    );


    const finalScale = baseScale * zoom;

    setTransform(`
      translate(-50%, -50%)
      scale(${finalScale})
      translate(${offsetX}%, ${offsetY}%)
    `);
  }, [isLoaded, zoom, offsetX, offsetY]);

  const startDrag = (x: number, y: number, e?: Event) => {
    e?.stopPropagation();
    isDraggingRef.current = true;
    lastPosRef.current = { x, y };
  };

  const moveDrag = (x: number, y: number) => {
    if (!isDraggingRef.current || !containerRef.current || !lastPosRef.current)
      return;

    const dx = x - lastPosRef.current.x;
    const dy = y - lastPosRef.current.y;

    lastPosRef.current = { x, y };

    const rect = containerRef.current.getBoundingClientRect();

    const dxPercent = (dx / rect.width) * 100;
    const dyPercent = (dy / rect.height) * 100;

    onMove(dxPercent, dyPercent);
  };

  const endDrag = () => {
    isDraggingRef.current = false;
    lastPosRef.current = null;
  };


  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing touch-none"
      onMouseDown={(e) => startDrag(e.clientX, e.clientY, e.nativeEvent)}
      onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onTouchStart={(e) =>
        startDrag(e.touches[0].clientX, e.touches[0].clientY, e.nativeEvent)
      }
      onTouchMove={(e) =>
        moveDrag(e.touches[0].clientX, e.touches[0].clientY)
      }
      onTouchEnd={endDrag}
    >
      <img
        ref={imgRef}
        loading="lazy"
        crossOrigin="anonymous"
        src={src}
        draggable={false}
        alt=""
        onLoad={() => setIsLoaded(true)}
        className="absolute select-none"
        style={{
          left: "50%",
          top: "50%",
          transformOrigin: "center",
          maxWidth: "none",
          maxHeight: "none",
          transform,
          willChange: "transform",
        }}
      />
    </div>
  );
}




// ---------------------- Types --------------------------

type Album = {
  id: number;
  title: string;
  page_background_color: string;
};

type Photo = {
  id: number;
  album_id: number;
  image_url: string;
  sort_order?: number;
};



type LayoutItem = {
  slotId: string;
  photoId: number | null;
  imageUrl?: string;
  zoom: number;
  offsetX: number;
  offsetY: number;

  filter: {
    preset: FilterPreset;
    adjustments: FilterAdjustments;
  };

};



type AlbumPage = {
  id: number;
  album: number;
  photo: number | null;
  layout: PageLayout | null;
  page_number: number;
};

const getAuthHeader = () => {
  const token = localStorage.getItem("access");
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`,
  };
};


// ------------------- helpers --------------------------


const normalizeImageUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE}${url}`;
};

const normalizeLayout = (layout: PageLayout): PageLayout => {
  return {
    ...layout,
    caption: layout.caption
      ? {
        text: layout.caption.text ?? "",
        position: layout.caption.position ?? "bottom",
        style: {
          font: layout.caption.style?.font ?? "serif",
          color: layout.caption.style?.color ?? "#ffffff",
          size: layout.caption.style?.size ?? "md",
          bgColor: layout.caption.style?.bgColor ?? "#000000",
          bgOpacity: layout.caption.style?.bgOpacity ?? 60,
          shape: layout.caption.style?.shape ?? "pill",
        },
      }
      : undefined,

    items: layout.items.map((item) => ({
      ...item,
      filter: {
        preset: item.filter?.preset ?? "none",
        adjustments: {
          ...DEFAULT_ADJUSTMENTS,
          ...(item.filter?.adjustments ?? {}),
        },
      },
    })),
  };
};





const createDefaultLayout = (
  template: PageLayout["template"],
  photos: Photo[],
  pageNumber: number
): PageLayout => {
  const firstPhoto = photos[pageNumber] || photos[0] || null;

  const baseItem: LayoutItem = {
    slotId: "main",
    photoId: firstPhoto ? firstPhoto.id : null,
    imageUrl: firstPhoto?.image_url,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    filter: {
      preset: "none" as FilterPreset,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
    },

  };



  if (template === "single") {
    return {
      template,
      items: [baseItem],
    };
  }

  const pickPhotoId = (idx: number): LayoutItem => {
    const p = photos[idx] || photos[0];
    return {
      slotId: `slot-${idx}`,
      photoId: p ? p.id : null,
      imageUrl: p?.image_url,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      filter: {
        preset: "none" as FilterPreset,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
      },
    };
  };

  if (template === "two-vertical" || template === "two-horizontal") {
    return {
      template,
      items: [pickPhotoId(pageNumber), pickPhotoId(pageNumber + 1)],
    };
  }

  if (template === "three-grid") {
    return {
      template,
      items: [pickPhotoId(pageNumber), pickPhotoId(pageNumber + 1), pickPhotoId(pageNumber + 2)],
    };
  }

  // four-grid
  return {
    template,
    items: [
      pickPhotoId(pageNumber),
      pickPhotoId(pageNumber + 1),
      pickPhotoId(pageNumber + 2),
      pickPhotoId(pageNumber + 3),
    ],
  };
};


  function MobileToolbar({
  onUndo,
  onRedo,
  onSave,
  onCaption,
}: any) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t flex justify-around py-2 lg:hidden">
      <button onClick={onUndo} className="text-xs">Undo</button>
      <button onClick={onRedo} className="text-xs">Redo</button>
      <button onClick={onCaption} className="text-xs">Caption</button>
      <button onClick={onSave} className="text-xs font-semibold">Save</button>
    </div>
  );
}






// ----------------- Component --------------------------

export const PageEditor = () => {
  const { albumId, pageIndex } = useParams<{ albumId: string; pageIndex: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const lastSavedLayoutRef = useRef<PageLayout | null>(null);
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pages, setPages] = useState<AlbumPage[]>([]);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [currentPage, setCurrentPage] = useState<AlbumPage | null>(null);
  const draftLayoutRef = useRef<PageLayout | null>(null);
  const [draftLayout, setDraftLayout] = useState<PageLayout | null>(null);
  const [showGuides, setShowGuides] = useState(false);

  const [showCaptionModal, setShowCaptionModal] = useState(false);




  // const [layout, setLayout] = useState<PageLayout | null>(null);
  const {
    present: layout,
    set: setLayout,
    undo,
    redo,
    canUndo,
    canRedo,
    reset,
  } = useUndoRedo<PageLayout | null>(null);
  const [bgSaving, setBgSaving] = useState(false);
  const [localBg, setLocalBg] = useState<string>("#FFFFFF");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const bgSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [snapState, setSnapState] = useState<{
    x: boolean;
    y: boolean;
  }>({ x: false, y: false });

  const dragLayoutRef = useRef<PageLayout | null>(null);
  const dragTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [altPressed, setAltPressed] = useState(false);
  const [showSnapHint, setShowSnapHint] = useState(true);
  const [cropSlotId, setCropSlotId] = useState<string | null>(null);
  const [changePhotoSlotId, setChangePhotoSlotId] = useState<string | null>(null);



  const numericPageNumber = useMemo(
    () => (pageIndex ? parseInt(pageIndex, 10) : 0),
    [pageIndex]
  );

  // ---------------- load data ------------------------

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) setAltPressed(true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (!e.altKey) setAltPressed(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);


  useEffect(() => {
    if (!albumId) return;
    const loadAll = async () => {
      try {
        setLoading(true);

        // 1) album
        const albumRes = await fetch(`${API_BASE}/api/albums/${albumId}/`, {
          headers: { "Content-Type": "application/json", ...getAuthHeader() },
        });
        if (!albumRes.ok) throw new Error("Failed to load album");
        const albumJson = await albumRes.json();
        setAlbum(albumJson);

        // 2) photos
        const photosRes = await fetch(`${API_BASE}/api/albums/${albumId}/photos/`, {
          headers: { "Content-Type": "application/json", ...getAuthHeader() },
        });
        if (!photosRes.ok) throw new Error("Failed to load photos");
        const photosJson = await photosRes.json();
        const mappedPhotos: Photo[] = (photosJson || []).map((p: any) => ({
          id: p.id,
          album_id: p.album_id ?? albumJson.id,
          image_url: p.image_url || p.image || "",
          sort_order: p.sort_order ?? p.order ?? 0,
        }));
        mappedPhotos.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        setPhotos(mappedPhotos);

        // 3) pages
        const pagesRes = await fetch(`${API_BASE}/api/albums/${albumId}/pages/`, {
          headers: { "Content-Type": "application/json", ...getAuthHeader() },
        });
        if (!pagesRes.ok) throw new Error("Failed to load pages");
        const pagesJson: AlbumPage[] = await pagesRes.json();
        setPages(pagesJson);

        // 4) find or create current page
        const existing = pagesJson.find((p) => p.page_number === numericPageNumber);
        if (existing) {
          setCurrentPage(existing);
          const lp = existing.layout as any;

          if (lp && lp.template && lp.items) {
            const normalized = normalizeLayout(lp);
            reset(normalized);
            setSelectedSlot(normalized.items[0]?.slotId ?? null);
            lastSavedLayoutRef.current = JSON.parse(JSON.stringify(normalized));
         
          }
          else {
            const defLayout = createDefaultLayout("single", mappedPhotos, numericPageNumber);
            setLayout(defLayout);
            setSelectedSlot(defLayout.items[0]?.slotId ?? null);
            lastSavedLayoutRef.current = JSON.parse(JSON.stringify(defLayout)); // ✅ ADD THIS
          }
        } else {
          const defLayout = createDefaultLayout("single", mappedPhotos, numericPageNumber);
          setLayout(defLayout);
          setSelectedSlot(defLayout.items[0]?.slotId ?? null);
          lastSavedLayoutRef.current = JSON.parse(JSON.stringify(defLayout)); // ✅ ADD THIS
          setCurrentPage(null);
        }


      } catch (err: any) {

        toast({
          title: "Error loading page",
          description: err.message || "Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [albumId, numericPageNumber, toast]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        undo();
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        (e.key === "y" || (e.shiftKey && e.key === "Z"))
      ) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);


  useEffect(() => {
    if (album?.page_background_color) {
      setLocalBg(album.page_background_color);
    }
  }, [album]);

  const updateFilterAdjustment = (
    slotId: string,
    key: keyof FilterAdjustments,
    value: number
  ) => {
    if (!layout) return;

    const newItems = layout.items.map((item) =>
      item.slotId === slotId
        ? {
          ...item,
          filter: {
            ...item.filter,
            adjustments: {
              ...item.filter.adjustments,
              [key]: value,
            },
          },
        }
        : item
    );

    setLayout({ ...layout, items: newItems });
  };


  // --------------- save handler -----------------------

  const handleSave = async () => {
    if (!layout || !albumId) return;

    try {
      setSaving(true);

      const res = await api.post(
        `/api/albums/${albumId}/pages/${numericPageNumber}/save/`,
        { layout }
      );

     

      // ✅ MARK AS SAVED
      reset(layout);
      lastSavedLayoutRef.current = JSON.parse(JSON.stringify(layout));


      toast({
        title: "Page saved",
        description: "Your page design was saved successfully",
      });
    } catch (err) {

      toast({
        title: "Save failed",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };



  // --------------- layout transforms ------------------


  const updateTemplate = (template: PageLayout["template"]) => {
    if (!photos.length) return;
    const newLayout = createDefaultLayout(template, photos, numericPageNumber);
    setLayout(newLayout);

    if (newLayout.items.length > 0) {
    setSelectedSlot(newLayout.items[0].slotId);
  } else {
    setSelectedSlot(null);
  }
  };

  const assignPhotoToSelectedSlot = (photo: Photo) => {
    if (!layout || !selectedSlot) return;
    const newItems = layout.items.map((item) =>
      item.slotId === selectedSlot
        ? {
          ...item,
          photoId: photo.id,
          imageUrl: photo.image_url,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          filter: {
            preset: "none" as FilterPreset,
            adjustments: { ...DEFAULT_ADJUSTMENTS },
          },
        }
        : item
    );
    setLayout({ ...layout, items: newItems });
  };

  const updateItemTransform = (
    slotId: string,
    partial: Partial<LayoutItem>
  ) => {
    if (!layout) return;
    const newItems = layout.items.map((item) =>
      item.slotId === slotId ? { ...item, ...partial } : item
    );
    setLayout({ ...layout, items: newItems });
  };

  const clearSlot = (slotId: string) => {
    if (!layout) return;
    const newItems = layout.items.map((item) =>
      item.slotId === slotId
        ? { ...item, photoId: null, imageUrl: undefined, zoom: 1, offsetX: 0, offsetY: 0 }
        : item
    );
    setLayout({ ...layout, items: newItems });
  };

  const updateBackgroundColor = (color: string) => {
    // instant UI update
    setLocalBg(color);
    setAlbum((prev) =>
      prev ? { ...prev, page_background_color: color } : prev
    );

    // debounce backend save
    if (bgSaveTimeout.current) {
      clearTimeout(bgSaveTimeout.current);
    }

    bgSaveTimeout.current = setTimeout(() => {
      saveBackgroundColor(color);
    }, 500);
  };






  const saveBackgroundColor = async (color: string) => {
    if (!album) return;

    try {
      setBgSaving(true);

      const res = await fetch(
        `${API_BASE}/api/albums/${album.id}/update/`,
        {
          method: "PATCH", // ✅ CORRECT
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeader(),
          },
          body: JSON.stringify({
            page_background_color: color,
          }),
        }
      );

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt);
      }
    } catch (err) {

      toast({
        title: "Failed to update background",
        variant: "destructive",
      });
    } finally {
      setBgSaving(false);
    }
  };

  const applyFit = (slotId: string) => {
    updateItemTransform(slotId, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const applyFill = (slotId: string) => {
    updateItemTransform(slotId, {
      zoom: 2.15,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const applyOriginal = (slotId: string) => {
    updateItemTransform(slotId, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    });
  };


  const getBaseScale = (
    img: HTMLImageElement,
    container: HTMLDivElement
  ) => {
    const slotW = container.clientWidth;
    const slotH = container.clientHeight;

    return Math.min(
      slotW / img.naturalWidth,
      slotH / img.naturalHeight
    );
  };

  const hasUnsavedChanges = useMemo(() => {
    if (!layout || !lastSavedLayoutRef.current) return false;

    return (
      JSON.stringify(layout) !==
      JSON.stringify(lastSavedLayoutRef.current)
    );
  }, [layout]);



  const updateSnapState = (sx: { snapped: boolean }, sy: { snapped: boolean }) => {
    setSnapState({
      x: sx.snapped,
      y: sy.snapped,
    });
  };

  const handleCropConfirm = async (slotId: string, blob: Blob) => {
    if (!album || !layout) return;

    try {
      setSaving(true);
      setCropSlotId(null);

      const formData = new FormData();
      formData.append("image", blob, "cropped.jpg");
      formData.append("album_id", String(album.id));
      formData.append("create_page", "false");
      const res = await api.post("/api/upload-photo/", formData);
      const photo = res.data;

      const updatedLayout: PageLayout = {
        ...layout,
        items: layout.items.map((item) =>
          item.slotId === slotId
            ? {
              ...item,
              photoId: photo.id,
              imageUrl: photo.image_url,
              zoom: 1,
              offsetX: 0,
              offsetY: 0,
            }
            : item
        ),
      };

      // ✅ ONE undo entry
      setLayout(updatedLayout);
    } catch (err) {

      toast({
        title: "Crop failed",
        description: "Unable to replace image",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };






  useEffect(() => {
    const seen = localStorage.getItem("snap_hint_seen");
    if (seen) setShowSnapHint(false);
  }, []);


  useEffect(() => {
  if (!layout) return;

  // If selected slot no longer exists → reset
  const stillExists = layout.items.some(
    (i) => i.slotId === selectedSlot
  );

  if (!stillExists) {
    setSelectedSlot(layout.items[0]?.slotId ?? null);
  }
}, [layout]);














  // ---------------- render -----------------------------

  if (loading || !layout) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading page editor…</p>
        </div>
      </div>
    );
  }

  const effectiveLayout = draftLayout ?? layout;


  const templateLabel = (tpl: PageLayout["template"]) => {
    switch (tpl) {
      case "single":
        return "Single Photo";
      case "two-vertical":
        return "2 Photos • Vertical";
      case "two-horizontal":
        return "2 Photos • Horizontal";
      case "three-grid":
        return "3 Photo Grid";
      case "four-grid":
        return "4 Photo Grid";
      default:
        return tpl;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <PageEditorHeader
        albumTitle={album?.title}
        pageNumber={numericPageNumber + 1}
        layoutLabel={`Layout: ${templateLabel(effectiveLayout.template)}`}
        canUndo={canUndo}
        canRedo={canRedo}
        saving={saving}
        hasUnsavedChanges={hasUnsavedChanges}
        showGuides={showGuides}
        snapEnabled={snapEnabled}
        onBack={() => {
          if (!hasUnsavedChanges) navigate(-1);
          else setShowLeaveDialog(true);
        }}
        onUndo={undo}
        onRedo={redo}
        onToggleGuides={() => setShowGuides(v => !v)}
        onToggleSnap={() => setSnapEnabled(v => !v)}
        onSave={handleSave}
      />

      {/* Main layout */}
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-6 pb-20 lg:pb-6 max-w-6xl grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-3 sm:gap-6">


        {/* Middle: page canvas */}
        <Card className="h-[70vh] lg:h-[calc(100vh-130px)] flex flex-col">
          <CardHeader className="py-2 sm:py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <LayoutTemplate className="h-4 w-4" />
              Page Layout Preview
            </CardTitle>

            {showSnapHint && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
                <div className="rounded-full bg-black/70 text-white text-[11px] px-4 py-2 shadow-lg backdrop-blur">
                  {snapEnabled ? (
                    <>
                      🧲 <strong>Snapping OFF</strong> · Turn it on for easy alignment
                    </>

                  ) : (

                    <>
                      🧲 <strong>Snapping ON</strong>
                    </>
                  )}
                </div>
              </div>
            )}

          </CardHeader>
          <CardContent className="pt-1 sm:pt-2 flex-1 flex flex-col items-center">
            <div className="w-full max-w-full sm:max-w-md aspect-square shadow-xl border overflow-hidden relative bg-white"

              style={{
                backgroundColor: localBg,
              }}

            >
              {effectiveLayout.caption && (
                <PageCaption caption={effectiveLayout.caption} />
              )}


              {/* Template slots */}
              <div className="absolute inset-0 z-10">



                {/* SINGLE */}
                {effectiveLayout.template === "single" && (
                  <div className="grid grid-cols-1 grid-rows-1 h-full">
                    {effectiveLayout.items.map((item) => (
                      <Slot
                        key={item.slotId}
                        slotId={item.slotId}
                        item={{
                          ...item,
                          imageUrl: item.imageUrl
                            ? normalizeImageUrl(item.imageUrl)
                            : undefined,
                        }}
                        isActive={selectedSlot === item.slotId}
                        snapX={selectedSlot === item.slotId && snapState.x}
                        snapY={selectedSlot === item.slotId && snapState.y}
                        showGuides={showGuides}
                        onSelect={() => setSelectedSlot(item.slotId)}
                        onMove={(dx, dy) => {
                          const base = draftLayout ?? layout;
                          if (!base) return;





                          const snappingAllowed = snapEnabled && !altPressed;


                          let snapX = false;
                          let snapY = false;

                          const updated: PageLayout = {
                            ...base,
                            items: base.items.map((i) => {
                              if (i.slotId !== item.slotId) return i;

                              const nextX = i.offsetX + dx;
                              const nextY = i.offsetY + dy;

                              const sx = applySoftSnap(nextX, snappingAllowed);
                              const sy = applySoftSnap(nextY, snappingAllowed);
                              updateSnapState(sx, sy);

                              snapX = sx.snapped;
                              snapY = sy.snapped;
                              setSnapState({
                                x: sx.snapped,
                                y: sy.snapped,
                              });




                              return {
                                ...i,
                                offsetX: sx.value,
                                offsetY: sy.value,
                              };
                            }),
                          };

                          setSnapState({ x: snapX, y: snapY });
                          setDraftLayout(updated);

                          if (dragTimeoutRef.current) {
                            clearTimeout(dragTimeoutRef.current);
                          }

                          dragTimeoutRef.current = setTimeout(() => {
                            setDraftLayout(null);
                            setLayout(updated);
                            setSnapState({ x: false, y: false });
                          }, 250);
                        }}
                      />
                    ))}
                  </div>
                )}


                {/* TWO */}
                {(effectiveLayout.template === "two-vertical" ||
                  effectiveLayout.template === "two-horizontal") && (
                    <div
                      className={`grid h-full ${effectiveLayout.template === "two-vertical"
                        ? "grid-cols-2 grid-rows-1"
                        : "grid-cols-1 grid-rows-2"
                        }`}
                    >
                      {effectiveLayout.items.map((item) => (
                        <Slot
                          key={item.slotId}
                          slotId={item.slotId}
                          item={{
                            ...item,
                            imageUrl: item.imageUrl
                              ? normalizeImageUrl(item.imageUrl)
                              : undefined,
                          }}
                          isActive={selectedSlot === item.slotId}
                          snapX={selectedSlot === item.slotId && snapState.x}
                          snapY={selectedSlot === item.slotId && snapState.y}
                          showGuides={showGuides}
                          onSelect={() => setSelectedSlot(item.slotId)}
                          onMove={(dx, dy) => {
                            const base = draftLayout ?? layout;
                            if (!base) return;


                            const updated: PageLayout = {
                              ...base,
                              items: base.items.map((i) => {
                                if (i.slotId !== item.slotId) return i;

                                const nextX = i.offsetX + dx;
                                const nextY = i.offsetY + dy;



                                const snappingAllowed = snapEnabled && !altPressed;


                                const sx = applySoftSnap(nextX, snappingAllowed);
                                const sy = applySoftSnap(nextY, snappingAllowed);

                                setSnapState({
                                  x: sx.snapped,
                                  y: sy.snapped,
                                });



                                return {
                                  ...i,
                                  offsetX: sx.value,
                                  offsetY: sy.value,
                                };

                              }),
                            };

                            // visual-only update
                            setDraftLayout(updated);

                            // debounce commit → ONE undo entry
                            if (dragTimeoutRef.current) {
                              clearTimeout(dragTimeoutRef.current);
                            }

                            dragTimeoutRef.current = setTimeout(() => {
                              setDraftLayout(null);
                              setLayout(updated);
                              setSnapState({ x: false, y: false });
                            }, 250);
                          }}
                        />
                      ))}
                    </div>
                  )}


                {/* THREE */}
                {effectiveLayout.template === "three-grid" && (
                  <div className="grid grid-cols-2 grid-rows-2 h-full">
                    {effectiveLayout.items.map((item, idx) => (
                      <div
                        key={item.slotId}
                        className={`w-full h-full ${idx === 0 ? "col-span-2 row-span-1" : ""
                          }`}
                      >
                        <Slot
                          slotId={item.slotId}
                          item={{
                            ...item,
                            imageUrl: item.imageUrl
                              ? normalizeImageUrl(item.imageUrl)
                              : undefined,
                          }}
                          isActive={selectedSlot === item.slotId}
                          snapX={selectedSlot === item.slotId && snapState.x}
                          snapY={selectedSlot === item.slotId && snapState.y}
                          showGuides={showGuides}
                          onSelect={() => setSelectedSlot(item.slotId)}
                          onMove={(dx, dy) => {
                            const base = draftLayout ?? layout;
                            if (!base) return;


                            const updated: PageLayout = {
                              ...base,
                              items: base.items.map((i) => {
                                if (i.slotId !== item.slotId) return i;

                                const nextX = i.offsetX + dx;
                                const nextY = i.offsetY + dy;


                                const snappingAllowed = snapEnabled && !altPressed;

                                const sx = applySoftSnap(nextX, snappingAllowed);
                                const sy = applySoftSnap(nextY, snappingAllowed);

                                setSnapState({
                                  x: sx.snapped,
                                  y: sy.snapped,
                                });



                                return {
                                  ...i,
                                  offsetX: sx.value,
                                  offsetY: sy.value,
                                };

                              }),
                            };

                            // visual-only update
                            setDraftLayout(updated);

                            // debounce commit → ONE undo entry
                            if (dragTimeoutRef.current) {
                              clearTimeout(dragTimeoutRef.current);
                            }

                            dragTimeoutRef.current = setTimeout(() => {
                              setDraftLayout(null);
                              setLayout(updated);
                              setSnapState({ x: false, y: false });
                            }, 250);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}



                {/* FOUR */}
                {effectiveLayout.template === "four-grid" && (
                  <div className="grid grid-cols-2 grid-rows-2 h-full">
                    {effectiveLayout.items.map((item) => (
                      <Slot
                        key={item.slotId}
                        slotId={item.slotId}
                        item={{
                          ...item,
                          imageUrl: item.imageUrl
                            ? normalizeImageUrl(item.imageUrl)
                            : undefined,
                        }}
                        isActive={selectedSlot === item.slotId}
                        snapX={selectedSlot === item.slotId && snapState.x}
                        snapY={selectedSlot === item.slotId && snapState.y}
                        showGuides={showGuides}
                        onSelect={() => setSelectedSlot(item.slotId)}
                        onMove={(dx, dy) => {
                          const base = draftLayout ?? layout;
                          if (!base) return;



                          const updated: PageLayout = {
                            ...base,
                            items: base.items.map((i) => {
                              if (i.slotId !== item.slotId) return i;

                              const nextX = i.offsetX + dx;
                              const nextY = i.offsetY + dy;



                              const snappingAllowed = snapEnabled && !altPressed;


                              const sx = applySoftSnap(nextX, snappingAllowed);
                              const sy = applySoftSnap(nextY, snappingAllowed);

                              setSnapState({
                                x: sx.snapped,
                                y: sy.snapped,
                              });



                              return {
                                ...i,
                                offsetX: sx.value,
                                offsetY: sy.value,
                              };

                            }),
                          };

                          // visual-only update
                          setDraftLayout(updated);

                          // debounce commit → ONE undo entry
                          if (dragTimeoutRef.current) {
                            clearTimeout(dragTimeoutRef.current);
                          }

                          dragTimeoutRef.current = setTimeout(() => {
                            setDraftLayout(null);
                            setLayout(updated);
                            setSnapState({ x: false, y: false });

                          }, 250);
                        }}
                      />
                    ))}
                  </div>
                )}


              </div>

            </div>
          </CardContent>
        </Card>

        {/* Right: controls */}
        <Card className="hidden lg:flex h-[calc(100vh-130px)] overflow-hidden flex flex-col">
          <CardHeader className="py-2 sm:py-3">
            <CardTitle className="text-sm">Page Settings</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-3 px-3 flex-1 overflow-y-auto space-y-4">
            {/* Layout template buttons */}
            <div>
              <Label className="text-xs mb-1 block">Layout Type</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={effectiveLayout.template === "single" ? "default" : "outline"}
                  size="sm"
                  className="justify-start"
                  onClick={() => updateTemplate("single")}
                >
                  <LayoutTemplate className="h-3 w-3 mr-1" />
                  Single
                </Button>
                <Button
                  type="button"
                  variant={effectiveLayout.template === "two-vertical" ? "default" : "outline"}
                  size="sm"
                  className="justify-start"
                  onClick={() => updateTemplate("two-vertical")}
                >
                  <Grid2x2 className="h-3 w-3 mr-1" />
                  2 Vertical
                </Button>
                <Button
                  type="button"
                  variant={effectiveLayout.template === "two-horizontal" ? "default" : "outline"}
                  size="sm"
                  className="justify-start"
                  onClick={() => updateTemplate("two-horizontal")}
                >
                  <Grid2x2 className="h-3 w-3 mr-1" />
                  2 Horiz.
                </Button>
                <Button
                  type="button"
                  variant={effectiveLayout.template === "three-grid" ? "default" : "outline"}
                  size="sm"
                  className="justify-start"
                  onClick={() => updateTemplate("three-grid")}
                >
                  <Grid3x3 className="h-3 w-3 mr-1" />
                  3 Grid
                </Button>
                <Button
                  type="button"
                  variant={effectiveLayout.template === "four-grid" ? "default" : "outline"}
                  size="sm"
                  className="justify-start"
                  onClick={() => updateTemplate("four-grid")}
                >
                  <LayoutGrid className="h-3 w-3 mr-1" />
                  4 Grid
                </Button>


              </div>
            </div>


            {/* Background color */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label className="text-xs block">Background Color</Label>

                {/* Album-wide badge */}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  Album-wide
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  className="w-12 h-8 p-1"
                  value={localBg}
                  onChange={(e) => updateBackgroundColor(e.target.value)}
                />

                <Input
                  type="text"
                  className="text-xs"
                  value={localBg}
                  onChange={(e) => updateBackgroundColor(e.target.value)}
                />
              </div>

              {/* helper text */}
              <p className="mt-1 text-[11px] text-muted-foreground">
                This background color is applied to <strong>all pages</strong> in this album.
              </p>
            </div>

            {/* Caption settings */}
            <div className=""> <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCaptionModal(true)}
            >
              Caption Settings
            </Button></div>






            {/* Fit / Fill / Original */}
            <div className="grid grid-cols-3 gap-2 mb-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => selectedSlot && applyFit(selectedSlot)}

              >
                Fit
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => selectedSlot && applyFill(selectedSlot)}
              >
                Fill
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => selectedSlot && applyOriginal(selectedSlot)}
              >
                Original
              </Button>



            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!selectedSlot}
                onClick={() => setCropSlotId(selectedSlot)}
              >
                Crop
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={!selectedSlot}
                onClick={() => setChangePhotoSlotId(selectedSlot)}
              >
                Change Photo
              </Button>
            </div>







            {/* Selected slot controls */}
            {selectedSlot && (
              <div className="border rounded-md p-3 ">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs">Selected Slot: {selectedSlot}</Label>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => clearSlot(selectedSlot)}
                    title="Clear photo from this slot"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                {(() => {
                  const item = layout.items.find((i) => i.slotId === selectedSlot);
                  if (!item) return null;

                  const adjustments =
                    item.filter?.adjustments ?? DEFAULT_ADJUSTMENTS;


                  if (!item) return null;
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-muted-foreground">
                          Zoom ({item.zoom.toFixed(2)})
                        </span>
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() =>
                              updateItemTransform(selectedSlot, {
                                zoom: Math.max(0.5, item.zoom - 0.1),
                              })
                            }
                          >
                            <ZoomOut className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() =>
                              updateItemTransform(selectedSlot, {
                                zoom: Math.min(3, item.zoom + 0.1),
                              })
                            }
                          >
                            <ZoomIn className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={3}
                        step={0.05}
                        value={item.zoom}
                        onChange={(e) =>
                          updateItemTransform(selectedSlot, {
                            zoom: parseFloat(e.target.value),
                          })
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">Offset X</Label>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        step={1}
                        value={item.offsetX}
                        onChange={(e) =>
                          updateItemTransform(selectedSlot, {
                            offsetX: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">Offset Y</Label>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        step={1}
                        value={item.offsetY}
                        onChange={(e) =>
                          updateItemTransform(selectedSlot, {
                            offsetY: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">Filter</Label>

                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            "none",
                            "grayscale",
                            "high-contrast",
                            "vibrant",
                            "warm",
                            "cool",
                            "soft",
                            "dramatic",
                          ] as FilterPreset[]
                        ).map((f) => (
                          <Button
                            key={f}
                            size="sm"
                            variant={item.filter.preset === f ? "default" : "outline"}
                            onClick={() =>
                              updateItemTransform(selectedSlot, {
                                filter: {
                                  preset: f,
                                  adjustments: {
                                    ...DEFAULT_ADJUSTMENTS,
                                    ...(FILTER_PRESETS[f] ?? {}),
                                  },
                                },
                              })
                            }

                          >
                            {f}
                          </Button>
                        ))}
                      </div>



                      {/* -------- FILTER ADJUSTMENTS -------- */}

                      <Label className="text-[11px] text-muted-foreground">
                        Brightness ({adjustments.brightness}%)
                      </Label>
                      <input
                        type="range"
                        min={50}
                        max={150}
                        step={1}
                        value={adjustments.brightness}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "brightness",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">
                        Contrast ({adjustments.contrast}%)
                      </Label>
                      <input
                        type="range"
                        min={50}
                        max={150}
                        step={1}
                        value={adjustments.contrast}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "contrast",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">
                        Saturation ({adjustments.saturation}%)
                      </Label>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={1}
                        value={adjustments.saturation}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "saturation",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">
                        Grayscale ({adjustments.grayscale}%)
                      </Label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={adjustments.grayscale}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "grayscale",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">
                        Sepia ({adjustments.sepia}%)
                      </Label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={adjustments.sepia}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "sepia",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />

                      <Label className="text-[11px] text-muted-foreground">
                        Hue ({adjustments.hue}°)
                      </Label>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={adjustments.hue}
                        onChange={(e) =>
                          updateFilterAdjustment(
                            selectedSlot,
                            "hue",
                            Number(e.target.value)
                          )
                        }
                        className="w-full"
                      />



                    </div>
                  );
                })()}
              </div>
            )}

            {!selectedSlot && (
              <p className="text-[11px] text-muted-foreground">
                Select a slot on the page to adjust zoom and position.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this page.
              What would you like to do?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            {/* Stay */}
            <AlertDialogCancel>
              Stay
            </AlertDialogCancel>

            {/* Discard */}
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              onClick={() => {
                setShowLeaveDialog(false);
                navigate(-1);
              }}
            >
              Discard changes
            </AlertDialogAction>

            {/* Save & Leave */}
            <AlertDialogAction
              onClick={async () => {
                await handleSave();
                setShowLeaveDialog(false);
                navigate(-1);
              }}
            >
              Save & Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {cropSlotId && (
        (() => {
          const item = layout.items.find(i => i.slotId === cropSlotId);
          if (!item?.imageUrl) return null;

          return (
            <CropModal
              src={normalizeImageUrl(item.imageUrl)}
              aspect={undefined}
              onCancel={() => setCropSlotId(null)}
              onConfirm={(blob) => handleCropConfirm(cropSlotId, blob)}
            />
          );
        })()
      )}

      {changePhotoSlotId && (
        <PhotoGalleryModal
          isOpen={true}
          albumId={albumId!}

          onClose={() => setChangePhotoSlotId(null)}
          onPhotoSelect={async (photo) => {
            if (!layout) return;

            const photoId = Number(photo.id); // ✅ normalize once

            const updated: PageLayout = {
              ...layout,
              items: layout.items.map((item) =>
                item.slotId === changePhotoSlotId
                  ? {
                    ...item,
                    photoId,
                    imageUrl: photo.image_url,
                    zoom: 1,
                    offsetX: 0,
                    offsetY: 0,
                  }
                  : item
              ),
            };

            setLayout(updated);
            setChangePhotoSlotId(null);
          }}

        />
      )}

      {showCaptionModal && (
        <CaptionModal
          value={layout.caption}
          onClose={() => setShowCaptionModal(false)}
          onSave={(caption) => {
            if (!layout) return;

            if (!caption) {
              const { caption: _, ...rest } = layout;
              setLayout(rest as PageLayout);
            } else {
              setLayout({ ...layout, caption });
            }

            setShowCaptionModal(false);
          }}
        />
      )}

    </div>
  );
};

export default PageEditor;



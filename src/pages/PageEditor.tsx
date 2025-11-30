import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  ArrowLeft,
  Save,
  RotateCw,
  Crop,
  Plus,
  RotateCcw,
  Trash2,
  Move,
  ZoomIn,
  ZoomOut,
  Type,
  Undo,
  Redo,
  Maximize
} from "lucide-react";
// removed supabase import — switched to fetch/Django
import { useToast } from "@/hooks/use-toast";
// removed Tables type import (keep your own types if needed)
import { CropModal } from "@/components/CropModal";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { CollageTemplates, CollageTemplate } from "@/components/CollageTemplates";
import { Canvas as FabricCanvas, Image as FabricImage, Rect, FabricObject, Textbox, filters } from "fabric";
import { Slider } from "@/components/ui/slider";

const RAW_API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";
const API_BASE = RAW_API_BASE.endsWith("/") ? RAW_API_BASE : `${RAW_API_BASE}/`;

// Helper: read auth token from localStorage.user and return headers
const authHeader = (json = true) => {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return json ? { "Content-Type": "application/json" } : {};
    const parsed = JSON.parse(raw);
    const token = parsed?.token || parsed?.access_token || parsed?.authToken;
    if (token) {
      return json
        ? { "Content-Type": "application/json", Authorization: `Token ${token}` }
        : { Authorization: `Token ${token}` };
    }
  } catch (err) {
    // ignore
  }
  return json ? { "Content-Type": "application/json" } : {};
};

const dataURLtoFile = (dataUrl: string, filename: string) => {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
};


type Album = any;
type AlbumPhoto = any;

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

const captionColorOptions = [
  { value: "#000000", label: "Black" },
  { value: "#FFFFFF", label: "White" },
  { value: "#6B7280", label: "Gray" },
  { value: "#F59E0B", label: "Gold" },
  { value: "#1E3A8A", label: "Navy" },
  { value: "#DC2626", label: "Red" },
];

const PageEditor = () => {
  const { albumId, pageIndex } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isEditingCaptionRef = useRef(false);

  // Responsive canvas dimensions
  const [canvasWidth, setCanvasWidth] = useState(600);
  const [canvasHeight, setCanvasHeight] = useState(600);

  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [pagePhotos, setPagePhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<AlbumPhoto | null>(null);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [photoCaption, setPhotoCaption] = useState("");
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [currentCaptionText, setCurrentCaptionText] = useState<FabricObject | null>(null);
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<CollageTemplate | null>(null);
  const [collagePhotos, setCollagePhotos] = useState<File[]>([]);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [slotUploadInputRef, setSlotUploadInputRef] = useState<HTMLInputElement | null>(null);
  const [photoGalleryOpen, setPhotoGalleryOpen] = useState(false);
  const [collagePhotoGalleryOpen, setCollagePhotoGalleryOpen] = useState(false);
  const [pageColor, setPageColor] = useState("#ffffff");
  const [captionFont, setCaptionFont] = useState("roboto");
  const [captionColor, setCaptionColor] = useState("#000000");

  // Image filter state
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [blur, setBlur] = useState(0);

  // Undo/Redo state
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const pageIdx = parseInt(pageIndex || "0");

  // Update canvas dimensions based on viewport
  useEffect(() => {
    const updateCanvasDimensions = () => {
      const width = window.innerWidth;
      if (width >= 768) {
        // Desktop
        setCanvasWidth(600);
        setCanvasHeight(600);
      } else if (width >= 481) {
        // Tablet
        setCanvasWidth(450);
        setCanvasHeight(450);
      } else {
        // Mobile - calculate based on container width with padding
        const containerWidth = Math.min(width - 32, 600); // 32px total padding
        setCanvasWidth(containerWidth);
        setCanvasHeight(containerWidth);
      }
    };

    updateCanvasDimensions();
    window.addEventListener('resize', updateCanvasDimensions);
    return () => window.removeEventListener('resize', updateCanvasDimensions);
  }, []);

  const pageColorOptions = [
    { name: "White", value: "#ffffff" },
    { name: "Cream", value: "#fefef3" },
    { name: "Light Gray", value: "#f5f5f5" },
    { name: "Black", value: "#000000" },
    { name: "Brown", value: "#8b4513" },
    { name: "Navy", value: "#1e3a8a" }
  ];

  useEffect(() => {
    if (!albumId || isNaN(pageIdx)) {
      navigate('/');
      return;
    }

    loadPageData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId, pageIdx]);

  useEffect(() => {
    if (!canvasRef.current || pagePhotos.length === 0) return;

    // Skip canvas recreation during undo/redo to preserve history state
    if (isLoadingHistory) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: pageColor,
    });

    setFabricCanvas(canvas);

    // Set up canvas event handlers
    // Helper to extract caption text from potentially JSON-encoded caption
    const extractCaptionText = (caption: string | null | undefined): string => {
      if (!caption) return "";
      try {
        const parsed = JSON.parse(caption);
        return parsed.caption || "";
      } catch {
        return caption;
      }
    };

    canvas.on('selection:created', (e) => {
      const activeObject = e.selected?.[0] as FabricObject & { photoData?: AlbumPhoto };
      if (activeObject && (activeObject as any).photoData) {
        const photoData = (activeObject as any).photoData;
        setSelectedPhoto(photoData);
        // Only update caption if not actively editing
        if (!isEditingCaptionRef.current) {
          setPhotoCaption(extractCaptionText(photoData.caption));
        }
      }
    });

    canvas.on('selection:updated', (e) => {
      const activeObject = e.selected?.[0] as FabricObject & { photoData?: AlbumPhoto };
      if (activeObject && (activeObject as any).photoData) {
        const photoData = (activeObject as any).photoData;
        setSelectedPhoto(photoData);
        // Only update caption if not actively editing
        if (!isEditingCaptionRef.current) {
          setPhotoCaption(extractCaptionText(photoData.caption));
        }
      }
    });

    // Load photos into canvas and set initial caption state
    loadPhotosToCanvas(canvas);

    // Save initial canvas state to history after a short delay to ensure everything is loaded
    setTimeout(() => {
      saveCanvasState();
    }, 500);

    return () => {
      canvas.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagePhotos, pageColor, canvasWidth, canvasHeight]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Z or Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z for redo
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, historyStack]);

  // Track canvas changes and save to history
  useEffect(() => {
    if (!fabricCanvas) return;

    const saveStateAfterChange = () => {
      // Debounce to avoid saving too frequently
      const timeoutId = setTimeout(() => {
        saveCanvasState();
      }, 300);
      return () => clearTimeout(timeoutId);
    };

    // Save state after object modifications
    fabricCanvas.on('object:modified', saveStateAfterChange);
    fabricCanvas.on('object:added', saveStateAfterChange);
    fabricCanvas.on('object:removed', saveStateAfterChange);

    return () => {
      fabricCanvas.off('object:modified');
      fabricCanvas.off('object:added');
      fabricCanvas.off('object:removed');
    };
  }, [fabricCanvas, historyIndex]);

  // Save page color to album description when it changes (via PATCH)
  useEffect(() => {
    if (!album || !fabricCanvas) return;

    const savePageColor = async () => {
      try {
        const currentDescription = album.description ? JSON.parse(album.description) : {};
        const updatedDescription = {
          ...currentDescription,
          pageColor: pageColor
        };

        // PATCH album description using Django endpoint
        const res = await fetch(`${API_BASE}api/albums/${albumId}/update/`, {
          method: "PATCH",
          headers: authHeader(true),
          body: JSON.stringify({ description: JSON.stringify(updatedDescription) }),
        });

        if (!res.ok) {
          console.warn("Failed to save page color to album description", await res.text());
        } else {
          // update local album
          const updatedAlbum = await res.json().catch(() => null);
          if (updatedAlbum) setAlbum(updatedAlbum);
        }

        // Update canvas background color
        fabricCanvas.backgroundColor = pageColor;
        fabricCanvas.renderAll();
      } catch (error) {
        console.error('Error saving page color:', error);
      }
    };

    const timeoutId = setTimeout(savePageColor, 500); // Debounce
    return () => clearTimeout(timeoutId);
  }, [pageColor, album, fabricCanvas, albumId]);

  // After album creation - optional sync endpoint (kept)
  const syncAlbum = async (album) => {
    try {
      const res = await fetch(`${API_BASE}api/sync-album/`, {
        method: "POST",
        headers: authHeader(true),
        body: JSON.stringify({
          supabase_id: album.id,
          title: album.title,
          collection_type: album.category,
          photo_count: album.photos.length,
        }),
      });
      const data = await res.json();
      console.log("Album synced:", data);
    } catch (err) {
      console.error("Error syncing album:", err);
    }
  };

  const loadPageData = async () => {
    try {
      // Check authentication: require token in localStorage.user
      const rawUser = localStorage.getItem("user");
      if (!rawUser) {
        navigate('/auth');
        return;
      }

      // Load album via Django API
      const albumRes = await fetch(`${API_BASE}api/albums/${albumId}/`, {
        method: "GET",
        headers: authHeader(true),
      });
      if (!albumRes.ok) throw new Error("Failed to fetch album");
      const albumData = await albumRes.json();
      if (!albumData) {
        toast({
          title: "Album not found",
          description: "The album you're looking for doesn't exist.",
          variant: "destructive",
        });
        navigate('/');
        return;
      }

      setAlbum(albumData);

      // Load page color from album description
      if (albumData.description) {
        try {
          const albumConfig = JSON.parse(albumData.description);
          if (albumConfig.pageColor) {
            setPageColor(albumConfig.pageColor);
          }
        } catch (error) {
          // Invalid JSON, ignore
        }
      }

      // Load photos via Django API
      const photosRes = await fetch(`${API_BASE}api/albums/${albumId}/photos/`, {
        method: "GET",
        headers: authHeader(true),
      });
      if (!photosRes.ok) throw new Error("Failed to fetch photos");
      const photosData = await photosRes.json();
      const allPhotos = photosData || [];
      setPhotos(allPhotos);

      // Get photos for this specific page (1 photo per page initially)
      const totalPhotoPages = allPhotos.length;
      const isLastPage = pageIdx === totalPhotoPages; // Last page is after all photo pages

      if (isLastPage) {
        // Last page - no photos, just text/content area
        setPagePhotos([]);
      } else {
        const currentPagePhotos = allPhotos.filter((_, index) => index === pageIdx);
        setPagePhotos(currentPagePhotos);

        if (currentPagePhotos.length > 0) {
          setSelectedPhoto(currentPagePhotos[0]);
          setPhotoCaption(currentPagePhotos[0].caption || "");
        }
      }

    } catch (error) {
      console.error('Error loading page data:', error);
      toast({
        title: "Error loading page",
        description: "Please try again later.",
        variant: "destructive",
      });
      navigate(`/editor/${albumId}`);
    } finally {
      setLoading(false);
    }
  };

  const loadPhotosToCanvas = async (canvas: FabricCanvas) => {
    try {
      // Safely clear canvas
      if (!canvas) {
        console.warn('Canvas not initialized');
        return;
      }

      try {
        canvas.clear();
      } catch (clearError) {
        console.warn('Error clearing canvas:', clearError);
        return;
      }

      canvas.backgroundColor = pageColor;

      // Use responsive canvas dimensions
      const currentCanvasWidth = canvasWidth;
      const currentCanvasHeight = canvasHeight;

      // Base dimensions for coordinate storage (always 600x600)
      const BASE_WIDTH = 600;
      const BASE_HEIGHT = 600;

      // Scale factors for loading from base to current canvas size
      const scaleFromBase = currentCanvasWidth / BASE_WIDTH;

      // Check if this is the last page
      const totalPhotoPages = photos.length;
      const isLastPage = pageIdx === totalPhotoPages;

      if (isLastPage) {
        // Last page - ClickBook branding with cover color
        const backgroundRect = new Rect({
          left: 0,
          top: 0,
          width: currentCanvasWidth,
          height: currentCanvasHeight,
          fill: pageColor,
          selectable: false,
          evented: false,
        });
        canvas.add(backgroundRect);

        const brandingText = new Textbox("ClickBook", {
          left: currentCanvasWidth / 2,
          top: currentCanvasHeight / 2 - 50 * scaleFromBase,
          width: 400 * scaleFromBase,
          fontSize: 48 * scaleFromBase,
          fontFamily: 'cursive',
          fill: '#ffffff',
          textAlign: 'center',
          originX: 'center',
          originY: 'center',
          selectable: false,
          evented: false,
        });

        const taglineText = new Textbox("Creating memories that last forever", {
          left: currentCanvasWidth / 2,
          top: currentCanvasHeight / 2 + 30 * scaleFromBase,
          width: 500 * scaleFromBase,
          fontSize: 18 * scaleFromBase,
          fontFamily: 'Arial',
          fill: '#ffffff',
          opacity: 0.9,
          textAlign: 'center',
          originX: 'center',
          originY: 'center',
          selectable: false,
          evented: false,
        });

        canvas.add(brandingText);
        canvas.add(taglineText);
        return;
      }

      // Regular page with photo
      if (pagePhotos.length === 0) return;

      const photo = pagePhotos[0];

      try {
        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';

        await new Promise((resolve, reject) => {
          imgElement.onload = resolve;
          imgElement.onerror = reject;
          imgElement.src = photo.image_url;
        });

        // Parse saved transformation data from caption field
        let transformData = null;
        let actualCaption = '';
        let collageData = null;

        if (photo.caption) {
          try {
            const savedData = JSON.parse(photo.caption);

            // Check if this is a collage
            if (savedData.type === "collage" && savedData.version === "collage_v1") {
              collageData = savedData;
              actualCaption = savedData.caption || '';
            } else if (savedData.canvasData) {
              // Regular photo with transformation data
              transformData = savedData.canvasData;
              actualCaption = savedData.caption || '';
            } else {
              // Old format - just a string caption
              actualCaption = photo.caption;
            }
          } catch {
            // If parsing fails, treat as plain caption
            actualCaption = photo.caption;
          }
        }

        // Handle collage reconstruction
        if (collageData) {
          const template = collageData.template;
          setActiveTemplate(template);
          setPhotoCaption(actualCaption);

          // Load each image in the collage
          for (const imageData of collageData.images) {
            try {
              const imgElement = new Image();
              imgElement.crossOrigin = 'anonymous';

              await new Promise((resolve, reject) => {
                imgElement.onload = resolve;
                imgElement.onerror = reject;
                imgElement.src = imageData.imageUrl;
              });

              const td = imageData.transformData;
              const sb = imageData.slotBounds;

              const fabricImage = new FabricImage(imgElement, {
                left: td.left * scaleFromBase,
                top: td.top * scaleFromBase,
                scaleX: td.scaleX * scaleFromBase,
                scaleY: td.scaleY * scaleFromBase,
                angle: td.angle || 0,
                flipX: td.flipX || false,
                flipY: td.flipY || false,
                originX: td.originX || 'left',
                originY: td.originY || 'top',
                selectable: true,
                hasControls: true,
                hasBorders: true,
                lockMovementX: false,
                lockMovementY: false,
                lockRotation: false,
                lockScalingX: false,
                lockScalingY: false,
                lockScalingFlip: true,
                hoverCursor: 'move',
                moveCursor: 'move',
              });

              fabricImage.set({
                imageSmoothing: true,
              });

              if (sb) {
                const scaledBounds = {
                  left: sb.left * scaleFromBase,
                  top: sb.top * scaleFromBase,
                  width: sb.width * scaleFromBase,
                  height: sb.height * scaleFromBase,
                };

                fabricImage.set('slotBounds', scaledBounds);

                const clipPath = new Rect({
                  left: scaledBounds.left,
                  top: scaledBounds.top,
                  width: scaledBounds.width,
                  height: scaledBounds.height,
                  absolutePositioned: true,
                });
                fabricImage.clipPath = clipPath;
              }

              fabricImage.set('isCollageImage', true);
              fabricImage.set('slotIndex', imageData.slotIndex);
              fabricImage.set('photoData', {
                id: imageData.photoId,
                image_url: imageData.imageUrl
              });

              fabricImage.on('moving', function () {
                const obj = this as any;
                const bounds = obj.get('slotBounds');
                if (!bounds) return;

                const halfWidth = (obj.width * obj.scaleX) / 2;
                const halfHeight = (obj.height * obj.scaleY) / 2;

                const slotCenterX = bounds.left + bounds.width / 2;
                const slotCenterY = bounds.top + bounds.height / 2;
                const maxPanDistanceX = bounds.width / 2;
                const maxPanDistanceY = bounds.height / 2;

                const newLeft = Math.max(slotCenterX - maxPanDistanceX, Math.min(slotCenterX + maxPanDistanceX, obj.left));
                const newTop = Math.max(slotCenterY - maxPanDistanceY, Math.min(slotCenterY + maxPanDistanceY, obj.top));

                obj.set({ left: newLeft, top: newTop });
              });

              fabricImage.on('scaling', function () {
                const obj = this as any;
                const bounds = obj.get('slotBounds');
                if (!bounds) return;

                const imgElement = obj.getElement() as HTMLImageElement;

                const minScaleX = bounds.width / imgElement.width;
                const minScaleY = bounds.height / imgElement.height;
                const minScale = Math.max(minScaleX, minScaleY);

                if (obj.scaleX < minScale) obj.scaleX = minScale;
                if (obj.scaleY < minScale) obj.scaleY = minScale;

                const newScale = Math.max(obj.scaleX, obj.scaleY);
                obj.scaleX = newScale;
                obj.scaleY = newScale;
              });

              canvas.add(fabricImage);
            } catch (error) {
              console.error('Error loading collage image:', error);
            }
          }

          // Add placeholders for empty slots
          if (template && template.slots) {
            const filledSlots = new Set(collageData.images.map((img: any) => img.slotIndex));

            template.slots.forEach((slot: any, index: number) => {
              if (!filledSlots.has(index)) {
                const slotWidth = slot.width * scaleFromBase;
                const slotHeight = slot.height * scaleFromBase;
                const slotX = slot.x * scaleFromBase;
                const slotY = slot.y * scaleFromBase;

                const placeholder = new Rect({
                  left: slotX,
                  top: slotY,
                  width: slotWidth,
                  height: slotHeight,
                  fill: '#f8f9fa',
                  stroke: '#e9ecef',
                  strokeWidth: 2,
                  strokeDashArray: [5, 5],
                  selectable: false,
                  evented: true,
                  hasControls: false,
                  hasBorders: false,
                  hoverCursor: 'pointer',
                  moveCursor: 'pointer',
                });

                placeholder.set('slotIndex', index);
                placeholder.set('isPlaceholder', true);

                const plusText = new Textbox("+", {
                  left: slotX + slotWidth / 2,
                  top: slotY + slotHeight / 2,
                  fontSize: Math.min(slotWidth, slotHeight) * 0.2,
                  fontFamily: 'Arial',
                  fill: '#6c757d',
                  textAlign: 'center',
                  originX: 'center',
                  originY: 'center',
                  selectable: false,
                  evented: false,
                  isPlaceholderText: true,
                });

                canvas.add(placeholder);
                canvas.add(plusText);
              }
            });
          }

          // Setup mouse handlers for collage editing
          canvas.off('mouse:down');
          canvas.on('mouse:down', (e) => {
            const pointer = canvas.getPointer(e.e);
            const targets = canvas.getObjects().filter(obj => {
              const objAny = obj as any;
              return objAny.isPlaceholder && obj.containsPoint(pointer);
            });

            if (targets.length > 0) {
              const target = targets[0] as any;
              const slotIndex = target.slotIndex;
              setSelectedSlotIndex(slotIndex);
              setPhotoGalleryOpen(true);
              return;
            }

            const target = e.target as any;
            if (target && target.isPlaceholder) {
              const slotIndex = target.slotIndex;
              setSelectedSlotIndex(slotIndex);
              setPhotoGalleryOpen(true);
            }
          });

          canvas.renderAll();
          return;
        }

        let fabricImage;

        if (transformData) {
          let legacyScaleFactorX = 1;
          let legacyScaleFactorY = 1;

          if (transformData.version === "v4") {
            legacyScaleFactorX = 1;
            legacyScaleFactorY = 1;
          } else if (transformData.version === "v3") {
            legacyScaleFactorX = 1;
            legacyScaleFactorY = 1;
          } else if (transformData.version === "v2") {
            legacyScaleFactorX = 600 / 576;
            legacyScaleFactorY = 600 / 384;
          } else {
            legacyScaleFactorX = 600 / 384;
            legacyScaleFactorY = 600 / 384;
          }

          fabricImage = new FabricImage(imgElement, {
            left: transformData.left * legacyScaleFactorX * scaleFromBase,
            top: transformData.top * legacyScaleFactorY * scaleFromBase,
            scaleX: transformData.scaleX * scaleFromBase,
            scaleY: transformData.scaleY * scaleFromBase,
            angle: transformData.angle || 0,
            flipX: transformData.flipX || false,
            flipY: transformData.flipY || false,
            selectable: true,
            hasControls: true,
            hasBorders: true,
          });
        } else {
          const marginPercentage = 0.01; // 1% margin
          const margin = Math.max(5, currentCanvasWidth * marginPercentage); // minimum 5px
          const maxWidth = currentCanvasWidth - (margin * 2); // margin on both sides
          const maxHeight = currentCanvasHeight - (margin * 2); // margin on top/bottom

          const scaleX = maxWidth / imgElement.width;
          const scaleY = maxHeight / imgElement.height;
          const scale = Math.min(scaleX, scaleY);

          fabricImage = new FabricImage(imgElement, {
            left: (currentCanvasWidth - imgElement.width * scale) / 2,
            top: (currentCanvasHeight - imgElement.height * scale) / 2,
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            hasControls: true,
            hasBorders: true,
          });
        }

        // Store photo data with the fabric object, including actual caption
        fabricImage.set('photoData', { ...photo, caption: actualCaption });
        setPhotoCaption(actualCaption);

        canvas.add(fabricImage);
        canvas.setActiveObject(fabricImage);
      } catch (error) {
        console.error('Error loading image:', error);
      }

      // Don't add caption to canvas - we'll show it below

    } catch (error) {
      console.error('Error in loadPhotosToCanvas:', error);
    } finally {
      canvas.renderAll();
    }
  };

  const handleRotateRight = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
      activeObject.rotate((activeObject.angle || 0) + 90);
      fabricCanvas.renderAll();
      saveCanvasState();
    }
  };

  const handleRotateLeft = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
      activeObject.rotate((activeObject.angle || 0) - 90);
      fabricCanvas.renderAll();
      saveCanvasState();
    }
  };

  const handleDelete = async () => {
    if (!fabricCanvas || !selectedPhoto) return;

    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
      fabricCanvas.remove(activeObject);

      // Delete via Django endpoint
      try {
        const res = await fetch(`${API_BASE}api/photos/${selectedPhoto.id}/delete/`, {
          method: "DELETE",
          headers: authHeader(false),
        });

        if (!res.ok) {
          throw new Error(`Delete failed (${res.status})`);
        }

        toast({
          title: "Photo deleted",
          description: "The photo has been removed from your page.",
        });

        // Reload page data
        await loadPageData();
        saveCanvasState();
      } catch (error) {
        console.error('Error deleting photo:', error);
        toast({
          title: "Delete failed",
          description: "Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleReset = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
      activeObject.set({
        scaleX: 1,
        scaleY: 1,
        angle: 0,
      });
      fabricCanvas.renderAll();
      saveCanvasState();
    }
  };

  const handleFillCanvas = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as FabricImage;
    if (activeObject && activeObject.type === 'image') {
      const imgElement = activeObject.getElement() as HTMLImageElement;

      const scaleX = canvasWidth / imgElement.naturalWidth;
      const scaleY = canvasHeight / imgElement.naturalHeight;
      const fillScale = Math.max(scaleX, scaleY);

      activeObject.set({
        left: canvasWidth / 2,
        top: canvasHeight / 2,
        originX: 'center',
        originY: 'center',
        scaleX: fillScale,
        scaleY: fillScale,
        angle: 0,
      });

      fabricCanvas.renderAll();
      saveCanvasState();

      toast({
        title: "Canvas filled",
        description: "Image scaled to fill the entire canvas",
      });
    }
  };

  const handleZoomIn = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as any;

    if (activeObject && activeObject.isCollageImage) {
      const currentScale = activeObject.scaleX || 1;
      const newScale = currentScale * 1.1;

      const imgElement = activeObject.getElement() as HTMLImageElement;
      const bounds = activeObject.get('slotBounds');

      const minScaleX = bounds.width / imgElement.width;
      const minScaleY = bounds.height / imgElement.height;
      const minScale = Math.max(minScaleX, minScaleY);

      const finalScale = Math.max(newScale, minScale);

      activeObject.set({
        scaleX: finalScale,
        scaleY: finalScale,
      });

      fabricCanvas.renderAll();
      saveCanvasState();

      toast({
        title: "Zoomed in",
      });
    } else {
      toast({
        title: "Select a collage image",
        description: "Zoom controls work for collage images only",
        variant: "destructive",
      });
    }
  };

  const handleZoomOut = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as any;

    if (activeObject && activeObject.isCollageImage) {
      const currentScale = activeObject.scaleX || 1;
      const newScale = currentScale * 0.9;

      const imgElement = activeObject.getElement() as HTMLImageElement;
      const bounds = activeObject.get('slotBounds');

      const minScaleX = bounds.width / imgElement.width;
      const minScaleY = bounds.height / imgElement.height;
      const minScale = Math.max(minScaleX, minScaleY);

      const finalScale = Math.max(newScale, minScale);

      activeObject.set({
        scaleX: finalScale,
        scaleY: finalScale,
      });

      fabricCanvas.renderAll();
      saveCanvasState();

      toast({
        title: "Zoomed out",
      });
    } else {
      toast({
        title: "Select a collage image",
        description: "Zoom controls work for collage images only",
        variant: "destructive",
      });
    }
  };

  const handlePanMode = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as any;

    if (activeObject && activeObject.isCollageImage) {
      toast({
        title: "Pan mode active",
        description: "Click and drag the image to reposition it within the slot",
      });
    } else {
      toast({
        title: "Select a collage image",
        description: "Pan controls work for collage images only",
        variant: "destructive",
      });
    }
  };

  const handleFitToSlot = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as any;

    if (activeObject && activeObject.isCollageImage) {
      const imgElement = activeObject.getElement() as HTMLImageElement;
      const bounds = activeObject.get('slotBounds');

      const scaleX = bounds.width / imgElement.width;
      const scaleY = bounds.height / imgElement.height;
      const fitScale = Math.max(scaleX, scaleY);

      activeObject.set({
        left: bounds.left + bounds.width / 2,
        top: bounds.top + bounds.height / 2,
        scaleX: fitScale,
        scaleY: fitScale,
      });

      fabricCanvas.renderAll();
      saveCanvasState();

      toast({
        title: "Fit to slot",
        description: "Image reset to fill the entire slot",
      });
    }
  };

  const applyFilters = (brightnessVal: number, contrastVal: number, saturationVal: number, blurVal: number) => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject() as FabricImage;

    if (activeObject && activeObject.type === 'image') {
      const imageFilters = [];

      if (brightnessVal !== 0) {
        imageFilters.push(new filters.Brightness({ brightness: brightnessVal }));
      }
      if (contrastVal !== 0) {
        imageFilters.push(new filters.Contrast({ contrast: contrastVal }));
      }
      if (saturationVal !== 0) {
        imageFilters.push(new filters.Saturation({ saturation: saturationVal }));
      }
      if (blurVal > 0) {
        imageFilters.push(new filters.Blur({ blur: blurVal }));
      }

      activeObject.filters = imageFilters;
      activeObject.applyFilters();
      fabricCanvas.renderAll();
    }
  };

  const handleResetFilters = () => {
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
    setBlur(0);
    applyFilters(0, 0, 0, 0);
    saveCanvasState();

    toast({
      title: "Filters reset",
      description: "All image filters have been removed",
    });
  };

  const applyFilterPreset = (preset: 'vintage' | 'blackAndWhite' | 'sepia' | 'cool') => {
    let brightnessVal = 0;
    let contrastVal = 0;
    let saturationVal = 0;
    let blurVal = 0;
    let presetName = '';

    switch (preset) {
      case 'vintage':
        brightnessVal = 0.05;
        contrastVal = -0.15;
        saturationVal = -0.3;
        blurVal = 0.02;
        presetName = 'Vintage';
        break;
      case 'blackAndWhite':
        brightnessVal = 0.1;
        contrastVal = 0.3;
        saturationVal = -1;
        blurVal = 0;
        presetName = 'Black & White';
        break;
      case 'sepia':
        brightnessVal = 0.1;
        contrastVal = 0.1;
        saturationVal = -0.5;
        blurVal = 0;
        presetName = 'Sepia';
        break;
      case 'cool':
        brightnessVal = -0.05;
        contrastVal = 0.2;
        saturationVal = 0.3;
        blurVal = 0;
        presetName = 'Cool';
        break;
    }

    setBrightness(brightnessVal);
    setContrast(contrastVal);
    setSaturation(saturationVal);
    setBlur(blurVal);
    applyFilters(brightnessVal, contrastVal, saturationVal, blurVal);
    saveCanvasState();

    toast({
      title: `${presetName} filter applied`,
      description: "You can further adjust with the sliders below",
    });
  };

  // Save current canvas state to history
  const saveCanvasState = () => {
    if (!fabricCanvas || isLoadingHistory) return;

    try {
      const canvasState = JSON.stringify(fabricCanvas.toJSON());
      const newHistory = historyStack.slice(0, historyIndex + 1);
      newHistory.push(canvasState);
      const limitedHistory = newHistory.slice(-50);
      setHistoryStack(limitedHistory);
      setHistoryIndex(limitedHistory.length - 1);
    } catch (error) {
      console.error('Error saving canvas state:', error);
    }
  };

  // Undo last action
  const handleUndo = () => {
    if (!fabricCanvas || historyIndex <= 0) return;

    setIsLoadingHistory(true);
    const previousState = historyStack[historyIndex - 1];

    try {
      fabricCanvas.loadFromJSON(previousState, () => {
        requestAnimationFrame(() => {
          fabricCanvas.renderAll();
          setHistoryIndex(historyIndex - 1);
          setTimeout(() => {
            setIsLoadingHistory(false);
            fabricCanvas.requestRenderAll();
          }, 50);
        });

        toast({
          title: "Last action undone",
        });
      });
    } catch (error) {
      console.error('Error loading previous state:', error);
      setIsLoadingHistory(false);
      toast({
        title: "Undo failed",
        description: "Could not undo last action.",
        variant: "destructive",
      });
    }
  };

  // Redo last undone action
  const handleRedo = () => {
    if (!fabricCanvas || historyIndex >= historyStack.length - 1) return;

    setIsLoadingHistory(true);
    const nextState = historyStack[historyIndex + 1];

    try {
      fabricCanvas.loadFromJSON(nextState, () => {
        requestAnimationFrame(() => {
          fabricCanvas.renderAll();
          setHistoryIndex(historyIndex + 1);
          setTimeout(() => {
            setIsLoadingHistory(false);
            fabricCanvas.requestRenderAll();
          }, 50);
        });

        toast({
          title: "Action redone",
        });
      });
    } catch (error) {
      console.error('Error loading next state:', error);
      setIsLoadingHistory(false);
      toast({
        title: "Redo failed",
        description: "Could not redo action.",
        variant: "destructive",
      });
    }
  };

  const updateCaption = async () => {
    if (!selectedPhoto || !captionsEnabled) return;

    try {
      let updatedCaptionData: string;

      if (selectedPhoto.caption) {
        try {
          const existingData = JSON.parse(selectedPhoto.caption);
          if (existingData.canvasData || existingData.transformations || existingData.type === "collage") {
            updatedCaptionData = JSON.stringify({
              ...existingData,
              caption: photoCaption
            });
          } else {
            updatedCaptionData = photoCaption;
          }
        } catch {
          updatedCaptionData = photoCaption;
        }
      } else {
        updatedCaptionData = photoCaption;
      }

      // PATCH photo caption
      const res = await fetch(`${API_BASE}api/photos/${selectedPhoto.id}/update/`, {
        method: "PATCH",
        headers: authHeader(true),
        body: JSON.stringify({ caption: updatedCaptionData }),
      });

      if (!res.ok) throw new Error(`Caption update failed (${res.status})`);

      const updatedPhoto = await res.json().catch(() => null);
      setSelectedPhoto(prev => prev ? { ...prev, caption: updatedCaptionData } : null);

    } catch (error) {
      console.error('Error updating caption:', error);
      toast({
        title: "Caption update failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCrop = () => {
    if (!fabricCanvas || !selectedPhoto) {
      toast({
        title: "No photo selected",
        description: "Please select a photo to crop.",
        variant: "destructive",
      });
      return;
    }

    const activeObject = fabricCanvas.getActiveObject() as any;
    setCurrentImageUrl(selectedPhoto.image_url);
    setCropModalOpen(true);
  };

  const handleSavePage = async () => {
  if (!fabricCanvas || !selectedPhoto) return;

  try {
    setSaving(true);

    // ------------------------------------------------------------
    // 1) COLLECT FABRIC TRANSFORM DATA
    // ------------------------------------------------------------
    let savedData = null;
    const objects = fabricCanvas.getObjects();

    if (objects.length === 1 && objects[0].type === "image") {
      // SINGLE IMAGE EDIT MODE
      const imgObj = objects[0] as FabricImage;
      savedData = {
        x: imgObj.left,
        y: imgObj.top,
        scaleX: imgObj.scaleX,
        scaleY: imgObj.scaleY,
        angle: imgObj.angle,
        filters: imgObj.filters?.map((f) => f?.toObject?.() || null),
        isCollage: false,
      };
    } else {
      // COLLAGE MODE
      savedData = {
        isCollage: true,
        collage: objects.map((obj: any) => ({
          x: obj.left,
          y: obj.top,
          scaleX: obj.scaleX,
          scaleY: obj.scaleY,
          angle: obj.angle,
          src: obj._originalElement?.src || obj.src,
        })),
      };
    }

    // ------------------------------------------------------------
    // 2) GENERATE FINAL CANVAS SNAPSHOT (PNG)
    // ------------------------------------------------------------
    const snapshotUrlBase64 = fabricCanvas.toDataURL({
  format: "png",
  quality: 1.0,
  multiplier: 1, // Required by Fabric typings
});



    // Convert Base64 -> File
    const res = await fetch(snapshotUrlBase64);
    const blob = await res.blob();
    const file = new File([blob], "edited_photo.png", { type: "image/png" });

    // ------------------------------------------------------------
    // 3) UPLOAD SNAPSHOT TO BACKEND USING upload-photo ENDPOINT
    // ------------------------------------------------------------
    const fd = new FormData();
    fd.append("album_id", String(albumId));
    fd.append("image", file);

    const uploadResponse = await fetch(`${API_BASE}api/upload-photo/`, {
      method: "POST",
      headers: authHeader(false), // ⛔ important: NO Content-Type
      body: fd,
    });

    if (!uploadResponse.ok) {
      throw new Error(
        `Snapshot upload failed: ${uploadResponse.status} ${uploadResponse.statusText}`
      );
    }

    const uploaded = await uploadResponse.json();
    const snapshotUrl =
      uploaded.image_url ||
      uploaded.url ||
      uploaded.imageUrl ||
      uploaded.image;

    if (!snapshotUrl) {
      throw new Error("Snapshot URL missing from backend response");
    }

    // ------------------------------------------------------------
    // 4) SAVE TRANSFORM DATA + SNAPSHOT URL TO THE SELECTED PHOTO
    // ------------------------------------------------------------
    const patchRes = await fetch(`${API_BASE}api/photos/${selectedPhoto.id}/update/`, {

        method: "PATCH",
        headers: authHeader(true),
        body: JSON.stringify({
          image_url: snapshotUrl,
          caption: JSON.stringify(savedData),
        }),
      }
    );

    if (!patchRes.ok) {
      throw new Error(
        `Save failed: ${patchRes.status} ${patchRes.statusText}`
      );
    }

    toast({
      title: "Saved!",
      description: "Your edits have been saved successfully.",
    });

    // Reload photo list in the editor
    await loadPageData();
  } catch (err) {
    console.error("Save error:", err);
    toast({
      title: "Save Failed",
      description: "Could not save your edits.",
      variant: "destructive",
    });
  } finally {
    setSaving(false);
  }
};


  const handleCropComplete = async (croppedImageUrl: string) => {
    if (!fabricCanvas || !selectedPhoto) return;

    try {
      const activeObject = fabricCanvas.getActiveObject();
      if (activeObject && activeObject.type === 'image') {
        // Fetch blob from data URL
        const response = await fetch(croppedImageUrl);
        const blob = await response.blob();

        // Prepare upload form data — include photo_id to replace the original on server if supported
        const fd = new FormData();
        fd.append("album_id", String(albumId));
        fd.append("file", blob, `cropped-${selectedPhoto.id}-${Date.now()}.jpg`);
        // include photo_id to instruct backend to replace the existing photo (backend should support this)
        fd.append("photo_id", String(selectedPhoto.id));

        const uploadRes = await fetch(`${API_BASE}api/upload-photo/`, {
          method: "POST",
          headers: authHeader(false),
          body: fd,
        });

        if (!uploadRes.ok) {
          const txt = await uploadRes.text().catch(() => "");
          throw new Error(`Crop upload failed (${uploadRes.status}) ${txt}`);
        }

        // Expect the backend to return the updated photo object (or at least image_url)
        const uploaded = await uploadRes.json();
        const publicUrl = uploaded.image_url || uploaded.url || uploaded.imageUrl;
        const updatedPhoto = uploaded.photo || uploaded;

        // Update the canvas with new image
        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';

        imgElement.onload = () => {
          const newFabricImage = new FabricImage(imgElement, {
            left: activeObject.left,
            top: activeObject.top,
            scaleX: activeObject.scaleX,
            scaleY: activeObject.scaleY,
            angle: activeObject.angle,
            selectable: true,
            hasControls: true,
            hasBorders: true,
          });

          newFabricImage.set('photoData', { ...(selectedPhoto || {}), image_url: publicUrl, id: updatedPhoto?.id ?? selectedPhoto.id });

          const activeObjectAny = activeObject as any;
          if (activeObjectAny.isCollageImage) {
            newFabricImage.set('isCollageImage', true);
            newFabricImage.set('slotIndex', activeObjectAny.slotIndex);
            if (activeObjectAny.clipPath) {
              newFabricImage.clipPath = activeObjectAny.clipPath;
            }
            if (activeObjectAny.slotBounds) {
              newFabricImage.set('slotBounds', activeObjectAny.slotBounds);
              newFabricImage.set({
                lockMovementX: true,
                lockMovementY: true,
                lockRotation: false,
                lockScalingX: true,
                lockScalingY: true,
              });
              newFabricImage.containsPoint = function (point) {
                const bounds = this.slotBounds;
                if (!bounds) return false;
                return point.x >= bounds.left &&
                  point.x <= bounds.left + bounds.width &&
                  point.y >= bounds.top &&
                  point.y <= bounds.top + bounds.height;
              };
            }
          }

          fabricCanvas.remove(activeObject);
          fabricCanvas.add(newFabricImage);
          fabricCanvas.setActiveObject(newFabricImage);
          fabricCanvas.renderAll();

          setSelectedPhoto(prev => prev ? { ...prev, image_url: publicUrl, id: updatedPhoto?.id ?? prev.id } : null);
          saveCanvasState();
        };

        imgElement.src = publicUrl;
        URL.revokeObjectURL(croppedImageUrl);
      }

      toast({
        title: "Photo cropped successfully!",
        description: "Your cropped image has been saved.",
      });
    } catch (error) {
      console.error('Error applying crop:', error);
      toast({
        title: "Crop failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleTemplateSelect = (template: CollageTemplate) => {
    if (!fabricCanvas) return;

    setActiveTemplate(template);

    if (template.id === "custom") {
      return;
    }

    const objects = fabricCanvas.getObjects();
    objects.forEach(obj => {
      if (obj.type !== 'rect' || (obj as any).fill !== '#1E40AF') {
        fabricCanvas.remove(obj);
      }
    });

    template.slots.forEach((slot, index) => {
      const scaleFromBase = canvasWidth / 600;
      const slotWidth = slot.width * scaleFromBase;
      const slotHeight = slot.height * scaleFromBase;
      const slotX = slot.x * scaleFromBase;
      const slotY = slot.y * scaleFromBase;

      const placeholder = new Rect({
        left: slotX,
        top: slotY,
        width: slotWidth,
        height: slotHeight,
        fill: '#f8f9fa',
        stroke: '#e9ecef',
        strokeWidth: 2,
        strokeDashArray: [5, 5],
        selectable: false,
        evented: true,
        hasControls: false,
        hasBorders: false,
        hoverCursor: 'pointer',
        moveCursor: 'pointer',
      });

      placeholder.set('slotIndex', index);
      placeholder.set('isPlaceholder', true);

      const plusText = new Textbox("+", {
        left: slotX + slotWidth / 2,
        top: slotY + slotHeight / 2,
        fontSize: Math.min(slotWidth, slotHeight) * 0.15,
        fontFamily: 'Arial',
        fill: '#6c757d',
        textAlign: 'center',
        originX: 'center',
        originY: 'center',
        selectable: false,
        evented: false,
        isPlaceholderText: true,
      });

      fabricCanvas.add(placeholder);
      fabricCanvas.add(plusText);

      fabricCanvas.bringObjectToFront(placeholder);
      fabricCanvas.bringObjectToFront(plusText);
    });

    fabricCanvas.off('mouse:down');
    fabricCanvas.on('mouse:down', (e) => {
      const pointer = fabricCanvas.getPointer(e.e);
      const targets = fabricCanvas.getObjects().filter(obj => {
        const objAny = obj as any;
        return objAny.isPlaceholder && obj.containsPoint(pointer);
      });

      if (targets.length > 0) {
        const target = targets[0] as any;
        const slotIndex = target.slotIndex;
        handleSlotClick(slotIndex);
        return;
      }

      const target = e.target as any;
      if (target && target.isPlaceholder) {
        const slotIndex = target.slotIndex;
        handleSlotClick(slotIndex);
      }
    });

    fabricCanvas.renderAll();
    setTimeout(() => saveCanvasState(), 500);
  };

  const handleSlotClick = (slotIndex: number) => {
    setSelectedSlotIndex(slotIndex);
    setPhotoGalleryOpen(true);
  };

  const handlePhotoSelection = async (photo: AlbumPhoto) => {
    if (!fabricCanvas) return;

    if (selectedSlotIndex !== null && activeTemplate) {
      const slot = activeTemplate.slots[selectedSlotIndex];

      try {
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          const objAny = obj as any;
          if (objAny.slotIndex === selectedSlotIndex &&
            (objAny.isPlaceholder || objAny.isCollageImage || objAny.isPlaceholderText)) {
            fabricCanvas.remove(obj);
          }
        });

        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';

        imgElement.onload = () => {
          const scaleFromBase = canvasWidth / 600;
          const slotWidth = slot.width * scaleFromBase;
          const slotHeight = slot.height * scaleFromBase;
          const slotX = slot.x * scaleFromBase;
          const slotY = slot.y * scaleFromBase;

          const scaleX = slotWidth / imgElement.width;
          const scaleY = slotHeight / imgElement.height;
          const scale = Math.max(scaleX, scaleY) * 1.2;

          const fabricImage = new FabricImage(imgElement, {
            left: slotX + slotWidth / 2,
            top: slotY + slotHeight / 2,
            originX: 'center',
            originY: 'center',
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            hasControls: true,
            hasBorders: true,
            lockMovementX: false,
            lockMovementY: false,
            lockRotation: false,
            lockScalingX: false,
            lockScalingY: false,
            lockScalingFlip: true,
            hoverCursor: 'move',
            moveCursor: 'move',
          });

          fabricImage.set({
            imageSmoothing: true,
          });

          fabricImage.set('photoData', photo);
          fabricImage.set('slotBounds', {
            left: slotX,
            top: slotY,
            width: slotWidth,
            height: slotHeight
          });
          fabricImage.set('isCollageImage', true);
          fabricImage.set('slotIndex', selectedSlotIndex);

          const clipPath = new Rect({
            left: slotX,
            top: slotY,
            width: slotWidth,
            height: slotHeight,
            absolutePositioned: true,
          });
          fabricImage.clipPath = clipPath;

          fabricImage.on('moving', function () {
            const obj = this as any;
            const bounds = obj.get('slotBounds');
            if (!bounds) return;

            const halfWidth = (obj.width * obj.scaleX) / 2;
            const halfHeight = (obj.height * obj.scaleY) / 2;

            const slotCenterX = bounds.left + bounds.width / 2;
            const slotCenterY = bounds.top + bounds.height / 2;
            const maxPanDistanceX = bounds.width / 2;
            const maxPanDistanceY = bounds.height / 2;

            const newLeft = Math.max(slotCenterX - maxPanDistanceX, Math.min(slotCenterX + maxPanDistanceX, obj.left));
            const newTop = Math.max(slotCenterY - maxPanDistanceY, Math.min(slotCenterY + maxPanDistanceY, obj.top));

            obj.set({ left: newLeft, top: newTop });
          });

          fabricImage.on('scaling', function () {
            const obj = this as any;
            const bounds = obj.get('slotBounds');
            if (!bounds) return;

            const imgElement = obj.getElement() as HTMLImageElement;

            const minScaleX = bounds.width / imgElement.width;
            const minScaleY = bounds.height / imgElement.height;
            const minScale = Math.max(minScaleX, minScaleY);

            if (obj.scaleX < minScale) obj.scaleX = minScale;
            if (obj.scaleY < minScale) obj.scaleY = minScale;

            const newScale = Math.max(obj.scaleX, obj.scaleY);
            obj.scaleX = newScale;
            obj.scaleY = newScale;
          });

          fabricImage.containsPoint = function (point) {
            const bounds = this.slotBounds;
            if (!bounds) return false;

            return point.x >= bounds.left &&
              point.x <= bounds.left + bounds.width &&
              point.y >= bounds.top &&
              point.y <= bounds.top + bounds.height;
          };

          fabricCanvas.add(fabricImage);

          fabricCanvas.on('selection:created', (e) => {
            const activeObject = e.selected?.[0] as any;
            if (activeObject && activeObject.isCollageImage) {
              setSelectedPhoto(activeObject.photoData);
              setSelectedSlotIndex(activeObject.slotIndex);
            }
          });

          fabricCanvas.on('selection:updated', (e) => {
            const activeObject = e.selected?.[0] as any;
            if (activeObject && activeObject.isCollageImage) {
              setSelectedPhoto(activeObject.photoData);
              setSelectedSlotIndex(activeObject.slotIndex);
            }
          });
          fabricCanvas.renderAll();

          toast({
            title: "Photo updated",
            description: `Image updated in slot ${selectedSlotIndex + 1}`,
          });

          saveCanvasState();
        };

        imgElement.onerror = () => {
          toast({
            title: "Image load failed",
            description: "Failed to load the selected image",
            variant: "destructive",
          });
        };

        imgElement.src = photo.image_url;

      } catch (error) {
        console.error('Error adding photo to slot:', error);
        toast({
          title: "Failed to add photo",
          description: `Failed to add image to slot ${selectedSlotIndex + 1}`,
          variant: "destructive",
        });
      }
    } else {
      // Regular replacement path (non-collage)
      if (activeTemplate) {
        toast({
          title: "Select a slot first",
          description: "Please click on a collage slot to add a photo, or select a template first.",
          variant: "destructive",
        });
        return;
      }

      try {
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          if (obj.type === 'image' && !(obj as any).isCollageImage && !(obj as any).isPlaceholder) {
            fabricCanvas.remove(obj);
          }
        });

        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';

        imgElement.onload = () => {
          const canvasWidthLocal = 384;
          const canvasHeightLocal = 384;

          const maxWidth = canvasWidthLocal - 40;
          const maxHeight = canvasHeightLocal - (captionsEnabled ? 80 : 40);

          const scaleX = maxWidth / imgElement.width;
          const scaleY = maxHeight / imgElement.height;
          const scale = Math.min(scaleX, scaleY);

          const fabricImage = new FabricImage(imgElement, {
            left: (canvasWidthLocal - imgElement.width * scale) / 2,
            top: (canvasHeightLocal - imgElement.height * scale - (captionsEnabled ? 100 : 0)) / 2,
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            hasControls: true,
            hasBorders: true,
          });

          fabricImage.set('photoData', photo);

          fabricCanvas.add(fabricImage);
          fabricCanvas.setActiveObject(fabricImage);

          setSelectedPhoto(photo);
          setPhotoCaption(photo.caption || "");

          toast({
            title: "Photo changed",
            description: "Page photo has been updated",
          });

          saveCanvasState();
        };

        imgElement.onerror = () => {
          toast({
            title: "Image load failed",
            description: "Failed to load the selected image",
            variant: "destructive",
          });
        };

        imgElement.src = photo.image_url;

      } catch (error) {
        console.error('Error replacing page photo:', error);
        toast({
          title: "Failed to change photo",
          description: "Please try again",
          variant: "destructive",
        });
      }
    }
  };

  const handleSlotPhotoUpload = async (file: File, slotIndex: number) => {
    if (!fabricCanvas || !activeTemplate) return;

    const slot = activeTemplate.slots[slotIndex];

    try {
      // Upload via Django upload endpoint (FormData)
      const fd = new FormData();
      fd.append("album_id", String(albumId));
      fd.append("file", file);

      const uploadRes = await fetch(`${API_BASE}api/upload-photo/`, {
        method: "POST",
        headers: authHeader(false),
        body: fd,
      });

      if (!uploadRes.ok) {
        const txt = await uploadRes.text().catch(() => "");
        throw new Error(`Upload failed (${uploadRes.status}) ${txt}`);
      }

      const uploadedPhoto = await uploadRes.json();

      // The upload endpoint should create the DB entry and return photo object with image_url
      const publicUrl = uploadedPhoto.image_url || uploadedPhoto.url || uploadedPhoto.imageUrl;
      const photoData = uploadedPhoto.photo || uploadedPhoto;

      // Remove placeholder objects for this slot
      const objects = fabricCanvas.getObjects();
      objects.forEach(obj => {
        const objAny = obj as any;
        if (objAny.slotIndex === slotIndex && objAny.isPlaceholder) {
          fabricCanvas.remove(obj);
        }
        if (objAny.isPlaceholderText) {
          // crude attempt to remove plus text near slot - safe to ignore if mismatch
          fabricCanvas.remove(objAny);
        }
      });

      // Add image to canvas
      const imgElement = new Image();
      imgElement.crossOrigin = 'anonymous';

      imgElement.onload = () => {
        const scaleFromBase = canvasWidth / 600;
        const slotWidth = slot.width * scaleFromBase;
        const slotHeight = slot.height * scaleFromBase;
        const slotX = slot.x * scaleFromBase;
        const slotY = slot.y * scaleFromBase;

        const scaleX = slotWidth / imgElement.width;
        const scaleY = slotHeight / imgElement.height;
        const scale = Math.max(scaleX, scaleY);

        const fabricImage = new FabricImage(imgElement, {
          left: slotX + slotWidth / 2,
          top: slotY + slotHeight / 2,
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockMovementX: false,
          lockMovementY: false,
          lockRotation: false,
          lockScalingX: false,
          lockScalingY: false,
          lockScalingFlip: true,
          hoverCursor: 'move',
          moveCursor: 'move',
        });

        fabricImage.set('photoData', photoData);
        fabricImage.set('slotBounds', {
          left: slotX,
          top: slotY,
          width: slotWidth,
          height: slotHeight
        });
        fabricImage.set('isCollageImage', true);
        fabricImage.set('slotIndex', slotIndex);

        fabricImage.set({
          imageSmoothing: true,
        });

        fabricImage.on('moving', function () {
          const obj = this as any;
          const bounds = obj.get('slotBounds');
          if (!bounds) return;

          const halfWidth = (obj.width * obj.scaleX) / 2;
          const halfHeight = (obj.height * obj.scaleY) / 2;

          const slotCenterX = bounds.left + bounds.width / 2;
          const slotCenterY = bounds.top + bounds.height / 2;
          const maxPanDistanceX = bounds.width / 2;
          const maxPanDistanceY = bounds.height / 2;

          const newLeft = Math.max(slotCenterX - maxPanDistanceX, Math.min(slotCenterX + maxPanDistanceX, obj.left));
          const newTop = Math.max(slotCenterY - maxPanDistanceY, Math.min(slotCenterY + maxPanDistanceY, obj.top));

          obj.set({ left: newLeft, top: newTop });
        });

        fabricImage.on('scaling', function () {
          const obj = this as any;
          const bounds = obj.get('slotBounds');
          if (!bounds) return;

          const imgElement = obj.getElement() as HTMLImageElement;

          const minScaleX = bounds.width / imgElement.width;
          const minScaleY = bounds.height / imgElement.height;
          const minScale = Math.max(minScaleX, minScaleY);

          if (obj.scaleX < minScale) obj.scaleX = minScale;
          if (obj.scaleY < minScale) obj.scaleY = minScale;

          const newScale = Math.max(obj.scaleX, obj.scaleY);
          obj.scaleX = newScale;
          obj.scaleY = newScale;
        });

        fabricCanvas.add(fabricImage);

        const clipPath = new Rect({
          left: slotX,
          top: slotY,
          width: slotWidth,
          height: slotHeight,
          absolutePositioned: true,
        });
        fabricImage.clipPath = clipPath;

        fabricCanvas.on('selection:created', (e) => {
          const activeObject = e.selected?.[0] as any;
          if (activeObject && activeObject.isCollageImage) {
            setSelectedPhoto(activeObject.photoData);
          }
        });

        fabricCanvas.on('selection:updated', (e) => {
          const activeObject = e.selected?.[0] as any;
          if (activeObject && activeObject.isCollageImage) {
            setSelectedPhoto(activeObject.photoData);
          }
        });
        fabricCanvas.renderAll();

        toast({
          title: "Photo added",
          description: `Image uploaded to slot ${slotIndex + 1}`,
        });

        saveCanvasState();
      };

      imgElement.onerror = () => {
        toast({
          title: "Image load failed",
          description: "Failed to load the uploaded image",
          variant: "destructive",
        });
      };

      imgElement.src = publicUrl;
    } catch (error) {
      console.error('Error uploading slot photo:', error);
      toast({
        title: "Upload failed",
        description: `Failed to upload image to slot ${slotIndex + 1}`,
        variant: "destructive",
      });
    }
  };

  const handleCollagePhotoUpload = async (files: FileList) => {
    if (!fabricCanvas || !activeTemplate) return;
    // Batch upload logic (optional) — left empty as per original
  };

  const handleCollagePhotoSelect = (photo: AlbumPhoto) => {
    if (!fabricCanvas || !activeTemplate) return;

    const existingImages = fabricCanvas.getObjects('image').filter((img: any) => img.isCollageImage);
    const usedSlots = existingImages.map((img: any) => img.slotIndex).filter(index => index !== undefined);

    let availableSlotIndex = -1;
    for (let i = 0; i < activeTemplate.slots.length; i++) {
      if (!usedSlots.includes(i)) {
        availableSlotIndex = i;
        break;
      }
    }

    if (availableSlotIndex !== -1) {
      setSelectedSlotIndex(availableSlotIndex);
      handlePhotoSelection(photo);
    } else {
      toast({
        title: "All slots filled",
        description: "All collage slots are already filled. Remove a photo first to add a new one.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading page editor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      {/* Header */}
      <div className="border-b bg-background/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <Button variant="ghost" size="sm" onClick={() => navigate(`/editor/${albumId}`)}>
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back to Album</span>
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">
                  {pageIdx === photos.length ? "ClickBook Branding Page" : `Page ${pageIdx + 1}`}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {pageIdx === photos.length
                    ? "Final page with ClickBook branding"
                    : `${pagePhotos.length} photo${pagePhotos.length === 1 ? '' : 's'} on this page`
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Undo/Redo Controls */}
              <div className="flex items-center gap-1 border-r pr-2 mr-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleUndo}
                  disabled={historyIndex <= 0 || isLoadingHistory}
                  title="Undo (Ctrl+Z)"
                >
                  <Undo className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRedo}
                  disabled={historyIndex >= historyStack.length - 1 || isLoadingHistory}
                  title="Redo (Ctrl+Y)"
                >
                  <Redo className="h-4 w-4" />
                </Button>
              </div>

              <Button
                size="sm"
                disabled={saving}
                onClick={handleSavePage}
                className="flex-1 sm:flex-none"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? "Saving..." : "Save Page"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-6">
        {/* Canvas Area */}
        <div className="mb-6 lg:mb-0">
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex flex-col items-center gap-4">
                <div className="border border-gray-200 shadow-lg overflow-hidden w-full aspect-square" style={{ maxWidth: `${canvasWidth}px` }}>
                  <canvas
                    ref={canvasRef}
                    className="w-full h-full"
                  />
                </div>

                {captionsEnabled && (
                  <div className="w-full" style={{ maxWidth: `${canvasWidth}px` }}>
                    <Textarea
                      value={photoCaption}
                      onChange={(e) => {
                        setPhotoCaption(e.target.value);
                      }}
                      onFocus={() => {
                        isEditingCaptionRef.current = true;
                      }}
                      onBlur={() => {
                        isEditingCaptionRef.current = false;
                        updateCaption();
                      }}
                      placeholder={selectedPhoto ? "Add a caption for this photo..." : "Select a photo to add a caption"}
                      disabled={!selectedPhoto}
                      className="w-full min-h-[60px] text-sm text-center resize-none"
                      style={{
                        fontFamily: fontOptions.find(f => f.value === captionFont)?.family || 'Arial',
                        color: captionColor
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="mt-4 text-center text-sm text-muted-foreground">
                Click on a photo to select and edit it. Use the tools below to modify your photos.
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Tools Panel */}
          <div>
            <Card>
              <CardContent className="p-3 sm:p-4">
                {pageIdx !== photos.length && (
                  <div className="space-y-4 mb-6">
                    <h3 className="font-semibold">Caption Settings</h3>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="captions-toggle" className="text-sm font-medium">
                        Enable Captions
                      </Label>
                      <Switch
                        id="captions-toggle"
                        checked={captionsEnabled}
                        onCheckedChange={(checked) => {
                          setCaptionsEnabled(checked);
                          if (!checked) {
                            setPhotoCaption("");
                            if (selectedPhoto) {
                              updateCaption();
                            }
                          }
                        }}
                      />
                    </div>

                    {captionsEnabled && selectedPhoto && (
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs mb-2 block">Caption Font</Label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-32 overflow-y-auto border rounded p-1">
                            {fontOptions.map((font) => (
                              <button
                                key={font.value}
                                onClick={() => {
                                  setCaptionFont(font.value);
                                }}
                                className={`px-2 py-1 text-[10px] rounded transition-all ${captionFont === font.value
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-secondary hover:bg-secondary/80'
                                  }`}
                                style={{ fontFamily: font.family }}
                              >
                                {font.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs mb-2 block">Caption Color</Label>
                          <div className="flex gap-2 flex-wrap">
                            {captionColorOptions.map((color) => (
                              <button
                                key={color.value}
                                onClick={() => {
                                  setCaptionColor(color.value);
                                  if (currentCaptionText && fabricCanvas) {
                                    currentCaptionText.set('fill', color.value);
                                    fabricCanvas.renderAll();
                                  }
                                }}
                                className={`w-8 h-8 rounded-full border-2 transition-all ${captionColor === color.value
                                  ? 'border-primary scale-110'
                                  : 'border-gray-300'
                                  }`}
                                style={{ backgroundColor: color.value }}
                                title={color.label}
                              />
                            ))}
                          </div>
                        </div>

                        <p className="text-xs text-muted-foreground">
                          Caption will appear below the photo on the page
                        </p>
                      </div>
                    )}
                    <Separator />
                  </div>
                )}

                {/* Page Color Selector */}
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">Page Color</h3>
                    <span className="text-xs text-muted-foreground">(Universal for all pages)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {pageColorOptions.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setPageColor(color.value)}
                        className={`w-full h-10 rounded-md border-2 flex items-center justify-center text-xs font-medium transition-all ${pageColor === color.value
                          ? 'border-primary scale-105 shadow-md'
                          : 'border-gray-300 hover:border-gray-400'
                          }`}
                        style={{
                          backgroundColor: color.value,
                          color: color.value === '#000000' || color.value === '#8b4513' || color.value === '#1e3a8a' ? '#ffffff' : '#000000'
                        }}
                      >
                        {color.name}
                      </button>
                    ))}
                  </div>
                </div>

                <h3 className="font-semibold mb-4">
                  {pageIdx === photos.length ? "ClickBook Branding" : "Photo Tools"}
                </h3>

                {pageIdx === photos.length ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      This is the ClickBook branding page that appears at the end of every album.
                      The design matches your cover page colors and fonts.
                    </p>
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <div className="text-center">
                        <div className="text-lg font-bold text-primary mb-1">ClickBook</div>
                        <div className="text-xs text-muted-foreground">Creating memories that last forever</div>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      This page cannot be edited and maintains consistent branding.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 mb-6">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => {
                        setSelectedSlotIndex(null);
                        setPhotoGalleryOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Change Photo
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={handleRotateRight}
                      disabled={!selectedPhoto}
                    >
                      <RotateCw className="h-4 w-4 mr-2" />
                      Rotate Right
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={handleRotateLeft}
                      disabled={!selectedPhoto}
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Rotate Left
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      disabled={!selectedPhoto}
                      onClick={handleCrop}
                    >
                      <Crop className="h-4 w-4 mr-2" />
                      Crop
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={handleFillCanvas}
                      disabled={!selectedPhoto}
                    >
                      <Maximize className="h-4 w-4 mr-2" />
                      Fill Canvas
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={handleReset}
                      disabled={!selectedPhoto}
                    >
                      <RotateCw className="h-4 w-4 mr-2" />
                      Reset
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full justify-start"
                      onClick={handleDelete}
                      disabled={!selectedPhoto}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                )}

                {/* Collage-specific controls */}
                {selectedPhoto && activeTemplate && (
                  <>
                    <Separator className="my-4" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm">Collage Controls</h4>
                      <p className="text-xs text-muted-foreground mb-2">
                        Adjust zoom and position within the slot
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleZoomIn}
                          disabled={!selectedPhoto}
                        >
                          <ZoomIn className="h-4 w-4 mr-1" />
                          Zoom In
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleZoomOut}
                          disabled={!selectedPhoto}
                        >
                          <ZoomOut className="h-4 w-4 mr-1" />
                          Zoom Out
                        </Button>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        onClick={handlePanMode}
                        disabled={!selectedPhoto}
                      >
                        <Move className="h-4 w-4 mr-2" />
                        Pan (Click & Drag)
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        onClick={handleFitToSlot}
                        disabled={!selectedPhoto}
                      >
                        <Maximize className="h-4 w-4 mr-2" />
                        Fit to Slot
                      </Button>
                    </div>
                  </>
                )}

                {/* Image Filters Section */}
                {pageIdx !== photos.length && selectedPhoto && (
                  <div className="mt-6">
                    <Separator className="mb-4" />
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Image Filters</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleResetFilters}
                          className="text-xs"
                        >
                          Reset All
                        </Button>
                      </div>

                      {/* Filter Presets */}
                      <div className="space-y-2">
                        <Label className="text-xs">Quick Presets</Label>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applyFilterPreset('vintage')}
                            className="text-xs h-auto py-2"
                          >
                            Vintage
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applyFilterPreset('blackAndWhite')}
                            className="text-xs h-auto py-2"
                          >
                            B&W
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applyFilterPreset('sepia')}
                            className="text-xs h-auto py-2"
                          >
                            Sepia
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applyFilterPreset('cool')}
                            className="text-xs h-auto py-2"
                          >
                            Cool
                          </Button>
                        </div>
                      </div>

                      <Separator />

                      {/* Brightness */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs">Brightness</Label>
                          <span className="text-xs text-muted-foreground">{brightness.toFixed(2)}</span>
                        </div>
                        <Slider
                          value={[brightness]}
                          onValueChange={(val) => {
                            setBrightness(val[0]);
                            applyFilters(val[0], contrast, saturation, blur);
                          }}
                          onValueCommit={() => saveCanvasState()}
                          min={-1}
                          max={1}
                          step={0.01}
                          className="w-full"
                        />
                      </div>

                      {/* Contrast */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs">Contrast</Label>
                          <span className="text-xs text-muted-foreground">{contrast.toFixed(2)}</span>
                        </div>
                        <Slider
                          value={[contrast]}
                          onValueChange={(val) => {
                            setContrast(val[0]);
                            applyFilters(brightness, val[0], saturation, blur);
                          }}
                          onValueCommit={() => saveCanvasState()}
                          min={-1}
                          max={1}
                          step={0.01}
                          className="w-full"
                        />
                      </div>

                      {/* Saturation */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs">Saturation</Label>
                          <span className="text-xs text-muted-foreground">{saturation.toFixed(2)}</span>
                        </div>
                        <Slider
                          value={[saturation]}
                          onValueChange={(val) => {
                            setSaturation(val[0]);
                            applyFilters(brightness, contrast, val[0], blur);
                          }}
                          onValueCommit={() => saveCanvasState()}
                          min={-1}
                          max={1}
                          step={0.01}
                          className="w-full"
                        />
                      </div>

                      {/* Blur */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs">Blur</Label>
                          <span className="text-xs text-muted-foreground">{blur.toFixed(2)}</span>
                        </div>
                        <Slider
                          value={[blur]}
                          onValueChange={(val) => {
                            setBlur(val[0]);
                            applyFilters(brightness, contrast, saturation, val[0]);
                          }}
                          onValueCommit={() => saveCanvasState()}
                          min={0}
                          max={1}
                          step={0.01}
                          className="w-full"
                        />
                      </div>

                      <p className="text-xs text-muted-foreground mt-2">
                        Adjust sliders to apply filters to the selected photo
                      </p>
                    </div>
                  </div>
                )}

              </CardContent>
            </Card>
          </div>

          {/* Collage Templates */}
          {pageIdx !== photos.length && (
            <div>
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <h4 className="font-semibold mb-3">Collage Templates</h4>
                  <CollageTemplates
                    onTemplateSelect={handleTemplateSelect}
                    onPhotoUpload={handleCollagePhotoUpload}
                    onOpenPhotoGallery={() => setCollagePhotoGalleryOpen(true)}
                  />
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Crop Modal */}
        <CropModal
          isOpen={cropModalOpen}
          onClose={() => setCropModalOpen(false)}
          imageUrl={currentImageUrl}
          onCropComplete={handleCropComplete}
        />

        {/* Photo Gallery Modal */}
        <PhotoGalleryModal
          isOpen={photoGalleryOpen}
          onClose={() => setPhotoGalleryOpen(false)}
          albumId={albumId!}
          onPhotoSelect={handlePhotoSelection}
        />

        {/* Collage Photo Gallery Modal */}
        <PhotoGalleryModal
          isOpen={collagePhotoGalleryOpen}
          onClose={() => setCollagePhotoGalleryOpen(false)}
          albumId={albumId!}
          onPhotoSelect={handleCollagePhotoSelect}
        />
      </div>
    </div>
  );
};

export default PageEditor;

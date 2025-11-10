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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { CropModal } from "@/components/CropModal";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { CollageTemplates, CollageTemplate } from "@/components/CollageTemplates";
import { Canvas as FabricCanvas, Image as FabricImage, Rect, FabricObject, Textbox, filters } from "fabric";
import { Slider } from "@/components/ui/slider";
const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";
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

  // Save page color to album description when it changes
  useEffect(() => {
    if (!album || !fabricCanvas) return;
    
    const savePageColor = async () => {
      try {
        const currentDescription = album.description ? JSON.parse(album.description) : {};
        const updatedDescription = {
          ...currentDescription,
          pageColor: pageColor
        };

        await supabase
          .from('photo_albums')
          .update({ description: JSON.stringify(updatedDescription) })
          .eq('id', albumId);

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

  // After album creation
const syncAlbum = async (album) => {
  try {
    const res = await fetch(`${API_BASE}/api/sync-album/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

      // Load photos
      const { data: photosData, error: photosError } = await supabase
        .from('album_photos')
        .select('*')
        .eq('album_id', albumId)
        .order('sort_order', { ascending: true });

      if (photosError) throw photosError;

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
      // Create background with same gradient as cover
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
      
      // Add ClickBook branding (scaled proportionally)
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
            
            // Set image quality
            fabricImage.set({
              imageSmoothing: true,
            });
            
            // Restore slot bounds and metadata
            if (sb) {
              const scaledBounds = {
                left: sb.left * scaleFromBase,
                top: sb.top * scaleFromBase,
                width: sb.width * scaleFromBase,
                height: sb.height * scaleFromBase,
              };
              
              fabricImage.set('slotBounds', scaledBounds);
              
              // Add clipping path for clean slot boundaries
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
            
            // Add event handlers for movement and scaling constraints
            fabricImage.on('moving', function() {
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
            
            fabricImage.on('scaling', function() {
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
        // Restore saved transformations
        // Scale factors for different versions:
        // v4: 600x600 base with responsive scaling (current)
        // v3: 600x600 (legacy)
        // v2: 576x384 -> 600x600 (legacy)
        // old: 384x384 -> 600x600 (legacy)
        
        let legacyScaleFactorX = 1;
        let legacyScaleFactorY = 1;
        
        if (transformData.version === "v4") {
          // New version - coordinates stored in base 600x600, scale to current canvas
          legacyScaleFactorX = 1;
          legacyScaleFactorY = 1;
        } else if (transformData.version === "v3") {
          // Old 600x600 format - no conversion needed for base
          legacyScaleFactorX = 1;
          legacyScaleFactorY = 1;
        } else if (transformData.version === "v2") {
          // Convert v2 (576x384) to base 600x600
          legacyScaleFactorX = 600 / 576;
          legacyScaleFactorY = 600 / 384;
        } else {
          // Convert old (384x384) to base 600x600
          legacyScaleFactorX = 600 / 384;
          legacyScaleFactorY = 600 / 384;
        }
        
        // Apply legacy conversion + responsive scaling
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
        // Default placement and scaling for new photos with proportional margins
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
    // Caption is stored separately and shown in HTML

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
      
      // Remove from database
      try {
        const { error } = await supabase
          .from('album_photos')
          .delete()
          .eq('id', selectedPhoto.id);

        if (error) throw error;

        toast({
          title: "Photo deleted",
          description: "The photo has been removed from your page.",
        });

        // Reload page data
        loadPageData();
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
      
      // Calculate scale to fill canvas completely
      const scaleX = canvasWidth / imgElement.naturalWidth;
      const scaleY = canvasHeight / imgElement.naturalHeight;
      const fillScale = Math.max(scaleX, scaleY); // Use max to ensure full coverage
      
      // Center the image and apply fill scale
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
      const newScale = currentScale * 1.1; // 10% increase
      
      const imgElement = activeObject.getElement() as HTMLImageElement;
      const bounds = activeObject.get('slotBounds');
      
      // Calculate minimum scale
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
      const newScale = currentScale * 0.9; // 10% decrease
      
      const imgElement = activeObject.getElement() as HTMLImageElement;
      const bounds = activeObject.get('slotBounds');
      
      // Calculate minimum scale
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
      
      // Calculate scale to fit exactly
      const scaleX = bounds.width / imgElement.width;
      const scaleY = bounds.height / imgElement.height;
      const fitScale = Math.max(scaleX, scaleY);
      
      // Center in slot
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
      
      // Brightness filter (-1 to 1)
      if (brightnessVal !== 0) {
        imageFilters.push(new filters.Brightness({ brightness: brightnessVal }));
      }
      
      // Contrast filter (-1 to 1)
      if (contrastVal !== 0) {
        imageFilters.push(new filters.Contrast({ contrast: contrastVal }));
      }
      
      // Saturation filter (-1 to 1)
      if (saturationVal !== 0) {
        imageFilters.push(new filters.Saturation({ saturation: saturationVal }));
      }
      
      // Blur filter (0 to 1)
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
      // Get canvas JSON state
      const canvasState = JSON.stringify(fabricCanvas.toJSON());
      
      // Remove future states if we're not at the end of history
      const newHistory = historyStack.slice(0, historyIndex + 1);
      
      // Add new state
      newHistory.push(canvasState);
      
      // Limit history to last 50 states to prevent memory issues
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
        // Use requestAnimationFrame to ensure DOM is updated before rendering
        requestAnimationFrame(() => {
          fabricCanvas.renderAll();
          setHistoryIndex(historyIndex - 1);
          
          // Use setTimeout to ensure state update completes before allowing interactions
          setTimeout(() => {
            setIsLoadingHistory(false);
            // Force another render to ensure visibility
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
        // Use requestAnimationFrame to ensure DOM is updated before rendering
        requestAnimationFrame(() => {
          fabricCanvas.renderAll();
          setHistoryIndex(historyIndex + 1);
          
          // Use setTimeout to ensure state update completes before allowing interactions
          setTimeout(() => {
            setIsLoadingHistory(false);
            // Force another render to ensure visibility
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

      // Check if existing caption has JSON structure with transformation data
      if (selectedPhoto.caption) {
        try {
          const existingData = JSON.parse(selectedPhoto.caption);
          if (existingData.canvasData || existingData.transformations) {
            // Preserve transformation data, update caption text
            updatedCaptionData = JSON.stringify({
              ...existingData,
              caption: photoCaption
            });
          } else {
            // No transformation data, just plain text
            updatedCaptionData = photoCaption;
          }
        } catch {
          // If JSON parse fails, treat as plain caption
          updatedCaptionData = photoCaption;
        }
      } else {
        // No existing data, save as plain text
        updatedCaptionData = photoCaption;
      }

      const { error } = await supabase
        .from('album_photos')
        .update({ caption: updatedCaptionData })
        .eq('id', selectedPhoto.id);

      if (error) throw error;
      
      // Update local state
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
    
    // Check if it's a collage image
    const activeObject = fabricCanvas.getActiveObject() as any;
    if (activeObject && activeObject.isCollageImage) {
      setCurrentImageUrl(selectedPhoto.image_url);
      setCropModalOpen(true);
      return;
    }
    
    setCurrentImageUrl(selectedPhoto.image_url);
    setCropModalOpen(true);
  };

  const handleSavePage = async () => {
    if (!fabricCanvas) {
      toast({
        title: "Nothing to save",
        description: "Canvas not initialized.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    
    try {
      // Save any pending caption changes first (for collages or plain photos)
      if (selectedPhoto && !activeTemplate && photoCaption !== selectedPhoto.caption) {
        await updateCaption();
      }

      // Always save a canvas snapshot for consistent thumbnails
      // Clear any selections so they don't appear in the thumbnail
      fabricCanvas.discardActiveObject();
      
      // Ensure canvas is fully rendered
      fabricCanvas.renderAll();
      
      // Wait a moment for rendering to complete
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Now take the snapshot with the correct state
      const canvasSnapshot = fabricCanvas.toDataURL({
        format: 'png',
        quality: 1.0,
        multiplier: 2,
        enableRetinaScaling: true
      });

      // Convert data URL to blob
      const snapshotResponse = await fetch(canvasSnapshot);
      const snapshotBlob = await snapshotResponse.blob();

      // Check if this is a collage (has activeTemplate)
      if (activeTemplate) {
        // Save collage as structured data (NOT as PNG) for editability
        const collageImages: any[] = [];
        const canvasObjects = fabricCanvas.getObjects().filter(obj => (obj as any).isCollageImage);
        
        // Base dimensions for coordinate storage
        const BASE_WIDTH = 600;
        const scaleToBase = BASE_WIDTH / canvasWidth;
        
        // Collect all collage images with their transformations
        for (const imageObj of canvasObjects) {
          const photoData = (imageObj as any).photoData;
          const slotIndex = (imageObj as any).slotIndex;
          const slotBounds = (imageObj as any).slotBounds;
          
          if (photoData && slotIndex !== undefined) {
            collageImages.push({
              slotIndex,
              photoId: photoData.id,
              imageUrl: photoData.image_url,
              transformData: {
                left: imageObj.left! * scaleToBase,
                top: imageObj.top! * scaleToBase,
                scaleX: imageObj.scaleX! * scaleToBase,
                scaleY: imageObj.scaleY! * scaleToBase,
                angle: imageObj.angle || 0,
                width: imageObj.width,
                height: imageObj.height,
                flipX: imageObj.flipX || false,
                flipY: imageObj.flipY || false,
                originX: imageObj.originX,
                originY: imageObj.originY,
              },
              slotBounds: slotBounds ? {
                left: slotBounds.left * scaleToBase,
                top: slotBounds.top * scaleToBase,
                width: slotBounds.width * scaleToBase,
                height: slotBounds.height * scaleToBase,
              } : null
            });
          }
        }
        
        // Upload canvas snapshot for preview/thumbnail
        const snapshotFileName = `${albumId}/collage-snapshot-${Date.now()}.png`;
        const { error: snapshotUploadError } = await supabase.storage
          .from('album-photos')
          .upload(snapshotFileName, snapshotBlob, {
            upsert: true,
            contentType: 'image/png'
          });

        if (snapshotUploadError) {
          console.error('Error uploading snapshot:', snapshotUploadError);
          throw snapshotUploadError;
        }

        // Get public URL for the snapshot
        const { data: { publicUrl: snapshotUrl } } = supabase.storage
          .from('album-photos')
          .getPublicUrl(snapshotFileName);
        
        // Create structured collage data
        const collageData = {
          type: "collage",
          template: activeTemplate,
          images: collageImages,
          caption: photoCaption || '',
          version: "collage_v1"
        };
        
        // Check if there's already a photo at this page index
        const existingPhoto = photos[pageIdx];
        
        if (existingPhoto) {
          // Update existing photo with collage data and snapshot URL
          const { error: updateError } = await supabase
            .from('album_photos')
            .update({ 
              caption: JSON.stringify(collageData),
              image_url: snapshotUrl // Update with collage snapshot for preview
            })
            .eq('id', existingPhoto.id);

          if (updateError) throw updateError;
        } else {
          // Create new database entry for the collage
          const { error: insertError } = await supabase
            .from('album_photos')
            .insert({
              album_id: albumId,
              image_url: snapshotUrl, // Use snapshot URL for preview
              sort_order: pageIdx,
              caption: JSON.stringify(collageData)
            });

          if (insertError) throw insertError;
        }

        console.log(`Saved collage data with ${collageImages.length} images and uploaded snapshot`);
      } else {
        // Handle regular single-photo pages - DON'T save as PNG, keep it editable
        // Only save transformation data for editing purposes
        const canvasObjects = fabricCanvas.getObjects().filter(obj => obj.type === 'image');
        
        // Base dimensions for coordinate storage (always 600x600)
        const BASE_WIDTH = 600;
        const scaleToBase = BASE_WIDTH / canvasWidth;
        
        if (canvasObjects.length > 0) {
          for (const imageObj of canvasObjects) {
            const photoData = (imageObj as any).photoData;
            if (photoData) {
              // Save transformation data with caption
              // Convert current canvas coordinates to base 600x600 for storage
              const transformData = {
                version: "v4", // New version for responsive coordinates
                left: imageObj.left! * scaleToBase,
                top: imageObj.top! * scaleToBase,
                scaleX: imageObj.scaleX! * scaleToBase,
                scaleY: imageObj.scaleY! * scaleToBase,
                angle: imageObj.angle || 0,
                width: imageObj.width,
                height: imageObj.height,
                flipX: imageObj.flipX || false,
                flipY: imageObj.flipY || false,
                originalImageUrl: photoData.image_url // Store original image URL
              };

              // Store transformation data with caption in JSON format
              const savedData = {
                caption: photoCaption || '',
                canvasData: transformData
              };

              // Update database with transformation data
              const { error: updateError } = await supabase
                .from('album_photos')
                .update({ 
                  caption: JSON.stringify(savedData)
                })
                .eq('id', photoData.id);

              if (updateError) throw updateError;

              console.info(`Updated photo ${photoData.id} with v4 transform data (responsive)`);
            }
          }
        }
      }

      toast({
        title: "Page saved successfully!",
        description: activeTemplate ? "Your collage has been saved." : "All your changes including crops and rotations have been saved.",
      });

      // Navigate back to album editor
      setTimeout(() => {
        navigate(`/editor/${albumId}`);
      }, 1000);

    } catch (error) {
      console.error('Error saving page:', error);
      toast({
        title: "Save failed",
        description: "Please try again.",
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
        // Convert blob URL to actual blob
        const response = await fetch(croppedImageUrl);
        const blob = await response.blob();
        
        // Create unique filename for cropped image
        const fileExt = 'jpg';
        const fileName = `${albumId}/cropped-${selectedPhoto.id}-${Date.now()}.${fileExt}`;
        
        // Upload to storage
        const { error: uploadError } = await supabase.storage
          .from('album-photos')
          .upload(fileName, blob, {
            upsert: true
          });

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('album-photos')
          .getPublicUrl(fileName);

        // Update database with new image URL
        const { error: updateError } = await supabase
          .from('album_photos')
          .update({ image_url: publicUrl })
          .eq('id', selectedPhoto.id);

        if (updateError) throw updateError;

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

          // Store photo data with the fabric object
          newFabricImage.set('photoData', { ...selectedPhoto, image_url: publicUrl });
          
          // Check if this was a collage image and preserve its constraints
          const activeObjectAny = activeObject as any;
          if (activeObjectAny.isCollageImage) {
            newFabricImage.set('isCollageImage', true);
            newFabricImage.set('slotIndex', activeObjectAny.slotIndex);
            
            // Restore clipping path
            if (activeObjectAny.clipPath) {
              newFabricImage.clipPath = activeObjectAny.clipPath;
            }
            
            // Restore slot bounds and lock movement
            if (activeObjectAny.slotBounds) {
              newFabricImage.set('slotBounds', activeObjectAny.slotBounds);
              
              // Lock movement to prevent displacement
              newFabricImage.set({
                lockMovementX: true,
                lockMovementY: true,
                lockRotation: false,
                lockScalingX: true,
                lockScalingY: true,
              });
              
              // Override containsPoint to restrict selection to slot boundaries only
              newFabricImage.containsPoint = function(point) {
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
          
          // Update local state
          setSelectedPhoto(prev => prev ? { ...prev, image_url: publicUrl } : null);
          
          // Save state after crop
          saveCanvasState();
        };
        
        imgElement.src = publicUrl;
        
        // Clean up blob URL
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
      // For custom collage, just enable the manual photo adding mode
      return;
    }
    
    // Clear existing content except background
    const objects = fabricCanvas.getObjects();
    objects.forEach(obj => {
      if (obj.type !== 'rect' || (obj as any).fill !== '#1E40AF') {
        fabricCanvas.remove(obj);
      }
    });
    
    // Create placeholder slots for the template - use responsive canvas dimensions
    
    template.slots.forEach((slot, index) => {
      // Scale slot dimensions from base 600x600 to current canvas size
      const scaleFromBase = canvasWidth / 600;
      const slotWidth = slot.width * scaleFromBase;
      const slotHeight = slot.height * scaleFromBase;
      const slotX = slot.x * scaleFromBase;
      const slotY = slot.y * scaleFromBase;
      
      // Create clickable placeholder rectangle
      const placeholder = new Rect({
        left: slotX,
        top: slotY,
        width: slotWidth,
        height: slotHeight,
        fill: '#f8f9fa',
        stroke: '#e9ecef',
        strokeWidth: 2,
        strokeDashArray: [5, 5],
        selectable: false, // Make placeholders non-selectable but still clickable
        evented: true, // Allow events
        hasControls: false,
        hasBorders: false,
        hoverCursor: 'pointer',
        moveCursor: 'pointer',
      });
      
      // Store slot information
      placeholder.set('slotIndex', index);
      placeholder.set('isPlaceholder', true);
      
      // Add plus icon placeholder text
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
      
      // Ensure placeholders stay on top
      fabricCanvas.bringObjectToFront(placeholder);
      fabricCanvas.bringObjectToFront(plusText);
    });
    
    // Handle placeholder clicks - use off to remove previous listeners
    fabricCanvas.off('mouse:down');
    fabricCanvas.on('mouse:down', (e) => {
      // First check if we clicked on a placeholder (priority)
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
      
      // If no placeholder was clicked, handle normal selection
      const target = e.target as any;
      if (target && target.isPlaceholder) {
        const slotIndex = target.slotIndex;
        handleSlotClick(slotIndex);
      }
    });
    
    fabricCanvas.renderAll();
    
    // Save initial state after template is applied
    setTimeout(() => saveCanvasState(), 500);
  };

  const handleSlotClick = (slotIndex: number) => {
    setSelectedSlotIndex(slotIndex);
    setPhotoGalleryOpen(true);
  };

  
  const handlePhotoSelection = async (photo: AlbumPhoto) => {
    if (!fabricCanvas) return;
    
    // Handle collage slot replacement
    if (selectedSlotIndex !== null && activeTemplate) {
      const slot = activeTemplate.slots[selectedSlotIndex];
      
      try {
        // Remove any existing image in this slot (whether placeholder or filled)
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          const objAny = obj as any;
          // Remove placeholder, plus text, OR existing collage image at this slot
          if (objAny.slotIndex === selectedSlotIndex && 
              (objAny.isPlaceholder || objAny.isCollageImage || objAny.isPlaceholderText)) {
            fabricCanvas.remove(obj);
          }
        });

        // Add new image to canvas
        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';
        
        imgElement.onload = () => {
          // Scale slot dimensions from base 600x600 to current canvas size
          const scaleFromBase = canvasWidth / 600;
          const slotWidth = slot.width * scaleFromBase;
          const slotHeight = slot.height * scaleFromBase;
          const slotX = slot.x * scaleFromBase;
          const slotY = slot.y * scaleFromBase;

          // Calculate scale to completely fill the slot area (no gaps)
          const scaleX = slotWidth / imgElement.width;
          const scaleY = slotHeight / imgElement.height;
          const scale = Math.max(scaleX, scaleY) * 1.2; // 20% larger for better quality

          const fabricImage = new FabricImage(imgElement, {
            left: slotX + slotWidth / 2, // Center in slot
            top: slotY + slotHeight / 2, // Center in slot
            originX: 'center',
            originY: 'center',
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            hasControls: true, // Enable corner controls for zoom
            hasBorders: true,
            lockMovementX: false, // Allow horizontal panning
            lockMovementY: false, // Allow vertical panning
            lockRotation: false, // Allow rotation
            lockScalingX: false, // Allow scaling (zoom)
            lockScalingY: false, // Allow scaling (zoom)
            lockScalingFlip: true, // Prevent flipping
            hoverCursor: 'move',
            moveCursor: 'move',
          });
          
          // Set image quality
          fabricImage.set({
            imageSmoothing: true,
          });

          // Store slot boundaries and photo data
          fabricImage.set('photoData', photo);
          fabricImage.set('slotBounds', {
            left: slotX,
            top: slotY,
            width: slotWidth,
            height: slotHeight
          });
          fabricImage.set('isCollageImage', true);
          fabricImage.set('slotIndex', selectedSlotIndex);
          
          // Add clipping path to ensure image never shows outside slot
          const clipPath = new Rect({
            left: slotX,
            top: slotY,
            width: slotWidth,
            height: slotHeight,
            absolutePositioned: true,
          });
          fabricImage.clipPath = clipPath;
          
          // Add event handlers for movement and scaling constraints
          fabricImage.on('moving', function() {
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
          
          fabricImage.on('scaling', function() {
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
          
          // Override containsPoint to restrict selection to slot boundaries only
          fabricImage.containsPoint = function(point) {
            const bounds = this.slotBounds;
            if (!bounds) return false;
            
            return point.x >= bounds.left && 
                   point.x <= bounds.left + bounds.width &&
                   point.y >= bounds.top && 
                   point.y <= bounds.top + bounds.height;
          };
          
          fabricCanvas.add(fabricImage);
          
          // Handle selection for editing
          fabricCanvas.on('selection:created', (e) => {
            const activeObject = e.selected?.[0] as any;
            if (activeObject && activeObject.isCollageImage) {
              setSelectedPhoto(activeObject.photoData);
              setSelectedSlotIndex(activeObject.slotIndex); // Store slot index for replacement
            }
          });

          fabricCanvas.on('selection:updated', (e) => {
            const activeObject = e.selected?.[0] as any;
            if (activeObject && activeObject.isCollageImage) {
              setSelectedPhoto(activeObject.photoData);
              setSelectedSlotIndex(activeObject.slotIndex); // Store slot index for replacement
            }
          });
          fabricCanvas.renderAll();
          
          toast({
            title: "Photo updated",
            description: `Image updated in slot ${selectedSlotIndex + 1}`,
          });
          
          // Save state after photo added/replaced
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
      // Handle regular page photo replacement - but only if we're not in collage mode
      if (activeTemplate) {
        // If we have an active template but no slot selected, we shouldn't replace photos
        toast({
          title: "Select a slot first",
          description: "Please click on a collage slot to add a photo, or select a template first.",
          variant: "destructive",
        });
        return;
      }
      
      try {
        // Remove existing photo from canvas (but preserve collage placeholders)
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          if (obj.type === 'image' && !(obj as any).isCollageImage && !(obj as any).isPlaceholder) {
            fabricCanvas.remove(obj);
          }
        });

        // Add new photo to canvas
        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';
        
        imgElement.onload = () => {
          const canvasWidth = 384;
          const canvasHeight = 384;
          
          // Calculate scale to fit image nicely in square canvas
          const maxWidth = canvasWidth - 40; // 20px margin on each side
          const maxHeight = canvasHeight - (captionsEnabled ? 80 : 40); // Leave space for captions
          
          const scaleX = maxWidth / imgElement.width;
          const scaleY = maxHeight / imgElement.height;
          const scale = Math.min(scaleX, scaleY);

          const fabricImage = new FabricImage(imgElement, {
            left: (canvasWidth - imgElement.width * scale) / 2,
            top: (canvasHeight - imgElement.height * scale - (captionsEnabled ? 100 : 0)) / 2,
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            hasControls: true,
            hasBorders: true,
          });

          // Store photo data with the fabric object
          fabricImage.set('photoData', photo);
          
          fabricCanvas.add(fabricImage);
          fabricCanvas.setActiveObject(fabricImage);
          
          // Update the selected photo and caption
          setSelectedPhoto(photo);
          setPhotoCaption(photo.caption || "");
          
          toast({
            title: "Photo changed",
            description: "Page photo has been updated",
          });
          
          // Save state after photo changed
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
      // Upload to Supabase storage
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${albumId}/collage-${Date.now()}-${slotIndex}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('album-photos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('album-photos')
        .getPublicUrl(fileName);

      // Create database entry
      const { data: photoData, error: dbError } = await supabase
        .from('album_photos')
        .insert({
          album_id: albumId,
          image_url: publicUrl,
          sort_order: photos.length + slotIndex,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // Remove placeholder and plus text for this slot
      const objects = fabricCanvas.getObjects();
      objects.forEach(obj => {
        const objAny = obj as any;
        if (objAny.slotIndex === slotIndex && objAny.isPlaceholder) {
          fabricCanvas.remove(obj);
        }
        // Remove plus text that's positioned in this slot
        if (objAny.isPlaceholderText) {
          const slot = activeTemplate.slots[slotIndex];
          const expectedX = (600 * slot.x / 100) + (600 * slot.width / 200);
          const expectedY = (400 * slot.y / 100) + (400 * slot.height / 200);
          if (Math.abs(obj.left! - expectedX) < 5 && Math.abs(obj.top! - expectedY) < 5) {
            fabricCanvas.remove(obj);
          }
        }
      });

      // Add image to canvas
      const imgElement = new Image();
      imgElement.crossOrigin = 'anonymous';
      
      imgElement.onload = () => {
        const canvasWidth = 384;
        const canvasHeight = 384;
        const slotWidth = slot.width; // Already in pixels
        const slotHeight = slot.height;
        const slotX = slot.x;
        const slotY = slot.y;

        // Calculate scale to completely fill the slot area (no gaps)
        const scaleX = slotWidth / imgElement.width;
        const scaleY = slotHeight / imgElement.height;
        const scale = Math.max(scaleX, scaleY); // Use max to fill entire slot

        const fabricImage = new FabricImage(imgElement, {
          left: slotX + slotWidth / 2, // Center in slot
          top: slotY + slotHeight / 2, // Center in slot
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale,
          selectable: true,
          hasControls: true, // Enable corner controls for scaling/zoom
          hasBorders: true,
          lockMovementX: false, // Allow horizontal panning
          lockMovementY: false, // Allow vertical panning
          lockRotation: false, // Allow rotation
          lockScalingX: false, // Allow scaling (zoom)
          lockScalingY: false, // Allow scaling (zoom)
          lockScalingFlip: true, // Prevent flipping
          hoverCursor: 'move',
          moveCursor: 'move',
        });

        // Store slot boundaries and photo data
        fabricImage.set('photoData', photoData);
        fabricImage.set('slotBounds', {
          left: slotX,
          top: slotY,
          width: slotWidth,
          height: slotHeight
        });
        fabricImage.set('isCollageImage', true);
        
        // Set image quality
        fabricImage.set({
          imageSmoothing: true,
        });
        
        // Add event handlers for movement and scaling constraints
        fabricImage.on('moving', function() {
          const obj = this as any;
          const bounds = obj.get('slotBounds');
          if (!bounds) return;
          
          // Constrain movement to stay within slot boundaries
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
        
        fabricImage.on('scaling', function() {
          const obj = this as any;
          const bounds = obj.get('slotBounds');
          if (!bounds) return;
          
          const imgElement = obj.getElement() as HTMLImageElement;
          
          // Calculate minimum scale needed to fill the slot
          const minScaleX = bounds.width / imgElement.width;
          const minScaleY = bounds.height / imgElement.height;
          const minScale = Math.max(minScaleX, minScaleY);
          
          // Prevent scaling below minimum (must always fill slot)
          if (obj.scaleX < minScale) obj.scaleX = minScale;
          if (obj.scaleY < minScale) obj.scaleY = minScale;
          
          // Keep aspect ratio locked
          const newScale = Math.max(obj.scaleX, obj.scaleY);
          obj.scaleX = newScale;
          obj.scaleY = newScale;
        });
        
        fabricCanvas.add(fabricImage);
        
        // Add clipping path to ensure image never shows outside slot
        const clipPath = new Rect({
          left: slotX,
          top: slotY,
          width: slotWidth,
          height: slotHeight,
          absolutePositioned: true,
        });
        fabricImage.clipPath = clipPath;
        
        // Handle selection for cropping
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
        
        // Save state after photo uploaded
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
    // This function can be kept for batch uploads if needed
  };

  const handleCollagePhotoSelect = (photo: AlbumPhoto) => {
    // When a photo is selected for collage, find the first empty slot
    if (!fabricCanvas || !activeTemplate) return;

    // Find the first available slot (that doesn't have an image yet)
    const existingImages = fabricCanvas.getObjects('image').filter((img: any) => img.isCollageImage);
    const usedSlots = existingImages.map((img: any) => img.slotIndex).filter(index => index !== undefined);
    
    // Find first available slot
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
        {/* Canvas Area - Full Width on Mobile, Right Side on Desktop */}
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
                
                {/* Caption Input Below Canvas - Always visible when captions enabled */}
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
          {/* Tools Panel - Below Canvas on Mobile, Left Side on Desktop */}
          <div>
            <Card>
              <CardContent className="p-3 sm:p-4">
                {/* Caption Controls at Top */}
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
                        {/* Caption Font Selector */}
                        <div>
                          <Label className="text-xs mb-2 block">Caption Font</Label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-32 overflow-y-auto border rounded p-1">
                            {fontOptions.map((font) => (
                              <button
                                key={font.value}
                                onClick={() => {
                                  setCaptionFont(font.value);
                                }}
                                className={`px-2 py-1 text-[10px] rounded transition-all ${
                                  captionFont === font.value 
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

                        {/* Caption Color Selector */}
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
                                className={`w-8 h-8 rounded-full border-2 transition-all ${
                                  captionColor === color.value 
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
                        className={`w-full h-10 rounded-md border-2 flex items-center justify-center text-xs font-medium transition-all ${
                          pageColor === color.value 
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
                        setSelectedSlotIndex(null); // For regular photo replacement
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

          {/* Collage Templates - Mobile Friendly */}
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
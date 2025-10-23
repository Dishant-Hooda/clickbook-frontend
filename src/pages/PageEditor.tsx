import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  Type
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { CropModal } from "@/components/CropModal";
import { PhotoGalleryModal } from "@/components/PhotoGalleryModal";
import { CollageTemplates, CollageTemplate } from "@/components/CollageTemplates";
import { Canvas as FabricCanvas, Image as FabricImage, Rect, FabricObject, Textbox } from "fabric";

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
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

  const pageIdx = parseInt(pageIndex || "0");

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

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 576,
      height: 384,
      backgroundColor: pageColor,
    });

    setFabricCanvas(canvas);

    // Set up canvas event handlers
    canvas.on('selection:created', (e) => {
      const activeObject = e.selected?.[0] as FabricObject & { photoData?: AlbumPhoto };
      if (activeObject && (activeObject as any).photoData) {
        setSelectedPhoto((activeObject as any).photoData);
        setPhotoCaption((activeObject as any).photoData.caption || "");
      }
    });

    canvas.on('selection:updated', (e) => {
      const activeObject = e.selected?.[0] as FabricObject & { photoData?: AlbumPhoto };
      if (activeObject && (activeObject as any).photoData) {
        setSelectedPhoto((activeObject as any).photoData);
        setPhotoCaption((activeObject as any).photoData.caption || "");
      }
    });

    // Handle caption text changes
    canvas.on('text:changed', (e) => {
      const target = e.target as Textbox;
      if (target && target.text) {
        setPhotoCaption(target.text);
      }
    });

    // Load photos into canvas and set initial caption state
    loadPhotosToCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [pagePhotos, captionsEnabled, photoCaption]);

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
      canvas.clear();
      canvas.backgroundColor = pageColor;
    
    const canvasWidth = 576;
    const canvasHeight = 384;
    
    // Check if this is the last page
    const totalPhotoPages = photos.length;
    const isLastPage = pageIdx === totalPhotoPages;
    
    if (isLastPage) {
      // Last page - ClickBook branding with cover color
      // Create background with same gradient as cover
      const backgroundRect = new Rect({
        left: 0,
        top: 0,
        width: canvasWidth,
        height: canvasHeight,
        fill: pageColor,
        selectable: false,
        evented: false,
      });
      canvas.add(backgroundRect);
      
      // Add ClickBook branding
      const brandingText = new Textbox("ClickBook", {
        left: canvasWidth / 2,
        top: canvasHeight / 2 - 50,
        width: 400,
        fontSize: 48,
        fontFamily: 'cursive',
        fill: '#ffffff',
        textAlign: 'center',
        originX: 'center',
        originY: 'center',
        selectable: false,
        evented: false,
      });
      
      const taglineText = new Textbox("Creating memories that last forever", {
        left: canvasWidth / 2,
        top: canvasHeight / 2 + 30,
        width: 500,
        fontSize: 18,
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
      
      if (photo.caption) {
        try {
          const savedData = JSON.parse(photo.caption);
          if (savedData.canvasData) {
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

      let fabricImage;
      
      if (transformData) {
        // Restore saved transformations
        // Scale transformation data from old 384x384 to new 576x384
        const scaleFactorX = 576 / 384;
        
        fabricImage = new FabricImage(imgElement, {
          left: transformData.left * scaleFactorX,
          top: transformData.top,
          scaleX: transformData.scaleX,
          scaleY: transformData.scaleY,
          angle: transformData.angle || 0,
          flipX: transformData.flipX || false,
          flipY: transformData.flipY || false,
          selectable: true,
          hasControls: true,
          hasBorders: true,
        });
      } else {
        // Default placement and scaling for new photos
        const maxWidth = canvasWidth - 40; // 20px margin on each side
        const maxHeight = canvasHeight - (captionsEnabled ? 80 : 20); // Leave space for captions
        
        const scaleX = maxWidth / imgElement.width;
        const scaleY = maxHeight / imgElement.height;
        const scale = Math.min(scaleX, scaleY);

        fabricImage = new FabricImage(imgElement, {
          left: (canvasWidth - imgElement.width * scale) / 2,
          top: (canvasHeight - imgElement.height * scale - (captionsEnabled ? 60 : 0)) / 2,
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

    // Add caption area if enabled
    if (captionsEnabled && pagePhotos.length > 0) {
      const captionHeight = 60;
      const captionArea = new Rect({
        left: 0,
        top: canvasHeight - captionHeight,
        width: canvasWidth,
        height: captionHeight,
        fill: '#f8f9fa',
        stroke: '#e9ecef',
        strokeWidth: 1,
        selectable: false,
        evented: false,
      });
      canvas.add(captionArea);

      // Add caption text if exists or create placeholder
      const captionTextValue = photoCaption || "Click to add caption...";
      const captionText = new Textbox(captionTextValue, {
        left: 20,
        top: canvasHeight - 45,
        width: canvasWidth - 40,
        fontSize: 14,
        fontFamily: fontOptions.find(f => f.value === captionFont)?.family || 'Arial',
        fill: photoCaption ? captionColor : '#999',
        textAlign: 'center',
        selectable: true,
        hasControls: false,
        hasBorders: true,
      });

      // Store reference to caption text
      setCurrentCaptionText(captionText);
      canvas.add(captionText);
    }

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
    }
  };

  const handleRotateLeft = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
      activeObject.rotate((activeObject.angle || 0) - 90);
      fabricCanvas.renderAll();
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
    }
  };

  const updateCaption = async () => {
    if (!selectedPhoto) return;

    try {
      const { error } = await supabase
        .from('album_photos')
        .update({ caption: photoCaption })
        .eq('id', selectedPhoto.id);

      if (error) throw error;

      setSelectedPhoto(prev => prev ? { ...prev, caption: photoCaption } : null);
      
      // Update caption text on canvas in real-time
      if (currentCaptionText && fabricCanvas) {
        currentCaptionText.set('text', photoCaption);
        fabricCanvas.renderAll();
      } else if (captionsEnabled && fabricCanvas) {
        // If caption text object doesn't exist but captions are enabled, recreate the canvas
        if (fabricCanvas) {
          loadPhotosToCanvas(fabricCanvas);
        }
      }
      
      // Don't show toast for every keystroke, just update silently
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
      // Save any pending caption changes first
      if (selectedPhoto && photoCaption !== selectedPhoto.caption) {
        const { error: captionError } = await supabase
          .from('album_photos')
          .update({ caption: photoCaption })
          .eq('id', selectedPhoto.id);

        if (captionError) throw captionError;
      }

      // Check if this is a collage (has activeTemplate)
      if (activeTemplate) {
        // Save collage as a complete composition
        const canvasDataUrl = fabricCanvas.toDataURL({
          format: 'png',
          quality: 0.9,
          multiplier: 1
        });

        // Convert data URL to blob
        const response = await fetch(canvasDataUrl);
        const blob = await response.blob();

        if (blob) {
          // Create unique filename for collage
          const fileName = `${albumId}/collage-${Date.now()}.png`;
          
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

          // Check if there's already a photo at this page index and update it
          // or insert a new one if this is a new page
          const existingPhoto = photos[pageIdx];
          
          if (existingPhoto) {
            // Update existing photo with the collage
            const { error: updateError } = await supabase
              .from('album_photos')
              .update({ 
                image_url: publicUrl,
                caption: null 
              })
              .eq('id', existingPhoto.id);

            if (updateError) throw updateError;
          } else {
            // Create new database entry for the collage
            const { error: insertError } = await supabase
              .from('album_photos')
              .insert({
                album_id: albumId,
                image_url: publicUrl,
                sort_order: pageIdx,
                caption: null
              });

            if (insertError) throw insertError;
          }

          console.log(`Saved collage composition to ${fileName}`);
        }
      } else {
        // Handle regular single-photo pages - save transformation data
        const canvasObjects = fabricCanvas.getObjects().filter(obj => obj.type === 'image');
        
        if (canvasObjects.length > 0) {
          for (const imageObj of canvasObjects) {
            const photoData = (imageObj as any).photoData;
            if (photoData) {
              // Always save transformation data regardless of changes
              const transformData = {
                left: imageObj.left,
                top: imageObj.top,
                scaleX: imageObj.scaleX,
                scaleY: imageObj.scaleY,
                angle: imageObj.angle || 0,
                width: imageObj.width,
                height: imageObj.height,
                flipX: imageObj.flipX || false,
                flipY: imageObj.flipY || false
              };

              // Preserve existing caption or use current photoCaption
              const currentCaption = photoCaption || photoData.caption || '';
              const savedData = {
                caption: currentCaption,
                canvasData: transformData
              };

              // Update database with transformation data stored in caption field
              const { error: updateError } = await supabase
                .from('album_photos')
                .update({ 
                  caption: JSON.stringify(savedData)
                })
                .eq('id', photoData.id);

              if (updateError) throw updateError;

              console.info(`Updated photo ${photoData.id} with transform data`);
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
            
            // Restore slot bounds and movement restrictions
            if (activeObjectAny.slotBounds) {
              newFabricImage.set('slotBounds', activeObjectAny.slotBounds);
              
              // Override containsPoint to restrict selection to slot boundaries only
              newFabricImage.containsPoint = function(point) {
                const bounds = this.slotBounds;
                if (!bounds) return false;
                
                return point.x >= bounds.left && 
                       point.x <= bounds.left + bounds.width &&
                       point.y >= bounds.top && 
                       point.y <= bounds.top + bounds.height;
              };
              
              // Restore movement constraints
              newFabricImage.on('moving', function() {
                const bounds = this.slotBounds;
                if (!bounds) return;
                
                const objWidth = this.width * this.scaleX;
                const objHeight = this.height * this.scaleY;
                
                const minLeft = bounds.left - objWidth + bounds.width;
                const maxLeft = bounds.left;
                const minTop = bounds.top - objHeight + bounds.height;
                const maxTop = bounds.top;
                
                if (this.left > maxLeft) this.left = maxLeft;
                if (this.left < minLeft) this.left = minLeft;
                if (this.top > maxTop) this.top = maxTop;
                if (this.top < minTop) this.top = minTop;
              });
            }
          }
          
          fabricCanvas.remove(activeObject);
          fabricCanvas.add(newFabricImage);
          fabricCanvas.setActiveObject(newFabricImage);
          fabricCanvas.renderAll();
          
          // Update local state
          setSelectedPhoto(prev => prev ? { ...prev, image_url: publicUrl } : null);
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
    
    // Create placeholder slots for the template - use actual canvas dimensions
    const canvasWidth = 384;
    const canvasHeight = 384;
    
    template.slots.forEach((slot, index) => {
      const slotWidth = slot.width;
      const slotHeight = slot.height;
      const slotX = slot.x;
      const slotY = slot.y;
      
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
        fontSize: 32,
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
        // Remove placeholder and plus text for this slot
        const objects = fabricCanvas.getObjects();
        objects.forEach(obj => {
          const objAny = obj as any;
          if (objAny.slotIndex === selectedSlotIndex && objAny.isPlaceholder) {
            fabricCanvas.remove(obj);
          }
          // Remove plus text that's positioned in this slot
          if (objAny.isPlaceholderText) {
            const expectedX = slot.x + slot.width / 2;
            const expectedY = slot.y + slot.height / 2;
            if (Math.abs(obj.left! - expectedX) < 5 && Math.abs(obj.top! - expectedY) < 5) {
              fabricCanvas.remove(obj);
            }
          }
        });

        // Add image to canvas
        const imgElement = new Image();
        imgElement.crossOrigin = 'anonymous';
        
        imgElement.onload = () => {
          const canvasWidth = 384; // Match actual canvas size
          const canvasHeight = 384;
          const slotWidth = slot.width; // Slots are already in pixels, not percentages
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
            hasControls: false, // Disable resize controls to prevent breaking slot bounds
            hasBorders: true,
            lockMovementX: false,
            lockMovementY: false,
            hoverCursor: 'move',
            moveCursor: 'move',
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
          
          // Add strict movement constraints to keep within slot
          fabricImage.on('moving', function() {
            const obj = this as any;
            const bounds = obj.slotBounds;
            if (!bounds) return;
            
            // Calculate the maximum movement bounds considering image size
            const imgWidth = obj.width * obj.scaleX;
            const imgHeight = obj.height * obj.scaleY;
            
            // Calculate bounds for image center (since we use center origin)
            const minLeft = bounds.left + imgWidth / 2;
            const maxLeft = bounds.left + bounds.width - imgWidth / 2;
            const minTop = bounds.top + imgHeight / 2;
            const maxTop = bounds.top + bounds.height - imgHeight / 2;
            
            // Constrain movement to keep image fully within slot
            if (obj.left < minLeft) obj.left = minLeft;
            if (obj.left > maxLeft) obj.left = maxLeft;
            if (obj.top < minTop) obj.top = minTop;
            if (obj.top > maxTop) obj.top = maxTop;
          });
          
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
            description: `Image added to slot ${selectedSlotIndex + 1}`,
          });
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
          hasControls: false, // Disable resize controls to prevent breaking slot bounds
          hasBorders: true,
          lockMovementX: false,
          lockMovementY: false,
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
        
        fabricCanvas.add(fabricImage);
        
        // Add strict movement constraints to keep within slot
        fabricImage.on('moving', function() {
          const obj = this as any;
          const bounds = obj.slotBounds;
          if (!bounds) return;
          
          // Calculate the maximum movement bounds considering image size
          const imgWidth = obj.width * obj.scaleX;
          const imgHeight = obj.height * obj.scaleY;
          
          // Calculate bounds for image center (since we use center origin)
          const minLeft = bounds.left + imgWidth / 2;
          const maxLeft = bounds.left + bounds.width - imgWidth / 2;
          const minTop = bounds.top + imgHeight / 2;
          const maxTop = bounds.top + bounds.height - imgHeight / 2;
          
          // Constrain movement to keep image fully within slot
          if (obj.left < minLeft) obj.left = minLeft;
          if (obj.left > maxLeft) obj.left = maxLeft;
          if (obj.top < minTop) obj.top = minTop;
          if (obj.top > maxTop) obj.top = maxTop;
        });
        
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
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate(`/editor/${albumId}`)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Album
              </Button>
              <div>
                <h1 className="text-2xl font-bold">
                  {pageIdx === photos.length ? "ClickBook Branding Page" : `Page ${pageIdx + 1}`}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {pageIdx === photos.length 
                    ? "Final page with ClickBook branding"
                    : `${pagePhotos.length} photo${pagePhotos.length === 1 ? '' : 's'} on this page`
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                size="sm" 
                disabled={saving}
                onClick={handleSavePage}
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? "Saving..." : "Save Page"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Tools Panel */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-4">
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
                          // Force canvas refresh when captions are toggled
                          setTimeout(() => {
                            if (fabricCanvas) {
                              loadPhotosToCanvas(fabricCanvas);
                            }
                          }, 100);
                        }}
                      />
                    </div>

                    {captionsEnabled && selectedPhoto && (
                      <div className="space-y-3">
                        <Label htmlFor="photo-caption" className="text-sm">
                          Caption for selected photo
                        </Label>
                        <Input
                          id="photo-caption"
                          value={photoCaption}
                          onChange={(e) => {
                            setPhotoCaption(e.target.value);
                            // Update canvas text in real-time as user types
                            if (currentCaptionText && fabricCanvas) {
                              currentCaptionText.set('text', e.target.value || "Click to add caption...");
                              currentCaptionText.set('fill', e.target.value ? captionColor : '#999');
                              fabricCanvas.renderAll();
                            }
                          }}
                          onBlur={updateCaption}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateCaption();
                              toast({
                                title: "Caption saved",
                                description: "Photo caption has been saved.",
                              });
                            }
                          }}
                          placeholder="Enter photo caption..."
                          className="text-sm"
                        />
                        
                        {/* Caption Font Selector */}
                        <div>
                          <Label className="text-xs mb-2 block">Caption Font</Label>
                          <div className="grid grid-cols-2 gap-1 max-h-32 overflow-y-auto border rounded p-1">
                            {fontOptions.map((font) => (
                              <button
                                key={font.value}
                                onClick={() => {
                                  setCaptionFont(font.value);
                                  if (currentCaptionText && fabricCanvas) {
                                    currentCaptionText.set('fontFamily', font.family);
                                    fabricCanvas.renderAll();
                                  }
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
                  <div className="grid grid-cols-3 gap-2">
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

              </CardContent>
            </Card>
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-3">
            <Card>
              <CardContent className="p-4">
                <div className="flex justify-center">
                  <div className="border border-gray-200 shadow-lg overflow-hidden">
                    <canvas 
                      ref={canvasRef} 
                      className="max-w-full"
                      style={{ width: '576px', height: '384px' }}
                    />
                  </div>
                </div>
                
                <div className="mt-4 text-center text-sm text-muted-foreground">
                  Click on a photo to select and edit it. Use the tools on the left to modify your photos.
                </div>
              </CardContent>
            </Card>
            
            {/* Collage Templates - Below Canvas */}
            {pageIdx !== photos.length && (
              <Card className="mt-6">
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-3">Collage Templates</h4>
                  <CollageTemplates 
                    onTemplateSelect={handleTemplateSelect}
                    onPhotoUpload={handleCollagePhotoUpload}
                    onOpenPhotoGallery={() => setCollagePhotoGalleryOpen(true)}
                  />
                </CardContent>
              </Card>
            )}
          </div>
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
import { Canvas as FabricCanvas, Image as FabricImage, Rect, Textbox } from "fabric";
import { getSlots } from "./layoutSlots";


export interface PageRenderData {
   layout?: PageLayout;
  imageUrl: string;
  transformData?: {
    left: number;
    top: number;
    scaleX: number;
    scaleY: number;
    angle?: number;
    flipX?: boolean;
    flipY?: boolean;
    version?: string;
  } | null;
  caption?: string;
  pageColor: string;
  isLastPage?: boolean;
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Renders a page to a canvas and returns it as a base64 image
 * This ensures 100% consistency between page editor, thumbnails, and 3D preview
 */
export async function renderPageToImage(data: PageRenderData): Promise<string> {
  const {
    imageUrl,
    transformData,
    caption,
    pageColor,
    isLastPage = false,
    canvasWidth = 600,
    canvasHeight = 600,
  } = data;

  return new Promise((resolve, reject) => {
    // Create temporary canvas
    const tempCanvasElement = document.createElement('canvas');
    tempCanvasElement.width = canvasWidth;
    tempCanvasElement.height = canvasHeight;

    const canvas = new FabricCanvas(tempCanvasElement, {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: pageColor,
    });

    if (isLastPage) {
      // Last page - ClickBook branding
      // Scale factor based on canvas size (base size is 600x600)
      const scaleFactor = canvasWidth / 600;
      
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

      const brandingText = new Textbox("ClickBook", {
        left: canvasWidth / 2,
        top: canvasHeight / 2 - (50 * scaleFactor),
        width: 400 * scaleFactor,
        fontSize: 48 * scaleFactor,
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
        top: canvasHeight / 2 + (30 * scaleFactor),
        width: 500 * scaleFactor,
        fontSize: 18 * scaleFactor,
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

      // Render and return with high quality
      canvas.renderAll();
      const dataUrl = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 2 });
      canvas.dispose();
      resolve(dataUrl);
      return;
    }

    // Check if this is a collage
    let parsedData = null;
    if (caption) {
      try {
        parsedData = JSON.parse(caption);
      } catch {}
    }

    // Handle collage rendering
    if (parsedData && parsedData.type === 'collage' && parsedData.version === 'collage_v1') {
      const template = parsedData.template;
      const images = parsedData.images || [];
      
      // Scale from 600x600 base to target canvas size
      const scaleFromBase = canvasWidth / 600;
      
      // Load all images in the collage
      const imagePromises = images.map((imgData: any) => {
        return new Promise((resolveImg) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolveImg({ img, imgData });
          img.onerror = () => resolveImg(null);
          img.src = imgData.imageUrl;
        });
      });
      
      Promise.all(imagePromises).then((loadedImages) => {
        try {
          // Add each image to its slot
          loadedImages.forEach((loaded: any) => {
            if (!loaded) return;
            
            const { img, imgData } = loaded;
            const td = imgData.transformData;
            const sb = imgData.slotBounds;
            
            // Create fabric image with saved transformations
            const fabricImage = new FabricImage(img, {
              left: td.left * scaleFromBase,
              top: td.top * scaleFromBase,
              scaleX: td.scaleX * scaleFromBase,
              scaleY: td.scaleY * scaleFromBase,
              angle: td.angle || 0,
              flipX: td.flipX || false,
              flipY: td.flipY || false,
              originX: td.originX || 'center',
              originY: td.originY || 'center',
              selectable: false,
              evented: false,
            });
            
            fabricImage.set({
              imageSmoothing: true,
              imageSmoothingEnabled: true,
            });
            
            // Add clipping to slot bounds
            if (sb) {
              const clipPath = new Rect({
                left: sb.left * scaleFromBase,
                top: sb.top * scaleFromBase,
                width: sb.width * scaleFromBase,
                height: sb.height * scaleFromBase,
                absolutePositioned: true,
              });
              fabricImage.clipPath = clipPath;
            }
            
            canvas.add(fabricImage);
          });
          
          // Add subtle slot borders for visual clarity
          template.slots.forEach((slot: any) => {
            const slotRect = new Rect({
              left: slot.x * scaleFromBase,
              top: slot.y * scaleFromBase,
              width: slot.width * scaleFromBase,
              height: slot.height * scaleFromBase,
              fill: 'transparent',
              stroke: '#ffffff',
              strokeWidth: 2,
              selectable: false,
              evented: false,
            });
            canvas.add(slotRect);
          });
          
          // Render and return
          canvas.renderAll();
          const dataUrl = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 2 });
          canvas.dispose();
          resolve(dataUrl);
        } catch (error) {
          canvas.dispose();
          reject(error);
        }
      }).catch((error) => {
        canvas.dispose();
        reject(error);
      });
      
      return; // Exit early, collage handled
    }

    if (!imageUrl) {
      // Empty page with high quality
      canvas.renderAll();
      const dataUrl = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 2 });
      canvas.dispose();
      resolve(dataUrl);
      return;
    }

    // Load image
    const imgElement = new Image();
    imgElement.crossOrigin = 'anonymous';

    imgElement.onload = () => {
      try {
      let fabricImage;

      if (transformData) {
        // Restore saved transformations with version handling
        let versionScaleFactorX = 1;
        let versionScaleFactorY = 1;
        
        if (transformData.version === "v4" || transformData.version === "v3") {
          // v4 and v3: coordinates already in base 600x600
          versionScaleFactorX = 1;
          versionScaleFactorY = 1;
        } else if (transformData.version === "v2") {
          // v2: convert from 576x384 to base 600x600
          versionScaleFactorX = 600 / 576;
          versionScaleFactorY = 600 / 384;
        } else {
          // old: convert from 384x384 to base 600x600
          versionScaleFactorX = 600 / 384;
          versionScaleFactorY = 600 / 384;
        }
        
        // Scale from base 600x600 to target canvas size
        const canvasScaleX = canvasWidth / 600;
        const canvasScaleY = canvasHeight / 600;

        fabricImage = new FabricImage(imgElement, {
          left: transformData.left * versionScaleFactorX * canvasScaleX,
          top: transformData.top * versionScaleFactorY * canvasScaleY,
          scaleX: transformData.scaleX * canvasScaleX,
          scaleY: transformData.scaleY * canvasScaleY,
          angle: transformData.angle || 0,
          flipX: transformData.flipX || false,
          flipY: transformData.flipY || false,
          selectable: false,
          evented: false,
        });
        } else {
          // Default placement for new photos with proportional margins
          const marginPercentage = 0.01; // 1% margin
          const margin = Math.max(5, canvasWidth * marginPercentage); // minimum 5px
          const maxWidth = canvasWidth - (margin * 2); // margin on both sides
          const maxHeight = canvasHeight - (margin * 2); // margin on top/bottom

          const scaleX = maxWidth / imgElement.width;
          const scaleY = maxHeight / imgElement.height;
          const scale = Math.min(scaleX, scaleY);

          fabricImage = new FabricImage(imgElement, {
            left: (canvasWidth - imgElement.width * scale) / 2,
            top: (canvasHeight - imgElement.height * scale) / 2,
            scaleX: scale,
            scaleY: scale,
            selectable: false,
            evented: false,
          });
        }

        canvas.add(fabricImage);

        // Add caption if present
        if (caption) {
          const captionText = new Textbox(caption, {
            left: canvasWidth / 2,
            top: canvasHeight - 40,
            width: canvasWidth - 40,
            fontSize: 14,
            fontFamily: 'Arial',
            fill: '#000000',
            textAlign: 'center',
            originX: 'center',
            originY: 'center',
            selectable: false,
            evented: false,
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
          });
          canvas.add(captionText);
        }

        // Render and return with high quality
        canvas.renderAll();
        const dataUrl = canvas.toDataURL({ format: 'png', quality: 1.0, multiplier: 2 });
        canvas.dispose();
        resolve(dataUrl);
      } catch (error) {
        canvas.dispose();
        reject(error);
      }
    };

    imgElement.onerror = () => {
      canvas.dispose();
      reject(new Error('Failed to load image'));
    };

    imgElement.src = imageUrl;
  });
}

/**
 * Parse caption data from the saved format
 */
export function parseCaptionData(caption: string | null | undefined): {
  transformData: any | null;
  actualCaption: string;
  isCollage?: boolean;
  collageData?: any;
} {
  if (!caption) {
    return { transformData: null, actualCaption: '' };
  }

  try {
    const savedData = JSON.parse(caption);
    
    // Check if it's a collage
    if (savedData.type === 'collage' && savedData.version === 'collage_v1') {
      return {
        transformData: null,
        actualCaption: savedData.caption || '',
        isCollage: true,
        collageData: savedData,
      };
    }
    
    // Regular photo with canvas data
    if (savedData.canvasData) {
      return {
        transformData: savedData.canvasData,
        actualCaption: savedData.caption || '',
      };
    } else {
      return { transformData: null, actualCaption: caption };
    }
  } catch {
    return { transformData: null, actualCaption: caption };
  }
}


type LayoutItem = {
  imageUrl?: string;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
};

type PageLayout = {
  template: string;
  backgroundColor?: string;
  items: LayoutItem[];
};




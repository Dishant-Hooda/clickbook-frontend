import React, { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface CropModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onCropComplete: (croppedImageUrl: string) => void;
}

export const CropModal = ({ isOpen, onClose, imageUrl, onCropComplete }: CropModalProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cropArea, setCropArea] = useState({ x: 50, y: 50, width: 200, height: 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<string>('');
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  const handleImageLoad = useCallback(() => {
    if (!canvasRef.current || !imageRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    
    // Set canvas size to fit container while maintaining aspect ratio
    const containerWidth = 500;
    const containerHeight = 400;
    const aspectRatio = img.width / img.height;
    
    let canvasWidth, canvasHeight;
    if (aspectRatio > containerWidth / containerHeight) {
      canvasWidth = containerWidth;
      canvasHeight = containerWidth / aspectRatio;
    } else {
      canvasHeight = containerHeight;
      canvasWidth = containerHeight * aspectRatio;
    }
    
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    
    // Set initial crop area to a reasonable size in center
    setCropArea({
      x: canvasWidth * 0.15,
      y: canvasHeight * 0.15,
      width: canvasWidth * 0.7,
      height: canvasHeight * 0.7
    });
    
    setImageLoaded(true);
    drawCanvas();
  }, []);

  const drawCanvas = useCallback(() => {
    if (!canvasRef.current || !imageRef.current || !imageLoaded) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const img = imageRef.current;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    // Draw overlay (darkened area outside crop)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Clear crop area
    ctx.clearRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
    
    // Redraw image in crop area
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    // Draw crop border
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(cropArea.x, cropArea.y, cropArea.width, cropArea.height);
    
    // Draw corner and edge handles
    const handleSize = 12;
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    
    // Corner handles
    const corners = [
      { x: cropArea.x - handleSize/2, y: cropArea.y - handleSize/2, cursor: 'nw-resize', handle: 'nw' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y - handleSize/2, cursor: 'ne-resize', handle: 'ne' },
      { x: cropArea.x - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, cursor: 'sw-resize', handle: 'sw' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, cursor: 'se-resize', handle: 'se' }
    ];
    
    // Edge handles
    const edges = [
      { x: cropArea.x + cropArea.width/2 - handleSize/2, y: cropArea.y - handleSize/2, cursor: 'n-resize', handle: 'n' },
      { x: cropArea.x + cropArea.width/2 - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, cursor: 's-resize', handle: 's' },
      { x: cropArea.x - handleSize/2, y: cropArea.y + cropArea.height/2 - handleSize/2, cursor: 'w-resize', handle: 'w' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y + cropArea.height/2 - handleSize/2, cursor: 'e-resize', handle: 'e' }
    ];
    
    [...corners, ...edges].forEach(handle => {
      ctx.fillRect(handle.x, handle.y, handleSize, handleSize);
      ctx.strokeRect(handle.x, handle.y, handleSize, handleSize);
    });
  }, [cropArea, imageLoaded]);

  const getHandleAtPosition = (x: number, y: number) => {
    const handleSize = 12;
    const tolerance = 6;
    
    // Check corner handles
    const corners = [
      { x: cropArea.x - handleSize/2, y: cropArea.y - handleSize/2, handle: 'nw' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y - handleSize/2, handle: 'ne' },
      { x: cropArea.x - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, handle: 'sw' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, handle: 'se' }
    ];
    
    // Check edge handles
    const edges = [
      { x: cropArea.x + cropArea.width/2 - handleSize/2, y: cropArea.y - handleSize/2, handle: 'n' },
      { x: cropArea.x + cropArea.width/2 - handleSize/2, y: cropArea.y + cropArea.height - handleSize/2, handle: 's' },
      { x: cropArea.x - handleSize/2, y: cropArea.y + cropArea.height/2 - handleSize/2, handle: 'w' },
      { x: cropArea.x + cropArea.width - handleSize/2, y: cropArea.y + cropArea.height/2 - handleSize/2, handle: 'e' }
    ];
    
    for (const handle of [...corners, ...edges]) {
      if (x >= handle.x - tolerance && x <= handle.x + handleSize + tolerance &&
          y >= handle.y - tolerance && y <= handle.y + handleSize + tolerance) {
        return handle.handle;
      }
    }
    
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Check if clicking on a resize handle
    const handle = getHandleAtPosition(x, y);
    if (handle) {
      setIsResizing(true);
      setResizeHandle(handle);
      setDragStart({ x, y });
      return;
    }
    
    // Check if click is inside crop area for dragging
    if (x >= cropArea.x && x <= cropArea.x + cropArea.width &&
        y >= cropArea.y && y <= cropArea.y + cropArea.height) {
      setIsDragging(true);
      setDragStart({ x: x - cropArea.x, y: y - cropArea.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Change cursor based on position
    if (!isDragging && !isResizing) {
      const handle = getHandleAtPosition(x, y);
      if (handle) {
        const cursorMap: { [key: string]: string } = {
          'nw': 'nw-resize', 'ne': 'ne-resize', 'sw': 'sw-resize', 'se': 'se-resize',
          'n': 'n-resize', 's': 's-resize', 'w': 'w-resize', 'e': 'e-resize'
        };
        canvasRef.current.style.cursor = cursorMap[handle];
      } else if (x >= cropArea.x && x <= cropArea.x + cropArea.width &&
                 y >= cropArea.y && y <= cropArea.y + cropArea.height) {
        canvasRef.current.style.cursor = 'move';
      } else {
        canvasRef.current.style.cursor = 'default';
      }
    }
    
    if (isResizing) {
      const deltaX = x - dragStart.x;
      const deltaY = y - dragStart.y;
      
      setCropArea(prev => {
        let newCrop = { ...prev };
        
        switch (resizeHandle) {
          case 'nw':
            newCrop = {
              x: Math.max(0, prev.x + deltaX),
              y: Math.max(0, prev.y + deltaY),
              width: Math.max(10, prev.width - deltaX),
              height: Math.max(10, prev.height - deltaY)
            };
            break;
          case 'ne':
            newCrop = {
              ...prev,
              y: Math.max(0, prev.y + deltaY),
              width: Math.max(10, prev.width + deltaX),
              height: Math.max(10, prev.height - deltaY)
            };
            break;
          case 'sw':
            newCrop = {
              x: Math.max(0, prev.x + deltaX),
              y: prev.y,
              width: Math.max(10, prev.width - deltaX),
              height: Math.max(10, prev.height + deltaY)
            };
            break;
          case 'se':
            newCrop = {
              ...prev,
              width: Math.max(10, prev.width + deltaX),
              height: Math.max(10, prev.height + deltaY)
            };
            break;
          case 'n':
            newCrop = {
              ...prev,
              y: Math.max(0, prev.y + deltaY),
              height: Math.max(10, prev.height - deltaY)
            };
            break;
          case 's':
            newCrop = {
              ...prev,
              height: Math.max(10, prev.height + deltaY)
            };
            break;
          case 'w':
            newCrop = {
              x: Math.max(0, prev.x + deltaX),
              y: prev.y,
              width: Math.max(10, prev.width - deltaX),
              height: prev.height
            };
            break;
          case 'e':
            newCrop = {
              ...prev,
              width: Math.max(10, prev.width + deltaX)
            };
            break;
        }
        
        // Ensure crop area stays within canvas bounds
        if (canvasRef.current) {
          newCrop.x = Math.max(0, Math.min(newCrop.x, canvasRef.current.width - newCrop.width));
          newCrop.y = Math.max(0, Math.min(newCrop.y, canvasRef.current.height - newCrop.height));
          newCrop.width = Math.min(newCrop.width, canvasRef.current.width - newCrop.x);
          newCrop.height = Math.min(newCrop.height, canvasRef.current.height - newCrop.y);
        }
        
        return newCrop;
      });
      
      setDragStart({ x, y });
    } else if (isDragging) {
      const newX = Math.max(0, Math.min(x - dragStart.x, canvasRef.current.width - cropArea.width));
      const newY = Math.max(0, Math.min(y - dragStart.y, canvasRef.current.height - cropArea.height));
      
      setCropArea(prev => ({ ...prev, x: newX, y: newY }));
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeHandle('');
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'default';
    }
  };

  const applyCrop = async () => {
    if (!canvasRef.current || !imageRef.current) return;
    
    const canvas = canvasRef.current;
    const img = imageRef.current;
    
    // Create a new canvas for the cropped image
    const croppedCanvas = document.createElement('canvas');
    const croppedCtx = croppedCanvas.getContext('2d');
    if (!croppedCtx) return;
    
    // Calculate the actual crop coordinates relative to the original image
    const scaleX = img.naturalWidth / canvas.width;
    const scaleY = img.naturalHeight / canvas.height;
    
    const actualCropX = cropArea.x * scaleX;
    const actualCropY = cropArea.y * scaleY;
    const actualCropWidth = cropArea.width * scaleX;
    const actualCropHeight = cropArea.height * scaleY;
    
    croppedCanvas.width = actualCropWidth;
    croppedCanvas.height = actualCropHeight;
    
    // Draw the cropped portion
    croppedCtx.drawImage(
      img,
      actualCropX, actualCropY, actualCropWidth, actualCropHeight,
      0, 0, actualCropWidth, actualCropHeight
    );
    
    // Convert to blob and create URL
    croppedCanvas.toBlob((blob) => {
      if (blob) {
        const croppedUrl = URL.createObjectURL(blob);
        onCropComplete(croppedUrl);
        onClose();
      }
    }, 'image/jpeg', 0.9);
  };

  // Redraw canvas when crop area changes
  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crop Photo</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            Drag the crop area to move it. Drag the blue handles to resize it exactly how you want.
          </div>
          
          <div className="flex justify-center bg-gray-100 p-4 rounded-lg">
            <div className="relative">
              <img
                ref={imageRef}
                src={imageUrl}
                alt="Crop preview"
                className="hidden"
                onLoad={handleImageLoad}
                crossOrigin="anonymous"
              />
              <canvas
                ref={canvasRef}
                className="border border-gray-300 rounded cursor-move"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              />
            </div>
          </div>
          
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              Crop area: {Math.round(cropArea.width)} × {Math.round(cropArea.height)}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={applyCrop}>
                Apply Crop
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
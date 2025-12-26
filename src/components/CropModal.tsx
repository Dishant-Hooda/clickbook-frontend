import Cropper from "react-easy-crop";
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { getCroppedImage } from "@/utils/cropImage";

type Props = {
  src: string;
  aspect?: number;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
};

export default function CropModal({
  src,
  aspect,
  onCancel,
  onConfirm,
}: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pixels, setPixels] = useState<any>(null);
  const [localAspect, setLocalAspect] = useState<number | undefined>(aspect);

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setPixels(croppedPixels);
  }, []);

  const confirm = async () => {
    if (!pixels) return;
    const blob = await getCroppedImage(src, pixels);
    onConfirm(blob);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
      <div className="bg-background w-full h-full  sm:max-w-lg rounded-none sm:rounded-xl flex flex-col">

        {/* HEADER */}
        <div className="px-4 py-3 border-b flex justify-between items-center">
          <span className="text-sm font-medium">Crop photo</span>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>

        {/* CROP AREA */}
        <div className="relative bg-black h-[60vh] min-h-[300px]">

          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={localAspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            restrictPosition={false}     // ✅ allows edge cropping
            showGrid={true}
          />
        </div>

        {/* CONTROLS */}
        <div className="p-4 space-y-4">

          {/* ZOOM SLIDER (MOBILE FRIENDLY) */}
          <div>
            <label className="text-xs text-muted-foreground">
              Zoom
            </label>
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full"
            />
          </div>

          {/* ASPECT RATIO PRESETS */}
          <div className="flex gap-2 flex-wrap">
            <Button
              size="sm"
              variant={localAspect === undefined ? "default" : "outline"}
              onClick={() => setLocalAspect(undefined)}
            >
              Free
            </Button>

            <Button
              size="sm"
              variant={localAspect === 1 ? "default" : "outline"}
              onClick={() => setLocalAspect(1)}
            >
              1:1
            </Button>

            <Button
              size="sm"
              variant={localAspect === 4 / 3 ? "default" : "outline"}
              onClick={() => setLocalAspect(4 / 3)}
            >
              4:3
            </Button>

            <Button
              size="sm"
              variant={localAspect === 16 / 9 ? "default" : "outline"}
              onClick={() => setLocalAspect(16 / 9)}
            >
              16:9
            </Button>
          </div>

          {/* ACTIONS */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onCancel}
            >
              Cancel
            </Button>

            <Button
              className="flex-1"
              onClick={confirm}
            >
              Crop & Replace
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

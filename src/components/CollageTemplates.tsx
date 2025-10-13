import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface CollageTemplate {
  id: string;
  name: string;
  slots: {
    x: number;
    y: number;
    width: number;
    height: number;
  }[];
}

interface CollageTemplatesProps {
  onTemplateSelect: (template: CollageTemplate) => void;
  onPhotoUpload: (files: FileList) => void;
  onOpenPhotoGallery: () => void;
}

const COLLAGE_TEMPLATES: CollageTemplate[] = [
  {
    id: "2x2-grid",
    name: "2x2 Grid",
    slots: [
      { x: 0, y: 0, width: 288, height: 192 },
      { x: 288, y: 0, width: 288, height: 192 },
      { x: 0, y: 192, width: 288, height: 192 },
      { x: 288, y: 192, width: 288, height: 192 },
    ]
  },
  {
    id: "main-plus-two",
    name: "Main + Two",
    slots: [
      { x: 0, y: 0, width: 384, height: 384 },
      { x: 384, y: 0, width: 192, height: 192 },
      { x: 384, y: 192, width: 192, height: 192 },
    ]
  },
  {
    id: "three-vertical",
    name: "Three Vertical",
    slots: [
      { x: 0, y: 0, width: 192, height: 384 },
      { x: 192, y: 0, width: 192, height: 384 },
      { x: 384, y: 0, width: 192, height: 384 },
    ]
  },
  {
    id: "split-horizontal",
    name: "Split Horizontal",
    slots: [
      { x: 0, y: 0, width: 576, height: 192 },
      { x: 0, y: 192, width: 576, height: 192 },
    ]
  },
  {
    id: "corner-focus",
    name: "Corner Focus",
    slots: [
      { x: 0, y: 0, width: 288, height: 192 },
      { x: 288, y: 0, width: 144, height: 192 },
      { x: 432, y: 0, width: 144, height: 192 },
      { x: 0, y: 192, width: 144, height: 192 },
      { x: 144, y: 192, width: 144, height: 192 },
      { x: 288, y: 192, width: 144, height: 192 },
      { x: 432, y: 192, width: 144, height: 192 },
    ]
  }
];

export const CollageTemplates = ({ onTemplateSelect, onPhotoUpload, onOpenPhotoGallery }: CollageTemplatesProps) => {
  const { toast } = useToast();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onPhotoUpload(files);
      // Reset the input
      event.target.value = '';
    }
  };

  const renderTemplatePreview = (template: CollageTemplate) => {
    return (
      <div className="relative w-24 h-16 bg-muted border-2 border-border overflow-hidden">
        {template.slots.map((slot, index) => (
          <div
            key={index}
            className="absolute bg-background border border-muted-foreground/20 flex items-center justify-center"
            style={{
              left: `${(slot.x / 576) * 100}%`,
              top: `${(slot.y / 384) * 100}%`,
              width: `${(slot.width / 576) * 100}%`,
              height: `${(slot.height / 384) * 100}%`,
            }}
          >
            <Plus className="h-2 w-2 text-muted-foreground" />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-medium mb-3">Collage Templates</h4>
        <div className="grid grid-cols-2 gap-2">
          {COLLAGE_TEMPLATES.map((template) => (
            <Button
              key={template.id}
              variant="outline"
              className="h-auto p-3 flex flex-col items-center gap-2 hover:bg-accent"
              onClick={() => {
                onTemplateSelect(template);
                toast({
                  title: "Template selected",
                  description: `${template.name} template applied. Upload photos to fill the slots.`,
                });
              }}
            >
              {renderTemplatePreview(template)}
              <span className="text-xs font-medium">{template.name}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start"
          onClick={onOpenPhotoGallery}
        >
          <Upload className="h-4 w-4 mr-2" />
          Add Photos to Slots
        </Button>
        <p className="text-xs text-muted-foreground">
          Select a template above first, then click slots to add photos
        </p>
      </div>

      <div className="space-y-2">
        <Button 
          variant="outline" 
          size="sm" 
          className="w-full justify-start"
          onClick={() => onTemplateSelect({ id: "custom", name: "Custom", slots: [] })}
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Custom Collage
        </Button>
        <p className="text-xs text-muted-foreground">
          Add photos manually to create your own layout
        </p>
      </div>
    </div>
  );
};
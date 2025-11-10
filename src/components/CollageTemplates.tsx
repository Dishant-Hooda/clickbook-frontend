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
      { x: 0, y: 0, width: 300, height: 300 },
      { x: 300, y: 0, width: 300, height: 300 },
      { x: 0, y: 300, width: 300, height: 300 },
      { x: 300, y: 300, width: 300, height: 300 },
    ]
  },
  {
    id: "main-plus-two",
    name: "Main + Two",
    slots: [
      { x: 0, y: 0, width: 400, height: 400 },
      { x: 400, y: 0, width: 200, height: 200 },
      { x: 400, y: 200, width: 200, height: 200 },
    ]
  },
  {
    id: "three-vertical",
    name: "Three Vertical",
    slots: [
      { x: 0, y: 0, width: 200, height: 600 },
      { x: 200, y: 0, width: 200, height: 600 },
      { x: 400, y: 0, width: 200, height: 600 },
    ]
  },
  {
    id: "split-horizontal",
    name: "Split Horizontal",
    slots: [
      { x: 0, y: 0, width: 600, height: 300 },
      { x: 0, y: 300, width: 600, height: 300 },
    ]
  },
  {
    id: "corner-focus",
    name: "Corner Focus",
    slots: [
      { x: 0, y: 0, width: 300, height: 300 },
      { x: 300, y: 0, width: 150, height: 300 },
      { x: 450, y: 0, width: 150, height: 300 },
      { x: 0, y: 300, width: 150, height: 300 },
      { x: 150, y: 300, width: 150, height: 300 },
      { x: 300, y: 300, width: 150, height: 300 },
      { x: 450, y: 300, width: 150, height: 300 },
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
      <div className="relative w-24 h-24 bg-muted border-2 border-border overflow-hidden">
        {template.slots.map((slot, index) => (
          <div
            key={index}
            className="absolute bg-background border border-muted-foreground/20 flex items-center justify-center"
            style={{
              left: `${(slot.x / 600) * 100}%`,
              top: `${(slot.y / 600) * 100}%`,
              width: `${(slot.width / 600) * 100}%`,
              height: `${(slot.height / 600) * 100}%`,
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

    </div>
  );
};
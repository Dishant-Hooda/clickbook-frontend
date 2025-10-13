import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Edit3, Eye, Trash2, Calendar, Image } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { BookPreview } from "./BookPreview";

type Album = Tables<"photo_albums">;
type AlbumPhoto = Tables<"album_photos">;

interface AlbumWithPhotos extends Album {
  photos: AlbumPhoto[];
  photoCount: number;
}

interface CartItemProps {
  album: AlbumWithPhotos;
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}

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
];

export const CartItem = ({ album, isSelected, onSelect, onEdit, onDelete }: CartItemProps) => {
  const [previewOpen, setPreviewOpen] = useState(false);
  
  // Parse album description for styling options
  const albumConfig = album.description ? JSON.parse(album.description) : {};
  const selectedColor = albumConfig.color || 'shield';
  const selectedFont = albumConfig.font || 'whimsical';
  const albumDate = albumConfig.date || album.created_at?.split('T')[0];

  const currentColorData = colorOptions.find(c => c.value === selectedColor);
  const currentColor = currentColorData?.color || '#1E40AF';
  const coverPhoto = album.photos[0];

  return (
    <>
      <Card className="overflow-hidden transition-all hover:shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-start gap-6">
            {/* Selection Checkbox */}
            <div className="flex items-center pt-2">
              <Checkbox
                checked={isSelected}
                onCheckedChange={onSelect}
                className="w-5 h-5"
              />
            </div>

            {/* Album Thumbnail */}
            <div className="flex-shrink-0">
              <div 
                className="w-24 h-32 rounded-lg shadow-lg overflow-hidden border-2 border-white"
                style={{
                  background: `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
                }}
              >
                <div className="p-2 h-full flex flex-col">
                  <div className="text-center mb-2">
                    <h4 
                      className="text-white text-xs font-bold truncate"
                      style={{ 
                        fontFamily: selectedFont === 'whimsical' ? 'cursive' : 
                                   selectedFont === 'vintage' ? 'serif' : 'fantasy' 
                      }}
                    >
                      {album.title}
                    </h4>
                  </div>
                  
                  {coverPhoto && (
                    <div className="flex-1 bg-white rounded overflow-hidden">
                      <img
                        src={coverPhoto.image_url}
                        alt="Cover"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  {!coverPhoto && (
                    <div className="flex-1 bg-white/20 rounded border border-dashed border-white/40 flex items-center justify-center">
                      <Image className="h-4 w-4 text-white/60" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Album Details */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold truncate">{album.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      <Image className="h-4 w-4" />
                      {album.photoCount} photo{album.photoCount === 1 ? '' : 's'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {albumDate}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">$29.99</div>
                  <div className="text-sm text-muted-foreground">8" × 8" format</div>
                </div>
              </div>

              {/* Album Stats */}
              <div className="flex items-center gap-2 mb-4">
                <Badge variant="secondary" className="capitalize">
                  {album.collection_type}
                </Badge>
                <Badge 
                  variant="outline" 
                  style={{ 
                    borderColor: currentColor,
                    color: currentColor 
                  }}
                >
                  {currentColorData?.label} Theme
                </Badge>
                {album.is_published && (
                  <Badge variant="default">Published</Badge>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Edit3 className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={onDelete}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Book Preview Modal */}
      <BookPreview
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        album={album}
        photos={album.photos}
      />
    </>
  );
};
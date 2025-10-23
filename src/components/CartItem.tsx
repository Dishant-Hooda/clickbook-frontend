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
        <CardContent className="p-3 sm:p-6">
          <div className="flex items-start gap-2 sm:gap-6">
            {/* Selection Checkbox */}
            <div className="flex items-center pt-2">
              <Checkbox
                checked={isSelected}
                onCheckedChange={onSelect}
                className="w-4 h-4 sm:w-5 sm:h-5"
              />
            </div>

            {/* Album Thumbnail */}
            <div className="flex-shrink-0">
              <div 
                className="w-16 h-24 sm:w-24 sm:h-32 rounded-lg shadow-lg overflow-hidden border-2 border-white"
                style={{
                  background: `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
                }}
              >
                <div className="p-1 sm:p-2 h-full flex flex-col">
                  <div className="text-center mb-1 sm:mb-2">
                    <h4 
                      className="text-white text-[8px] sm:text-xs font-bold truncate"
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
                      <Image className="h-3 w-3 sm:h-4 sm:w-4 text-white/60" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Album Details */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-2 sm:mb-3">
                <div className="mb-2 sm:mb-0">
                  <h3 className="text-sm sm:text-lg font-semibold truncate">{album.title}</h3>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      <Image className="h-3 w-3 sm:h-4 sm:w-4" />
                      {album.photoCount} photo{album.photoCount === 1 ? '' : 's'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">{albumDate}</span>
                      <span className="sm:hidden">{albumDate?.split('-')[0]}</span>
                    </span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-base sm:text-lg font-bold">$29.99</div>
                  <div className="text-xs sm:text-sm text-muted-foreground">8" × 8"</div>
                </div>
              </div>

              {/* Album Stats */}
              <div className="flex items-center gap-1 sm:gap-2 mb-3 sm:mb-4 flex-wrap">
                <Badge variant="secondary" className="capitalize text-[10px] sm:text-xs px-1.5 sm:px-2">
                  {album.collection_type}
                </Badge>
                <Badge 
                  variant="outline" 
                  className="text-[10px] sm:text-xs px-1.5 sm:px-2"
                  style={{ 
                    borderColor: currentColor,
                    color: currentColor 
                  }}
                >
                  {currentColorData?.label}
                </Badge>
                {album.is_published && (
                  <Badge variant="default" className="text-[10px] sm:text-xs px-1.5 sm:px-2">Published</Badge>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)} className="h-7 sm:h-9 text-xs px-2 sm:px-3">
                  <Eye className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Preview</span>
                </Button>
                <Button variant="outline" size="sm" onClick={onEdit} className="h-7 sm:h-9 text-xs px-2 sm:px-3">
                  <Edit3 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
                <Button variant="outline" size="sm" onClick={onDelete} className="h-7 sm:h-9 text-xs px-2 sm:px-3">
                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Remove</span>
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
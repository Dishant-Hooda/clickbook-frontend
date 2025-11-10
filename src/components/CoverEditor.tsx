import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, Palette, Type, X, Image, Maximize2 } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";

type Album = Tables<"photo_albums">;

interface CoverEditorProps {
  isOpen: boolean;
  onClose: () => void;
  album: Album;
  coverPhoto?: string;
  onSave: (updates: {
    title: string;
    selectedFont: string;
    selectedColor: string;
    albumDate: string;
    spineTitle: string;
    showMonthTag: boolean;
    textColor: string;
    showDate: boolean;
    coverLayout: string;
  }) => void;
}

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
  { value: "soft", label: "Soft", color: "#F472B6" },
  { value: "desert", label: "Desert", color: "#A3A3A3" },
  { value: "mint", label: "Mint", color: "#10B981" },
  { value: "black", label: "Black", color: "#000000" },
  { value: "navy", label: "Navy", color: "#1E3A8A" },
  { value: "emerald", label: "Emerald", color: "#059669" },
];

const textColorOptions = [
  { value: "white", label: "White", color: "#FFFFFF" },
  { value: "black", label: "Black", color: "#000000" },
  { value: "gray", label: "Gray", color: "#6B7280" },
  { value: "gold", label: "Gold", color: "#F59E0B" },
  { value: "silver", label: "Silver", color: "#D1D5DB" },
  { value: "navy", label: "Navy", color: "#1E3A8A" },
  { value: "cream", label: "Cream", color: "#FEF3C7" },
];

const layoutOptions = [
  { 
    value: "classic", 
    label: "Title on Top", 
    description: "Title at top, image below",
  },
  { 
    value: "cover", 
    label: "Cover", 
    description: "Full cover image (fills entire page)",
  },
  { 
    value: "contain", 
    label: "Contain (No Title)", 
    description: "Image contained without title",
  },
];

export const CoverEditor = ({ isOpen, onClose, album, coverPhoto, onSave }: CoverEditorProps) => {
  const [title, setTitle] = useState(album.title);
  const [selectedFont, setSelectedFont] = useState("playfair");
  const [selectedColor, setSelectedColor] = useState("shield");
  const [albumDate, setAlbumDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [spineTitle, setSpineTitle] = useState("ClickBook");
  const [showMonthTag, setShowMonthTag] = useState(false);
  const [textColor, setTextColor] = useState("white");
  const [showDate, setShowDate] = useState(true);
  const [coverLayout, setCoverLayout] = useState("classic");

  useEffect(() => {
    if (isOpen) {
      setTitle(album.title);
    }
  }, [isOpen, album.title]);

  const handleSave = () => {
    onSave({
      title,
      selectedFont,
      selectedColor,
      albumDate,
      spineTitle,
      showMonthTag,
      textColor,
      showDate,
      coverLayout,
    });
    onClose();
  };

  const selectedColorData = colorOptions.find(c => c.value === selectedColor);
  const currentColor = selectedColorData?.color || '#1E40AF';
  const selectedTextColorData = textColorOptions.find(c => c.value === textColor);
  const currentTextColor = selectedTextColorData?.color || '#FFFFFF';
  
  // Generate spine text with month tag if enabled
  const getSpineText = () => {
    if (!showMonthTag) return spineTitle;
    
    const date = new Date(albumDate);
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    
    return `${spineTitle} ${month} ${year}`;
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between text-lg sm:text-xl">
            <span>Edit Cover</span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
          {/* Cover Preview */}
          <div className="space-y-4 sm:space-y-6">
            <div className="flex justify-center overflow-x-auto">
              <div className="flex relative" style={{ minWidth: 'fit-content' }}>
                {/* Spine */}
                <div 
                  className="w-8 sm:w-16 flex items-center justify-center text-xs sm:text-sm font-bold"
                  style={{ 
                    backgroundColor: currentColor,
                    color: currentTextColor,
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed',
                    height: '300px',
                  }}
                >
                  <span className="hidden sm:inline">{getSpineText()}</span>
                  <span className="sm:hidden text-[10px]">ClickBook</span>
                </div>
                
                {/* Cover - responsive square */}
                <div 
                  className="shadow-2xl overflow-hidden border-r-4 border-white relative"
                  style={{
                    width: '300px',
                    height: '300px',
                    background: coverLayout === 'cover' || coverLayout === 'contain' 
                      ? '#FFFFFF' 
                      : `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
                  }}
                >
                  {/* Classic Layout - Title on Top */}
                  {coverLayout === 'classic' && (
                    <div className="p-4 sm:p-8 h-full flex flex-col">
                      <div className="text-center mb-4 sm:mb-8">
                        <h3 
                          className="text-2xl sm:text-5xl font-bold mb-1 sm:mb-3"
                          style={{ 
                            color: currentTextColor,
                            fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
                          }}
                        >
                          {title}
                        </h3>
                        {showDate && (
                          <p className="text-sm sm:text-2xl opacity-80" style={{ color: currentTextColor }}>
                            {albumDate}
                          </p>
                        )}
                      </div>
                      
                      {coverPhoto && (
                        <div className="flex-1 bg-white overflow-hidden shadow-lg">
                          <img
                            src={coverPhoto}
                            alt="Cover"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      
                      {!coverPhoto && (
                        <div className="flex-1 bg-white/20 border-2 border-dashed border-white/40 flex items-center justify-center">
                          <span className="text-sm sm:text-2xl opacity-60" style={{ color: currentTextColor }}>No cover image</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Cover - Full Cover Image */}
                  {coverLayout === 'cover' && (
                    <div className="relative h-full">
                      {coverPhoto ? (
                        <img
                          src={coverPhoto}
                          alt="Cover"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="h-full bg-gray-200 flex items-center justify-center">
                          <span className="text-sm sm:text-2xl text-gray-500">No cover image</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Contain - Image Only Without Title */}
                  {coverLayout === 'contain' && (
                    <div className="relative h-full bg-white p-4 sm:p-8">
                      {coverPhoto ? (
                        <img
                          src={coverPhoto}
                          alt="Cover"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="h-full bg-gray-100 flex items-center justify-center">
                          <span className="text-sm sm:text-2xl text-gray-500">No cover image</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Color Palette Preview */}
            <div className="flex justify-center">
              <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-md">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => setSelectedColor(color.value)}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 sm:border-4 transition-all ${
                      selectedColor === color.value ? 'border-gray-800 scale-110' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color.color }}
                    title={color.label}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Settings Panel */}
          <div className="space-y-4 sm:space-y-6">
            {/* Cover Layout Options */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">Cover Layout:</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  {/* Classic Layout */}
                  <button
                    onClick={() => setCoverLayout("classic")}
                    className={`border-2 rounded-lg overflow-hidden transition-all ${
                      coverLayout === 'classic' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-border/60'
                    }`}
                  >
                    <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-4">
                      <div className="w-full h-full flex flex-col gap-2">
                        <div className="h-8 bg-primary/80 rounded flex items-center justify-center">
                          <span className="text-[10px] font-semibold text-primary-foreground">Title</span>
                        </div>
                        <div className="flex-1 bg-background border-2 border-dashed border-border rounded"></div>
                      </div>
                    </div>
                    <div className="p-2.5 sm:p-3 bg-background">
                      <div className="text-xs sm:text-sm font-semibold mb-0.5">Title on Top</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">Title at top, image below</div>
                    </div>
                  </button>

                  {/* Cover Layout */}
                  <button
                    onClick={() => setCoverLayout("cover")}
                    className={`border-2 rounded-lg overflow-hidden transition-all ${
                      coverLayout === 'cover' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-border/60'
                    }`}
                  >
                    <div className="h-28 sm:h-32 bg-gradient-to-br from-primary/60 to-primary/40 flex items-center justify-center">
                      <Image className="w-8 h-8 sm:w-10 sm:h-10 text-primary-foreground/80" />
                    </div>
                    <div className="p-2.5 sm:p-3 bg-background">
                      <div className="text-xs sm:text-sm font-semibold mb-0.5">Cover</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">Full cover image</div>
                    </div>
                  </button>

                  {/* Contain Layout */}
                  <button
                    onClick={() => setCoverLayout("contain")}
                    className={`border-2 rounded-lg overflow-hidden transition-all ${
                      coverLayout === 'contain' 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-border/60'
                    }`}
                  >
                    <div className="h-28 sm:h-32 bg-muted/50 flex items-center justify-center p-6">
                      <div className="w-full h-full border-2 border-border rounded bg-background flex items-center justify-center">
                        <Maximize2 className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="p-2.5 sm:p-3 bg-background">
                      <div className="text-xs sm:text-sm font-semibold mb-0.5">Contain</div>
                      <div className="text-[10px] sm:text-xs text-muted-foreground">Image contained, no title</div>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Title and Character Count */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Book Title: ({title.length}/30)</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 30))}
                    className="w-full"
                    placeholder="Enchanting Memo"
                  />
                </div>
                <div className="mt-4">
                  <Label className="text-sm font-medium mb-2 block">Text Color:</Label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {textColorOptions.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setTextColor(color.value)}
                        className={`w-10 h-10 rounded-full border-2 transition-all flex items-center justify-center ${
                          textColor === color.value ? 'border-gray-800 scale-110' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: color.color }}
                        title={color.label}
                      >
                        {textColor === color.value && (
                          <span className="text-xs" style={{ color: color.value === 'white' || color.value === 'cream' || color.value === 'silver' ? '#000' : '#fff' }}>✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Font Options */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">Font Style:</Label>
                <div className="grid grid-cols-2 gap-2 max-h-36 sm:max-h-48 overflow-y-auto">
                  {fontOptions.map((font) => (
                    <Button
                      key={font.value}
                      variant={selectedFont === font.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedFont(font.value)}
                      className="text-xs h-auto py-2"
                      style={{ fontFamily: font.family }}
                    >
                      {font.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Date Picker */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date (Optional):
                </Label>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="showDate"
                      checked={showDate}
                      onChange={(e) => setShowDate(e.target.checked)}
                      className="rounded"
                    />
                    <Label htmlFor="showDate" className="text-sm">Show Date on Cover</Label>
                  </div>
                  {showDate && (
                    <Input
                      type="date"
                      value={albumDate}
                      onChange={(e) => setAlbumDate(e.target.value)}
                      className="w-full"
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Edit Spine Section */}
            <Card>
              <CardContent className="p-3 sm:p-4">
                <Label className="text-sm font-medium mb-3 block">EDIT SPINE</Label>
                <div 
                  className="h-12 w-full rounded flex items-center justify-center font-bold text-xs sm:text-sm mb-3"
                  style={{ 
                    backgroundColor: currentColor,
                    color: currentTextColor
                  }}
                >
                  {getSpineText()}
                </div>
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm">Title: ({spineTitle.length}/15)</Label>
                    <Input
                      value={spineTitle}
                      onChange={(e) => setSpineTitle(e.target.value.slice(0, 15))}
                      className="mt-1"
                      placeholder="Enter spine title"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="monthTag"
                      checked={showMonthTag}
                      onChange={(e) => setShowMonthTag(e.target.checked)}
                      className="rounded"
                    />
                    <Label htmlFor="monthTag" className="text-sm">Month Tag:</Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
              <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button onClick={handleSave} className="w-full sm:w-auto">
                Save Cover
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, Palette, Type, X } from "lucide-react";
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
  
  // Component starts here
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Edit Cover</span>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Cover Preview */}
          <div className="space-y-6">
            <div className="flex justify-center">
              <div className="flex relative">
                {/* Spine */}
                <div 
                  className="w-12 h-64 flex items-center justify-center text-sm font-bold"
                  style={{ 
                    backgroundColor: currentColor,
                    color: currentTextColor,
                    writingMode: 'vertical-rl',
                    textOrientation: 'mixed'
                  }}
                >
                  {getSpineText()}
                </div>
                
                {/* Cover */}
                <div 
                  className="w-80 h-64 shadow-2xl overflow-hidden border-r-4 border-white relative"
                  style={{
                    background: coverLayout === 'cover' || coverLayout === 'contain' 
                      ? '#FFFFFF' 
                      : `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
                  }}
                >
                  {/* Classic Layout - Title on Top */}
                  {coverLayout === 'classic' && (
                    <div className="p-4 h-full flex flex-col">
                      <div className="text-center mb-4">
                        <h3 
                          className="text-xl font-bold mb-1"
                          style={{ 
                            color: currentTextColor,
                            fontFamily: fontOptions.find(f => f.value === selectedFont)?.family || 'serif'
                          }}
                        >
                          {title}
                        </h3>
                        {showDate && (
                          <p className="text-xs opacity-80" style={{ color: currentTextColor }}>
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
                          <span className="text-sm opacity-60" style={{ color: currentTextColor }}>No cover image</span>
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
                          <span className="text-sm text-gray-500">No cover image</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Contain - Image Only Without Title */}
                  {coverLayout === 'contain' && (
                    <div className="relative h-full bg-white p-4">
                      {coverPhoto ? (
                        <img
                          src={coverPhoto}
                          alt="Cover"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="h-full bg-gray-100 flex items-center justify-center">
                          <span className="text-sm text-gray-500">No cover image</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Color Palette Preview */}
            <div className="flex justify-center">
              <div className="grid grid-cols-6 gap-2">
                {colorOptions.slice(0, 12).map((color) => (
                  <button
                    key={color.value}
                    onClick={() => setSelectedColor(color.value)}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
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
          <div className="space-y-6">
            {/* Cover Layout Options */}
            <Card>
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block">Cover Layout:</Label>
                <div className="grid grid-cols-3 gap-3">
                  {layoutOptions.map((layout) => (
                    <button
                      key={layout.value}
                      onClick={() => setCoverLayout(layout.value)}
                      className={`text-left border-2 rounded-lg overflow-hidden transition-all ${
                        coverLayout === layout.value 
                          ? 'border-primary bg-primary/5' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="h-24 bg-gray-100 relative">
                        {layout.value === 'classic' && coverPhoto && (
                          <div className="h-full flex flex-col" style={{ backgroundColor: currentColor }}>
                            <div className="p-1 text-center">
                              <div className="text-[6px] font-bold mb-1" style={{ color: currentTextColor }}>Title</div>
                            </div>
                            <div className="flex-1 mx-1 mb-1 bg-white/90">
                              <img src={coverPhoto} alt="" className="w-full h-full object-contain" />
                            </div>
                          </div>
                        )}
                        {layout.value === 'classic' && !coverPhoto && (
                          <div className="h-full flex flex-col" style={{ backgroundColor: currentColor }}>
                            <div className="p-1 text-center">
                              <div className="text-[6px] font-bold mb-1" style={{ color: currentTextColor }}>Title</div>
                            </div>
                            <div className="flex-1 mx-1 mb-1 bg-white/20 border border-dashed border-white/40"></div>
                          </div>
                        )}
                        {layout.value === 'cover' && coverPhoto && (
                          <img src={coverPhoto} alt="" className="w-full h-full object-cover" />
                        )}
                        {layout.value === 'cover' && !coverPhoto && (
                          <div className="h-full bg-gray-300 flex items-center justify-center">
                            <span className="text-[8px] text-gray-500">No image</span>
                          </div>
                        )}
                        {layout.value === 'contain' && coverPhoto && (
                          <div className="h-full bg-white p-1">
                            <img src={coverPhoto} alt="" className="w-full h-full object-contain" />
                          </div>
                        )}
                        {layout.value === 'contain' && !coverPhoto && (
                          <div className="h-full bg-white flex items-center justify-center">
                            <span className="text-[8px] text-gray-500">No image</span>
                          </div>
                        )}
                      </div>
                      <div className="p-2 bg-white">
                        <div className="text-xs font-semibold mb-0.5">{layout.label}</div>
                        <div className="text-[10px] text-muted-foreground">{layout.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Title and Character Count */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-sm font-medium">Book Title : ({title.length}/50)</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 50))}
                    className="flex-1 ml-4"
                    placeholder="Enchanting Memo"
                  />
                </div>
                <div className="mt-3">
                  <Label className="text-sm font-medium mb-2 block">Text Color:</Label>
                  <div className="grid grid-cols-4 gap-2">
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
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block">Font Style:</Label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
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
              <CardContent className="p-4">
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
              <CardContent className="p-4">
                <Label className="text-sm font-medium mb-3 block">EDIT SPINE</Label>
                <div 
                  className="h-12 w-full rounded flex items-center justify-center font-bold text-sm mb-3"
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
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                Save Cover
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
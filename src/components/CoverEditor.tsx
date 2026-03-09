import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar } from "lucide-react";

type Album = {
  id: number | string;
  title: string;
};

interface CoverEditorProps {
  isOpen: boolean;
  onClose: () => void;
  album: Album;
  coverPhoto?: string;

  selectedColor: string;
  selectedFont: string;
  albumDate: string;
  spineTitle: string;
  showMonthTag: boolean;
  textColor: string;
  showDate: boolean;
  coverLayout: string;

  onLiveChange?: (data: Partial<{
    selectedColor: string;
    selectedFont: string;
    albumDate: string;
    spineTitle: string;
    showMonthTag: boolean;
    textColor: string;
    showDate: boolean;
    coverLayout: string;
  }>) => void;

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

export const CoverEditor = ({
  isOpen,
  onClose,
  album,
  coverPhoto,
  selectedColor: initialColor,
  selectedFont: initialFont,
  albumDate: initialDate,
  spineTitle: initialSpine,
  showMonthTag: initialMonth,
  textColor: initialText,
  showDate: initialShowDate,
  coverLayout: initialLayout,
  onLiveChange,
  onSave,
}: CoverEditorProps) => {
  const [title, setTitle] = useState(album.title);
  const [selectedFont, setSelectedFont] = useState(initialFont);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [albumDate, setAlbumDate] = useState(initialDate);
  const [spineTitle, setSpineTitle] = useState(initialSpine);
  const [showMonthTag, setShowMonthTag] = useState(initialMonth);
  const [textColor, setTextColor] = useState(initialText);
  const [showDate, setShowDate] = useState(initialShowDate);
  const [coverLayout, setCoverLayout] = useState(initialLayout);

  useEffect(() => {
    if (isOpen) {
      setSelectedFont(initialFont);
      setSelectedColor(initialColor);
      setAlbumDate(initialDate);
      setSpineTitle(initialSpine);
      setShowMonthTag(initialMonth);
      setTextColor(initialText);
      setShowDate(initialShowDate);
      setCoverLayout(initialLayout);
      setTitle(album.title);
    }
  }, [isOpen, initialFont, initialColor, initialDate, initialSpine, initialMonth, initialText, initialShowDate, initialLayout, album.title]);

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

  const currentColor = colorOptions.find((c) => c.value === selectedColor)?.color || "#1E40AF";
  const currentTextColor = textColorOptions.find((c) => c.value === textColor)?.color || "#FFFFFF";

  const getSpineText = () => {
    if (!spineTitle) return "";
    const date = new Date(albumDate);

    let month = "";
    let year = "";

    if (showMonthTag) {
      month = date.toLocaleString("default", { month: "long" });
    }
    if (showDate) {
      year = date.getFullYear().toString();
    }

    // Add spacing intelligently
    const dateText = [month, year].filter(Boolean).join(" ");
    if (!dateText) return spineTitle;

    return `${spineTitle} ${dateText}`; // ✅ always add one space
  };


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl font-semibold text-center w-full">
            Edit Cover
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* === LEFT SIDE: PREVIEW === */}
          <div className="space-y-6">
            <div className="flex justify-center overflow-x-auto">
              <div className="flex relative" style={{ minWidth: "fit-content" }}>
                {/* Spine */}
                <div
                  className="w-8 sm:w-16 flex items-center justify-center text-xs sm:text-sm font-bold"
                  style={{
                    backgroundColor: currentColor,
                    color: currentTextColor,
                    writingMode: "vertical-rl",
                    textOrientation: "mixed",
                    height: "300px",
                    lineHeight: "1.2", // ✅ tighter spacing
                    wordBreak: "break-word",
                  }}
                >
                  <span>{getSpineText()}</span>
                </div>

                {/* Cover Preview */}
                <div
                  className="shadow-2xl overflow-hidden border-r-4 border-white relative"
                  style={{
                    width: "300px",
                    height: "300px",
                    background:
                      coverLayout === "cover" || coverLayout === "contain"
                        ? "#FFFFFF"
                        : `linear-gradient(135deg, ${currentColor}, ${currentColor}dd)`,
                  }}
                >
                  {coverLayout === "classic" && (
                    <div className="p-4 h-full flex flex-col">
                      <div className="text-center mb-3">
                        <h3
                          className="text-2xl font-bold mb-1"
                          style={{
                            color: currentTextColor,
                            fontFamily: fontOptions.find((f) => f.value === selectedFont)?.family,
                          }}
                        >
                          {title}
                        </h3>
                        {showDate && (
                          <p className="text-sm opacity-80" style={{ color: currentTextColor }}>
                            {albumDate}
                          </p>
                        )}
                      </div>
                      {coverPhoto ? (
                        <img src={coverPhoto} loading="lazy" crossOrigin="anonymous" className="w-full h-full object-contain" alt="Cover" />
                      ) : (
                        <div className="flex-1 bg-white/30 border-2 border-dashed border-white/40 flex items-center justify-center text-white/70">
                          No cover image
                        </div>
                      )}
                    </div>
                  )}
                  {coverLayout === "cover" && (
                    <img src={coverPhoto || ""} alt="Cover" crossOrigin="anonymous" loading="lazy" className="w-full h-full object-cover" />
                  )}
                  {coverLayout === "contain" && (
                    <div className="h-full bg-white flex items-center justify-center">
                      {coverPhoto ? (
                        <img src={coverPhoto} loading="lazy" crossOrigin="anonymous" alt="Cover" className="w-full h-full object-contain" />
                      ) : (
                        <div className="text-gray-400">No cover image</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Color palette */}
            <div className="flex justify-center">
              <div className="grid grid-cols-5 gap-3">
                {colorOptions.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => {
                      setSelectedColor(c.value);
                      onLiveChange?.({ selectedColor: c.value });
                    }}
                    className={`w-10 h-10 rounded-full border-2 ${selectedColor === c.value ? "border-gray-800 scale-110" : "border-gray-300"
                      }`}
                    style={{ backgroundColor: c.color }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* === RIGHT SIDE: SETTINGS === */}
          <div className="space-y-5">
            {/* Title */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label>Book Title ({title.length}/30)</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 30))}
                  placeholder="My Photo Book"
                />
              </CardContent>
            </Card>

            {/* Spine Editor ✅ */}
            {/* Spine Editor ✅ */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label>Spine Title (max 15 chars)</Label>
                <Input
                  value={spineTitle}
                  onChange={(e) => {
                    const newTitle = e.target.value.slice(0, 15); // ✅ limit length
                    setSpineTitle(newTitle);
                    onLiveChange?.({ spineTitle: newTitle });
                  }}
                  placeholder="ClickBook"
                />

                <div className="flex flex-col sm:flex-row gap-3 mt-2">
                  {/* Show Month toggle */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showMonthTag}
                      onChange={(e) => {
                        setShowMonthTag(e.target.checked);
                        onLiveChange?.({ showMonthTag: e.target.checked });
                      }}
                    />
                    <Label>Show Month</Label>
                  </div>

                  {/* Show Year toggle */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showDate}
                      onChange={(e) => {
                        setShowDate(e.target.checked);
                        onLiveChange?.({ showDate: e.target.checked });
                      }}
                    />
                    <Label>Show Year</Label>
                  </div>
                </div>
              </CardContent>
            </Card>


            {/* Font */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label>Font Style</Label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {fontOptions.map((f) => (
                    <Button
                      key={f.value}
                      variant={selectedFont === f.value ? "default" : "outline"}
                      size="sm"
                      className="text-xs h-auto py-2"
                      style={{ fontFamily: f.family }}
                      onClick={() => {
                        setSelectedFont(f.value);
                        onLiveChange?.({ selectedFont: f.value });
                      }}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Text Color */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label>Text Color</Label>
                <div className="grid grid-cols-7 gap-2">
                  {textColorOptions.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => {
                        setTextColor(c.value);
                        onLiveChange?.({ textColor: c.value });
                      }}
                      className={`w-8 h-8 rounded-full border-2 ${textColor === c.value ? "border-gray-800 scale-110" : "border-gray-300"
                        }`}
                      style={{ backgroundColor: c.color }}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Date */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Date
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showDate}
                    onChange={(e) => {
                      setShowDate(e.target.checked);
                      onLiveChange?.({ showDate: e.target.checked });
                    }}
                  />
                  <Label>Show Date</Label>
                </div>
                {showDate && (
                  <Input
                    type="date"
                    value={albumDate}
                    onChange={(e) => {
                      setAlbumDate(e.target.value);
                      onLiveChange?.({ albumDate: e.target.value });
                    }}
                  />
                )}
              </CardContent>
            </Card>

            {/* Layout */}
            <Card>
              <CardContent className="p-4 space-y-3">
                <Label>Cover Layout</Label>
                <div className="grid grid-cols-3 gap-3">
                  {["classic", "cover", "contain"].map((layout) => (
                    <Button
                      key={layout}
                      variant={coverLayout === layout ? "default" : "outline"}
                      onClick={() => {
                        setCoverLayout(layout);
                        onLiveChange?.({ coverLayout: layout });
                      }}
                    >
                      {layout.charAt(0).toUpperCase() + layout.slice(1)}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Save */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleSave}>Save Cover</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

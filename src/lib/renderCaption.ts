export function getCaptionStyles(caption: any) {
  if (!caption) return null;

  const fontMap: Record<string, string> = {
    serif: "serif",
    sans: "sans-serif",
    handwritten: "cursive",
  };

  const sizeMap: Record<string, number> = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  const shapeRadiusMap: Record<string, number> = {
    pill: 999,
    rounded: 8,
    square: 0,
  };

  const bgColor = caption.style?.bgColor ?? "#000000";
  const bgOpacity = (caption.style?.bgOpacity ?? 60) / 100;
  const shape = caption.style?.shape ?? "pill";

  return {
    text: caption.text,
    position: caption.position ?? "bottom",

    // text
    color: caption.style?.color ?? "#ffffff",
    fontFamily: fontMap[caption.style?.font ?? "serif"],
    fontSize: sizeMap[caption.style?.size ?? "md"],

    // background
    backgroundColor: bgColor,
    backgroundOpacity: bgOpacity,
    borderRadius: shapeRadiusMap[shape],
  };
}

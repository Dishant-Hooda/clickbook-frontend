import { PageLayout } from "@/types/pageLayout";

type Props = {
  caption: PageLayout["caption"];
};

const FONT_MAP = {
  serif: "font-serif",
  sans: "font-sans",
  handwritten: "font-[cursive]",
};

const SIZE_MAP = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
};
const SHAPE_MAP = {
  pill: "rounded-full",
  rounded: "rounded-md",
  square: "rounded-none",
};


function hexToRgb(hex: string) {
  const c = hex.replace("#", "");
  const bigint = parseInt(c, 16);
  return [
    (bigint >> 16) & 255,
    (bigint >> 8) & 255,
    bigint & 255,
  ].join(",");
}


export default function PageCaption({ caption }: Props) {
  if (!caption.text.trim()) return null;

  const opacity =
    caption.style.bgOpacity !== undefined
      ? caption.style.bgOpacity / 100
      : 0.6;

  return (
    <div
      className={`absolute left-0 right-0 z-40 pointer-events-none
        ${caption.position === "top" ? "top-2" : "bottom-2"}`}
    >
      <div className="mx-auto max-w-[90%] text-center">
        <span
          className={`
    inline-block px-3 py-1 backdrop-blur
    ${FONT_MAP[caption.style.font]}
    ${SIZE_MAP[caption.style.size]}
    ${SHAPE_MAP[caption.style.shape ?? "pill"]}
  `}
          style={{
            color: caption.style.color,
            backgroundColor: `rgba(
      ${hexToRgb(caption.style.bgColor ?? "#000000")},
      ${(caption.style.bgOpacity ?? 60) / 100}
    )`,
          }}
        >
          {caption.text}
        </span>

      </div>
    </div>
  );
}


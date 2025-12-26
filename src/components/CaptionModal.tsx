import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageLayout } from "@/types/pageLayout";
import { useState } from "react";

type Props = {
    value?: PageLayout["caption"];
    onClose: () => void;
    onSave: (caption?: PageLayout["caption"]) => void;
};

export default function CaptionModal({ value, onClose, onSave }: Props) {
    const [text, setText] = useState(value?.text ?? "");
    const [position, setPosition] = useState<"top" | "bottom">(
        value?.position ?? "bottom"
    );
    const [font, setFont] = useState<"serif" | "sans" | "handwritten">(
        value?.style.font ?? "serif"
    );
    const [color, setColor] = useState(value?.style.color ?? "#ffffff");
    const [size, setSize] = useState<"sm" | "md" | "lg">(
        value?.style.size ?? "md"
    );
    const [bgColor, setBgColor] = useState(
        value?.style.bgColor ?? "#000000"
    );
    const [bgOpacity, setBgOpacity] = useState(
        value?.style.bgOpacity ?? 60
    );

    const [shape, setShape] = useState<
        "pill" | "rounded" | "square"
    >(value?.style.shape ?? "pill");



    return (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
            <div className="bg-background w-full max-w-sm rounded-xl p-4 space-y-4">

                <h3 className="text-sm font-semibold">Page Caption</h3>

                {/* TEXT */}
                <div>
                    <Label className="text-xs">Caption text</Label>
                    <Input
                        maxLength={30}
                        value={text}
                        placeholder="Max 30 characters"
                        onChange={(e) => setText(e.target.value.slice(0, 30))}
                    />
                </div>

                {/* POSITION */}
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant={position === "top" ? "default" : "outline"}
                        onClick={() => setPosition("top")}
                    >
                        Top
                    </Button>
                    <Button
                        size="sm"
                        variant={position === "bottom" ? "default" : "outline"}
                        onClick={() => setPosition("bottom")}
                    >
                        Bottom
                    </Button>
                </div>

                {/* FONT */}
                <div>
                    <Label className="text-xs">Font</Label>
                    <div className="flex gap-2">
                        {["serif", "sans", "handwritten"].map((f) => (
                            <Button
                                key={f}
                                size="sm"
                                variant={font === f ? "default" : "outline"}
                                onClick={() => setFont(f as any)}
                            >
                                {f}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* SIZE */}
                <div>
                    <Label className="text-xs">Size</Label>
                    <div className="flex gap-2">
                        {["sm", "md", "lg"].map((s) => (
                            <Button
                                key={s}
                                size="sm"
                                variant={size === s ? "default" : "outline"}
                                onClick={() => setSize(s as any)}
                            >
                                {s.toUpperCase()}
                            </Button>
                        ))}
                    </div>
                </div>

                <div>
                    <Label className="text-xs">Background Shape</Label>
                    <div className="flex gap-2">
                        {[
                            { key: "pill", label: "Pill" },
                            { key: "rounded", label: "Rounded" },
                            { key: "square", label: "Square" },
                        ].map((s) => (
                            <Button
                                key={s.key}
                                size="sm"
                                variant={shape === s.key ? "default" : "outline"}
                                onClick={() => setShape(s.key as any)}
                            >
                                {s.label}
                            </Button>
                        ))}
                    </div>
                </div>


                <div>
                    <Label className="text-xs">Background Color</Label>
                    <Input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                    />
                </div>

                <div>
                    <Label className="text-xs">
                        Background Opacity ({bgOpacity}%)
                    </Label>
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={bgOpacity}
                        onChange={(e) => setBgOpacity(Number(e.target.value))}
                        className="w-full"
                    />
                </div>



                {/* COLOR */}
                <div>
                    <Label className="text-xs">Color</Label>
                    <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
                </div>

                {/* ACTIONS */}
                <div className="flex justify-between pt-2">
                    <Button variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>

                    <Button
                        onClick={() =>
                            onSave(
                                text.trim()
                                    ? {
                                        text,
                                        position,
                                        style: {
                                            font,
                                            color,
                                            size,
                                            bgColor,
                                            bgOpacity,
                                            shape,
                                        },
                                    }
                                    : undefined
                            )
                        }
                    >
                        Save
                    </Button>

                </div>
            </div>
        </div>
    );
}

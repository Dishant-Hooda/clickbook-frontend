import { useLayoutEffect, useRef, useState, useEffect } from "react";
import {
    buildCssFilter,
    FilterPreset,
    FilterAdjustments,
    DEFAULT_ADJUSTMENTS,
    resolveAdjustments,
} from "@/utils/filter";

type Props = {
    src: string;
    zoom: number;
    offsetX: number;
    offsetY: number;
    filter?: {
        preset: FilterPreset;
        adjustments: FilterAdjustments;
    };
    onMove: (dx: number, dy: number) => void;
};


export default function SlotImage({
    src,
    zoom,
    offsetX,
    offsetY,
    filter,
    onMove,
}: Props) {
    const imgRef = useRef<HTMLImageElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    
    const [isLoaded, setIsLoaded] = useState(false);
    const [dragging, setDragging] = useState(false);
    const start = useRef({ x: 0, y: 0 });
    

    /* ---------------- SAFE FILTER ---------------- */

    const resolvedAdjustments = resolveAdjustments(
        filter?.preset ?? "none",
        filter?.adjustments ?? DEFAULT_ADJUSTMENTS
    );

    const cssFilter = buildCssFilter(resolvedAdjustments);


    /* ---------------- TRANSFORM ---------------- */

    useLayoutEffect(() => {
        const img = imgRef.current;
        const container = containerRef.current;
        if (!img || !container || !isLoaded) return;

        const baseScale = Math.max(
            container.clientWidth / img.naturalWidth,
            container.clientHeight / img.naturalHeight
        );

        img.style.transform = `
      translate(-50%, -50%)
      scale(${baseScale * zoom})
      translate(${offsetX}%, ${offsetY}%)
    `;
    }, [isLoaded, zoom, offsetX, offsetY]);

    /* ---------------- DRAG ---------------- */

    const startDrag = (x: number, y: number) => {
        start.current = { x, y };
        setDragging(true);
    };

    const moveDrag = (x: number, y: number) => {
        if (!dragging || !containerRef.current) return;

        const dx =
            ((x - start.current.x) / containerRef.current.clientWidth) * 100;
        const dy =
            ((y - start.current.y) / containerRef.current.clientHeight) * 100;

        start.current = { x, y };
        onMove(dx, dy);
    };

    const endDrag = () => setDragging(false);


    useEffect(() => {

}, [cssFilter]);


    /* ---------------- RENDER ---------------- */

    return (
        <div
            ref={containerRef}
            className={`absolute inset-0 ${dragging ? "cursor-grabbing" : "cursor-grab"
                }`}
            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
            onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            onTouchStart={(e) =>
                startDrag(e.touches[0].clientX, e.touches[0].clientY)
            }
            onTouchMove={(e) =>
                moveDrag(e.touches[0].clientX, e.touches[0].clientY)
            }
            onTouchEnd={endDrag}
        >
            <img
                ref={imgRef}
                loading="lazy"
                crossOrigin="anonymous"
                src={src}
                draggable={false}
                onLoad={() => setIsLoaded(true)}
                alt=""
                className="absolute left-1/2 top-1/2 max-w-none max-h-none select-none"
                style={{
                    filter: cssFilter,
                    willChange: "transform, filter",
                }}
            />
        </div>
    );
}

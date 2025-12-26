// lib/domToImage.ts
import { toPng } from "html-to-image";

export async function domNodeToImage(
  node: HTMLElement,
  size: number
) {
  return toPng(node, {
    width: size,
    height: size,
    pixelRatio: 2, // crisp preview
    backgroundColor: "#ffffff",
  });
}

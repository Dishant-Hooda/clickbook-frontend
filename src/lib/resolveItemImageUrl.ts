const API_BASE = import.meta.env.VITE_API_BASE || "";

export function normalizeImageUrl(url?: string) {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${API_BASE}${url}`;
}

export function resolveItemImageUrl(
  item: any,
  photos: any[],
  pageIndex?: number
): string | null {
  // 1️⃣ Explicit imageUrl on layout
  if (item?.imageUrl) {
    return normalizeImageUrl(item.imageUrl);
  }

  // 2️⃣ Match photoId
  if (item?.photoId) {
    const photo = photos.find(
      (p) => Number(p.id) === Number(item.photoId)
    );
    if (photo?.image_url) {
      return normalizeImageUrl(photo.image_url);
    }
  }

  // 3️⃣ Page index fallback (critical)
  if (typeof pageIndex === "number") {
    const photo = photos[pageIndex];
    if (photo?.image_url) {
      return normalizeImageUrl(photo.image_url);
    }
  }

  return null;
}

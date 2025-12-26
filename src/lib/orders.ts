// lib/orders.ts
import { api } from "@/lib/api";

export async function getAlbumPages(albumId: number) {
  const res = await api.get(`/api/albums/${albumId}/pages/`);
  return res.data;
}

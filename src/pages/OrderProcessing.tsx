import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { renderPageForPrint } from "@/lib/renderPageForPrint";

export default function OrderProcessing() {
  const { orderId } = useParams<{ orderId: string }>();

  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<
    "idle" | "loading" | "rendering" | "uploading" | "done" | "error"
  >("idle");

  const [error, setError] = useState<string | null>(null);

  // 🔒 Prevent accidental tab close
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  useEffect(() => {
    async function run() {
      if (!orderId) return;

      try {
        setStatus("loading");

        // 1️⃣ Fetch order
        const orderRes = await api.get(`/api/orders/${orderId}/`);
        const order = orderRes.data;

        if (!order.items?.length) {
          throw new Error("Order has no items");
        }

        const firstItem = order.items[0];
        const albumId =
          firstItem.album_detail?.id ?? firstItem.album;

        if (!albumId) {
          throw new Error("Album ID missing");
        }

        // 2️⃣ Fetch photos
        const photosRes = await api.get(
          `/api/albums/${albumId}/photos/`
        );
        const photos = photosRes.data;

        // 3️⃣ Fetch pages
        const pagesRes = await api.get(
          `/api/albums/${albumId}/pages/`
        );
        const pages = pagesRes.data;

        setTotal(pages.length);
        setCurrent(0);
        setStatus("rendering");

        const albumBg =
          firstItem.album_detail?.page_background_color ??
          "#FFFFFF";

        // 4️⃣ Render + upload pages
        for (let i = 0; i < pages.length; i++) {
          setCurrent(i + 1);

          const blob = await renderPageForPrint(
            pages[i].layout,
            photos,
            pages[i].page_number,
            albumBg
          );

          setStatus("uploading");

          const fd = new FormData();
          fd.append("image", blob, `page_${i}.png`);
          fd.append("page_number", String(i));
          fd.append("total_pages", String(pages.length));

          await api.post(
            `/api/orders/${orderId}/pages/`,
            fd
          );

          setStatus("rendering");
          await new Promise(r => setTimeout(r, 200));
        }

        setStatus("done");
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Something went wrong");
        setStatus("error");
      }
    }

    run();
  }, [orderId]);

  // ---------------- UI ----------------

  const percent =
    total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center justify-center h-screen gap-6 bg-background">
      {/* Spinner */}
      {status !== "done" && status !== "error" && (
        <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      )}

      {/* Title */}
      <h1 className="text-lg font-semibold">
        {status === "loading" && "Preparing your album…"}
        {status === "rendering" && "Rendering pages…"}
        {status === "uploading" && "Uploading pages…"}
        {status === "done" && "Album ready for print 🎉"}
        {status === "error" && "Something went wrong"}
      </h1>

      {/* Progress info */}
      {status !== "done" && status !== "error" && (
        <>
          <p className="text-sm text-muted-foreground">
            Page {current} of {total}
          </p>

          <div className="w-64 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Please don’t close this tab
          </p>
        </>
      )}

      {/* Error */}
      {status === "error" && (
        <p className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

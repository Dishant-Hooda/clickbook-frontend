import React, { useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { BlogPost } from "@/types/types";
import { useFetch } from "../utils/useFetch";

const API_BASE = "https://admin.clickbook.world//api";

export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data, loading, error } = useFetch<BlogPost>(`${API_BASE}/blog/${slug}/`);

  useEffect(() => {
    if (!slug) navigate('/blogs', { replace: true });
  }, [slug, navigate]);

  if (loading) return <div className="p-4">Loading post…</div>;
  if (error) return <div className="p-4 text-red-600">Error: {error}</div>;
  if (!data) return <div className="p-4 text-slate-500">Post not found.</div>;

  const images = [data.image, data.image_2, data.image_3, data.image_4, data.image_5].filter(Boolean) as string[];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-8">
      <main className="max-w-5xl mx-auto prose prose-slate">
        <div className="mb-6">
          <Link to="/blogs" className="text-sm text-slate-500 hover:underline">← Back to all posts</Link>
        </div>

        <h1 className="text-4xl font-bold mb-2">{data.title}</h1>
        <div className="text-sm text-slate-500 mb-6">
          Published: {data.publish_date ? new Date(data.publish_date).toLocaleString() : '—'}
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {images.map((src, i) => (
              <img key={i} src={src} alt={`${data.title} ${i + 1}`} loading="lazy" className="rounded-lg w-full h-72 object-cover" />
            ))}
          </div>
        )}

        <div dangerouslySetInnerHTML={{ __html: data.content || '<p>No content.</p>' }} />

        <hr className="my-8" />

        <div className="text-sm text-slate-500">Meta: {data.meta_title || '—'}</div>
      </main>
    </div>
  );
}

// ---------------- main.tsx example ----------------
/*
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import BlogListPage from "./pages/BlogListPage";
import BlogDetailPage from "./pages/BlogDetailPage";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/blog" element={<BlogListPage />} />
        <Route path="/blog/:slug" element={<BlogDetailPage />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
*/

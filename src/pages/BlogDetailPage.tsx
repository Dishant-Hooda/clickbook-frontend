import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { BlogPost } from "@/types/types";
import { useFetch } from "@/utils/useFetch";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Twitter, Share2, Link2, Volume2, Square } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE;

export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement | null>(null);

  const { data: post, loading, error } = useFetch<BlogPost>(
    `${API_BASE}/api/blog/${slug}/`
  );

  const { data: related } = useFetch<BlogPost[]>(
    `${API_BASE}/api/blog/?limit=3&exclude=${slug}`
  );

  const [progress, setProgress] = useState(0);

  /* ---------------- READ PROGRESS BAR ---------------- */
  useEffect(() => {
    const handleScroll = () => {
      const el = contentRef.current;
      if (!el) return;

      const totalHeight = el.clientHeight - window.innerHeight;
      const current = window.scrollY;

      const percentage = Math.min(100, Math.max(0, (current / totalHeight) * 100));
      setProgress(percentage);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ---------------- Audio Narration ---------------- */
  const speak = () => {
    const plain = post?.content?.replace(/<[^>]+>/g, " ") || "";
    const utter = new SpeechSynthesisUtterance(plain);
    utter.rate = 1.05;
    speechSynthesis.cancel();
    speechSynthesis.speak(utter);
  };

  const stopSpeech = () => speechSynthesis.cancel();

  useEffect(() => {
    if (!slug) navigate("/blogs", { replace: true });
  }, [slug]);

  if (loading) return <div className="p-6">Loading…</div>;
  if (error) return <div className="p-6 text-red-600">Error: {error}</div>;
  if (!post) return <div className="p-6 text-slate-500">Post not found.</div>;

  const images = [
    post.image,
    post.image_2,
    post.image_3,
    post.image_4,
    post.image_5,
  ].filter(Boolean) as string[];

  const readingTime = Math.ceil((post.content?.length || 800) / 900);

  return (
    <>
      <Navbar />


      {/* READ PROGRESS BAR (Fixed but below navbar) */}
      <div className="fixed top-22 left-0 w-full h-[4px] bg-slate-200 z-[50]">
        <div
          className="h-full bg-emerald-600 transition-all duration-200"
          style={{ width: `${progress}%` }}
        ></div>
      </div>


      {/* 🔵 FLOATING SHARE SIDEBAR (Desktop only) */}
      <div className="hidden lg:block fixed left-10 top-1/3 z-40">
        <div className="flex flex-col gap-4">

          {/* Twitter */}
          <button
            onClick={() =>
              window.open(
                `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                  window.location.href
                )}&text=${post.title}`
              )
            }
            className="p-3 bg-white rounded-full shadow hover:shadow-xl transition"
          >
            <Twitter className="w-5 h-5 text-[#1DA1F2]" />
          </button>

          {/* Native share */}
          {navigator.share && (
            <button
              onClick={() => navigator.share({ title: post.title, url: window.location.href })}
              className="p-3 bg-white rounded-full shadow hover:shadow-xl transition"
            >
              <Share2 className="w-5 h-5 text-slate-600" />
            </button>
          )}

          {/* Copy link */}
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Link copied!");
            }}
            className="p-3 bg-white rounded-full shadow hover:shadow-xl transition"
          >
            <Link2 className="w-5 h-5 text-slate-600" />
          </button>
        </div>
      </div>

      {/* SEO TAGS */}
      <Helmet>
        <title>{post.meta_title || post.title}</title>
        <meta
          name="description"
          content={post.meta_description || post.excerpt || ""}
        />
        <meta name="keywords" content={post.meta_keywords || ""} />
        <link
          rel="canonical"
          href={post.canonical_url || window.location.href}
        />
      </Helmet>

      {/* HERO IMAGE */}
      <motion.div
        initial={{ scale: 1.2 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1 }}
        className="w-full max-w-5xl mx-auto mt-24 h-[380px] md:h-[480px] overflow-hidden shadow-xl"
      >
        <img
          src={post.image}
          crossOrigin="anonymous"
          className="w-full h-full object-cover"
        />
      </motion.div>

      <main
        ref={contentRef}
        className="pt-22 max-w-4xl mx-auto px-4 md:px-0 pb-20"
      >

        <Link to="/blogs" className="text-sm text-slate-500 hover:underline mb-5 block">
          ← Back to all posts
        </Link>

        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
          {post.title}
        </h1>

        <div className="flex items-center gap-4 text-sm text-slate-500 mb-6">
          <span>{readingTime} min read</span>
        </div>

        {/* AUDIO CONTROLS */}
        <div className="flex gap-4 mb-10">
          <button
            onClick={speak}
            className="px-4 py-2 bg-emerald-600 text-white rounded-full shadow hover:bg-emerald-700 flex items-center gap-2"
          >
            <Volume2 className="w-5 h-5" />
            Listen
          </button>

          <button
            onClick={stopSpeech}
            className="px-4 py-2 bg-slate-200 rounded-full shadow hover:bg-slate-300 flex items-center gap-2"
          >
            <Square className="w-4 h-4" />
            Stop
          </button>
        </div>

        {/* INLINE IMAGE GRID (Extra images) */}
        {images.length > 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 my-10">
            {images.slice(1).map((src, i) => (
              <img
                key={i}
                crossOrigin="anonymous"
                src={src}
                loading="lazy"
                className="rounded-xl shadow w-full h-72 object-cover"
              />
            ))}
          </div>
        )}

        {/* CONTENT */}
        <article
          className="prose prose-slate max-w-none prose-img:rounded-xl prose-img:shadow-lg prose-lg"
          dangerouslySetInnerHTML={{
            __html: post.content || "<p>No content.</p>",
          }}
        />

        {/* RELATED POSTS */}
        {related && related.length > 0 && (
          <div className="mt-20">
            <h2 className="text-2xl font-semibold mb-6">Related Posts</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to={`/blogs/${r.slug}`}
                  className="bg-white p-4 rounded-xl shadow hover:shadow-xl transition block"
                >
                  <img
                    src={r.image}
                    crossOrigin="anonymous"
                    className="w-full h-40 object-cover rounded-lg mb-3"
                  />
                  <h3 className="text-lg font-semibold">{r.title}</h3>
                  <p className="text-sm text-slate-500 mt-2 line-clamp-2">
                    {r.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}

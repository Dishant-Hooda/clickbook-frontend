
import React from "react";
import { Link } from "react-router-dom";
import { BlogPost } from "@/types/types";
import { useFetch } from "../utils/useFetch";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// const API_BASE = "https://admin.clickbook.world/api";
const API_BASE = import.meta.env.VITE_API_BASE;

export default function BlogListPage() {
  const { data, loading, error } = useFetch<BlogPost[]>(`${API_BASE}/api/blog/`);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-slate-50 text-slate-800 p-4 md:p-8 mt-24">
        <header className="max-w-5xl mx-auto mb-6">
          <h1 className="text-3xl font-bold">All Posts</h1>
        </header>

        <main className="max-w-5xl mx-auto">
          {loading && <p>Loading posts…</p>}
          {error && <p className="text-red-600">Error: {error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data?.map((post) => (
              <article
                key={post.id}
                className="bg-white  shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
              >
                <Link to={`/blogs/${post.slug}`} className="block">
                  {/* Large Image — No Rounded Corners */}
                  {post.image ? (
                    <div className="w-full h-56 md:h-64 lg:h-72 overflow-hidden">
                      <img
                        src={post.image}
                        alt={post.title}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-56 md:h-64 lg:h-72 bg-slate-200 flex items-center justify-center text-slate-500">
                      No image
                    </div>
                  )}

                  {/* Content */}
                  <div className="p-5">
                    <h2 className="text-xl font-semibold text-slate-900 leading-snug hover:text-slate-700 transition">
                      {post.title}
                    </h2>

                    <p className="text-slate-600 text-sm mt-3 line-clamp-3">
                      {post.excerpt}
                    </p>

                    {/* Footer Section */}
                    <div className="mt-5 flex items-center justify-between">
                      <time className="text-xs text-slate-400">
                        {post.publish_date ? new Date(post.publish_date).toLocaleDateString() : ""}
                      </time>

                      <span className="text-sm px-4 py-1.5 border border-slate-300 rounded-full hover:bg-slate-100 transition">
                        Read
                      </span>
                    </div>
                  </div>
                </Link>
              </article>

            ))}
          </div>

          {!loading && data && data.length === 0 && (
            <p className="mt-6 text-slate-500">No posts found.</p>
          )}
        </main>


      </div>
      <Footer />
    </>
  );
}


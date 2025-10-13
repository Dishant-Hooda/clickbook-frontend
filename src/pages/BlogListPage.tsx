
import React from "react";
import { Link } from "react-router-dom";
import { BlogPost } from "@/types/types";
import { useFetch } from "../utils/useFetch";
import Navbar from "@/components/Navbar";

const API_BASE = "https://admin.clickbook.world/api";

export default function BlogListPage() {
  const { data, loading, error } = useFetch<BlogPost[]>(`${API_BASE}/blog/`);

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
            <article key={post.id} className="bg-white rounded-2xl shadow p-4 flex flex-col">
              <Link to={`/blog/${post.slug}`} className="block">
                {post.image ? (
                  <img
                    src={post.image}
                    alt={post.title}
                    loading="lazy"
                    className="w-full h-44 object-cover rounded-xl mb-3"
                  />
                ) : (
                  <div className="w-full h-44 bg-slate-200 rounded-xl mb-3 flex items-center justify-center text-slate-500">
                    No image
                  </div>
                )}

                <h2 className="text-lg font-semibold">{post.title}</h2>
                <p className="text-sm text-slate-500 mt-2 line-clamp-3">{post.excerpt}</p>
              </Link>

              <div className="mt-auto pt-4 flex items-center justify-between">
                <time className="text-xs text-slate-400">
                  {post.publish_date ? new Date(post.publish_date).toLocaleDateString() : ''}
                </time>
                <Link
                  to={`/blogs/${post.slug}`}
                  className="text-sm px-3 py-1 border rounded-full hover:bg-slate-100"
                >
                  Read
                </Link>
              </div>
            </article>
          ))}
        </div>

        {!loading && data && data.length === 0 && (
          <p className="mt-6 text-slate-500">No posts found.</p>
        )}
      </main>

     
    </div>
    </>
  );
}


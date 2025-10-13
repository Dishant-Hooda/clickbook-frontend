export type BlogPost = {
    id: number;
    author: number;
    title: string;
    slug: string;
    excerpt?: string;
    content?: string;
    image?: string | null;
    image_2?: string | null;
    image_3?: string | null;
    image_4?: string | null;
    image_5?: string | null;
    meta_title?: string;
    meta_description?: string;
    meta_keywords?: string;
    canonical_url?: string;
    is_published?: boolean;
    publish_date?: string | null;
    created_at?: string;
    updated_at?: string;
};

export interface CategoryCardAPI {
  id: number;
  title: string;
  subtitle?: string;
  image: string;
  order?: number;
  is_active?: boolean;
  cta_text?: string;
  cta_url?: string;
}

export interface CategoryAPI {
  id: number;
  title: string;
  slug: string;
  description?: string;
  order?: number;
  is_active?: boolean;
  background_color?: string;
  accent_color?: string;
  cards: CategoryCardAPI[]; // <-- matches your returned API
}
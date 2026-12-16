import type { BlogPost } from "@/data/blogs";

const BLOG_API_URL = (
  import.meta.env.VITE_BLOG_API_URL || "https://blog.samipshah.com.np"
).replace(/\/+$/, "");

interface ApiPost {
  id: string;
  slug: string;
  title: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  imageUrl: string;
  publishedAt: string;
}

interface PostsResponse {
  ok: boolean;
  posts?: ApiPost[];
}

interface SubscribeResponse {
  ok: boolean;
  message?: string;
  error?: string;
}

const VARIANTS: BlogPost["variant"][] = ["green", "blue", "purple"];

function inferPlatform(post: ApiPost): BlogPost["platform"] {
  const haystack = `${post.slug} ${post.category} ${post.tags.join(" ")}`.toLowerCase();
  if (haystack.includes("thm") || haystack.includes("tryhackme")) {
    return "TryHackMe";
  }
  if (haystack.includes("htb") || haystack.includes("hackthebox") || haystack.includes("hack the box")) {
    return "HackTheBox";
  }
  return "Research";
}

export async function fetchLatestPosts(limit = 3): Promise<BlogPost[]> {
  const res = await fetch(`${BLOG_API_URL}/api/posts?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch posts (${res.status})`);
  }

  const data = (await res.json()) as PostsResponse;
  if (!data.ok || !Array.isArray(data.posts)) {
    return [];
  }

  return data.posts.map((post, index) => {
    const platform = inferPlatform(post);
    return {
      id: post.id,
      title: post.title,
      description: post.description || "Read the full writeup on Cyb3ritic Blog.",
      platform,
      difficulty: post.category || "Writeup",
      date: post.publishedAt.slice(0, 10),
      readTime: "Writeup",
      tags: post.tags.length > 0 ? post.tags : [platform],
      link: post.url,
      imageUrl: post.imageUrl || "/og-image.png",
      variant: VARIANTS[index % VARIANTS.length],
    };
  });
}

export async function subscribeToBlog(payload: {
  email: string;
  name?: string;
  turnstileToken?: string;
}): Promise<SubscribeResponse> {
  const res = await fetch(`${BLOG_API_URL}/api/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: payload.email,
      name: payload.name,
      source: "portfolio",
      turnstileToken: payload.turnstileToken,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as SubscribeResponse;
  if (!res.ok) {
    return {
      ok: false,
      error: data.error || "Unable to subscribe right now. Please try again.",
    };
  }

  return data;
}

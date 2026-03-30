import { NextResponse } from "next/server";
import { kv } from "@vercel/kv";

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const CACHE_KEY = "truthlens_news_feed";
const CACHE_TTL = 900; // 15 minutes in seconds

/**
 * GET /api/news
 * Fetches trending news from NewsAPI.org with Redis caching.
 */
export async function GET() {
  try {
    // 1. Check Cache (only if KV is configured)
    const isKvConfigured = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN;
    
    if (isKvConfigured) {
      const cachedData = await kv.get(CACHE_KEY);
      if (cachedData) {
        console.log("NEWS CACHE HIT");
        return NextResponse.json({ success: true, articles: cachedData, cached: true });
      }
    } else {
      console.warn("KV_REST_API_URL or KV_REST_API_TOKEN not set. Skipping cache.");
    }

    if (!NEWS_API_KEY) {
      return NextResponse.json(
        { error: "NEWS_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    // 2. Fetch from NewsAPI.org
    // Using 'general' and 'en' for a broad, credible start
    const response = await fetch(
      `https://newsapi.org/v2/top-headlines?language=en&pageSize=10&apiKey=${NEWS_API_KEY}`,
      { next: { revalidate: 0 } } // Handled by manual KV cache or skip
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch news from provider.");
    }

    const data = await response.json();
    
    // 3. Normalize Data
    // We only keep what the UI needs to reduce cache size
    const normalizedArticles = data.articles.map((art: any) => ({
      title: art.title,
      description: art.description,
      url: art.url,
      source: art.source?.name,
      publishedAt: art.publishedAt,
      urlToImage: art.urlToImage,
    }));

    // 4. Save to Cache (only if KV is configured)
    if (isKvConfigured) {
      await kv.set(CACHE_KEY, normalizedArticles, { ex: CACHE_TTL });
      console.log("NEWS CACHE MISS: Data fetched and cached.");
    } else {
      console.log("NEWS FETCHED: Cache skipped (KV not configured).");
    }

    return NextResponse.json({ 
      success: true, 
      articles: normalizedArticles,
      cached: false 
    }, { status: 200 });

  } catch (error: unknown) {
    console.error("News Feed Error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

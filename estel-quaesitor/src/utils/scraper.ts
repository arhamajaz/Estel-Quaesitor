import axios from "axios";
import * as cheerio from "cheerio";

export interface ScrapedData {
  author: string | null;
  publishDate: string | null;
  externalLinks: string[];
}

/**
 * Modular scraper function for news articles.
 * Uses Cheerio to extract metadata and source-backed references.
 */
export async function scrapeArticleData(url: string): Promise<ScrapedData> {
  try {
    const { data: html } = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 TruthLens/1.0",
      },
    });

    const $ = cheerio.load(html);

    // 1. Author Extraction
    const author = 
      $('meta[name="author"]').attr("content") || 
      $('meta[property="article:author"]').attr("content") || 
      null;

    // 2. Publication Date Extraction
    const publishDate = 
      $('meta[property="article:published_time"]').attr("content") || 
      $('meta[name="publish-date"]').attr("content") || 
      null;

    // 3. External Links Extraction
    // Target the main article body common tags
    const articleBody = $("article, main, .article-body, .post-content");
    const externalLinks: string[] = [];
    const rootDomain = new URL(url).hostname;

    const findLinksIn = articleBody.length ? articleBody : $("body");

    findLinksIn.find("a[href]").each((_, element) => {
      const href = $(element).attr("href");
      if (href) {
        try {
          const resolvedUrl = new URL(href, url);
          // Only include absolute URLs with different hostnames (external)
          if (
            (resolvedUrl.protocol === "http:" || resolvedUrl.protocol === "https:") &&
            resolvedUrl.hostname !== rootDomain
          ) {
            externalLinks.push(resolvedUrl.href);
          }
        } catch {
          // Skip invalid/malformed URLs
        }
      }
    });

    // Deduplicate and return
    return {
      author,
      publishDate,
      externalLinks: [...new Set(externalLinks)].slice(0, 15), // Limiting to top 15 links
    };
  } catch (error) {
    console.error(`Scraper error for ${url}:`, error);
    return {
      author: null,
      publishDate: null,
      externalLinks: [],
    };
  }
}

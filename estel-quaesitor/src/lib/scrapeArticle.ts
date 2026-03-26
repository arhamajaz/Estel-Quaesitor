import axios from "axios";
import * as cheerio from "cheerio";

export interface ScrapedArticle {
  text: string;
  author: string | null;
  publishDate: string | null;
  outboundLinks: string[];
}

/**
 * Enhanced article scraper.
 * Extracts body text, author, publication date, and outbound links.
 */
export async function scrapeArticle(url: string): Promise<ScrapedArticle> {
  const { data: html } = await axios.get(url, {
    timeout: 10000,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; TruthLensBot/1.0; +https://truthlens.app)",
    },
  });

  const $ = cheerio.load(html);

  // Remove non-content elements
  $("script, style, noscript, nav, footer, header, aside, iframe").remove();

  // --- Extract Author ---
  let author: string | null = null;
  // 1. <meta name="author">
  author = $('meta[name="author"]').attr("content") || null;
  // 2. Common schema / class patterns
  if (!author) {
    author =
      $('[rel="author"]').first().text().trim() ||
      $(".author-name, .byline, .post-author, [itemprop='author']")
        .first()
        .text()
        .trim() ||
      null;
  }

  // --- Extract Publication Date ---
  let publishDate: string | null = null;
  publishDate =
    $('meta[property="article:published_time"]').attr("content") ||
    $('meta[name="publish-date"]').attr("content") ||
    $('meta[name="date"]').attr("content") ||
    $("time[datetime]").first().attr("datetime") ||
    null;

  // --- Extract Body Text ---
  const paragraphs = $("article p, main p, .article-body p, .post-content p, p")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter((t) => t.length > 20); // Filter out tiny fragments

  const text = paragraphs.join("\n");

  // --- Extract Outbound Links ---
  const articleContainer = $("article, main, .article-body, .post-content").first();
  const linkSource = articleContainer.length ? articleContainer : $("body");

  const rootDomain = new URL(url).hostname;
  const outboundLinks: string[] = [];

  linkSource.find("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const resolved = new URL(href, url);
      // Only keep http/https links that are external
      if (
        (resolved.protocol === "http:" || resolved.protocol === "https:") &&
        resolved.hostname !== rootDomain
      ) {
        outboundLinks.push(resolved.href);
      }
    } catch {
      // malformed URL — skip
    }
  });

  // Deduplicate
  const uniqueLinks = [...new Set(outboundLinks)].slice(0, 20); // Cap at 20

  return {
    text,
    author,
    publishDate,
    outboundLinks: uniqueLinks,
  };
}

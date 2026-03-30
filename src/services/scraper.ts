import * as cheerio from "cheerio";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ScrapedData {
  /** Page <title> or og:title, falling back to the first <h1>. */
  title: string;
  /** Clean article body text, stripped of scripts/styles/nav/ads. */
  text: string;
  /** Author name extracted from meta tags or common CSS selectors. */
  author: string | null;
  /** Deduplicated list of absolute external URLs found in the article body. */
  externalLinks: string[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 12_000;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) " +
  "Chrome/125.0.0.0 Safari/537.36 TruthLens/2.0";

/** Elements that pollute article text and must be removed before extraction. */
const NOISE_SELECTORS = [
  "script",
  "style",
  "noscript",
  "nav",
  "footer",
  "header",
  "aside",
  "iframe",
  "svg",
  "form",
  "button",
  "figure figcaption",
  "[role='navigation']",
  "[role='banner']",
  "[role='complementary']",
  "[aria-hidden='true']",
  ".ad",
  ".ads",
  ".advertisement",
  ".social-share",
  ".share-buttons",
  ".newsletter-signup",
  ".related-articles",
  ".sidebar",
  ".comments",
  ".cookie-banner",
].join(", ");

/** CSS selectors tried *in order* to locate the primary article body. */
const ARTICLE_BODY_SELECTORS = [
  "article",
  "[role='article']",
  "main",
  ".article-body",
  ".article-content",
  ".post-content",
  ".entry-content",
  ".story-body",
  "#article-body",
  "#story",
];

/** Meta tags and CSS selectors tried *in order* to extract the author. */
const AUTHOR_STRATEGIES: Array<{ type: "meta" | "selector"; value: string }> = [
  { type: "meta", value: 'meta[name="author"]' },
  { type: "meta", value: 'meta[property="article:author"]' },
  { type: "meta", value: 'meta[name="dcterms.creator"]' },
  { type: "meta", value: 'meta[name="byl"]' },
  { type: "selector", value: ".author-name" },
  { type: "selector", value: ".byline" },
  { type: "selector", value: "[rel='author']" },
  { type: "selector", value: ".post-author" },
  { type: "selector", value: ".article-author" },
  { type: "selector", value: "[itemprop='author']" },
  { type: "selector", value: ".contributor-name" },
];

// ---------------------------------------------------------------------------
// Core Scraper
// ---------------------------------------------------------------------------

/**
 * Fetches a news article URL and returns structured data suitable for
 * downstream ML analysis, fact-checking, and learning-content generation.
 *
 * @throws {Error} Descriptive error when the fetch or parse fails.
 */
export async function scrapeArticle(url: string): Promise<ScrapedData> {
  // ------- Validate URL -------
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Only http and https URLs are supported.");
    }
  } catch {
    throw new Error(
      `Invalid URL provided to scraper: "${url}". Expected a valid http/https URL.`
    );
  }

  // ------- Fetch HTML -------
  let html: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} ${response.statusText} while fetching "${url}".`
      );
    }

    html = await response.text();
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `Scraper timeout: "${url}" did not respond within ${REQUEST_TIMEOUT_MS}ms.`
      );
    }
    // Re-throw our own errors untouched.
    if (error instanceof Error && error.message.startsWith("HTTP ")) {
      throw error;
    }
    const message =
      error instanceof Error ? error.message : "Unknown network error";
    throw new Error(`Failed to fetch article at "${url}": ${message}`);
  }

  // ------- Parse HTML -------
  const $ = cheerio.load(html);

  // Strip noise elements before any extraction.
  $(NOISE_SELECTORS).remove();

  const title = extractTitle($);
  const text = extractArticleText($);
  const author = extractAuthor($);
  const externalLinks = extractExternalLinks($, parsedUrl);

  if (!text || text.length < 30) {
    throw new Error(
      `Scraper could not extract meaningful article text from "${url}". ` +
        "The site may be behind a paywall or heavily JavaScript-rendered."
    );
  }

  return { title, text, author, externalLinks };
}

// ---------------------------------------------------------------------------
// Extraction Helpers
// ---------------------------------------------------------------------------

/**
 * Extracts the page title from og:title, <title>, or the first <h1>.
 */
function extractTitle($: cheerio.CheerioAPI): string {
  const ogTitle = $('meta[property="og:title"]').attr("content")?.trim();
  if (ogTitle) return ogTitle;

  const titleTag = $("title").first().text().trim();
  if (titleTag) return titleTag;

  const h1 = $("h1").first().text().trim();
  return h1 || "Untitled Article";
}

/**
 * Extracts clean article body text.
 *
 * Strategy:
 * 1. Try semantic selectors (article, main, etc.) in priority order.
 * 2. If none match, fall back to all <p> tags in <body>.
 * 3. Collapse whitespace and join paragraphs with double newlines.
 */
function extractArticleText($: cheerio.CheerioAPI): string {
  let $container: ReturnType<typeof $> | null = null;

  for (const selector of ARTICLE_BODY_SELECTORS) {
    const match = $(selector);
    if (match.length > 0) {
      $container = match.first();
      break;
    }
  }

  // Collect <p> text from the best container, or fall back to body.
  const paragraphs: string[] = [];
  const scope = $container ?? $("body");

  scope.find("p").each((_, el) => {
    const raw = $(el).text().trim();
    if (raw.length > 0) {
      paragraphs.push(raw);
    }
  });

  // If <p> extraction yielded very little, try direct text content.
  if (paragraphs.join(" ").length < 100 && $container) {
    const directText = collapseWhitespace($container.text());
    if (directText.length > paragraphs.join(" ").length) {
      return directText;
    }
  }

  return paragraphs.map(collapseWhitespace).join("\n\n");
}

/**
 * Resolves the author name from meta tags and common CSS selectors.
 * Returns `null` if no author could be found.
 */
function extractAuthor($: cheerio.CheerioAPI): string | null {
  for (const strategy of AUTHOR_STRATEGIES) {
    const el = $(strategy.value).first();
    if (el.length === 0) continue;

    const raw =
      strategy.type === "meta"
        ? el.attr("content")?.trim()
        : el.text().trim();

    if (raw && raw.length > 0 && raw.length < 120) {
      return cleanAuthorName(raw);
    }
  }

  // Last-resort: look for JSON-LD structured data.
  try {
    $('script[type="application/ld+json"]').each((_, el) => {
      const text = $(el).html();
      if (!text) return;

      const data = JSON.parse(text);
      const authorField = data?.author;

      if (typeof authorField === "string" && authorField.trim()) {
        // cheerio .each doesn't support early return, but we only need the
        // first hit — we'll let the outer function return below.
        throw { __authorResult: authorField.trim() };
      }
      if (typeof authorField === "object" && authorField?.name) {
        throw { __authorResult: String(authorField.name).trim() };
      }
      // Handle array of authors.
      if (Array.isArray(authorField) && authorField[0]?.name) {
        throw { __authorResult: String(authorField[0].name).trim() };
      }
    });
  } catch (thrown: unknown) {
    const result = (thrown as { __authorResult?: string })?.__authorResult;
    if (result) return cleanAuthorName(result);
    // Actual JSON.parse errors are silently ignored.
  }

  return null;
}

/**
 * Extracts unique, absolute, external URLs from anchor tags within the
 * article body (or full page if no article container is found).
 */
function extractExternalLinks(
  $: cheerio.CheerioAPI,
  sourceUrl: URL
): string[] {
  const seen = new Set<string>();
  const sourceDomain = sourceUrl.hostname.replace(/^www\./, "");

  // Prefer links inside the article body.
  let $scope: ReturnType<typeof $> | null = null;
  for (const selector of ARTICLE_BODY_SELECTORS) {
    const match = $(selector);
    if (match.length > 0) {
      $scope = match.first();
      break;
    }
  }

  const container = $scope ?? $("body");

  container.find("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;

    // Only keep absolute http/https links.
    if (!href.startsWith("http://") && !href.startsWith("https://")) return;

    try {
      const linkUrl = new URL(href);
      const linkDomain = linkUrl.hostname.replace(/^www\./, "");

      // Skip internal links (same domain as the source article).
      if (linkDomain === sourceDomain) return;

      // Skip common non-article destinations.
      if (isNoiseLink(linkUrl)) return;

      // Normalize and deduplicate (strip trailing slash + fragment).
      const normalized =
        linkUrl.origin + linkUrl.pathname.replace(/\/+$/, "") + linkUrl.search;

      if (!seen.has(normalized)) {
        seen.add(normalized);
      }
    } catch {
      // Malformed URL — skip silently.
    }
  });

  return [...seen].slice(0, 25);
}

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

/**
 * Collapses runs of whitespace / newlines into single spaces.
 */
function collapseWhitespace(text: string): string {
  return text.replace(/[\s\n\r\t]+/g, " ").trim();
}

/**
 * Strips common prefixes ("By ", "Written by ") and trailing pipes/dashes
 * from author names.
 */
function cleanAuthorName(raw: string): string {
  return raw
    .replace(/^(?:by|written\s+by|author[:\s])\s*/i, "")
    .replace(/[|–—-]\s*$/, "")
    .trim();
}

/**
 * Returns true for links that are almost never editorially relevant
 * (social media share links, login pages, etc.).
 */
function isNoiseLink(url: URL): boolean {
  const noiseDomains = [
    "facebook.com",
    "twitter.com",
    "x.com",
    "instagram.com",
    "linkedin.com",
    "youtube.com",
    "pinterest.com",
    "reddit.com",
    "t.co",
    "bit.ly",
    "tinyurl.com",
    "apple.com",
    "play.google.com",
  ];

  const hostname = url.hostname.replace(/^www\./, "");
  return noiseDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

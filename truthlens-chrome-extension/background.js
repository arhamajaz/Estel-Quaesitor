const DEFAULT_API_BASE_URL = "https://your-backend-domain.com/api/v1";
const STORAGE_KEY_API_BASE_URL = "truthlens_api_base_url";

function isHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isLikelyArticleUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname.replace(/\/+$/, "");
    const segments = path.split("/").filter(Boolean);
    if (segments.length === 0) {
      return false;
    }

    const joined = segments.join("-");
    const hasLongSlug = joined.length >= 12;
    const hasDatePattern = /20\d{2}|19\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(
      joined
    );
    const hasArticleWords = /(news|article|story|politics|world|opinion|fact-check|analysis)/i.test(
      joined
    );

    return hasLongSlug || hasDatePattern || hasArticleWords;
  } catch {
    return false;
  }
}

async function getApiBaseUrl() {
  const stored = await chrome.storage.sync.get(STORAGE_KEY_API_BASE_URL);
  const value = stored[STORAGE_KEY_API_BASE_URL];
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim().replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE_URL.replace(/\/+$/, "");
}

async function getCurrentTabUrl() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab?.url) {
    throw new Error("No active tab URL found.");
  }
  return tab.url;
}

async function analyzeCurrentPage() {
  const pageUrl = await getCurrentTabUrl();

  if (!isHttpUrl(pageUrl)) {
    return {
      ok: false,
      error_code: "UNSUPPORTED_PAGE",
      message: "This page cannot be analyzed. Open a normal web article page.",
    };
  }

  if (!isLikelyArticleUrl(pageUrl)) {
    return {
      ok: false,
      error_code: "NOT_ARTICLE",
      message: "This page does not look like an article.",
    };
  }

  const apiBaseUrl = await getApiBaseUrl();
  const endpoint = `${apiBaseUrl}/analyze`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      type: "url",
      content: pageUrl,
    }),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error?.message ||
      payload?.message ||
      `Backend request failed (${response.status}).`;
    return {
      ok: false,
      error_code: "ANALYSIS_FAILED",
      message,
    };
  }

  const trustScore = Number(payload?.final_trust_score);
  if (!Number.isFinite(trustScore)) {
    return {
      ok: false,
      error_code: "INVALID_RESPONSE",
      message: "Backend returned an invalid score.",
    };
  }

  const verdict =
    payload?.overall_verdict ||
    payload?.trust_score_explanation?.category ||
    "Unknown";

  return {
    ok: true,
    data: {
      page_url: pageUrl,
      final_trust_score: Math.max(0, Math.min(100, Math.round(trustScore))),
      overall_verdict: String(verdict),
    },
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "ANALYZE_CURRENT_PAGE") {
    analyzeCurrentPage()
      .then((result) => sendResponse(result))
      .catch((error) =>
        sendResponse({
          ok: false,
          error_code: "UNEXPECTED_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Unexpected analysis error.",
        })
      );
    return true;
  }

  if (message?.type === "SET_API_BASE_URL") {
    const value = String(message?.payload?.apiBaseUrl || "").trim();
    if (!/^https?:\/\/.+/i.test(value)) {
      sendResponse({
        ok: false,
        error_code: "INVALID_API_URL",
        message: "Please provide a valid backend URL.",
      });
      return false;
    }

    chrome.storage.sync
      .set({ [STORAGE_KEY_API_BASE_URL]: value.replace(/\/+$/, "") })
      .then(() => sendResponse({ ok: true }))
      .catch(() =>
        sendResponse({
          ok: false,
          error_code: "SAVE_FAILED",
          message: "Failed to save backend URL.",
        })
      );
    return true;
  }

  if (message?.type === "GET_API_BASE_URL") {
    getApiBaseUrl()
      .then((apiBaseUrl) => sendResponse({ ok: true, data: { apiBaseUrl } }))
      .catch(() =>
        sendResponse({
          ok: false,
          error_code: "READ_FAILED",
          message: "Failed to load backend URL.",
        })
      );
    return true;
  }

  return false;
});

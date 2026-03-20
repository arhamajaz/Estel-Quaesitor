const analyzeBtn = document.getElementById("analyzeBtn");
const saveApiBtn = document.getElementById("saveApiBtn");
const apiBaseUrlInput = document.getElementById("apiBaseUrl");
const scoreValue = document.getElementById("scoreValue");
const verdictText = document.getElementById("verdictText");
const pageUrlText = document.getElementById("pageUrlText");
const gaugeProgress = document.getElementById("gaugeProgress");
const errorBox = document.getElementById("errorBox");
const statusBox = document.getElementById("statusBox");

const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 50;

function resetMessages() {
  errorBox.classList.add("hidden");
  statusBox.classList.add("hidden");
  errorBox.textContent = "";
  statusBox.textContent = "";
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function showStatus(message) {
  statusBox.textContent = message;
  statusBox.classList.remove("hidden");
}

function getGaugeColor(score) {
  if (score <= 30) return "#ff5f56";
  if (score <= 70) return "#f6b73c";
  return "#17d96a";
}

function updateGauge(score) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const progress = (safeScore / 100) * CIRCLE_CIRCUMFERENCE;
  const offset = CIRCLE_CIRCUMFERENCE - progress;
  const color = getGaugeColor(safeScore);

  gaugeProgress.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE}`;
  gaugeProgress.style.strokeDashoffset = `${offset}`;
  gaugeProgress.style.stroke = color;
  scoreValue.textContent = String(Math.round(safeScore));
  scoreValue.style.color = color;
}

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      const maybeErr = chrome.runtime.lastError;
      if (maybeErr) {
        resolve({
          ok: false,
          message: maybeErr.message || "Extension runtime error.",
        });
        return;
      }
      resolve(response);
    });
  });
}

async function loadApiBaseUrl() {
  const response = await sendMessage({ type: "GET_API_BASE_URL" });
  if (response?.ok && response?.data?.apiBaseUrl) {
    apiBaseUrlInput.value = response.data.apiBaseUrl;
  }
}

async function saveApiBaseUrl() {
  resetMessages();
  saveApiBtn.disabled = true;
  const apiBaseUrl = apiBaseUrlInput.value.trim();

  try {
    const response = await sendMessage({
      type: "SET_API_BASE_URL",
      payload: { apiBaseUrl },
    });
    if (!response?.ok) {
      showError(response?.message || "Failed to save backend URL.");
      return;
    }
    showStatus("Backend URL saved.");
  } finally {
    saveApiBtn.disabled = false;
  }
}

async function analyzeCurrentPage() {
  resetMessages();
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyzing...";

  try {
    const response = await sendMessage({ type: "ANALYZE_CURRENT_PAGE" });

    if (!response?.ok) {
      showError(response?.message || "Analysis failed.");
      verdictText.textContent = "Unable to analyze this page";
      verdictText.className = "verdict muted";
      pageUrlText.textContent = "";
      updateGauge(0);
      return;
    }

    const score = response.data.final_trust_score;
    const verdict = response.data.overall_verdict;
    const url = response.data.page_url;

    updateGauge(score);
    verdictText.textContent = `Verdict: ${verdict}`;
    verdictText.className = "verdict";
    pageUrlText.textContent = url;
  } catch (error) {
    showError(error instanceof Error ? error.message : "Unexpected error.");
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Current Page";
  }
}

saveApiBtn.addEventListener("click", saveApiBaseUrl);
analyzeBtn.addEventListener("click", analyzeCurrentPage);

updateGauge(0);
loadApiBaseUrl();

# TruthLens Chrome Extension (Manifest V3)

## Folder Structure

```text
truthlens-chrome-extension/
  manifest.json
  background.js
  popup.html
  popup.css
  popup.js
  README.md
```

## Configure Backend URL

1. Open extension popup.
2. Set `Backend API Base URL` to your deployed backend, for example:
   - `https://your-backend-domain.com/api/v1`
3. Click `Save`.

## Load Unpacked Extension (Chrome)

1. Open `chrome://extensions`.
2. Enable `Developer mode` (top-right).
3. Click `Load unpacked`.
4. Select this folder:
   - `C:\Users\ARHAM\TRUTHSEEKER\Estel-Quaesitor\truthlens-chrome-extension`
5. Pin the extension from the Chrome toolbar.
6. Open a news article page and click `Analyze Current Page`.

## Notes

- The extension calls `POST /api/v1/analyze` with:
  - `{ "type": "url", "content": "<active tab url>" }`
- It expects `final_trust_score` and `overall_verdict` (falls back to `trust_score_explanation.category`).
- For local backend testing, you can use:
  - `http://localhost:8080/api/v1`

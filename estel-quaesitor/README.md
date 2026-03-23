# TruthSeeker AI

**TruthSeeker AI** is a cutting-edge media literacy platform designed to help users combat misinformation through real-time AI analysis, concurrent fact-checking, and interactive dynamic flashcard generation.

## 🛠 Tech Stack

- **Framework:** [Next.js 14](https://nextjs.org/) (App Router)
- **Database ORM:** [Prisma](https://www.prisma.io/)
- **Database:** PostgreSQL (via [Supabase](https://supabase.com/))
- **Authentication:** [NextAuth.js](https://next-auth.js.org/)
- **Rate Limiting:** [Upstash Redis](https://upstash.com/) via `@vercel/kv`
- **AI Pipeline:** [Google Gemini API](https://ai.google.dev/) (`gemini-1.5-flash`)
- **Fact Checking:** [Google Fact Check Tools API](https://developers.google.com/fact-check/tools/api)
- **Styling:** Tailwind CSS & Framer Motion

## ✨ Core Features

- **Real-Time AI Analysis:** Instantly processes articles or claims using Gemini 1.5-flash to extract core arguments, detect bias, and assign a credibility score.
- **Concurrent Fact-Checking:** Analyzed claims are mapped and blasted to the Google Fact Check API simultaneously via `Promise.all` for high-speed external verification.
- **Dynamic Flashcard Generation:** Automatically converts the LLM's parsed claims and verdicts into interactive study decks (Server Components + Framer Motion) pulled natively from PostgreSQL.
- **Resilient API Architecture:** Expensive AI and Fact Check routes are heavily protected by a strict sliding-window rate limiter via Upstash, and feature explicit request timeouts to prevent serverless hangups.

## 🚀 Getting Started

Follow these steps to run the project locally:

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/truthseeker-ai.git
cd truthseeker-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and populate it with the following:

```env
# Database connection string (Supabase / Postgres)
DATABASE_URL="postgresql://your-db-url"

# Google APIs
GEMINI_API_KEY="your_gemini_key"
GOOGLE_FACT_CHECK_API_KEY="your_google_fact_check_key"

# NextAuth Configuration
NEXT_PUBLIC_API_BASE_URL="http://localhost:3000/api"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your_random_secret_string"
GITHUB_ID="your_github_oauth_id"
GITHUB_SECRET="your_github_oauth_secret"

# Upstash Redis / Vercel KV (For Rate Limiting)
KV_REST_API_URL="your_upstash_rest_url"
KV_REST_API_TOKEN="your_upstash_rest_token"
```

### 4. Push Database Schema
Sync your local Prisma schema to your remote PostgreSQL database:
```bash
npx prisma db push
```

### 5. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to see the application running.

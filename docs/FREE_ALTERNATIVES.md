# Lumina Ops Hub: free and cheapest options for every paid piece

Researched 2026-12-28. Research only: no accounts made, no keys used, nothing spent.

## How the numbers were gathered (read first)

- **Star counts:** the `gh api` route didn't work from this sandbox. The proxy refused api.github.com and github.com for repos not attached to the session, and the GH_TOKEN was invalid. So stars and licenses come from GitHub repo pages read through a web fetcher. Those are **stored copies dated Oct 18 – Dec 27, 2026** (the date is shown per row as "seen"). Treat them as accurate to within a few weeks.
- **Last push date:** most snapshots didn't include commit dates. Where a repo's README has a dated news or release line, that date is given. Otherwise the cell says "n/a".
- **Labels:** "(knowledge)" marks a fact from my own knowledge that this research didn't re-verify. "(est.)" marks my own estimate.
- **His PC:** a low-end CPU-only PC (no GPU, under 8 GB RAM). **Y** = runs usefully, **Slow** = runs but only for batch or overnight work, **N** = won't run.

### Free GPU options for heavy jobs (shared by jobs 1, 2 and 5)

| Option | What you get free | Realistic limits |
|---|---|---|
| **Kaggle Notebooks** | T4 / P100-class GPU, 12 h sessions | About 30 GPU-h/week (user-reported; your real quota shows in account settings). Notebook-driven: you start it, it doesn't serve an API 24/7. |
| **Google Colab free** | Usually a T4 (16 GB) | Up to 12 h, no published quota, idle timeouts, can be denied a GPU at busy times. Interactive only. |
| **HF ZeroGPU** | Half an RTX Pro 6000 (48 GB) | **5 min of GPU per day** on a free account; can host 2 ZeroGPU Spaces once the account is 30+ days old. Fine for a few demo clips, useless for volume. PRO ($/mo) gives 40 min/day. |
| **Modal Starter** | $30/month of compute credit | T4 ≈ $0.54/h, L4 ≈ $0.74/h, A100-80GB ≈ $2.69/h. $30 is about 55 T4-hours or 11 A100-hours a month. Code-first serverless, can be called from the app. **Best free way to put a GPU behind an API.** |
| **fal / Replicate (paid fallback)** | Pay-per-use, no GPU to manage | Per-clip prices are in job 1. |

---

## 1. AI UGC Factory / UGC Swarm (video, avatar, TTS, captions, assembly)

**Honest bottom line:** no free open-source tool matches Arcads or HeyGen for realistic talking-avatar UGC. Open models (InfiniteTalk, LatentSync, OmniHuman-class) are close on lip-sync, but they need a 16–24 GB GPU, take minutes per clip, and need hand-tuning. **Faceless** UGC (stock or AI B-roll, voiceover, captions) can be done for $0.

### 1a. Talking avatar / lip-sync (replaces Arcads, ~$100+/mo)

| # | Option | Stars (seen) | Latest activity | License | Quality vs Arcads | Cost | Hardware | His PC |
|---|---|---|---|---|---|---|---|---|
| 1 | **OmniHuman on fal** (ByteDance, hosted) | closed | — | commercial API | Closest to paid avatar quality: full-body gestures from one photo plus audio | **$0.14/s ≈ $2.10 per 15 s ad** | none | via API |
| 2 | **InfiniteTalk** (MeiGen-AI) | 8.4k (Nov 10) | team news May 21, 2026 | Apache-2.0 | Good: audio-driven head, lips and body; image-to-video and video dubbing. A bit below OmniHuman. | Free self-run, or **fal $0.20/s (≈ $3 per 15 s)** | Big GPU; has a low-VRAM mode and an fp8 model. Kaggle T4 possible but slow (est.) | N |
| 3 | **LatentSync 1.5 / 1.6** (ByteDance) | 6.3k (Nov 21) | v1.6, Jun 11, 2025 | Apache-2.0 | Lip-sync only (needs an existing video of a person). Good mouths, soft teeth. | Free on Kaggle/Colab | **1.5: 8 GB VRAM → fits a free T4**; 1.6: 18 GB. About 100 s per 20 s of audio on an A6000. | N |
| 4 | **LivePortrait** (Kuaishou) | 19.3k (Oct 27) | news Jun 1, 2025 | MIT code (knowledge); bundled InsightFace face models are non-commercial (knowledge) | Animates a portrait from a driving video, not from audio | Free | GPU (T4 OK) | N |
| ✗ | Wav2Lip (13.3k), SadTalker (14.1k, last news 2023) | — | — | **Wav2Lip: non-commercial only**; SadTalker stale | Visibly dated quality | — | — | — |
| ✗ | HunyuanVideo-Avatar (2.2k) | — | Jun 6, 2025 | Tencent license (check) | Good, but 24 GB (10 GB with TeaCache) and very slow | — | — | N |

### 1b. Text-/image-to-video B-roll (replaces Kling at ~$0.15–1.40 per 5 s)

| # | Option | Stars (seen) | Latest | License | Quality vs Kling | Cost | Hardware | His PC |
|---|---|---|---|---|---|---|---|---|
| 1 | **LTX-2.5 API** (Lightricks) | — | Aug 11, 2026 | commercial API | Close to Kling for short B-roll; fast | **$0.09/s at 720p (fast) = $0.45 per 5 s**; $0.12/s pro | none | via API |
| 2 | **Kling 2.5 Turbo Pro on fal** | closed | — | commercial | Reference quality | **$0.35 per 5 s**, +$0.07 per extra second | none | via API |
| 3 | **LTX-Video (open weights)** | 11.6k (Dec 3) | v0.9.8 Jul 16, 2025; repo "no longer under active development" | Apache-2.0 code; weights: OpenRail-M / LTX community license | Noticeably below Kling | Free on Kaggle/Colab T4 (community 8-bit runs on 8 GB) | GPU | N |
| 4 | **Wan 2.2 TI2V-5B** (Alibaba) | 20.1k (Dec 16) | Nov 13, 2025 | Apache-2.0 | Best open model; near Kling at 720p, slow | Free on a 24 GB GPU (Modal A10/L4 credits), or a pay-per-use host | **24 GB VRAM** (won't fit a free T4) | N |
| — | **ComfyUI** (runner for all of the above) | 143.5k (Oct 27) | active | GPL-3.0 | Workflow tool, not a model | Free | GPU | N |

### 1c. Voiceover (TTS)

| # | Option | Stars (seen) | License | Quality vs ElevenLabs | Speed on CPU | His PC |
|---|---|---|---|---|---|---|
| 1 | **Kokoro-82M** (hexgrad) | 10.8k (Dec 14) | Apache-2.0 | Very good for its size, natural narrator voices; no cloning | 10× real-time on an M4 CPU, so likely ~1–3× real-time on a low-end CPU (est.) | **Y** |
| 2 | **Piper** (OHF-Voice/piper1-gpl) | 6.2k (Nov 10) | GPL-3.0 | Clearly robotic next to ElevenLabs; fine for phone or IVR | 32× real-time on M4, the fastest | **Y** |
| 3 | **Chatterbox** (Resemble AI) | 27.1k (Oct 21) | MIT | Near ElevenLabs, with voice cloning and emotion control | 0.37× real-time on M4 CPU, so needs a GPU (free T4 OK) | Slow (N in practice) |
| 4 | edge-tts | 12.7k (Nov 30) | GPL-3.0 | Good (Microsoft neural voices) | n/a, online | Y, but it uses Microsoft's Edge read-aloud service unofficially; ToS grey area, can break anytime |
| ✗ | Fish-Speech (34.2k) | — | Fish Audio community / research license | Excellent | — | Weights are **research license**: commercial use unclear, avoid |

### 1d. Captions / subtitles

| # | Option | Stars (seen) | License | Notes | His PC |
|---|---|---|---|---|---|
| 1 | **faster-whisper** (SYSTRAN) | 26.2k (Oct 27) | MIT | "small" or "base" model on CPU int8 is fine for 15–60 s ads | **Y** (slow but OK) |
| 2 | **Groq Whisper-large-v3(-turbo) API** | — | hosted | Free tier: 7,200 audio-seconds/day, 10 RPM | via API |
| 3 | **WhisperX** | 25.1k (Nov 6) | BSD-2-Clause | Word-level timestamps for TikTok-style word-by-word captions; better on GPU | Slow |

### 1e. Assembly / editing

| # | Option | Stars (seen) | License | Notes | His PC |
|---|---|---|---|---|---|
| 1 | **FFmpeg + MoviePy** | MoviePy 15.1k (Nov 13) | MIT (MoviePy); LGPL/GPL (FFmpeg, knowledge) | Overlay captions, stitch clips, 9:16 crop. Runs anywhere, including GitHub Actions free runners. | **Y** |
| 2 | **MoneyPrinterTurbo** | **147.6k** (Dec 5) | MIT | Full faceless short-video pipeline: LLM script → stock footage (Pexels) → TTS → subtitles → MoviePy render. Huge community. | **Y** (CPU render, slow) |
| 3 | **Remotion** | 79.6k (Dec 15) | Special license: free for individuals and small companies (≤3 people, knowledge); companies above that need a paid license | React-based templated video; fits his React stack | Slow (Chromium render) |

**Recommendation (job 1):** fork the **MoneyPrinterTurbo** approach, all free: LLM script, **Kokoro** voice, Pexels stock or **LTX-2.5 fast** B-roll only where needed ($0.45 per 5 s), **faster-whisper** captions, FFmpeg/MoviePy render on a GitHub Actions runner. For the talking-avatar "UGC" look, pay per use for **OmniHuman on fal at $0.14/s (≈ $2 per 15 s ad)**, and only for ads that are getting approved to run. Optionally test **LatentSync 1.5 on Kaggle** (free T4) for lip-syncing a real filmed person. Drop Arcads.

---

## 2. SEO Content Swarm / blog

| # | Piece | Option | Stars (seen) | License | Cost | Notes | His PC |
|---|---|---|---|---|---|---|---|
| 1 | Writing LLM | **Gemini 2.5 Flash (free tier)** | — | hosted | $0 | 10 RPM / 250 RPD; Flash-Lite 15 RPM / 1,000 RPD. **Free-tier prompts may be used for training and read by reviewers.** Fine for public blog drafts, not for client data. | via API |
| 2 | Writing LLM | **Groq gpt-oss-120b / qwen3.8-27b** | — | hosted | $0 | 10 RPM, 100 RPD, 200K tokens/day each (Groq's page doesn't say whether that row is Free or Developer plan: check the console) | via API |
| 3 | Site | **Astro** | 63.9k (Nov 11) | MIT | $0 | Static blog with Markdown content, great Core Web Vitals; host on Vercel Hobby, Cloudflare Pages or GitHub Pages | Y |
| 4 | Site | **Hugo** | 90.6k (Dec 3) | Apache-2.0 | $0 | Fastest builds; Go templates | Y |
| 5 | Images | Pexels/Unsplash APIs (free, attribution), or FLUX.1-schnell (Apache-2.0, knowledge) on Kaggle/ZeroGPU | — | — | $0 | FLUX on a low-end PC: N | N |

**Quality vs Claude/OpenAI:** Gemini 2.5 Flash and gpt-oss-120b are a step below Claude/GPT-class for long-form, but fine for drafted posts a human edits. **Caution:** Google's spam policies target mass-produced, low-value AI pages ("scaled content abuse", knowledge). Fewer, edited, genuinely useful posts beat volume.

**Recommendation (job 2):** **Astro on Vercel Hobby or Cloudflare Pages**, drafts from **Gemini 2.5 Flash free**, with Groq as fallback when the daily cap hits, and stock images from Pexels.

---

## 3. Auto-distribution to social platforms

### Schedulers

| # | Option | Stars (seen) | License | Platforms | Hosting needed | His PC |
|---|---|---|---|---|---|---|
| 1 | **Postiz** (gitroomhq/postiz-app) | **43.8k** (Dec 15) | AGPL-3.0 (self-host "free forever") | ~14+ including X, LinkedIn, TikTok, YouTube, Instagram, Facebook, Threads, Bluesky, Reddit, Pinterest | Docker with Postgres, Redis and Temporal; **min 2 vCPU / 2 GB RAM**. Not deployable on Vercel. | Possible in Docker, but the PC must stay on 24/7 (est.: tight on 7.7 GB) |
| 2 | **Mixpost Lite** | 3.9k (Nov 5) | MIT | Only **Facebook Pages, X, Mastodon**; Instagram etc. need Pro ($299 one-time) | PHP 8.3, MySQL, Redis | Possible |
| 3 | **Direct API calls from the existing app** (GitHub Actions cron, already in place) | — | — | Whatever APIs you wire | none | — |

### Platform API costs (the real constraint)

| Platform | Free? | Key limits |
|---|---|---|
| **YouTube Shorts** (Data API v3) | **Free** | Default **100 `videos.insert` calls/day**, in their own bucket, 1 unit each |
| **TikTok** (Content Posting API) | Free | **Until TikTok audits your app, posts are private (SELF_ONLY)**, max 5 users per 24 h, and the account must be private. "Upload to inbox" mode sends a draft he finishes in the app within 24 h. |
| **Instagram** (Graph API) | Free | Needs an Instagram **Professional (Business or Creator)** account linked to a Facebook Page and a Meta app; about 100 API posts per 24 h (knowledge; Meta's page didn't load) |
| **LinkedIn** | Free | "Share on LinkedIn" posts to a personal profile; company-page posting needs Community Management API approval (knowledge) |
| **X / Twitter** | **No free tier now: pay-per-use** | **$0.015 per post, $0.20 per post containing a URL**, reads $0.005 per post. A spending limit can be set. 10 link posts a day ≈ $60/mo, so post text and put the link in a reply or bio. |

**Recommendation (job 3):** if he wants a UI, run **Postiz** self-hosted. The lowest-friction $0 route is to keep posting from the app's existing GitHub Actions jobs: **YouTube (free, 100/day) + TikTok "upload to inbox" + Instagram Graph API**, X only for text posts (1.5¢ each), and links only where the platform is free. Submit the TikTok app for audit early.

---

## 4. Lead-to-Cash / Client Acquisition / Agency / Consulting

| # | Piece | Option | Stars (seen) | License | Cost | Quality vs paid / notes | His PC |
|---|---|---|---|---|---|---|---|
| 1 | Lead finding | **Apollo free plan** | — | SaaS | $0 | Reported: "unlimited" email credits (fair use), **10 exports/mo, 5 mobile numbers/mo, 2 sequences**; users report cuts | web |
| 2 | Lead finding | **google-maps-scraper** (gosom) | 6.8k (Oct 23) | MIT | $0 | Local-business leads (site, phone; emails with `-email`). Scraping Google Maps likely breaches Google's ToS (knowledge): keep it low-volume and use it at his own risk. | **Y** (Go binary) |
| 3 | Email verify | **check-if-email-exists** (Reacher) | 10.3k (Oct 30) | MIT (README) | $0 self-host | Needs outbound port 25, which most clouds and home ISPs block (knowledge), so a VPS with port 25 is needed in practice | Probably N (ISP) |
| 4 | Cold email | **A separate sending domain + 1–2 real mailboxes** (Google Workspace / Zoho, paid, a few $/mo, knowledge) at **≤30–50 emails/day/mailbox** | — | — | low | **No good OSS cold-email sequencer exists.** listmonk (24.1k, AGPL) and Mautic (10.9k, GPL-3.0, knowledge) are for **opt-in** lists; using them, or Resend/Brevo, for cold lists risks the account. Google requires SPF or DKIM for all senders, SPF+DKIM+DMARC for bulk, and spam rate <0.3% (aim <0.1%). CAN-SPAM: real address + opt-out (knowledge). | — |
| 5 | CRM | **Twenty** | 61.5k (Nov 27) | AGPL-3.0 (knowledge; page didn't show) | $0 self-host | Closest OSS to HubSpot/Attio. Or simply keep leads in the existing Supabase tables. | Docker, heavy-ish |
| 6 | E-sign | **DocuSeal** | 18.9k (Oct 30) | AGPL-3.0 (+7b terms) | $0 self-host | Simple, solid DocuSign replacement for proposals and contracts | Y (Docker) |
| 7 | E-sign | **Documenso** | 16.2k (Dec 25) | AGPL-3.0 | $0 self-host | Polished, Next.js; fits his stack | Y |
| 8 | E-sign | OpenSign | 7.4k (Dec 2) | AGPL-3.0 | $0 | Fine; smaller | Y |
| 9 | Invoicing | **Stripe Payment Links / Invoicing** | — | SaaS | no monthly fee; ~2.9% + 30¢ per card payment (knowledge) | Already in his stack; simplest | — |
| 10 | Invoicing | **Invoice Ninja** | 10.6k (Dec 4) | **Elastic License** (source-available, not OSI open source) | $0 self-host | Full invoices, quotes and recurring billing; still uses Stripe to take cards | Y (Docker) |

**Recommendation (job 4):** use the **Apollo free plan plus google-maps-scraper** for local leads, kept in Supabase (skip a separate CRM until there are real deals). Send from a separate warmed domain in low volume. Use **DocuSeal** (or Documenso) for proposals and e-sign, and **Stripe Payment Links** for getting paid. Fees only on money received.

---

## 5. AI Voice Agent Hotline

| # | Option | Stars (seen) | License | Quality vs Vapi/Retell | Hosting | His PC |
|---|---|---|---|---|---|---|
| 1 | **Pipecat** (pipecat-ai) | 17.8k (Dec 14) | BSD-2-Clause | Same building blocks Vapi-class products use; you tune latency and turn-taking yourself. Built-in Twilio, Telnyx, Plivo, Vonage and Daily serializers. | Needs an always-on WebSocket server (not Vercel serverless) | Possible with a tunnel; CPU is OK because STT, LLM and TTS can be APIs |
| 2 | **LiveKit Agents** | 15.6k (Dec 14) | Apache-2.0 (turn-detector model under LiveKit model license) | Very good turn detection; SIP telephony via LiveKit (cloud free tier or self-host) | LiveKit server + worker | Heavier |
| 3 | Vocode | 3.8k (Dec 5) | MIT | Older; README asks for community maintainers, so it's effectively in maintenance | — | — |
| — | STT | Groq Whisper (free 7,200 s/day) or faster-whisper | — | Whisper isn't streaming, so expect ~0.5–1 s extra latency vs Deepgram (knowledge) | — | CPU faster-whisper: too slow for live calls |
| — | TTS | **Kokoro** (best free quality) / **Piper** (fastest) | — | Piper sounds robotic; Kokoro is decent | — | Piper Y; Kokoro borderline for real time (est.) |
| — | LLM | Groq free (low latency) | — | — | — | — |

**Telephony cost floor (no free phone numbers exist):**

| Carrier | Number | Inbound | Outbound | Streaming | ≈ per inbound minute |
|---|---|---|---|---|---|
| **Telnyx** | $1.00/mo | from $0.0032/min | from $0.005/min | $0.0035/min + $0.002/min platform fee | **≈ $0.009/min** |
| Twilio | $1.15/mo | $0.0085/min | $0.014/min | $0.0044/min (Media Streams) | ≈ $0.013/min |
| Telnyx turnkey AI agent | $1.00/mo | — | — | $0.05/min engine (STT+TTS+orchestration); Telnyx estimates ~$0.06/min all-in | **≈ $0.06/min, no server to run** |

Compliance (knowledge): **outbound** AI-voice calls to consumers need prior express consent under the TCPA (FCC, 2024). Keep this an **inbound** hotline.

**Recommendation (job 5):** **Pipecat + Telnyx number + Groq (Whisper + LLM, free tier) + Kokoro/Piper**, hosted on **Modal's $30/mo credit** or an always-on small VM, at ≈ $1/mo + ~1¢/min. If he wants zero ops, the **Telnyx AI agent at ~$0.06/min** is the cheapest paid option, far below Vapi or Bland.

---

## 6. Polymarket edge scanner / cross-market arb detector (read-only)

The owner places any bets himself; nothing here trades.

| # | Source | Free? | Limits | Notes |
|---|---|---|---|---|
| 1 | **Polymarket Gamma API** (markets, events) | Free, public reads | `/markets` 300 req/10 s, `/events` 500/10 s, general 4,000/10 s | Market metadata, outcomes, volumes |
| 2 | **Polymarket CLOB public reads** (`/book`, `/price`, `/midpoint`) | Free | 1,500 req/10 s each; batch 500/10 s | Order books and mids for edge math |
| 3 | **Polymarket Data API** | Free | 1,000 req/10 s general | Trades, price history |
| 4 | **CoinGecko Demo key** | Free (key needed) | 100 calls/min (docs); keyless is IP-shared, unspecified | Spot prices for crypto-linked markets |
| 5 | **Coinbase / Kraken public market data via ccxt** | Free, no key | Exchange-specific | ccxt 44.7k stars, MIT. Use in place of Binance. |
| ✗ | Binance.com | Free, but **returns HTTP 451 from Vercel and many cloud/datacenter IPs**, with US geo-restrictions | — | `data-api.binance.vision` is a market-data-only host, but cloud-IP blocking may still apply. Don't depend on it. |

**SDK note:** `Polymarket/py-clob-client` (1.2k stars) is now **archived and "no longer functional"**. Its successor is `Polymarket/py-sdk` (155 stars, MIT, `PublicClient()` without credentials). For a TS/Vercel app, plain `fetch` to Gamma and CLOB is simplest.

**Recommendation (job 6):** **Gamma + CLOB public reads + CoinGecko Demo / Coinbase-Kraken via ccxt**, run every 15 min from the existing GitHub Actions job. Show "edge" alerts only, with no order placement. $0.

---

## 7. LLM for agents and briefings

| # | Option | Cost | Limits | Quality | Caveat |
|---|---|---|---|---|---|
| 1 | **Gemini 2.5 Flash / Flash-Lite (AI Studio free)** | $0 | Flash 10 RPM / 250 RPD; Flash-Lite 15 RPM / 1,000 RPD; Pro 5 RPM / 100 RPD | Strong | **Free-tier data may be used for training and human review**: no client or private data |
| 2 | **Groq free** (gpt-oss-120b, gpt-oss-20b, qwen3.8-27b) | $0 | 10 RPM, 100 RPD, 8K TPM, 200K TPD per model | Good, very fast | Low daily caps; rotate models |
| 3 | **OpenRouter `:free` models** | $0 | **50 req/day** (20 RPM); **1,000/day after a one-time ≥$10 credit purchase** (his choice) | Varies by model | Free models can disappear; providers may log prompts |
| 4 | **Ollama** (188.1k stars, MIT) / **llama.cpp** (132.5k, MIT) on a low-end PC | $0 | — | Llama 3.2 3B / Qwen2.5 3B Q4 (~2 GB RAM) are OK for summaries and classification; weak at reasoning | **Speed (est.):** an i7 laptop gets ~20 tok/s on 3B Q4. On a low-end 2-core CPU, expect **~3–6 tok/s for 3B** and **~8–12 tok/s for 1B** (Llama 3.2 1B, Qwen3-1.7B). A long prompt can take 1+ min to read. Usable for **overnight batch briefings**, not live chat. 7B+: no. |

**Recommendation (job 7):** **Gemini 2.5 Flash-Lite** as the default for agents and briefings (1,000 free/day), **Groq** as fast fallback, and **Ollama with Llama 3.2 3B on a low-end PC** only for private, non-urgent batch summaries. Keep any private or customer data off free hosted tiers.

---

## 8. Email for 2FA / notifications (Resend)

**Confirmed: Resend's free plan covers it.** 3,000 emails/month, **100/day**, 3 custom domains, 30-day log retention. Fine for 2FA codes, alerts and receipts for one person. Don't use it for cold outreach (account risk, knowledge). If daily alerts ever exceed 100, batch them into a digest.

---

## One recommendation per job (summary)

| Job | Recommendation | Monthly cost |
|---|---|---|
| 1 UGC | MoneyPrinterTurbo-style faceless pipeline (Kokoro + faster-whisper + FFmpeg/MoviePy, Pexels/LTX B-roll). OmniHuman on fal **$0.14/s** only for avatar ads. Drop Arcads. | $0 + ~$2 per avatar ad + ~$0.45 per AI B-roll clip |
| 2 SEO | Astro on Vercel/Cloudflare Pages + Gemini 2.5 Flash free + Pexels | $0 |
| 3 Distribution | Existing GitHub Actions posting: YouTube (free) + TikTok inbox/audit + Instagram Graph; X text-only. Postiz if a UI is wanted. | $0 (X 1.5¢/post) |
| 4 Lead-to-cash | Apollo free + google-maps-scraper → Supabase; low-volume cold email from a separate domain; DocuSeal; Stripe Payment Links | ~mailbox cost + Stripe fees |
| 5 Voice | Pipecat + Telnyx + Groq + Kokoro/Piper on Modal credits (or the Telnyx AI agent at ~$0.06/min) | ≈ $1 + ~1¢/min |
| 6 Polymarket | Gamma + CLOB reads + CoinGecko Demo / ccxt (Coinbase/Kraken), read-only | $0 |
| 7 LLM | Gemini Flash-Lite → Groq fallback → Ollama 3B local for private batch | $0 |
| 8 Email | Keep Resend free | $0 |

## What the owner has to do himself

Accounts and keys are his to create and paste into Vercel or GitHub secrets. We don't do these.

1. **Google AI Studio** account → Gemini API key (`GEMINI_API_KEY`).
2. **Groq** account → API key (`GROQ_API_KEY`).
3. **fal.ai** account (only if he wants avatar or B-roll clips) → key, plus a **spending cap** set in fal.
4. **Kaggle** account, phone-verified to unlock GPU (only for free LatentSync/LTX runs).
5. **Modal** account (Starter, $30 free credits) if the voice agent or GPU jobs need an API.
6. **Pexels** API key (free stock footage).
7. **Google Cloud project** → enable YouTube Data API v3 + OAuth consent; connect his channel.
8. **TikTok for Developers** app → apply for Content Posting API and **submit for audit**.
9. **Meta developer app** + switch Instagram to a **Professional** account linked to a Facebook Page.
10. **LinkedIn developer app** ("Share on LinkedIn").
11. **X developer account**: pay-per-use credits and a **monthly spending limit**, only if he wants X.
12. **Telnyx** (or Twilio) account → buy one number (~$1/mo) → API key, for the voice hotline.
13. **CoinGecko Demo** API key.
14. **Separate sending domain + mailbox** for cold outreach, with SPF/DKIM/DMARC set in DNS.
15. **Apollo** free account.
16. Keep **Resend** as is. Optional: **OpenRouter** account (the $10 credit is his call).

---

## Sources

- GitHub repo pages (stored copies, Oct–Dec 2026): https://github.com/harry0703/MoneyPrinterTurbo, https://github.com/Wan-Video/Wan2.2, https://github.com/Lightricks/LTX-Video, https://github.com/comfyanonymous/ComfyUI, https://github.com/bytedance/LatentSync, https://github.com/MeiGen-AI/InfiniteTalk, https://github.com/KwaiVGI/LivePortrait, https://github.com/OpenTalker/SadTalker, https://github.com/Rudrabha/Wav2Lip, https://github.com/Tencent-Hunyuan/HunyuanVideo-Avatar, https://github.com/hexgrad/kokoro, https://github.com/OHF-Voice/piper1-gpl, https://github.com/resemble-ai/chatterbox, https://github.com/rany2/edge-tts, https://github.com/fishaudio/fish-speech, https://github.com/SYSTRAN/faster-whisper, https://github.com/m-bain/whisperX, https://github.com/Zulko/moviepy, https://github.com/remotion-dev/remotion, https://github.com/gitroomhq/postiz-app, https://github.com/inovector/mixpost, https://github.com/withastro/astro, https://github.com/gohugoio/hugo, https://github.com/twentyhq/twenty, https://github.com/documenso/documenso, https://github.com/docusealco/docuseal, https://github.com/OpenSignLabs/OpenSign, https://github.com/invoiceninja/invoiceninja, https://github.com/knadh/listmonk, https://github.com/mautic/mautic, https://github.com/gosom/google-maps-scraper, https://github.com/reacherhq/check-if-email-exists, https://github.com/pipecat-ai/pipecat, https://github.com/livekit/agents, https://github.com/vocodedev/vocode-core, https://github.com/ollama/ollama, https://github.com/ggml-org/llama.cpp, https://github.com/Polymarket/py-clob-client, https://github.com/Polymarket/py-sdk, https://github.com/ccxt/ccxt
- Free GPUs: https://gpuperhour.com/blog/free-cloud-gpus-and-credits · https://huggingface.co/docs/hub/spaces-zerogpu · https://modal.com/pricing
- Video pricing: https://fal.ai/models/fal-ai/bytedance/omnihuman/llms.txt · https://fal.ai/models/fal-ai/infinitalk/llms.txt · https://fal.ai/models/fal-ai/kling-video/v2.5-turbo/pro/image-to-video/llms.txt · https://docs.ltx.io/pricing · https://dev.to/frankfu/deployment-tests-of-imtalker-and-latentsync-1lma
- TTS speed: https://5uck1ess.github.io/tts-bench/mac-default/speed.html
- LLM free tiers: https://console.groq.com/docs/rate-limits · https://ai.google.dev/gemini-api/docs/rate-limits · https://dev.to/yangkai/gemini-api-free-tier-the-real-limits-and-the-data-catch-ji1 · https://openrouter.ai/docs/api-reference/limits
- CPU LLM speed: https://insiderllm.com/guides/cpu-only-llms-what-actually-works/
- Social APIs: https://docs.x.com/x-api/getting-started/pricing · https://developers.google.com/youtube/v3/determine_quota_cost · https://docs.postiz.com/providers/tiktok · https://developers.tiktok.com/doc/content-sharing-guidelines · https://developers.facebook.com/docs/instagram-platform/content-publishing/ · https://www.blotato.com/blog/mixpost-vs-postiz
- Leads/email: https://prospeo.io/s/apolloio-pricing · https://support.google.com/mail/answer/81126 · https://resend.com/pricing
- Telephony: https://telnyx.com/pricing/voice-ai-agents · https://www.twilio.com/en-us/voice/pricing/us
- Market data: https://docs.polymarket.com/api-reference/rate-limits · https://docs.coingecko.com/docs/common-errors-rate-limit · https://developers.binance.com/docs/binance-spot-api-docs/faqs/market_data_only · https://community.vercel.com/t/binance-api-calls-on-vercel/29895

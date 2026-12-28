// Agent blueprint for the 10 money methods.
// This is a plan, not a running system: every agent below is "planned" until its
// scheduled job exists and has written real results. Nothing here posts, spends,
// sends, pays out or trades. Those steps only happen after the owner approves a
// card in the Approval Inbox, and bets, trades and crypto moves are never done by
// an agent at all.

export type AgentState = 'planned' | 'retired'

export interface BlueprintAgent {
  name: string
  does: string
}

export interface BlueprintJob {
  num: number
  title: string
  goal: string
  firstTarget: string
  agents: BlueprintAgent[]
  schedule: string
  freeTools: string[]
  dashboard: string
  needsYes: string
  state: AgentState
  /** Week in the switch-on order (1-4), or null when retired. */
  week: number | null
  /** True for jobs where the owner places any bet, trade or crypto move himself. */
  ownerTradesOnly?: boolean
}

export const BLUEPRINT: BlueprintJob[] = [
  {
    num: 1,
    title: 'AI Client Acquisition Funnel',
    goal: 'Sign paying local-business clients for AI video ads and follow-up.',
    firstTarget: '1 client at $500–$1,500 a month',
    agents: [
      { name: 'Lead Finder', does: 'Adds 20 local businesses a day (dental, HVAC, gyms, med spas) to Leads.' },
      { name: 'Researcher', does: 'Scores each lead and notes one specific hook.' },
      { name: 'Outreach Writer', does: 'Drafts a short personal email for each good lead.' },
    ],
    schedule: 'Daily, 7 AM',
    freeTools: ['Apollo free', 'Google Maps scraper (low volume)', 'Gemini free', 'Separate outreach domain'],
    dashboard: 'Leads added, drafts waiting, replies, deals won',
    needsYes: 'Every email sent and every invoice sent',
    state: 'planned',
    week: 1,
  },
  {
    num: 2,
    title: 'Cross-Market Arb + Edge-Entry Hedge',
    goal: 'Spot price gaps between Polymarket and crypto prices for you to act on.',
    firstTarget: '5 checked alerts a week',
    agents: [
      { name: 'Price Scanner', does: 'Reads Polymarket and Coinbase or Kraken prices (read-only).' },
      { name: 'Gap Checker', does: 'Flags gaps above your threshold, with one line of reasoning.' },
    ],
    schedule: 'Every 15 minutes',
    freeTools: ['Polymarket public data', 'CoinGecko free key', 'ccxt'],
    dashboard: 'Live alert list with time and gap size',
    needsYes: 'Nothing is ever placed by an agent; you place any trade yourself',
    state: 'planned',
    week: 4,
    ownerTradesOnly: true,
  },
  {
    num: 3,
    title: 'SEO Content Swarm',
    goal: 'A blog that ranks and sends visitors to your products.',
    firstTarget: '3 articles a week, first 100 visitors a month',
    agents: [
      { name: 'Topic Researcher', does: 'Picks keywords people actually search for.' },
      { name: 'Writer', does: 'Drafts each article.' },
      { name: 'Editor', does: 'Checks facts, removes made-up claims, adds product links.' },
    ],
    schedule: 'Mon, Wed, Fri',
    freeTools: ['Astro on Vercel or Cloudflare Pages', 'Gemini free', 'Pexels images'],
    dashboard: 'Drafts ready, articles live, visits',
    needsYes: 'Publishing each article',
    state: 'planned',
    week: 2,
  },
  {
    num: 4,
    title: 'AI UGC Factory + Client Ad Packs',
    goal: 'Short vertical ads for your products and for Job 1 clients.',
    firstTarget: '3 sample ad packs for prospects',
    agents: [
      { name: 'Script Writer', does: 'Writes 15–30 second ad scripts.' },
      { name: 'Video Builder', does: 'Makes faceless videos: stock footage, free voice, captions.' },
      { name: 'Quality Checker', does: 'Blocks filler video and made-up income claims.' },
    ],
    schedule: 'Daily, a few videos at a time',
    freeTools: ['MoneyPrinterTurbo-style pipeline', 'Kokoro voice', 'faster-whisper captions', 'FFmpeg', 'Pexels'],
    dashboard: 'Videos ready, posted, views and clicks',
    needsYes: 'Every public post, and any paid video (talking AI person ≈ $2 per 15 s)',
    state: 'planned',
    week: 2,
  },
  {
    num: 5,
    title: 'Vibe-Code Agency + Acquisition Funnels',
    goal: 'Simple websites and landing pages for clients Job 1 finds.',
    firstTarget: '1 paid site at $500–$1,500',
    agents: [
      { name: 'Site Auditor', does: "Reviews a prospect's current site and lists fixes." },
      { name: 'Builder', does: 'Makes a demo landing page from your template.' },
      { name: 'Proposal Writer', does: 'Drafts the proposal with price.' },
    ],
    schedule: 'When a lead is marked interested',
    freeTools: ['Vercel free', 'DocuSeal or Documenso', 'Stripe Payment Links'],
    dashboard: 'Demos built, proposals waiting, signed',
    needsYes: 'Sending proposals and invoices; signing is yours',
    state: 'planned',
    week: 3,
  },
  {
    num: 6,
    title: 'Polymarket Script Trader + Edge-Entry',
    goal: 'A daily list of low-priced markets worth a look.',
    firstTarget: '1 scan every day, saved and scored',
    agents: [
      { name: 'Edge Scanner', does: 'Finds markets at 10¢ or less with real volume and 7+ days left.' },
      { name: 'Analyst', does: 'Writes one line of reasoning for each.' },
    ],
    schedule: 'Daily, 8 AM',
    freeTools: ['Polymarket public data', 'Gemini free'],
    dashboard: "Today's scan on the Polymarket Markets tab",
    needsYes: 'Agents never bet; you place any bet yourself',
    state: 'planned',
    week: 1,
    ownerTradesOnly: true,
  },
  {
    num: 7,
    title: 'AI Consulting + Agent-as-a-Service',
    goal: 'Sell setup help and monthly agent services to small businesses.',
    firstTarget: '1 discovery call booked',
    agents: [
      { name: 'Offer Writer', does: 'Keeps the services page and packages current.' },
      { name: 'LinkedIn Drafter', does: 'Drafts 3 posts a week.' },
      { name: 'Follow-up Agent', does: 'Drafts replies to anyone who engages.' },
    ],
    schedule: '3 times a week',
    freeTools: ['Gemini free', 'LinkedIn posting', 'Calendly free'],
    dashboard: 'Posts drafted, posted, calls booked',
    needsYes: 'Every post and every message',
    state: 'planned',
    week: 3,
  },
  {
    num: 8,
    title: 'Liquidity Sniper (MT5)',
    goal: 'Retired at your request; MT5 is removed from the app.',
    firstTarget: '—',
    agents: [],
    schedule: '—',
    freeTools: [],
    dashboard: '—',
    needsYes: '—',
    state: 'retired',
    week: null,
  },
  {
    num: 9,
    title: 'AI Voice Agent Hotline',
    goal: 'An AI that answers calls for small businesses after hours.',
    firstTarget: '1 working demo line, then 1 paying client',
    agents: [
      { name: 'Voice Agent', does: 'Answers inbound calls, books appointments, takes messages.' },
      { name: 'Call Reviewer', does: 'Summarizes each call for the business owner.' },
    ],
    schedule: 'Whenever a call comes in',
    freeTools: ['Pipecat', 'Groq free', 'Kokoro or Piper voice', 'Modal free credit'],
    dashboard: 'Calls handled, bookings made',
    needsYes: 'Buying the phone number (≈ $1/month + ≈ 1¢/min). Inbound only.',
    state: 'planned',
    week: 4,
  },
  {
    num: 10,
    title: 'Crypto Arbitrage Bot',
    goal: 'Watch for price gaps across crypto exchanges and alert you.',
    firstTarget: '5 checked alerts a week',
    agents: [
      { name: 'Exchange Watcher', does: 'Reads public prices from Coinbase and Kraken (read-only).' },
      { name: 'Alert Agent', does: 'Flags gaps that remain after fees.' },
    ],
    schedule: 'Every 15 minutes',
    freeTools: ['ccxt', 'CoinGecko free'],
    dashboard: 'Alert list',
    needsYes: 'Agents never move crypto; you make any move yourself',
    state: 'planned',
    week: 4,
    ownerTradesOnly: true,
  },
]

export const OPS_DIRECTOR = {
  name: 'Ops Director',
  does: "Runs last each morning: reads every job's results, writes the Daily Briefing and puts every waiting yes in the Approval Inbox.",
  schedule: 'Daily, after the job agents',
}

export const SETUP_STEPS: string[] = [
  'Add CRON_SECRET in Vercel and as a GitHub Actions secret (same value)',
  'Add ADMIN_USER_IDS (your user id) in Vercel',
  'Merge updates 1 to 4 on GitHub, in order',
  'Create free accounts: Gemini, Groq, Pexels, YouTube, CoinGecko, Apollo',
  'Set up a separate email domain for outreach',
  'Delete the 153 filler videos from April still on your social accounts',
]

export const CHAINS: string[] = [
  'Jobs 1 → 4 → 5 → 7: find a business, make a sample ad, build a demo page, offer the monthly service.',
  'Jobs 3 + 4: each article gets a short video; each video points to an article or product.',
  'Jobs 2, 6 and 10 share one price feed and only ever alert you.',
]

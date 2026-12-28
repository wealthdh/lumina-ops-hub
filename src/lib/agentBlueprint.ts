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

// Dec 28, 2026: the five ideas that overlap the separate X Income command center
// (UGC Factory, AI Consulting, SEO Swarm, Vibe-Code Agency, Client Acquisition
// Funnel) were cut, and the retired MT5 slot was reused. The Ops Hub now covers
// markets, signals and data only; the X Income list is a different app and is
// never mixed in here.
export const BLUEPRINT: BlueprintJob[] = [
  {
    num: 1,
    title: 'Edge Report',
    goal: "Turn the daily Polymarket scan into a paid daily report: today's low-priced markets with one line of reasoning each.",
    firstTarget: '1 paying subscriber at $9–$19 a month',
    agents: [
      { name: 'Report Builder', does: "Builds today's report from the Market Scanner's saved list." },
      { name: 'Fact Checker', does: 'Removes anything that reads as betting advice or a promised result.' },
    ],
    schedule: 'Daily, 9 AM',
    freeTools: ['Polymarket public data', 'Gemini free', 'Stripe Payment Links'],
    dashboard: 'Reports built, subscribers, revenue',
    needsYes: 'Publishing the report page, its price and its payment link. Information only, never advice.',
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
    title: 'Copy-Trader Signals (paper only)',
    goal: "Follow top public Polymarket traders, log each new position as a signal and paper-trade it with an imaginary bankroll.",
    firstTarget: '30 days of paper results you can judge',
    agents: [
      { name: 'Trader Tracker', does: "Reads top traders' public positions and logs each new one as a signal." },
      { name: 'Paper Trader', does: 'Paper-trades every signal and shows the 30-day paper result.' },
    ],
    schedule: 'Every hour',
    freeTools: ['Polymarket public data', 'Supabase free'],
    dashboard: 'Signals today, paper bankroll, 30-day paper result',
    needsYes: 'Agents never bet; paper trades only. Any real bet is yours, and check Polymarket is allowed where you live.',
    state: 'planned',
    week: 2,
    ownerTradesOnly: true,
  },
  {
    num: 4,
    title: 'Synergy Brain (vault research)',
    goal: 'Read the research notes in your Obsidian vault and turn them into ideas for each Ops Hub job.',
    firstTarget: '1 weekly research note per job',
    agents: [
      { name: 'Vault Reader', does: 'Reads your vault notes (read only) and picks out what bears on each job.' },
      { name: 'Linker', does: 'Links findings to jobs and writes one suggestion per job.' },
    ],
    schedule: 'Weekly, Sunday',
    freeTools: ['Obsidian vault files', 'Gemini free'],
    dashboard: 'Notes read, suggestions written, suggestions adopted',
    needsYes: 'None (read only, suggestions only)',
    state: 'planned',
    week: 3,
  },
  {
    num: 5,
    title: 'News-to-Odds Alerts',
    goal: "Flag Polymarket markets whose odds haven't caught up with fresh news yet.",
    firstTarget: '5 checked alerts a week',
    agents: [
      { name: 'News Watcher', does: 'Reads free public news feeds and matches headlines to open markets.' },
      { name: 'Odds Checker', does: 'Flags markets whose price has not moved since the news, with the headline and time.' },
    ],
    schedule: 'Every 30 minutes',
    freeTools: ['GDELT (free, no key)', 'RSS feeds', 'Polymarket public data'],
    dashboard: 'Alert list with headline, market and odds',
    needsYes: 'Alerts only; you place any bet yourself',
    state: 'planned',
    week: 2,
    ownerTradesOnly: true,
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
    title: 'Funding-Rate Monitor',
    goal: 'Watch crypto perpetual funding rates and alert you when one is unusually high or low.',
    firstTarget: '5 checked alerts a week',
    agents: [
      { name: 'Funding Watcher', does: 'Reads public funding rates from major exchanges (read-only).' },
      { name: 'Alert Agent', does: 'Flags rates past your threshold, with the exchange, pair and time.' },
    ],
    schedule: 'Every hour',
    freeTools: ['ccxt', 'Exchange public APIs'],
    dashboard: 'Funding alert list',
    needsYes: 'Alerts only; you make any trade yourself',
    state: 'planned',
    week: 3,
    ownerTradesOnly: true,
  },
  {
    num: 8,
    title: 'Market Data Feed',
    goal: 'One shared feed of prices and odds that every market job reads, so each number comes from the same place.',
    firstTarget: 'Feed updating every 5 minutes with no gaps for a week',
    agents: [
      { name: 'Feed Keeper', does: 'Saves Polymarket odds and crypto prices every 5 minutes and flags gaps or stale data.' },
    ],
    schedule: 'Every 5 minutes',
    freeTools: ['Polymarket public data', 'CoinGecko free key', 'ccxt', 'Supabase free'],
    dashboard: 'Last update time, missed updates',
    needsYes: 'None (read only)',
    state: 'planned',
    week: 1,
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
  does: "Runs last each morning: checks every worker ran and did its job, flags any that stalled or aren't earning, writes the Daily Briefing and puts every waiting yes in the Approval Inbox.",
  schedule: 'Daily, after the job agents',
}

export const SETUP_STEPS: string[] = [
  'Add CRON_SECRET in Vercel and as a GitHub Actions secret (same value)',
  'Add ADMIN_USER_IDS (your user id) in Vercel',
  'Merge updates 1 to 4 on GitHub, in order',
  'Create free accounts: Gemini, Groq, CoinGecko',
  'Delete the 153 filler videos from April still on your social accounts',
]

export const CHAINS: string[] = [
  "Jobs 6 → 1: today's Polymarket scan becomes the daily Edge Report.",
  'Job 8 feeds jobs 2, 5, 6, 7 and 10 from one shared price and odds feed; all of them only alert you.',
  'Jobs 3 + 5: copy-trader signals and news alerts land next to the scan, with paper results only.',
  'Job 4 reads your vault notes and suggests which job to improve next.',
]

// ─── One agent per tab ───────────────────────────────────────────────────────
// Each worker owns one tab of the Ops Hub, works it every day and reports back to
// agent_runs (what it did, items done, confirmed revenue, approvals it queued).
// The Ops Director watches them all; the Research agent suggests improvements.

export interface TabAgent {
  id: string
  tab: string
  name: string
  daily: string
  methods: number[]
  schedule: string
  /** A run is expected at least this often; longer gaps show as stalled. */
  cadenceHours: number
  /** True if this worker is expected to bring in money (not a support role). */
  earns: boolean
  needsYes: string
  week: number
}

export const TAB_AGENTS: TabAgent[] = [
  { id: 'poly-markets', tab: 'Polymarket Markets', name: 'Market Scanner', daily: "Scans Polymarket for markets at 10¢ or less with real volume and 7+ days left, scores them and saves today's list for the Edge Report.", methods: [6, 1], schedule: 'Daily, 8 AM', cadenceHours: 26, earns: false, needsYes: 'Never bets. You place any bet yourself.', week: 1 },
  { id: 'poly-script', tab: 'Poly Script Trader', name: 'Signals Analyst', daily: "Logs top public traders' new positions as signals, paper-trades them, writes one line of reasoning per scanned market and tracks how past picks resolved.", methods: [3, 6, 2], schedule: 'Hourly signals; reasoning daily, 8:30 AM', cadenceHours: 26, earns: false, needsYes: 'Never bets. Paper trades only; any real bet is yours.', week: 2 },
  { id: 'digital-assets', tab: 'Digital Asset Store', name: 'Store Agent', daily: "Publishes today's Edge Report, keeps its page and payment link working and checks each sale is recorded and delivered.", methods: [1], schedule: 'Daily, 9 AM', cadenceHours: 26, earns: true, needsYes: 'New products, prices and payment links', week: 1 },
  { id: 'synergy', tab: 'Synergy Brain', name: 'Synergy Agent', daily: 'Reads your Obsidian vault research notes (read only), links what it finds to each job and writes one suggestion per job.', methods: [4], schedule: 'Weekly, Sunday', cadenceHours: 170, earns: false, needsYes: 'None (read only, suggestions only)', week: 3 },
  { id: 'money-flow', tab: 'Money Flow', name: 'Money Flow Agent', daily: 'Totals confirmed income by method and suggests where to put your time next.', methods: [], schedule: 'Weekly, Sunday', cadenceHours: 170, earns: false, needsYes: 'None (suggestions only)', week: 2 },
  { id: 'montecarlo', tab: 'Scenario Runner', name: 'Scenario Agent', daily: 'Runs what-if ranges from real income so far. Labels them as guesses, never forecasts.', methods: [], schedule: 'Weekly, Sunday', cadenceHours: 170, earns: false, needsYes: 'None', week: 3 },
  { id: 'tax-optimizer', tab: 'Tax Shield Vault', name: 'Tax Agent', daily: 'Sets aside an estimate from each confirmed sale and keeps a CSV ready for your accountant.', methods: [], schedule: 'Weekly', cadenceHours: 170, earns: false, needsYes: 'None (no money moves)', week: 2 },
  { id: 'transactions', tab: 'Cash Out History', name: 'Payout Watcher', daily: 'Checks every cash-out landed and flags anything stuck or odd.', methods: [], schedule: 'Daily', cadenceHours: 26, earns: false, needsYes: 'Every payout', week: 2 },
  { id: 'education', tab: 'AI Education Hub', name: 'Learning Agent', daily: 'Adds free courses that match what the other agents need you to learn.', methods: [], schedule: 'Weekly', cadenceHours: 170, earns: false, needsYes: 'None', week: 4 },
  { id: 'market-feed', tab: 'Market Data Feed (new)', name: 'Feed Keeper', daily: 'Saves Polymarket odds and crypto prices every 5 minutes for every market job, and flags gaps or stale data.', methods: [8], schedule: 'Every 5 minutes', cadenceHours: 1, earns: false, needsYes: 'None (read only)', week: 1 },
  { id: 'news-odds', tab: 'News-to-Odds Alerts (new)', name: 'News Watcher', daily: "Matches fresh public news to open Polymarket markets and flags odds that haven't moved yet.", methods: [5], schedule: 'Every 30 minutes', cadenceHours: 2, earns: false, needsYes: 'Alerts only. You place any bet yourself.', week: 2 },
  { id: 'funding-rates', tab: 'Funding Rates (new)', name: 'Funding Watcher', daily: 'Reads public perpetual funding rates and flags any past your threshold.', methods: [7], schedule: 'Every hour', cadenceHours: 3, earns: false, needsYes: 'Alerts only. You make any trade yourself.', week: 3 },
  { id: 'voice', tab: 'Voice Hotline (new)', name: 'Voice Agent', daily: 'Answers inbound calls for client businesses, books appointments and summarizes each call.', methods: [9], schedule: 'When a call comes in', cadenceHours: 170, earns: true, needsYes: 'Buying the phone number; inbound calls only', week: 4 },
  { id: 'crypto-alerts', tab: 'Crypto Alerts (new)', name: 'Price Gap Watcher', daily: 'Reads public exchange prices and flags gaps that remain after fees.', methods: [2, 10], schedule: 'Every 15 minutes', cadenceHours: 2, earns: false, needsYes: 'Never moves crypto. You make any move yourself.', week: 4 },
]

export const RESEARCH_AGENT = {
  id: 'research',
  name: 'Research + Skills Agent',
  does: "Two in one. Daily: reviews every tab and reads public X posts (read only: no posting, liking or following) for better ways to do each worker's job, and writes suggestions per worker. Weekly: rewrites a worker's skill file (its playbook), but only where a tested change did better on the Money Agent's real numbers. Each change shows before and after here, and the old version is kept so it can be rolled back.",
  schedule: 'Daily, 6 AM · skills on Sunday',
  cadenceHours: 26,
  needs: 'X read access (paid API) or posts you save; free alternative: public blogs and GitHub',
}

export const MONEY_AGENT = {
  id: 'money',
  name: 'Money Agent',
  does: 'The bookkeeper. Tracks what each worker actually earns (Stripe and logged income only) and what it costs (paid tools, API use), real numbers only, so the Ops Director can see who is pulling their weight and who should be cut.',
  schedule: 'Daily, 11 PM',
  cadenceHours: 26,
}

export const OPS_DIRECTOR_ID = 'ops-director'

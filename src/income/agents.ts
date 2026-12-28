// Agents for the X Income Lab, set up the same way as the Ops Hub Agents tab:
// one worker per idea tab, a Chief of Staff over all of them, a Money Agent
// (bookkeeper) and an R&D department agent that researches and updates every
// worker's skill file. All of them are planned, not running. They report to the
// shared agent_runs / agent_suggestions / agent_skills tables with ids that start
// with "x-", and queue anything that posts, spends, sends or signs up in
// pending_actions with an action_type that starts with "x_", which only the
// owner can approve.

import type { TabAgent } from '../lib/agentBlueprint'
import type { AgentBoardConfig, BoardMeta } from '../components/AgentsTab'
import { INCOME_IDEAS } from './ideas'

const DAILY = 26
const WEEKLY = 170

export const X_WORKERS: TabAgent[] = [
  { id: 'x-ugc', tab: 'UGC Videos', name: 'UGC Agent', daily: 'Checks new brand briefs on the platforms you joined (read only), drafts a hook and script for each good one, and tracks applications and payouts.', methods: [1], schedule: 'Daily, 8 AM', cadenceHours: DAILY, earns: true, needsYes: 'Every application, pitch and post', week: 1 },
  { id: 'x-local-ads', tab: 'Local Video Ads', name: 'Local Ads Agent', daily: 'Adds local businesses with weak video to the prospect list, drafts a personal pitch and a sample ad script for each, and reads promo-code results.', methods: [2], schedule: 'Daily, 7 AM', cadenceHours: DAILY, earns: true, needsYes: 'Every message, ad spend and post', week: 1 },
  { id: 'x-upwork', tab: 'Upwork Freelancer', name: 'Upwork Agent', daily: 'Reads new jobs that match your niche, skips clients who pay below your rate, and drafts a short proposal for the best 2-3.', methods: [3], schedule: 'Daily, 9 AM', cadenceHours: DAILY, earns: true, needsYes: 'Every proposal and any Connects bought', week: 1 },
  { id: 'x-product', tab: 'Digital Product', name: 'Product Agent', daily: 'Checks the product page and delivery still work, logs real sales from the store, and drafts the next launch or follow-up post.', methods: [4], schedule: 'Daily', cadenceHours: DAILY, earns: true, needsYes: 'Publishing, price changes and every post', week: 2 },
  { id: 'x-channel', tab: 'Content Channel', name: 'Channel Agent', daily: 'Picks the next Short from the idea list, drafts its script, title and description, and reads views and affiliate clicks.', methods: [5], schedule: 'Daily, 6 PM', cadenceHours: DAILY, earns: true, needsYes: 'Every upload and channel change', week: 2 },
  { id: 'x-microdramas', tab: 'AI Microdramas', name: 'Microdrama Agent', daily: 'Drafts the next episode\'s script and shot list and notes what the top AI dramas on the weekly chart did differently.', methods: [6], schedule: 'Daily', cadenceHours: DAILY, earns: true, needsYes: 'Paid credits and every episode posted', week: 3 },
  { id: 'x-avatars', tab: 'AI Avatars', name: 'Avatar Agent', daily: 'Keeps each character\'s prompts and reference sheet consistent and drafts licensing outreach to businesses.', methods: [7], schedule: 'Weekly, Monday', cadenceHours: WEEKLY, earns: true, needsYes: 'Paid tools, outreach and any license sent', week: 3 },
  { id: 'x-tiktok-shop', tab: 'TikTok Shop', name: 'TikTok Shop Agent', daily: 'Finds rising products that fit the account, drafts growth-video scripts and tracks the follower count toward 1,000.', methods: [8], schedule: 'Daily', cadenceHours: DAILY, earns: true, needsYes: 'Every post, sample and purchase', week: 4 },
  { id: 'x-small-app', tab: 'Small App', name: 'App Agent', daily: 'Tracks the build checklist and drafts the next marketing slideshow from your own share cards.', methods: [9], schedule: 'Weekly, Wednesday', cadenceHours: WEEKLY, earns: true, needsYes: 'Deploys, store sign-ups and every post', week: 4 },
  { id: 'x-bug-bounty', tab: 'Bug Bounties', name: 'Bug Bounty Coach', daily: 'Picks this week\'s free labs and reading from the 8-week plan and logs what you finished. Never tests any real target.', methods: [10], schedule: 'Weekly, Sunday', cadenceHours: WEEKLY, earns: false, needsYes: 'Any real test and every report (you send them)', week: 4 },
]

export const CHIEF_OF_STAFF: BoardMeta = {
  name: 'Chief of Staff',
  does: "Runs last each morning across all 10 ideas: checks every worker ran and did its job, flags any that stalled, failed or aren't earning, picks the 3 moves that matter most today and puts every waiting yes in the Approval Inbox.",
  schedule: 'Daily, after the workers',
}

export const X_MONEY_AGENT: BoardMeta = {
  name: 'Money Agent',
  does: 'The bookkeeper for this lab. Records what each idea actually earned (platform payouts, store sales, client payments) and what it cost (credits, tools, ad spend), real numbers only, so the Chief of Staff can see which ideas to push and which to cut.',
  schedule: 'Daily, 11 PM',
}

export const RND_AGENT: BoardMeta = {
  name: 'R&D Department',
  does: "Research and skills for every worker. Daily: reads public X posts (read only: no posting, liking or following) and each idea's sources for better methods, and writes suggestions per worker. Weekly: updates a worker's skill file only where a tested change did better on the Money Agent's real numbers, showing before and after, with the old version kept for rollback.",
  schedule: 'Daily, 6 AM · skills on Sunday',
  needs: 'X read access (paid API) or posts you save; free alternative: public blogs, YouTube and GitHub',
}

export const X_BOARD: AgentBoardConfig = {
  title: 'Agents',
  intro: `One worker per idea tab (${X_WORKERS.length}), plus the Chief of Staff, the Money Agent and the R&D Department. Each worker reports what it did, its progress and confirmed earnings here, and this page refreshes itself every minute. None is switched on yet.`,
  agents: X_WORKERS,
  director: CHIEF_OF_STAFF,
  money: X_MONEY_AGENT,
  research: RND_AGENT,
  setupSteps: [
    'Merge the Ops Hub updates and this one on GitHub, in order',
    'Open the week-1 accounts on each idea tab (yours to open)',
    'Choose where agents read X from (paid API or posts you save)',
  ],
  weekOneSupport: ['Chief of Staff', 'Money Agent', 'R&D Department'],
  chains: [
    'UGC videos → portfolio → local video ads: the same samples sell both.',
    'Local video ads + AI avatars: a licensed character stars in client ads.',
    'Content channel → product, Upwork and local ads: each Short points to one offer.',
    "The R&D Department's adopted ideas go into the matching worker's plan the next day.",
  ],
  methods: INCOME_IDEAS.map((i) => ({ num: i.rank, title: i.title, firstTarget: i.firstDollar })),
  methodsHeading: 'Income ideas and their workers',
  methodWord: 'Idea',
  targetLabel: 'first dollar in',
  approvalPrefix: 'x_',
  tablesStep: 'Say yes to creating the agent tables (shared with the Ops Hub) and the progress table',
}

export const workerForIdea = (rank: number) => X_WORKERS.find((w) => w.methods.includes(rank))

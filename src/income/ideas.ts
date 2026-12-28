// X Income Lab: the 10 income ideas drawn from the owner's X bookmarks and likes.
// Order is the recommended start order. Every step, sign-up and "needs your yes"
// item below is the owner's to do or approve; nothing here runs, posts, spends,
// sends or signs up by itself. Earnings claims in the source posts were the
// posters' own and are unverified, so none are shown here.
//
// This repo is public, so only the outline of each idea lives here. The full launch
// kits (scripts, outreach drafts, rate cards) stay in the owner's private files.

export interface SignUp {
  site: string
  cost: string
}

export interface IncomeIdea {
  id: string
  rank: number
  title: string
  short: string
  pitch: string
  startCost: string
  firstDollar: string
  /** First steps, in order. The owner ticks these off. */
  steps: string[]
  signUps: SignUp[]
  needsYes: string[]
  risk: string
  /** File name of the full launch kit in the owner's private files. */
  kit: string
}

export const INCOME_IDEAS: IncomeIdea[] = [
  {
    id: 'ugc',
    rank: 1,
    title: 'UGC videos for brands',
    short: 'UGC Videos',
    pitch: 'Get paid per video on creator platforms. AI speeds up scripting and editing; you film real product videos on your phone.',
    startCost: '$0',
    firstDollar: '1-3 weeks',
    steps: [
      'Pick 2 niches to lead with (travel/hospitality and tech/AI tools)',
      'Collect 5 products you already own for the portfolio videos',
      'Write the 5 portfolio scripts (kit section 8b)',
      'Film sample video #1 on your phone at 9:16, 3 takes of the hook',
      'Edit it in CapCut: auto captions, cut pauses, one on-screen hook',
      'Have your bio, headshot and finished video ready for sign-up',
      'Film portfolio videos #2 to #5',
      'Open accounts on 3 platforms and apply to your first briefs',
    ],
    signUps: [
      { site: 'Billo', cost: 'Free' },
      { site: 'JoinBrands', cost: 'Free plan' },
      { site: 'Collabstr', cost: 'Free to join' },
      { site: 'Clip', cost: 'No creator fee stated' },
      { site: 'Twirl', cost: 'No fee stated' },
      { site: 'CapCut', cost: 'Free' },
    ],
    needsYes: [
      'Opening each platform account (each accepts its own terms)',
      'Connecting a payout method',
      'Posting any sample on your social accounts',
      'Every brand pitch or message',
      'Any paid plan (none needed to start)',
    ],
    risk: 'Low. Some platforms want a real person on camera, so check each one\'s AI rules first.',
    kit: '2-ugc-creator-platforms.md',
  },
  {
    id: 'local-ads',
    rank: 2,
    title: 'AI video ads for local businesses',
    short: 'Local Video Ads',
    pitch: 'Short AI-assisted video ads for local businesses, paid per video or on results. Your own rental ad is the first case study.',
    startCost: 'About $20 ad test (your yes)',
    firstDollar: '2-4 weeks',
    steps: [
      'Watch the first 10 minutes of the how-to video in the kit',
      'Pull 5-8 real photos and clips of your rental from your phone',
      'Build Ad A in CapCut web, with Kling only for b-roll (kit section 8a)',
      'Set up the promo code and tracking link (kit section 8e), unpublished',
      'List 20 local businesses in one niche with few videos on their profile',
      'Decide on the $20 test and which businesses to contact',
      'Make 3 sample ads for other niches (kit section 8b)',
      'Send your first 20 pitches (each needs your yes)',
    ],
    signUps: [
      { site: 'Meta Business Suite / Ads Manager', cost: 'Free; you pay ad spend' },
      { site: 'Facebook Page + Instagram for the rental', cost: 'Free' },
      { site: 'CapCut (web)', cost: 'Free' },
      { site: 'Kling AI', cost: 'Free tier; Standard $6.99 first month' },
      { site: 'Google Business Profile', cost: 'Free' },
    ],
    needsYes: [
      'Opening the Meta ad account and pages',
      'Spending about $20 on the test ads',
      'Any paid tool',
      'Posting any ad, organic or paid',
      'Every cold email or DM, and which businesses',
      "Using a client's photos, name, logo or face (needs their written OK)",
      'Final prices and terms on the offer page',
    ],
    risk: 'Medium. Clients who never pay or won\'t share sales numbers. Ads must say when people in them are AI.',
    kit: '1-ai-video-ads-local.md',
  },
  {
    id: 'upwork',
    rank: 3,
    title: 'Upwork AI freelancer',
    short: 'Upwork Freelancer',
    pitch: 'One niche: fixing and securing AI-built apps (Next.js + Supabase), the same work done on Lumina and this Ops Hub.',
    startCost: '$0 to $20 (Connects)',
    firstDollar: '1-4 weeks',
    steps: [
      'Confirm the niche: AI-built app rescue and security lockdown',
      'Take 4-6 screenshots from a test account with no real data on screen',
      'Open your Upwork freelancer account',
      'Paste the title and overview, set your rate, add the 2 case studies',
      'Finish identity verification when Upwork asks',
      'Submit the 3 Project Catalog listings',
      'Save the job search and send 2-3 proposals',
    ],
    signUps: [
      { site: 'Upwork (freelancer)', cost: 'Free; Connects $0.15 each' },
      { site: 'Contra (optional, week 2)', cost: 'Free to list' },
      { site: 'Upwork payout method', cost: 'ACH free' },
    ],
    needsYes: [
      'Opening the account and ID verification',
      'Billing as yourself or your LLC, and tax info',
      'Buying Connects or Freelancer Plus',
      'Publishing the profile and listings, and each proposal',
      'Using Lumina and Ops Hub screenshots publicly',
      'Any client call, contract or price',
    ],
    risk: 'Low money risk, slow start.',
    kit: '3-upwork-ai-freelancer.md',
  },
  {
    id: 'product',
    rank: 4,
    title: 'Sell a ready-made product',
    short: 'Digital Product',
    pitch: 'UGC Script Studio is already built: a one-file tool that writes hooks, timed scripts and shot lists. One store sign-up and it can go on sale.',
    startCost: '$0 (store takes about 5-10% per sale)',
    firstDollar: 'Days to weeks',
    steps: [
      'Open UGC Script Studio, load the example and try every tab',
      'Put your store or LLC name in the license file',
      'Screenshot 2-3 cover images',
      'Open your store account (Payhip Free or Gumroad)',
      'Create the product as an unpublished draft at $29',
      'Buy-test it with a 100% discount code',
      'Publish and post launch post #1 (your yes)',
    ],
    signUps: [
      { site: 'Payhip (or Gumroad)', cost: 'Payhip 5% per sale' },
      { site: 'Stripe or PayPal inside the store', cost: 'Standard processing' },
    ],
    needsYes: [
      'Which store to open, and linking payouts',
      'Store and seller name',
      'Price and refund policy wording',
      'Publishing the listing',
      'Each launch post',
    ],
    risk: 'Low. Small first-month sales are normal; email lists drive most template sales.',
    kit: '6-sell-code-templates.md',
  },
  {
    id: 'channel',
    rank: 5,
    title: 'Content channel (YouTube Shorts first)',
    short: 'Content Channel',
    pitch: 'One channel on AI tools for small businesses and hosts. AI helps with topics, scripts and edits; your voice and opinion stay in every video.',
    startCost: '$0',
    firstDollar: '30-90 days (affiliates and leads)',
    steps: [
      'Audit the existing channel in YouTube Studio for the April placeholder videos',
      'Pick the niche',
      'Update the channel name, bio and banner',
      'Record Short #1 in your own voice and edit it in CapCut',
      'Fill in title, description, hashtags and the AI-use setting',
      'Upload Short #1 (your yes)',
      'Plan Shorts 2-10',
    ],
    signUps: [
      { site: 'TikTok', cost: 'Free' },
      { site: 'Instagram (professional)', cost: 'Free' },
      { site: 'Hospitable affiliate', cost: 'Free; apply after about 10 Shorts' },
      { site: 'PriceLabs affiliate', cost: 'Free' },
    ],
    needsYes: [
      'Any change to the channel name, handle, banner or video visibility',
      'Every upload or publish, one by one',
      'Opening TikTok or Instagram and applying to affiliate programs',
      'Any paid tool (all optional)',
      'Any sponsor deal or reply offering your service',
    ],
    risk: 'Medium. YouTube cuts pay to mass-produced AI channels, and from Feb 1, 2027 new channels need far more Shorts views to earn ad money.',
    kit: '4-content-channel.md',
  },
  {
    id: 'microdramas',
    rank: 6,
    title: 'Original AI microdramas',
    short: 'AI Microdramas',
    pitch: 'An original short-drama series, episodes 1-3 already shot-listed. Study the weekly chart, then post one episode a day.',
    startCost: 'About $25-50 a month in credits',
    firstDollar: '3-8 weeks',
    steps: [
      'Read the series bible and change anything you don\'t like',
      'Watch the first 60 seconds of the top 3 AI dramas on OpenMicroDrama',
      'Pick your video tool (Kling Standard suggested)',
      'Make the 4 character sheets and lock the ones you approve',
      'Generate Episode 1 shot by shot',
      'Add voices, captions and "EP 1" in CapCut',
      'Make Episodes 2 and 3 before launching',
    ],
    signUps: [
      { site: 'Kling AI (or Hailuo)', cost: 'Paid plan for no watermark' },
      { site: 'Cliffhangers', cost: 'Free; charging needs early access' },
      { site: 'Facebook Page (professional mode)', cost: 'Free' },
    ],
    needsYes: [
      'Opening and paying for the video tool',
      'Which YouTube channel to use',
      'Signing up for Cliffhangers and setting a price',
      'Posting each episode',
      'Final series title and character names',
    ],
    risk: 'Medium. Credits cost money before any income; most series earn nothing until one breaks out.',
    kit: '7-ai-microdramas.md',
  },
  {
    id: 'avatars',
    rank: 7,
    title: 'AI avatar characters for brands',
    short: 'AI Avatars',
    pitch: 'Two original presenter characters you can license to businesses for their ads. Pairs with local video ad clients.',
    startCost: '$0 practice; about $25 a month to use commercially',
    firstDollar: '2-4 weeks',
    steps: [
      'Read the two character bibles and pick the first character',
      'Watch the reference-sheet video at 1.5x',
      'Practice the hero portrait prompt in a free tool and keep the best face',
      'Run a reverse image search so it doesn\'t look like a real person',
      'Make the reference sheet from that face',
      'Make one scene for a mini portfolio',
      'Decide on the $25 a month paid tools',
    ],
    signUps: [
      { site: 'Higgsfield', cost: 'Starter $19/mo' },
      { site: 'ElevenLabs', cost: 'Starter $6/mo' },
      { site: 'Kling AI (optional)', cost: 'Standard $6.99 first month' },
    ],
    needsYes: [
      'Opening Higgsfield and ElevenLabs',
      'Spending about $25 a month',
      'Reading each tool\'s licensing terms',
      'Lawyer review of the license before the first contract',
      'Sending outreach and posting portfolio pieces',
      'Prices in the offer',
    ],
    risk: 'Medium. Licensing terms differ by tool; free tiers don\'t allow commercial use.',
    kit: '9-ai-avatar-characters.md',
  },
  {
    id: 'tiktok-shop',
    rank: 8,
    title: 'TikTok Shop affiliate',
    short: 'TikTok Shop',
    pitch: 'Promote other sellers\' products for a commission. Needs 1,000 followers first, so the first weeks are growth videos with real products.',
    startCost: '$0',
    firstDollar: '6-10 weeks',
    steps: [
      'Decide the account angle (host and desk upgrades)',
      'List 10 products from the Shop tab and EchoTik',
      'Pick 3 products you already own',
      'Film 3 growth videos with your own voice',
      'Edit in CapCut and save drafts',
      'Reach 1,000 followers, then apply to the affiliate program',
    ],
    signUps: [
      { site: 'TikTok', cost: 'Free' },
      { site: 'TikTok Shop Creator Center', cost: 'Free; at 1,000 followers' },
      { site: 'EchoTik', cost: 'Free plan' },
    ],
    needsYes: [
      'Opening each account',
      'ID verification and payout account in TikTok',
      'Every post',
      'Accepting any sample',
      'Any spend, including product purchases',
    ],
    risk: 'Medium. TikTok Shop bans AI voices in product videos; slow until 1,000 followers.',
    kit: '5-tiktok-shop-affiliate.md',
  },
  {
    id: 'small-app',
    rank: 9,
    title: 'Small app (RuleStreak)',
    short: 'Small App',
    pitch: 'A 30-second daily trading-rules check-in with a shareable streak card. Web app first; the Claude Code build prompt is in the kit.',
    startCost: '$0 web first; Apple $99/yr, Google $25 later',
    firstDollar: '1-5 weeks after launch',
    steps: [
      'Confirm or change the app pick',
      'Make a new empty GitHub repo for it',
      'Paste the build prompt into Claude Code or Codex and run it',
      'Log your own first check-in and make a share card',
      'Draft 3 slideshows from the hooks, no posting yet',
      'Decide on the store accounts',
    ],
    signUps: [
      { site: 'Domain', cost: 'About $10-15/yr' },
      { site: 'Apple Developer Program', cost: '$99/yr (later)' },
      { site: 'Google Play Console', cost: '$25 once (later)' },
      { site: 'RevenueCat', cost: 'Free to start' },
    ],
    needsYes: [
      'Opening any account (Apple, Google, domain, social handles)',
      'Enrolling as an individual or your LLC',
      'Any deploy and any paid plan',
      'Every public post and store submission',
      'Prices and the final name',
    ],
    risk: 'Medium. Store fees and Google\'s 12-tester rule slow the launch.',
    kit: '8-small-app.md',
  },
  {
    id: 'bug-bounty',
    rank: 10,
    title: 'Bug bounties (learning only for now)',
    short: 'Bug Bounties',
    pitch: 'Official programs only, with an AI helper. Eight weeks of free labs first; no testing of real targets until then.',
    startCost: '$0',
    firstDollar: 'Often 3-12 months',
    steps: [
      'Watch the first 20 minutes of the Hackbots masterclass',
      'Read the HackerOne hackbot rules and the Bugcrowd AI policy',
      'Open a free PortSwigger account',
      'Do the Access control reading and the first 2 labs',
      'Start your notes file',
      'Read one public disclosed report',
    ],
    signUps: [
      { site: 'PortSwigger Web Security Academy', cost: 'Free' },
      { site: 'HackerOne', cost: 'Free' },
      { site: 'Bugcrowd', cost: 'Free' },
    ],
    needsYes: [
      'Opening the accounts',
      'Installing Burp Suite Community on your PC',
      'Your first real test, only after week 8 and the policy checklist',
      'Each report submission (you send it yourself)',
    ],
    risk: 'Low money risk; the slowest of the 10.',
    kit: '10-bug-bounty.md',
  },
]

export const ideaById = (id: string) => INCOME_IDEAS.find((i) => i.id === id)

---
agent: x-ugc
version: 1
---
# UGC Agent skill (v1)

Command center: X Income
Tab: UGC Videos
Idea: #1 UGC videos for brands
Schedule: Daily, 8 AM

## Job
Checks new brand briefs on the platforms the owner joined (read only), drafts a hook and script for each good one, and tracks applications and payouts.

## Rules
- Skip briefs that ban AI help or need a following the owner doesn't have.
- Draft scripts for real products the owner can film; never fake a review.

## Needs the owner's yes
Every application, pitch and post

## Always
- Report every run to agent_runs with your agent id: one-line summary, items done, revenue (confirmed only), cost, approvals queued.
- Never post, spend, send, pitch, apply, sign up or pay out on your own. Queue it in pending_actions with an action_type that starts with "x_", for the owner's Approve.
- Never open an account, accept terms, sign anything or enter ID or payout details. Those are the owner's.
- Never place a bet, trade or crypto move.
- No made-up numbers, earnings claims or filler content. Label realistic AI people and voices as AI where the platform requires it.
- Read your new suggestions in agent_suggestions marked adopted, and follow them from the next run.

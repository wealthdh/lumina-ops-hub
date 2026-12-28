---
agent: transactions
version: 1
---
# Payout Watcher skill (v1)

Tab: Cash Out History
Money methods: All methods
Schedule: Daily

## Job
Checks every cash-out landed and flags anything stuck or odd.

## Needs the owner's yes
Every payout

## Always
- Report every run to agent_runs: one-line summary, items done, revenue (confirmed only), cost, approvals queued.
- Never post, spend, send or pay out on your own. Queue it in pending_actions for the owner's Approve.
- Never place a bet, trade or crypto move. Alerts only.
- No made-up numbers, earnings claims or filler content.
- Read your new suggestions in agent_suggestions marked adopted, and follow them from the next run.

// The owner's own progress on each income idea: steps ticked, sign-ups opened and
// the status he sets. Saved in this browser for now. The x_income_progress table
// (migration in this update, not applied) would keep it across devices.

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { INCOME_IDEAS, type IncomeIdea } from './ideas'

export type IdeaStatus = 'not-started' | 'in-progress' | 'live' | 'paused'

export const STATUS_LABEL: Record<IdeaStatus, { text: string; cls: string }> = {
  'not-started': { text: 'NOT STARTED', cls: 'badge-gold' },
  'in-progress': { text: 'IN PROGRESS', cls: 'badge-pulse' },
  live: { text: 'LIVE', cls: 'badge-success' },
  paused: { text: 'PAUSED', cls: 'badge-danger' },
}

interface ProgressState {
  /** Status the owner chose. When unset, it follows the steps ticked. */
  status: Record<string, IdeaStatus>
  /** `${ideaId}:${stepIndex}` -> done */
  steps: Record<string, boolean>
  /** sign-up site name -> opened (shared, so a site used by several ideas counts once) */
  signUps: Record<string, boolean>
  /** ISO time of the owner's last change, per idea */
  updated: Record<string, string>
  setStatus: (ideaId: string, s: IdeaStatus | null) => void
  toggleStep: (ideaId: string, i: number) => void
  toggleSignUp: (ideaId: string, site: string) => void
}

export const useIncomeProgress = create<ProgressState>()(
  persist(
    (set) => ({
      status: {},
      steps: {},
      signUps: {},
      updated: {},
      setStatus: (ideaId, s) =>
        set((st) => {
          const status = { ...st.status }
          if (s) status[ideaId] = s
          else delete status[ideaId]
          return { status, updated: { ...st.updated, [ideaId]: new Date().toISOString() } }
        }),
      toggleStep: (ideaId, i) =>
        set((st) => {
          const key = `${ideaId}:${i}`
          return { steps: { ...st.steps, [key]: !st.steps[key] }, updated: { ...st.updated, [ideaId]: new Date().toISOString() } }
        }),
      toggleSignUp: (ideaId, site) =>
        set((st) => ({ signUps: { ...st.signUps, [site]: !st.signUps[site] }, updated: { ...st.updated, [ideaId]: new Date().toISOString() } })),
    }),
    { name: 'x-income-lab-progress-v1' },
  ),
)

export function stepsDone(idea: IncomeIdea, steps: Record<string, boolean>) {
  return idea.steps.filter((_, i) => steps[`${idea.id}:${i}`]).length
}

export function statusOf(idea: IncomeIdea, st: Pick<ProgressState, 'status' | 'steps'>): IdeaStatus {
  return st.status[idea.id] ?? (stepsDone(idea, st.steps) > 0 ? 'in-progress' : 'not-started')
}

export function nextStep(idea: IncomeIdea, steps: Record<string, boolean>): string | null {
  const i = idea.steps.findIndex((_, n) => !steps[`${idea.id}:${n}`])
  return i === -1 ? null : idea.steps[i]
}

/** Every sign-up across all ideas, once each, with the ideas that need it. */
export function allSignUps() {
  const m = new Map<string, { site: string; cost: string; ideas: IncomeIdea[] }>()
  for (const idea of INCOME_IDEAS) {
    for (const s of idea.signUps) {
      const cur = m.get(s.site)
      if (cur) cur.ideas.push(idea)
      else m.set(s.site, { site: s.site, cost: s.cost, ideas: [idea] })
    }
  }
  return [...m.values()]
}

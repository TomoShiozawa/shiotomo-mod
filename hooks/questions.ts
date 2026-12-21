import type { Effort } from '../types'
import type { Questions } from './systemone'

// 分類を Jev / Laya に任せるときの質問。haiku の CLASSIFIER_HINT と同じ基準
export const TIER_QUESTIONS: Questions = {
  tier: {
    type: 'choice',
    instructions: 'How much reasoning does this coding-assistant task need?',
    criteria: {
      simple: 'a factual question, explaining a snippet, a typo or one-line fix, renaming, formatting, running a known command',
      standard: 'implementing a feature in a few files, writing tests, ordinary debugging, a focused code review',
      complex:
        'architecture or system design, large refactors across many files, subtle concurrency or performance bugs, security analysis, ambiguous open-ended planning',
    },
  },
}

// effort の判定を Jev / Laya に任せるときの質問。haiku の EFFORT_HINT と同じ基準
export const effortQuestions = (model: string, standard: Effort): Questions => ({
  effort: {
    type: 'choice',
    instructions: `Is the default reasoning effort (${standard} on ${model}) right for this coding-assistant task? Choose default unless the mismatch is obvious.`,
    criteria: {
      default: 'the default effort is right',
      lower: 'obviously trivial work that needs almost no reasoning even for its category',
      higher: 'obviously hard work that needs deeper reasoning than usual for its category',
    },
  },
})

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/**
 * How often each thing may be tried: at most `most` times in `seconds`.
 * Limits by internet address are generous, because a whole lecture hall can share one.
 */
export const LIMITS = {
  /** Every page and every call to /api, from one address. Counted in memory only. */
  pages: { most: 1000, seconds: MINUTE },
  api: { most: 300, seconds: MINUTE },

  signInPerPerson: { most: 8, seconds: 15 * MINUTE },
  signInPerAddress: { most: 100, seconds: 15 * MINUTE },
  codePerPerson: { most: 15, seconds: 15 * MINUTE },
  codePerAddress: { most: 100, seconds: 15 * MINUTE },
  codeEmails: { most: 60, seconds: HOUR },
  signUp: { most: 60, seconds: HOUR },
  resetPerEmail: { most: 4, seconds: HOUR },
  resetPerAddress: { most: 30, seconds: HOUR },
  newPassword: { most: 30, seconds: 15 * MINUTE },
  changePassword: { most: 6, seconds: 15 * MINUTE },

  contact: { most: 5, seconds: 10 * MINUTE },
  order: { most: 20, seconds: 10 * MINUTE },
  orderEmail: { most: 8, seconds: 10 * MINUTE },
  payment: { most: 20, seconds: 10 * MINUTE },

  chat: { most: 12, seconds: MINUTE },
  aiMember: { most: 100, seconds: 24 * HOUR },
  aiVisitor: { most: 25, seconds: 24 * HOUR },
  aiEveryone: { most: 3000, seconds: 24 * HOUR },

  quiz: { most: 60, seconds: 10 * MINUTE },
  pdf: { most: 30, seconds: 10 * MINUTE },
  export: { most: 5, seconds: HOUR },
} as const;

export type LimitName = keyof typeof LIMITS;

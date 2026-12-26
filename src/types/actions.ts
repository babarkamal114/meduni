/** Shared return shape for auth server actions (login, register). */
export type AuthActionResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/** Shared return shape for admin actions. `notice` is a warning about something that still saved. */
export type AdminActionResult =
  | { success: true; id?: string; notice?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

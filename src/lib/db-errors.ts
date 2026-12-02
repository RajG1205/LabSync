/**
 * Maps database / network errors to controlled, user-safe messages so raw
 * Postgres text (constraint names, policy names, SQL) never reaches the UI.
 * Messages raised deliberately by our own triggers are allow-listed.
 */
type ErrorLike = { message?: unknown; code?: unknown } | null | undefined;

const APP_MESSAGE =
  /^(End time must|Experiment purpose must|Cannot book|Single booking duration|Instrument is currently|This slot|Requesters can only|You cannot approve|Invalid booking status|Immutable booking|Not authorized to modify|Sample status can|Maintenance window conflicts|Maintenance end must|Unknown equipment)/;

export function friendlyDbError(error: ErrorLike): string {
  const message = typeof error?.message === "string" ? error.message : "";
  const code = typeof error?.code === "string" ? error.code : "";

  if (code === "23P01" || /bookings_no_overlap|exclusion constraint/i.test(message)) {
    return "That time slot was just taken by another booking. Please choose a different slot.";
  }
  if (APP_MESSAGE.test(message)) {
    return message;
  }
  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return "You do not have permission to perform this action.";
  }
  if (code === "23514" || /violates check constraint/i.test(message)) {
    return "One of the values you entered is not allowed. Please review the form.";
  }
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    return "Network error. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}

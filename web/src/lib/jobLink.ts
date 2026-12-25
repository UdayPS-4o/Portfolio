/** Job link codes: 4 characters, no look-alikes, at least one digit (same rule as the API). */
export const JOB_CODE_RE = /^(?=[a-z]*[2-9])[a-hjkmnp-z2-9]{4}$/;

/** Carries the code from /<code> to the main page; not HttpOnly because the page reads and clears it. */
export const JOB_COOKIE = "pl";

// Role → functions it may perform. Admin is not a role (admin uses a token, not a user role).
export const ROLE_FUNCTIONS = Object.freeze({
  INPUTTER: Object.freeze(['I', 'S', 'D', 'V', 'H', 'E', 'L']),
  AUTHORISER: Object.freeze(['A', 'S', 'D', 'R', 'E', 'L']),
  SENIOR: Object.freeze(['A', 'S', 'D', 'R', 'E', 'L']),
  // Inputs and authorises; the same-name check still stops them authorising their own records.
  DEALER: Object.freeze(['I', 'A', 'S', 'D', 'V', 'H', 'E', 'L']),
});

export function canPerform(user, fn) {
  return Object.hasOwn(ROLE_FUNCTIONS, user?.role ?? '') && ROLE_FUNCTIONS[user.role].includes(fn);
}

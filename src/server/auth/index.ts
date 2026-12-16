import "server-only";

export { DEFAULT_NEXT, safeNext, SIGN_IN } from "./access";
export {
  getCurrentUser,
  getSessionUser,
  requestPasswordReset,
  resendEmailLink,
  signInWithPassword,
  signOut,
  signUp,
  updatePassword,
  verifyEmailLink,
} from "./flows";
export type { AuthError, AuthResult, SessionUser } from "./flows";
export {
  checkEmailUrl,
  emailForm,
  emailLinkKind,
  emailLinkType,
  emailSchema,
  newPasswordForm,
  parseEmailLink,
  signInForm,
  signUpForm,
} from "./schemas";
export type { EmailLink, EmailLinkType } from "./schemas";

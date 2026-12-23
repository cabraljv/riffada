import { ApiError } from '../account/account'
import { t } from '../i18n'

/** What to tell the person when something with the account fails. The server only sends a code. */
export const accountError = (e: unknown): string =>
  e instanceof ApiError ? t.errors.api[e.code] ?? t.errors.api.internal : t.errors.unexpected

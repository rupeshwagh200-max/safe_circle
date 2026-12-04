import type { UserAccount, SupportRequest } from '../models/types.js';

export type PublicUserProfile = Omit<UserAccount, 'contactIdentifier'>;

/**
 * Strips contactIdentifier before returning user records to admin directory views
 * so legal identity/contact data remains strictly isolated (FR-USER-02).
 */
export function sanitizeAccountForDirectory(account: UserAccount): PublicUserProfile {
  const { contactIdentifier: _omitted, ...safe } = account;
  return safe;
}

/**
 * Strips private moodCheck notes from support requests offered to volunteer listeners (FR-LIST-05).
 */
export function sanitizeOfferForListener(req: SupportRequest): Omit<SupportRequest, 'moodCheck'> {
  const { moodCheck: _omitted, ...limitedContext } = req;
  return limitedContext;
}

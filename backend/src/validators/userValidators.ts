import { z } from 'zod';

export const updatePreferencesSchema = z.object({
  preferredLanguages: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one preferred language for matching.'),
  matchAlertsEnabled: z.boolean(),
});

export const createPrivacyRequestSchema = z.object({
  type: z.enum(['Export', 'Deletion']),
});

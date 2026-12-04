import { z } from 'zod';
import { STAFF_ROLES } from '../constants/domain.js';

export const sendOtpSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter a valid email or phone number.').max(254),
});

export const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
  ageConsentAccepted: z.literal(true, {
    errorMap: () => ({
      message:
        'You must confirm you are 18+ and accept the Terms, Privacy Notice, and peer-support boundaries.',
    }),
  }),
  role: z.enum(['talker', 'listener-applicant']).optional().default('talker'),
});

export const staffMfaSchema = z.object({
  role: z.enum(STAFF_ROLES),
  mfaCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit MFA code.'),
  identifier: z.string().trim().min(3).max(254).optional(),
});

export const recoverySchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your verified email or mobile number.').max(254),
});

export const confirmRecoverySchema = z.object({
  token: z.string().trim().min(16, 'Invalid recovery token.').max(256),
});

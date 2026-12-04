import { z } from 'zod';
import { SAFETY_CATEGORIES } from '../constants/domain.js';

export const createSafetyCaseSchema = z.object({
  sessionId: z.string().trim().min(1).max(60),
  reportedPseudonym: z.string().trim().min(1).max(80),
  category: z.enum(SAFETY_CATEGORIES),
  details: z.string().trim().max(2000).optional().default(''),
});

export const updateSafetyCaseSchema = z
  .object({
    action: z.enum(['assign', 'escalate', 'suspend', 'resolve']),
    reason: z.string().trim().max(1000).optional().default(''),
  })
  .refine(
    (data) =>
      (data.action !== 'suspend' && data.action !== 'resolve') || data.reason.trim().length > 0,
    {
      message:
        'Action rationale is required before suspending an account or resolving a case (audit policy).',
      path: ['reason'],
    }
  );

export const reviewApplicationSchema = z.object({
  decision: z.enum(['Approved', 'Rejected']),
  reason: z.string().trim().max(1000).optional().default(''),
});

export const updateAccountStatusSchema = z.object({
  status: z.enum(['Active', 'Restricted', 'Suspended']),
  reason: z.string().trim().max(1000).optional().default('Updated via Admin Account Management'),
});

export const updateAccountRoleSchema = z.object({
  role: z.enum(['talker', 'listener-applicant', 'approved-listener']),
  reason: z.string().trim().min(3, 'Reason is required for role grants.').max(1000),
});

export const processPrivacyRequestSchema = z.object({
  status: z.enum(['Queued', 'Lawful Retention Hold', 'Completed']),
  note: z.string().trim().max(1000).optional(),
});

export const upsertHelplineSchema = z.object({
  id: z.string().trim().min(1).max(60).optional(),
  jurisdiction: z.string().trim().min(2).max(100).optional().default('India (Pilot)'),
  name: z.string().trim().min(2).max(120),
  source: z.string().trim().min(2).max(200).optional().default('Verified mental health helpline · 24/7'),
  number: z.string().trim().min(2).max(30),
  hours: z.string().trim().min(1).max(60).optional().default('24/7'),
  isEmergency: z.boolean().optional(),
  status: z.enum(['Active', 'Review due', 'Retired']).optional().default('Active'),
});

export const updatePlatformConfigSchema = z.object({
  supportedLanguages: z
    .array(
      z.object({
        code: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1).max(60),
        enabled: z.boolean(),
      })
    )
    .optional(),
  supportedTopics: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(100),
        enabled: z.boolean(),
      })
    )
    .optional(),
  listenerConcurrencyLimit: z.number().int().min(1).max(3).optional(),
  maxSessionMinutes: z.number().int().min(15).max(120).optional(),
  incidentSimulationActive: z.boolean().optional(),
});

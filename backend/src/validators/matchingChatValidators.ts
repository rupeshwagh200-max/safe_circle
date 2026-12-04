import { z } from 'zod';

export const createSupportRequestSchema = z.object({
  language: z.string().trim().min(1, 'Preferred language is required.').max(60),
  topic: z.string().trim().min(1, 'Conversation topic is required.').max(100),
  moodCheck: z
    .object({
      moods: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
      privateNote: z.string().max(1000).default(''),
      recordedAt: z.string().max(40).optional(),
    })
    .optional(),
});

export const sendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(2000),
  clientMessageId: z.string().trim().min(1).max(100).optional(),
});

export const endSessionSchema = z.object({
  endedBy: z.enum(['Talker', 'Listener']).optional(),
});

export const sessionFeedbackSchema = z
  .object({
    skipped: z.boolean().optional().default(false),
    helpful: z.boolean().optional(),
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().trim().max(1000).optional(),
  })
  .refine((data) => data.skipped || typeof data.helpful === 'boolean', {
    message: 'Provide helpfulness feedback or set skipped to true.',
  });

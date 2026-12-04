import { z } from 'zod';

export const submitListenerApplicationSchema = z.object({
  languages: z.array(z.string().trim().min(1)).min(1, 'Select at least one listening language.'),
  topics: z.array(z.string().trim().min(1)).optional().default(['Work & burnout', 'Everyday stress', 'Loneliness']),
  availabilityWindow: z.string().trim().min(3).max(120),
  motivationSummary: z.string().trim().min(10, 'Provide a brief boundary commitment statement.').max(1000),
  modulesCompleted: z.boolean(),
  answers: z.object({
    q1: z.string().trim().min(1),
    q2: z.string().trim().min(1),
    q3: z.string().trim().min(1),
  }),
});

export const updateAvailabilitySchema = z.object({
  online: z.boolean(),
});

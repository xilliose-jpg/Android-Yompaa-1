/**
 * Strict boundary validation schemas using Zod (ARCHITECTURE §3 & §10).
 * Validates untrusted inputs before domain/repository execution.
 */

import { z } from 'zod';
import { isValidISODate, isValidLocalClock, assertValidIanaZone, parseInstantStrict } from './time';
import { DOMAIN_LIMITS } from './types';

const isoDateSchema = z.string().refine((val) => isValidISODate(val), {
  message: 'Must be a valid Gregorian YYYY-MM-DD date.',
});

const localClockSchema = z.string().refine((val) => isValidLocalClock(val), {
  message: 'Must be a valid 24-hour HH:mm local clock.',
});

const ianaZoneSchema = z.string().refine(
  (val) => {
    try {
      assertValidIanaZone(val);
      return true;
    } catch {
      return false;
    }
  },
  { message: 'Must be a valid IANA time zone identifier.' },
);

const instantSchema = z.string().refine(
  (val) => {
    try {
      parseInstantStrict(val);
      return true;
    } catch {
      return false;
    }
  },
  { message: 'Must be an explicit ISO-8601 instant with UTC/offset designator.' },
);

export const scheduleSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('timed'),
      start: instantSchema,
      end: instantSchema,
      displayZone: ianaZoneSchema,
    })
    .refine((val) => parseInstantStrict(val.end) > parseInstantStrict(val.start), {
      message: 'Timed schedule end must be strictly after start.',
    }),
  z
    .object({
      kind: z.literal('allDay'),
      startDate: isoDateSchema,
      endDateExclusive: isoDateSchema,
      zone: ianaZoneSchema,
    })
    .refine((val) => val.endDateExclusive > val.startDate, {
      message: 'All-day endDateExclusive must be after startDate.',
    }),
]);

export const reminderPreferenceSchema = z.object({
  enabled: z.boolean(),
  offsetMinutes: z.number().int().min(0).max(1440),
});

export const activityInputSchema = z.object({
  id: z.string().min(1).max(128),
  workspaceId: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(200),
  schedule: scheduleSchema,
  categoryId: z.string().min(1).max(128).optional(),
  categoryLabelSnapshot: z.string().max(80).optional(),
  categoryColorSnapshot: z.enum(['blue', 'orange', 'lime', 'brown']).optional(),
  privateNotes: z.string().max(4000).optional(),
  privateLocation: z.string().max(300).optional(),
  busy: z.boolean(),
  completion: z.enum(['planned', 'done', 'skipped']),
  reminder: reminderPreferenceSchema,
  schemaVersion: z.number().int().min(1),
});

export const templateItemInputSchema = z.object({
  id: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(200),
  dayOffset: z.number().int().min(0).max(7),
  localStart: localClockSchema,
  durationMinutes: z.number().int().min(1).max(1440 * 7),
  categoryId: z.string().min(1).max(128).optional(),
  categoryLabelSnapshot: z.string().max(80).optional(),
  categoryColorSnapshot: z.enum(['blue', 'orange', 'lime', 'brown']).optional(),
  busy: z.boolean(),
  reminder: reminderPreferenceSchema,
});

export const templateVersionInputSchema = z.object({
  id: z.string().min(1).max(128),
  templateId: z.string().min(1).max(128),
  workspaceId: z.string().min(1).max(128),
  versionNumber: z.number().int().min(1),
  name: z.string().trim().min(1).max(120),
  items: z.array(templateItemInputSchema).max(DOMAIN_LIMITS.maxTemplateItemsPerApplication),
  createdAt: instantSchema,
  schemaVersion: z.number().int().min(1),
});

import { z } from 'zod';
import { HOST_SLUG } from '@/lib/crm/slug';
import { CANCEL_REASON_MAX, CANCEL_REASON_RAW_MAX, CANCEL_TOKEN_MAX } from './limits';
import { isValidTimeZone } from './time';

/**
 * Bidi embedding, override and isolate marks: they make text read otherwise
 * than it is stored. Global: use it with replace only (test() would keep state).
 */
export const BIDI_CONTROLS = new RegExp(
  // U+202A to U+202E and U+2066 to U+2069, built from code points so this file holds no invisible characters.
  `[${String.fromCodePoint(0x202a)}-${String.fromCodePoint(0x202e)}${String.fromCodePoint(0x2066)}-${String.fromCodePoint(0x2069)}]`,
  'g',
);

/**
 * Single-line text: trimmed, control characters and line breaks removed, and
 * bidi overrides removed (the name and company reach the founders' subjects
 * and calendar titles).
 */
const line = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(BIDI_CONTROLS, '').trim())
    .pipe(z.string().max(max));

const multiline = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, '').replace(BIDI_CONTROLS, '').trim())
    .pipe(z.string().max(max));

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .email()
  .refine((v) => !/[\r\n,;<>]/.test(v), 'Invalid email');

const timezone = z.string().max(64).refine(isValidTimeZone, 'Unknown time zone');

/** The AI Opportunity Audit's team sizes, as the intake form offers them. */
export const TEAM_SIZES = ['1-10', '11-50', '51-200', '200+'] as const;
export const AUDIT_ANSWER_MAX = 600;

/**
 * The audit's intake answers. They reach the CRM as the booking's message
 * (auditMessage), so together they stay inside its 2000 characters.
 */
export const auditIntakeSchema = z.object({
  teamSize: z.enum(TEAM_SIZES),
  /** Where the team's hours go each week. */
  hours: multiline(AUDIT_ANSWER_MAX).pipe(z.string().min(3)),
  /** Their biggest concern about AI (optional). */
  concern: multiline(AUDIT_ANSWER_MAX).optional().default(''),
});
export type AuditIntake = z.infer<typeof auditIntakeSchema>;

/** What the booking widget posts to /api/book. Same limits as the CRM. */
export const bookingRequestSchema = z
  .object({
    start: z.string().datetime({ offset: false }),
    /** Restricts the booking to one host, from `/book?with=<slug>`. */
    with: z.string().regex(HOST_SLUG).optional(),
    name: line(120).pipe(z.string().min(2)),
    email,
    company: line(160).pipe(z.string().min(1)),
    role: line(120).optional().default(''),
    industry: z.enum(['manufacturing', 'retail', 'fnb', 'other']),
    message: multiline(2000).optional().default(''),
    topic: z.enum(['briefing', 'security', 'audit']).optional().default('briefing'),
    /** Required for an audit, refused for any other topic. */
    intake: auditIntakeSchema.optional(),
    locale: z.enum(['en', 'ar']),
    timezone,
    /** Honeypot: hidden from people, so any value means a script filled the form. */
    leave_empty: z.string().max(200).optional().default(''),
  })
  .superRefine((value, ctx) => {
    if (value.topic === 'audit' && !value.intake) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['intake'], message: 'An audit needs the intake answers' });
    }
    if (value.topic !== 'audit' && value.intake) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['intake'], message: 'Only an audit takes intake answers' });
    }
  });
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

const TEAM_SIZE_LABEL: Record<AuditIntake['teamSize'], string> = {
  '1-10': '1 to 10',
  '11-50': '11 to 50',
  '51-200': '51 to 200',
  '200+': 'More than 200',
};

/**
 * The intake as the booking's message, in English for the founders (the CRM,
 * their invite and their email show it). At most 2000 characters: each answer
 * is capped at AUDIT_ANSWER_MAX.
 */
export function auditMessage(intake: AuditIntake): string {
  return [
    `Team size: ${TEAM_SIZE_LABEL[intake.teamSize]}`,
    `Where the hours go: ${oneLine(intake.hours)}`,
    `Biggest concern about AI: ${oneLine(intake.concern) || '-'}`,
  ].join('\n');
}

/**
 * One answer on one line: every line break (CR, LF, U+0085, U+2028, U+2029)
 * becomes " / ", so a typed line can never pass for a label or a link line in
 * the founders' email and invite ("Video call: ...", "Open in the CRM: ...").
 */
function oneLine(answer: string): string {
  return answer.replace(LINE_BREAKS, ' / ').trim();
}

// CR, LF, U+0085, U+2028 and U+2029, built from code points so this file holds no invisible characters.
const LINE_BREAKS = new RegExp(
  `\\s*[\\r\\n${String.fromCodePoint(0x85)}${String.fromCodePoint(0x2028)}${String.fromCodePoint(0x2029)}]+\\s*`,
  'g',
);

/**
 * The guest's reason on the cancel page, as plain text: line breaks kept (CRLF
 * and CR become LF), other control characters and bidi overrides removed,
 * trimmed, at most CANCEL_REASON_MAX characters. Empty means they gave none.
 */
const cancelReason = z
  .string()
  .max(CANCEL_REASON_RAW_MAX)
  .transform((s) => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, '').replace(BIDI_CONTROLS, '').trim())
  .pipe(z.string().max(CANCEL_REASON_MAX))
  .transform((s) => (s === '' ? undefined : s));

/** What the cancel page posts to /api/book/cancel: the link's token and an optional reason. */
export const cancelRequestSchema = z
  .object({
    token: z.string().min(20).max(CANCEL_TOKEN_MAX).regex(/^[A-Za-z0-9_-]+$/),
    reason: cancelReason.optional(),
  })
  .strict();

/** The first readable message from a failed parse, for a 400 response. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue ? `${issue.path.join('.') || 'input'}: ${issue.message}` : 'Invalid input';
}

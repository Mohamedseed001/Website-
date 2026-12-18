import DOMPurify from 'dompurify';
import { z } from 'zod';
import type { ContactFormValues, RoadmapItem } from '../types/portfolio';

const CONTROL_AND_BIDI_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const SCRIPT_BLOCK_REGEX = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const STYLE_BLOCK_REGEX = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
const HTML_TAG_REGEX = /<\/?[a-zA-Z!][^>]*>/g;
const DANGEROUS_SCHEME_TEXT_REGEX = /\b(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/gi;
const INLINE_EVENT_REGEX = /\bon(?:click|load|error|mouseover|focus|blur|submit|input|change)\s*=/gi;

/**
 * Sanitizes any untrusted text before storing, processing, or displaying it in React.
 * Strips HTML tags, inline event handlers, script/vbscript/data-html URIs, and control characters.
 */
export function sanitizePlainText(raw: unknown, maxLength = 2000): string {
  if (typeof raw !== 'string') return '';

  let cleaned = raw.replace(CONTROL_AND_BIDI_REGEX, '').trim();
  if (!cleaned) return '';

  cleaned = cleaned
    .replace(SCRIPT_BLOCK_REGEX, ' ')
    .replace(STYLE_BLOCK_REGEX, ' ');

  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    cleaned = DOMPurify.sanitize(cleaned, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: [],
    });
  }

  cleaned = cleaned
    .replace(HTML_TAG_REGEX, '')
    .replace(DANGEROUS_SCHEME_TEXT_REGEX, '')
    .replace(INLINE_EVENT_REGEX, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }
  return cleaned;
}

/**
 * Sanitizes URLs for links, downloads, and live previews.
 * Rejects javascript:, data:, vbscript:, file:, and credentialed URLs.
 */
export function sanitizeHttpUrl(
  rawUrl: unknown,
  options?: { allowLocalhostHttp?: boolean; fallback?: string }
): string | undefined {
  if (typeof rawUrl !== 'string') return options?.fallback;
  const trimmed = rawUrl.replace(CONTROL_AND_BIDI_REGEX, '').trim();
  if (!trimmed || trimmed.length > 2048) return options?.fallback;

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return options?.fallback;
    }

    const protocol = parsed.protocol.toLowerCase();
    const hostname = parsed.hostname.toLowerCase();

    if (protocol === 'https:') {
      if (isRestrictedMetadataOrPrivateHost(hostname)) {
        return options?.fallback;
      }
      return parsed.toString();
    }

    if (
      protocol === 'http:' &&
      options?.allowLocalhostHttp &&
      (hostname === 'localhost' || hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }

    return options?.fallback;
  } catch {
    return options?.fallback;
  }
}

/**
 * Sanitizes screenshot/media paths: allows safe local relative `/...` paths
 * (no protocol-relative `//` or `..` traversal) or validated `https:` URLs.
 */
export function sanitizeAssetOrHttpsUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.replace(CONTROL_AND_BIDI_REGEX, '').trim();
  if (!trimmed || trimmed.length > 2048) return undefined;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('..') || trimmed.includes('\\')) {
      return undefined;
    }
    if (!/^\/[a-zA-Z0-9._\-\/]+$/.test(trimmed)) {
      return undefined;
    }
    return trimmed;
  }

  return sanitizeHttpUrl(trimmed);
}

export function isRestrictedMetadataOrPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === 'metadata.google.internal' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 0) return true;
  }

  if (lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
    return true;
  }

  return false;
}

export const ALLOWED_CONTACT_TOPICS = ['support', 'consulting', 'bug', 'other'] as const;

export const ContactFormSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizePlainText(v, 80))
    .refine((v) => v.length >= 2, 'يرجى كتابة الاسم الكامل (حرفان على الأقل).'),
  email: z
    .string()
    .transform((v) => v.replace(CONTROL_AND_BIDI_REGEX, '').trim().slice(0, 120))
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'يرجى إدخال بريد إلكتروني صحيح.'),
  topic: z
    .string()
    .transform((v) => sanitizePlainText(v, 32))
    .refine(
      (v): v is (typeof ALLOWED_CONTACT_TOPICS)[number] =>
        (ALLOWED_CONTACT_TOPICS as readonly string[]).includes(v),
      'يرجى اختيار موضوع رسالة صالح.'
    ),
  message: z
    .string()
    .transform((v) => sanitizePlainText(v, 1500))
    .refine((v) => v.length >= 10, 'يرجى كتابة تفاصيل الرسالة (10 أحرف على الأقل).'),
});

export function validateAndSanitizeContactForm(values: ContactFormValues): {
  valid: boolean;
  sanitized: ContactFormValues;
  errors: Partial<Record<keyof ContactFormValues, string>>;
} {
  const result = ContactFormSchema.safeParse(values);
  if (result.success) {
    return {
      valid: true,
      sanitized: result.data,
      errors: {},
    };
  }

  const errors: Partial<Record<keyof ContactFormValues, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ContactFormValues | undefined;
    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  return {
    valid: false,
    sanitized: {
      name: sanitizePlainText(values.name, 80),
      email: values.email.replace(CONTROL_AND_BIDI_REGEX, '').trim().slice(0, 120),
      topic: sanitizePlainText(values.topic, 32),
      message: sanitizePlainText(values.message, 1500),
    },
    errors,
  };
}

export const ProjectCommentInputSchema = z.object({
  author: z
    .string()
    .transform((v) => sanitizePlainText(v, 50))
    .refine((v) => v.length >= 2, 'يرجى إدخال الاسم (حرفان على الأقل).'),
  body: z
    .string()
    .transform((v) => sanitizePlainText(v, 600))
    .refine((v) => v.length >= 4, 'يرجى كتابة تعليق لا يقل عن 4 أحرف.'),
});

export interface SafeStoredComment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

const StoredCommentSchema = z.object({
  id: z.string().min(1).max(64),
  author: z.string().transform((v) => sanitizePlainText(v, 50)).refine((v) => v.length >= 2),
  body: z.string().transform((v) => sanitizePlainText(v, 600)).refine((v) => v.length >= 1),
  createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function parseStoredComments(rawJson: string | null): SafeStoredComment[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    const res = z.array(StoredCommentSchema).max(100).safeParse(parsed);
    return res.success ? res.data : [];
  } catch {
    return [];
  }
}

export const RoadmapProposalInputSchema = z.object({
  projectName: z
    .string()
    .transform((v) => sanitizePlainText(v, 80))
    .refine((v) => v.length >= 2, 'يرجى اختيار المشروع المستهدف.'),
  title: z
    .string()
    .transform((v) => sanitizePlainText(v, 120))
    .refine((v) => v.length >= 4, 'عنوان الميزة يجب أن يكون 4 أحرف على الأقل.'),
  description: z
    .string()
    .transform((v) => sanitizePlainText(v, 500))
    .refine((v) => v.length >= 8, 'وصف الميزة يجب أن يكون 8 أحرف على الأقل.'),
});

const StoredRoadmapItemSchema = z.object({
  id: z.string().min(1).max(64),
  quarter: z.string().transform((v) => sanitizePlainText(v, 32)),
  projectName: z.string().transform((v) => sanitizePlainText(v, 80)),
  title: z.string().transform((v) => sanitizePlainText(v, 120)).refine((v) => v.length >= 1),
  description: z.string().transform((v) => sanitizePlainText(v, 500)).refine((v) => v.length >= 1),
  status: z.enum(['completed', 'in_progress', 'planned', 'proposed']),
  statusLabel: z.string().transform((v) => sanitizePlainText(v, 40)),
  progress: z.number().min(0).max(100),
  votes: z.number().int().min(0).max(1_000_000),
});

export function parseStoredRoadmapItems(rawJson: string | null): RoadmapItem[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    const res = z.array(StoredRoadmapItemSchema).max(50).safeParse(parsed);
    return res.success ? res.data : [];
  } catch {
    return [];
  }
}

export function parseStoredVoteIds(rawJson: string | null): string[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    const res = z.array(z.string().min(1).max(64)).max(200).safeParse(parsed);
    return res.success ? res.data : [];
  } catch {
    return [];
  }
}

export function isValidGiscusRepo(repo?: string): boolean {
  return typeof repo === 'string' && /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo.trim());
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  message?: string;
}

export interface RateLimiterOptions {
  key: string;
  maxRequests: number;
  windowMs: number;
  actionLabelAr: string;
  persistInSession?: boolean;
}

export interface SlidingWindowRateLimiter {
  consume: (nowMs?: number) => RateLimitCheckResult;
  peek: (nowMs?: number) => RateLimitCheckResult;
  reset: () => void;
}

export function createSlidingWindowRateLimiter(
  options: RateLimiterOptions
): SlidingWindowRateLimiter {
  const storageKey = `mando_rl_${options.key}`;
  let timestamps: number[] = [];

  const loadTimestamps = (nowMs: number): number[] => {
    if (options.persistInSession && typeof sessionStorage !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            timestamps = parsed.filter(
              (t): t is number => typeof t === 'number' && Number.isFinite(t)
            );
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }
    const cutoff = nowMs - options.windowMs;
    timestamps = timestamps.filter((ts) => ts > cutoff);
    return timestamps;
  };

  const saveTimestamps = () => {
    if (options.persistInSession && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(timestamps));
      } catch {
        // Ignore storage write errors
      }
    }
  };

  const peek = (nowMs = Date.now()): RateLimitCheckResult => {
    const active = loadTimestamps(nowMs);
    if (active.length < options.maxRequests) {
      return {
        allowed: true,
        remaining: options.maxRequests - active.length,
        retryAfterSec: 0,
      };
    }
    const oldest = active[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - nowMs) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      message: `تم تجاوز الحد المسموح لـ ${options.actionLabelAr}. يرجى الانتظار ${retryAfterSec} ثانية قبل المحاولة مجدداً.`,
    };
  };

  const consume = (nowMs = Date.now()): RateLimitCheckResult => {
    const status = peek(nowMs);
    if (!status.allowed) {
      return status;
    }
    timestamps.push(nowMs);
    saveTimestamps();
    return {
      allowed: true,
      remaining: Math.max(0, options.maxRequests - timestamps.length),
      retryAfterSec: 0,
    };
  };

  const reset = () => {
    timestamps = [];
    if (options.persistInSession && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
    }
  };

  return { consume, peek, reset };
}

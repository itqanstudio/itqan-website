import { bookingCopy, fill, type BookingCopy } from './booking';
import type { Lang } from './types';

/*
 * The AI Opportunity Audit (/audit, /ar/audit): the booking copy with the audit's
 * wording laid over the briefing's, plus the page and intake strings only the
 * audit has. Placeholders as in booking.ts: {n} the call length, {host} the
 * person taking the call, {when} a date and time; {left} and {cap} the places.
 */

export type AuditTopic = 'briefing' | 'security' | 'audit';

export interface AuditCopy {
  /** "{left} of {cap} places left in this round" */
  placesLeft: string;
  /** "Places in this round: {cap}". Shown instead of placesLeft while every place is free. Number-neutral, so a
   *  cap of 1 or 2 still reads right in both languages. */
  placesOpen: string;
  /** The "what happens" list under the lead: before, on the call, after. */
  whatHappens: { heading: string; steps: readonly [string, string, string] };
  /** The round is full or not open: no times are offered. */
  closed: string;
  closedCta: string;
  intake: {
    teamSize: string;
    teamSizes: Record<'1-10' | '11-50' | '51-200' | '200+', string>;
    hours: string;
    hoursHint: string;
    concern: string;
  };
}

type Overrides = Pick<BookingCopy, 'metaTitle' | 'metaDescription' | 'kicker' | 'title' | 'titleNoLength' | 'lead' | 'points' | 'submit'> & {
  errors: Pick<BookingCopy['errors'], 'limit' | 'unconfirmed'>;
  done: Pick<BookingCopy['done'], 'body'>;
  cancel: Omit<BookingCopy['cancel'], 'reasonLabel' | 'reasonHint' | 'reasonCount' | 'reasonTooLong' | 'reasonRejected' | 'unreadable' | 'working' | 'doneTitle'>;
  email: Pick<BookingCopy['email'], 'subject' | 'confirmed' | 'prepare' | 'cancelSubject' | 'cancelledByYou' | 'cancelledByUs'>;
};

const overrides: Record<Lang, Overrides> = {
  en: {
    metaTitle: 'Book your free AI Opportunity Audit',
    metaDescription: 'A free video call with Itqan on where AI saves your company time, then a one-page roadmap: your top 3 AI wins, the hours they save and a rough AED value.',
    kicker: 'AI Opportunity Audit',
    // U+2011 non-breaking hyphen keeps "60-minute" on one line in the large heading.
    title: ['Book your free ', '{n}‑minute AI Opportunity Audit.'],
    titleNoLength: ['Book your free ', 'AI Opportunity Audit.'],
    lead: 'A video call with an Itqan founder about where the hours go in your company. After it you get a one-page roadmap: your top 3 AI wins, the hours they save, a rough AED value and the next step we would take.',
    points: ['English or Arabic', 'Times shown in your time zone'],
    submit: 'Book the audit',
    errors: {
      limit: 'You already have a call booked with us. To move it, use the cancel link in your confirmation email, then pick a new time.',
      unconfirmed:
        'We did not get a clear answer from our booking system, so your audit may already be booked. Check your email before you try again. If nothing from us has arrived, write to hello@itqanstudio.com and we will confirm your time.',
    },
    done: { body: 'Your AI Opportunity Audit with {host} is on' },
    cancel: {
      metaTitle: 'Cancel an AI Opportunity Audit',
      title: 'Cancel your AI Opportunity Audit?',
      ask: 'This cancels the audit booked with this link and frees the place for someone else.',
      keep: 'Keep my audit',
      button: 'Cancel the audit',
      doneBody: 'Your audit on {when} is cancelled and the place is free again.',
      doneBodyNoTime: 'Your audit is cancelled and the place is free again.',
      already: 'This audit was already cancelled.',
      past: 'This audit has already taken place.',
      notFound: 'We could not find this booking, or the link has expired. Reply to your confirmation email and we will cancel it for you.',
      rebook: 'Pick a new time',
    },
    email: {
      subject: 'Your AI Opportunity Audit with Itqan',
      confirmed: 'Your {n}-minute AI Opportunity Audit with Itqan is booked.',
      prepare: 'Have one process in mind that eats your team’s hours, and a rough idea of what an hour of that team costs. After the call you get a one-page roadmap with your top 3 AI wins.',
      cancelSubject: 'Your AI Opportunity Audit is cancelled',
      cancelledByYou: 'You cancelled your AI Opportunity Audit on',
      cancelledByUs: 'We had to cancel your AI Opportunity Audit on',
    },
  },
  ar: {
    metaTitle: 'احجز تقييم فرص الذكاء الاصطناعي مجاناً',
    metaDescription: 'مكالمة فيديو مجانية مع إتقان عن مواضع توفير الذكاء الاصطناعي لوقت شركتك، ثم خطة من صفحة واحدة: أهم 3 فرص، وساعاتها الموفَّرة، وقيمة تقريبية بالدرهم.',
    kicker: 'تقييم فرص الذكاء الاصطناعي',
    title: ['احجز تقييمك المجاني ', 'لفرص الذكاء الاصطناعي، ومدته {n} دقيقة.'],
    titleNoLength: ['احجز تقييمك المجاني ', 'لفرص الذكاء الاصطناعي.'],
    lead: 'مكالمة فيديو مع أحد مؤسسي إتقان عن المواضع التي يذهب فيها وقت شركتك. بعدها تصلك خطة من صفحة واحدة: أهم 3 فرص للذكاء الاصطناعي، والساعات التي توفّرها، وقيمة تقريبية بالدرهم، والخطوة التالية التي نقترحها.',
    points: ['بالعربية أو الإنجليزية', 'المواعيد بتوقيتك'],
    submit: 'احجز التقييم',
    errors: {
      limit: 'لديك مكالمة محجوزة معنا بالفعل. لتغيير موعدها، استخدم رابط الإلغاء في رسالة التأكيد ثم اختر موعداً جديداً.',
      unconfirmed:
        'لم يصلنا رد واضح من نظام الحجز، لذا قد يكون تقييمك محجوزاً بالفعل. تحقّق من بريدك قبل أن تحاول مجدداً، وإن لم تصلك رسالة منا فراسلنا على hello@itqanstudio.com وسنؤكد لك الموعد.',
    },
    done: { body: 'تقييم فرص الذكاء الاصطناعي مع {host} في' },
    cancel: {
      metaTitle: 'إلغاء تقييم فرص الذكاء الاصطناعي',
      title: 'هل تريد إلغاء تقييم فرص الذكاء الاصطناعي؟',
      ask: 'يلغي هذا التقييم المحجوز بهذا الرابط، ويصبح مكانه متاحاً لغيرك.',
      keep: 'احتفظ بتقييمي',
      button: 'ألغِ التقييم',
      doneBody: 'أُلغي تقييمك في {when}، وأصبح المكان متاحاً من جديد.',
      doneBodyNoTime: 'أُلغي تقييمك وأصبح المكان متاحاً من جديد.',
      already: 'أُلغي هذا التقييم من قبل.',
      past: 'انعقد هذا التقييم بالفعل.',
      notFound: 'لم نجد هذا الحجز، أو انتهت صلاحية الرابط. ردّ على رسالة التأكيد وسنلغيه لك.',
      rebook: 'اختر موعداً جديداً',
    },
    email: {
      subject: 'تقييم فرص الذكاء الاصطناعي مع إتقان',
      confirmed: 'تم حجز تقييم فرص الذكاء الاصطناعي مع إتقان، ومدته {n} دقيقة.',
      prepare: 'فكّر في عملية واحدة تستهلك ساعات فريقك، وفي تكلفة تقريبية لساعة عمل هذا الفريق. بعد المكالمة تصلك خطة من صفحة واحدة فيها أهم 3 فرص للذكاء الاصطناعي.',
      cancelSubject: 'أُلغي تقييم فرص الذكاء الاصطناعي',
      cancelledByYou: 'ألغيت تقييم فرص الذكاء الاصطناعي في',
      cancelledByUs: 'اضطررنا إلى إلغاء تقييم فرص الذكاء الاصطناعي في',
    },
  },
};

export const auditCopy: Record<Lang, AuditCopy> = {
  en: {
    placesLeft: '{left} of {cap} places left in this round',
    placesOpen: 'Places in this round: {cap}',
    whatHappens: {
      heading: 'What happens',
      steps: [
        'Before: think of one job that eats your team’s hours each week.',
        'On the call: a video call with an Itqan founder about where the hours go.',
        'After: a one-page roadmap with your top 3 AI wins, the hours they save and a rough AED value.',
      ],
    },
    closed: 'Every place in this round of audits is booked.',
    closedCta: 'Write to hello@itqanstudio.com and we will tell you when the next round opens.',
    intake: {
      teamSize: 'Team size',
      teamSizes: { '1-10': '1 to 10 people', '11-50': '11 to 50 people', '51-200': '51 to 200 people', '200+': 'More than 200 people' },
      hours: 'Where do your team’s hours go each week?',
      hoursHint: 'Name one or two jobs that take the most time. The audit starts there.',
      concern: 'Your biggest concern about AI',
    },
  },
  ar: {
    // Number-neutral, so it reads right for any cap (Arabic plurals change with the number).
    placesLeft: 'الأماكن المتبقية في هذه الجولة: {left} من {cap}',
    placesOpen: 'عدد الأماكن في هذه الجولة: {cap}',
    whatHappens: {
      heading: 'ما الذي يحدث',
      steps: [
        'قبل المكالمة: فكّر في مهمة واحدة تستهلك ساعات فريقك كل أسبوع.',
        'في المكالمة: مكالمة فيديو مع أحد مؤسسي إتقان عن المواضع التي يذهب فيها الوقت.',
        'بعدها: خطة من صفحة واحدة فيها أهم 3 فرص للذكاء الاصطناعي، والساعات التي توفّرها، وقيمة تقريبية بالدرهم.',
      ],
    },
    closed: 'حُجزت كل أماكن هذه الجولة من التقييمات.',
    closedCta: 'راسلنا على hello@itqanstudio.com وسنخبرك حين تبدأ الجولة التالية.',
    intake: {
      teamSize: 'حجم الفريق',
      teamSizes: { '1-10': 'من 1 إلى 10 أشخاص', '11-50': 'من 11 إلى 50 شخصاً', '51-200': 'من 51 إلى 200 شخص', '200+': 'أكثر من 200 شخص' },
      hours: 'أين تذهب ساعات فريقك كل أسبوع؟',
      hoursHint: 'اذكر مهمة أو مهمتين تستهلكان أكثر الوقت. من هناك يبدأ التقييم.',
      concern: 'أكبر ما يقلقك في الذكاء الاصطناعي',
    },
  },
};

/** The places line for an open round: the plain count while every place is free, else the places left. */
export function placesLine(copy: AuditCopy, left: number, cap: number): string {
  return fill(left === cap ? copy.placesOpen : copy.placesLeft, { left, cap });
}

/** The booking copy for a topic: the audit's wording over the briefing's, any other topic unchanged. */
export function bookingCopyFor(lang: Lang, topic: string): BookingCopy {
  const base = bookingCopy[lang];
  if (topic !== 'audit') return base;
  const o = overrides[lang];
  return {
    ...base,
    ...o,
    errors: { ...base.errors, ...o.errors },
    done: { ...base.done, ...o.done },
    cancel: { ...base.cancel, ...o.cancel },
    email: { ...base.email, ...o.email },
  };
}

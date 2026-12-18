import { useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Mail, Send } from 'lucide-react';
import { FAQ_ITEMS, PROFILE_INFO } from '../data/portfolioData';
import type { ContactFormValues } from '../types/portfolio';
import { validateContactForm } from '../utils/portfolioEngine';
import { createSlidingWindowRateLimiter } from '../utils/security';

export function FaqContactView() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [formValues, setFormValues] = useState<ContactFormValues>({
    name: '',
    email: '',
    topic: 'support',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>({});
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const contactLimiterRef = useRef(
    createSlidingWindowRateLimiter({
      key: 'contact_submit',
      maxRequests: 3,
      windowMs: 120_000,
      actionLabelAr: 'إرسال رسائل التواصل',
      persistInSession: true,
    })
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRateLimitError(null);

    const validation = validateContactForm(formValues);
    if (!validation.valid) {
      setErrors(validation.errors);
      setSubmitted(false);
      return;
    }

    const rateCheck = contactLimiterRef.current.consume();
    if (!rateCheck.allowed) {
      setErrors({});
      setSubmitted(false);
      setRateLimitError(rateCheck.message ?? 'يرجى الانتظار قليلاً قبل إعادة الإرسال.');
      return;
    }

    setErrors({});
    setSubmitted(true);
    setFormValues({ name: '', email: '', topic: 'support', message: '' });
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PROFILE_INFO.email);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Page Header */}
      <section aria-labelledby="faq-page-heading" className="flex flex-col gap-2 max-w-2xl">
        <h1
          id="faq-page-heading"
          className="font-headline text-3xl md:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance"
        >
          الأسئلة الشائعة والتواصل السريع
        </h1>
        <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          إجابات مباشرة حول التراخيص والدعم التقني لمشاريع mando store، مع نموذج تواصل سريع للاستفسارات والشراكات.
        </p>
      </section>

      {/* Two-Column Grid matching mando_store_c1fc019d.html */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 lg:gap-8 items-start">
        {/* FAQ Accordion */}
        <section id="faq" aria-labelledby="faq-heading" className="min-w-0 flex flex-col gap-4">
          <h2
            id="faq-heading"
            className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            الأسئلة المتكررة
          </h2>

          <div className="flex flex-col gap-2.5">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full flex items-center justify-between gap-4 p-5 text-right font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronUp
                        className="w-5 h-5 text-light-primary dark:text-dark-secondary shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                      <p>{item.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Contact Form & Direct Email Copy */}
        <aside id="contact-form" className="min-w-0 flex flex-col gap-5">
          <section
            aria-labelledby="contact-form-heading"
            className="flex flex-col gap-4 p-5 sm:p-6 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="contact-form-heading"
                className="font-headline text-xl font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                نموذج التواصل السريع
              </h2>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                نرد عادةً خلال 24 ساعة في أيام العمل.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-name"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  الاسم الكامل
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={80}
                  value={formValues.name}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="مثال: أحمد العتيبي"
                  className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                {errors.name && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.name}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-email-input"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="contact-email-input"
                  type="email"
                  dir="ltr"
                  maxLength={120}
                  value={formValues.email}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="name@company.com"
                  className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 font-mono text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                {errors.email && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.email}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-topic"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  موضوع الرسالة
                </label>
                <select
                  id="contact-topic"
                  value={formValues.topic}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                >
                  <option value="support">استفسار تقني حول مشروع</option>
                  <option value="consulting">استشارة وتطوير مخصص</option>
                  <option value="bug">تبليغ عن مشكلة برمجية</option>
                  <option value="other">شراكة أو تعاون</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-msg"
                  className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
                >
                  تفاصيل الرسالة
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  maxLength={1500}
                  value={formValues.message}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, message: e.target.value }))
                  }
                  placeholder="اشرح سؤالك أو تفاصيل المشروع باختصار..."
                  className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                />
                {errors.message && (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-full bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitted ? 'تم الإرسال ✓' : 'إرسال الرسالة'}</span>
              </button>

              {rateLimitError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-medium text-center"
                >
                  {rateLimitError}
                </p>
              )}

              {submitted && (
                <p
                  role="status"
                  className="p-3 rounded-xl bg-success/20 text-emerald-800 dark:text-success text-xs font-medium text-center"
                >
                  تم استلام رسالتك بنجاح! سيتواصل معك فريق mando store قريباً.
                </p>
              )}
            </form>
          </section>

          {/* Direct Email Copy Box */}
          <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail
                className="w-5 h-5 text-light-primary dark:text-dark-secondary shrink-0"
                aria-hidden="true"
              />
              <span
                dir="ltr"
                className="font-mono text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface truncate"
              >
                {PROFILE_INFO.email}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:bg-light-primary dark:hover:bg-dark-primary-container hover:text-light-on-primary dark:hover:text-dark-on-primary-container transition-colors shrink-0 cursor-pointer"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>نسخ</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

import type { SiteDict } from '@/content/v3/types';
import { SITE_URL, WEBSITE_ID, jsonLdString } from '@/lib/v3/seo';
import { Build, Faq, Hero, How, Industries, RunSection, Security } from './sections';
import { Company, Cta, Work } from './sections-company';
import { ScrollMotion } from './ScrollMotion';
// This page takes part in the card-to-case-page move: the opt-in must be in the <head>.
import '@/styles/v3/carry-opt-in.css';

/** The home page, in either language. */
export function HomePage({ t }: { t: SiteDict }) {
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': t.lang === 'en' ? `${SITE_URL}/#faq` : `${SITE_URL}/ar#faq`,
    isPartOf: { '@id': WEBSITE_ID },
    inLanguage: t.lang,
    mainEntity: t.faq.items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  return (
    <>
      <Hero t={t} />
      <Industries t={t} />
      <RunSection t={t} />
      <Build t={t} />
      <Security t={t} />
      <How t={t} />
      <Work t={t} />
      <Faq t={t} />
      <Company t={t} />
      <Cta t={t} />
      <ScrollMotion />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqLd) }} />
    </>
  );
}

import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | StartupVision",
  description: "Terms for using startupvision.net.",
  robots: { index: false, follow: true },
};

// DRAFT pending legal review. Every <mark> is a fact not yet confirmed by the owner or counsel.
export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950">
      <article className="max-w-3xl mx-auto px-6 py-20 md:py-28 text-zinc-700 dark:text-zinc-300 space-y-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-zinc-900 dark:[&_h2]:text-white [&_h2]:pt-4">
        <h1 className="text-4xl font-bold text-zinc-900 dark:text-white">Terms of Service</h1>

        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          <strong>Draft.</strong> These terms are a draft pending review by counsel and are not yet final.
          Highlighted items are not yet confirmed.
        </p>

        <p>
          Effective date: <mark>to be set when this draft is approved</mark>
        </p>

        <p>
          These terms cover your use of startupvision.net (the &ldquo;site&rdquo;), operated by{" "}
          <mark>DBBuilder, Inc., doing business as StartupVision</mark> (&ldquo;StartupVision,&rdquo; &ldquo;we&rdquo;).
          By using the site, you agree to them.
        </p>

        <h2>The site is information, not a contract for services</h2>
        <p>
          The site describes our services and products. Consulting and other paid services are provided only under a
          separate written agreement, which governs if it differs from these terms.
        </p>

        <h2>Content</h2>
        <p>
          The site&apos;s content is provided for general information and is not legal, financial, security or compliance
          advice for your situation. <mark>The content is owned by or licensed to StartupVision; ownership wording to be
          confirmed.</mark>
        </p>

        <h2>Acceptable use</h2>
        <p>
          Don&apos;t misuse the site: don&apos;t interfere with its operation, try to gain unauthorized access, or submit
          false or harmful information through its forms.
        </p>

        <h2>Links to other sites</h2>
        <p>The site links to other sites, including our own products. Those sites have their own terms.</p>

        <h2>Disclaimers and limitation of liability</h2>
        <p>
          <mark>Warranty disclaimer and limitation of liability wording to be provided by counsel.</mark>
        </p>

        <h2>Governing law</h2>
        <p>
          <mark>Governing law and venue to be confirmed by counsel.</mark>
        </p>

        <h2>Privacy</h2>
        <p>
          Our <Link href="/privacy" className="text-violet-600 underline dark:text-violet-400">Privacy Policy</Link> explains how
          we handle information collected through the site.
        </p>

        <h2>Changes</h2>
        <p>We may update these terms by posting a new version on this page with a new effective date.</p>

        <h2>Contact</h2>
        <p>
          <mark>hello@startupvision.net</mark>
        </p>
      </article>
    </div>
  );
}

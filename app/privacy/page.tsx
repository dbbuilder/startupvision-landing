import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | StartupVision",
  description: "How StartupVision handles information collected on startupvision.net.",
  robots: { index: false, follow: true },
};

// DRAFT pending legal review. Every <mark> is a fact not yet confirmed by the owner or counsel.
export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950">
      <article className="max-w-3xl mx-auto px-6 py-20 md:py-28 text-zinc-700 dark:text-zinc-300 space-y-6 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-zinc-900 dark:[&_h2]:text-white [&_h2]:pt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2">
        <h1 className="text-4xl font-bold text-zinc-900 dark:text-white">Privacy Policy</h1>

        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          <strong>Draft.</strong> This policy is a draft pending review by counsel and is not yet final.
          Highlighted items are not yet confirmed.
        </p>

        <p>
          Effective date: <mark>to be set when this draft is approved</mark>
        </p>

        <p>
          This policy describes how <mark>DBBuilder, Inc., doing business as StartupVision</mark> (&ldquo;StartupVision,&rdquo;
          &ldquo;we&rdquo;) handles information collected through startupvision.net.
        </p>

        <h2>Information we collect</h2>
        <ul>
          <li>
            <strong>Contact form.</strong> When you submit the contact form, we receive your name, email address and
            project type, and, if you provide them, your phone number, company, budget, timeline and project description.
          </li>
          <li>
            <strong>Analytics.</strong> The site uses Google Analytics, which sets cookies and collects usage information
            such as pages viewed, approximate location, device and browser type.
          </li>
          <li>
            <strong>Email.</strong> If you email us directly, we receive the contents of your message and your email address.
          </li>
        </ul>

        <h2>How we use it</h2>
        <p>
          We use contact information to reply to your inquiry and to send you a confirmation of what you submitted. We use
          analytics information to understand how the site is used and to improve it. <mark>We do not sell personal
          information.</mark>
        </p>

        <h2>Service providers</h2>
        <p>We share information with service providers only as needed to run the site:</p>
        <ul>
          <li>Vercel, which hosts the site.</li>
          <li>Resend, which delivers contact form emails.</li>
          <li>Google, which provides Google Analytics.</li>
        </ul>

        <h2>Retention</h2>
        <p>
          <mark>Retention period for contact form submissions and emails to be confirmed.</mark>
        </p>

        <h2>Your choices and rights</h2>
        <p>
          You can block or delete cookies in your browser settings. You can ask us to access, correct or delete the personal
          information we hold about you by contacting us at the address below. <mark>Rights under specific state or
          national laws, and how we verify requests, to be confirmed by counsel.</mark>
        </p>

        <h2>Children</h2>
        <p>
          <mark>The site is not directed to children under 13, and we do not knowingly collect their information.</mark>
        </p>

        <h2>Changes</h2>
        <p>We will post any changes to this policy on this page and update the effective date.</p>

        <h2>Contact</h2>
        <p>
          Questions about this policy: <mark>hello@startupvision.net</mark>
          <br />
          Mailing address: <mark>to be confirmed</mark>
        </p>
      </article>
    </div>
  );
}

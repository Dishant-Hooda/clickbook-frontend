import React from "react";

/**
 * Terms & Conditions — ClickBook
 * Stack: React (Vite) + TSX + Tailwind CSS
 * Route suggestion: /terms
 *
 * Instructions:
 * - Save as src/pages/TermsPage.tsx and add a route to "/terms".
 * - Replace all TODO fields (company name, city, support email, effective date).
 */

const Section: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }>
  = ({ title, children, defaultOpen = false }) => (
  <details
    className="group border border-gray-200 rounded-xl p-4 open:shadow-sm open:border-gray-300 transition-all bg-white"
    open={defaultOpen}
  >
    <summary className="flex cursor-pointer list-none items-center justify-between">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <span className="ml-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-gray-500 group-open:rotate-180 transition-transform">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </summary>
    <div className="mt-4 space-y-3 text-sm leading-6 text-gray-700">{children}</div>
  </details>
);

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Terms & Conditions</h1>
          <p className="mt-2 text-sm text-gray-600">
            Effective Date: <span className="font-medium">{/* TODO: e.g., 14 Oct 2025 */}</span>
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Company: <span className="font-medium">{/* TODO: Your Legal Entity Name */}</span>
          </p>
        </header>

        {/* Intro Card */}
        <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 p-4 text-amber-900">
          <p className="text-sm">
            These Terms & Conditions ("Terms") govern your access to and use of the ClickBook website and services. By using our
            services, you agree to be bound by these Terms.
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-4">
          <Section title="Eligibility & Account" defaultOpen>
            <ul className="list-disc pl-5">
              <li>You must be able to form a legally binding contract under applicable law.</li>
              <li>You are responsible for the accuracy of your information and for safeguarding your account credentials.</li>
            </ul>
          </Section>

          <Section title="Your Content & Permissions" defaultOpen>
            <p>
              You retain all rights to photos and content you upload ("User Content"). You grant ClickBook a limited, non‑exclusive,
              royalty‑free license to use, reproduce, and process your User Content solely to design, print, and deliver your photo
              book(s), handle customer support, and comply with legal obligations.
            </p>
            <p className="italic">We do not sell your data or photos and delete photos after order delivery (see Privacy Policy).</p>
          </Section>

          <Section title="Prohibited Content & Conduct">
            <ul className="list-disc pl-5">
              <li>Content that is illegal, infringing, obscene, hateful, or violates privacy or publicity rights.</li>
              <li>Uploading content you do not own or lack permission to use.</li>
              <li>Attempting to disrupt, reverse engineer, or abuse the service.</li>
            </ul>
          </Section>

          <Section title="Orders, Proofs & Printing">
            <ul className="list-disc pl-5">
              <li>Orders are printed as submitted. Please review layouts, cropping, and resolution before checkout.</li>
              <li>We are not responsible for errors present in the User Content (typos, low resolution, color calibration differences).</li>
              <li>Minor variations in color/trim may occur due to print processes and are considered normal tolerances.</li>
            </ul>
          </Section>

          <Section title="Pricing, Taxes & Currency">
            <ul className="list-disc pl-5">
              <li>Prices are shown in INR unless stated otherwise and are subject to change without notice.</li>
              <li>Applicable taxes and shipping charges are displayed at checkout.</li>
            </ul>
          </Section>

          <Section title="Shipping & Delivery">
            <ul className="list-disc pl-5">
              <li>We ship across India via courier partners. Delivery estimates are indicative.</li>
              <li>Risk of loss passes to you upon courier pickup. We will assist with claims for lost/damaged parcels.</li>
            </ul>
          </Section>

          <Section title="Cancellations, Refunds & Reprints">
            <ul className="list-disc pl-5">
              <li>Cancellation is possible only before printing begins. Once printing starts, orders can’t be cancelled.</li>
              <li>Refunds/reprints are available for defective or damaged items reported within 7 days of delivery with photos and order ID.</li>
              <li>Non‑refundable: user‑caused issues (low resolution, typos, cropping), minor color variance, courier delays.</li>
            </ul>
            <p>See our Refund & Cancellation Policy for full details.</p>
          </Section>

          <Section title="Payments (including PhonePe)">
            <p>
              Payments are processed by trusted gateways such as <span className="font-semibold">PhonePe</span>. We do not store your card/UPI
              credentials. By paying, you also agree to the payment processor’s terms and privacy policy.
            </p>
          </Section>

          <Section title="Intellectual Property (Site Content)">
            <p>
              The ClickBook website, logos, UI, and software are owned by us or our licensors and are protected by IP laws. You may
              not copy, modify, or distribute site materials except as permitted by law.
            </p>
          </Section>

          <Section title="Limitation of Liability">
            <p>
              To the maximum extent permitted by law, ClickBook will not be liable for indirect, incidental, special, or consequential
              damages, including loss of profits, data, or goodwill, arising from your use of the services.
            </p>
          </Section>

          <Section title="Indemnity">
            <p>
              You agree to indemnify and hold harmless ClickBook from claims arising out of your User Content, breach of these Terms,
              or violation of any law or third‑party rights.
            </p>
          </Section>

          <Section title="Third‑Party Services & Links">
            <p>
              Our services may link to or integrate third‑party sites (e.g., payment, analytics, courier tracking). We are not
              responsible for their content or practices.
            </p>
          </Section>

          <Section title="Termination">
            <p>
              We may suspend or terminate access for violations of these Terms or for security/legal reasons. You may stop using the
              services at any time.
            </p>
          </Section>

          <Section title="Governing Law & Jurisdiction">
            <p>
              These Terms are governed by the laws of India. Courts located in <span className="font-medium">{/* TODO: Your City */}</span>
              shall have exclusive jurisdiction, subject to applicable consumer protection laws.
            </p>
          </Section>

          <Section title="Changes to Terms">
            <p>
              We may update these Terms from time to time. Material changes will be posted on this page with an updated Effective Date.
            </p>
          </Section>

          <Section title="Contact">
            <p>
              Questions about these Terms? Reach us at <span className="font-medium">{/* TODO: support@clickbook.in */}</span> or at our
              registered address: <span className="font-medium">{/* TODO: Full address */}</span>.
            </p>
          </Section>
        </div>
      </div>
    </main>
  );
}
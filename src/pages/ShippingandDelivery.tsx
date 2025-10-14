import React from "react";

/**
 * Shipping & Delivery Policy — ClickBook
 * Stack: React (Vite) + TSX + Tailwind CSS
 * Route: /shipping-policy
 *
 * Instructions:
 * - Save as src/pages/ShippingPolicyPage.tsx and add a route to "/shipping-policy".
 * - Replace TODO fields (support email, warehouse/return address, SLA numbers if you tweak them).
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

export default function ShippingPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Shipping & Delivery Policy</h1>
          <p className="mt-2 text-sm text-gray-600">
            Effective Date: <span className="font-medium">{/* TODO: e.g., 14 Oct 2025 */}</span>
          </p>
        </header>

        {/* Intro Card */}
        <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-900">
          <p className="text-sm">
            We custom‑print each ClickBook and ship across India via trusted courier partners. This page explains processing time,
            shipping timelines, tracking, address rules, and what to do if a parcel is delayed or damaged.
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-4">
          <Section title="Where We Ship" defaultOpen>
            <ul className="list-disc pl-5">
              <li>We currently ship to serviceable PIN codes across India.</li>
              <li>International shipping is not available at the moment.</li>
            </ul>
          </Section>

          <Section title="Processing (Printing) Time" defaultOpen>
            <ul className="list-disc pl-5">
              <li>Each order is custom‑made. Printing & QA typically take <span className="font-medium">2–4 business days</span> from payment confirmation.</li>
              <li>Large orders, peak seasons, or reprints may require additional time. We’ll notify you if there’s a significant delay.</li>
            </ul>
          </Section>

          <Section title="Shipping Time & ETA" defaultOpen>
            <ul className="list-disc pl-5">
              <li>Metro & Tier‑1 cities: typically <span className="font-medium">2–5 business days</span> after dispatch.</li>
              <li>Tier‑2/Tier‑3 & remote areas: typically <span className="font-medium">4–8 business days</span> after dispatch.</li>
              <li>Delivery timelines are estimates and may vary due to courier network conditions, weather, or local restrictions.</li>
            </ul>
          </Section>

          <Section title="Shipping Fees">
            <ul className="list-disc pl-5">
              <li>Shipping charges (if any) are shown at checkout based on weight, destination, and promotions.</li>
              <li>Free‑shipping offers, when available, will be clearly indicated on the product/checkout page.</li>
            </ul>
          </Section>

          <Section title="Tracking Your Order" defaultOpen>
            <ul className="list-disc pl-5">
              <li>Once dispatched, we share a tracking link by email/SMS. It may take a few hours for scans to appear.</li>
              <li>If tracking doesn’t update for over 48 hours, contact us at <span className="font-medium">{/* TODO: support@clickbook.in */}</span>.</li>
            </ul>
          </Section>

          <Section title="Address Accuracy & Delivery Attempts">
            <ul className="list-disc pl-5">
              <li>Please provide a complete address and an active phone number. Couriers may call for delivery coordination.</li>
              <li>Incorrect/incomplete addresses or unreachable phone numbers can cause delays or return‑to‑origin (RTO).</li>
              <li>Most couriers attempt delivery up to 2–3 times before marking RTO.</li>
            </ul>
          </Section>

          <Section title="Change of Address After Order">
            <p>
              Address changes are possible only <span className="font-medium">before dispatch</span>. After dispatch, rerouting is subject to courier policy and
              may not be guaranteed. Contact us ASAP with your Order ID.
            </p>
          </Section>

          <Section title="Missed Delivery / RTO">
            <ul className="list-disc pl-5">
              <li>If the parcel is returned due to address/phone issues, we can reship after confirmation; reship charges may apply.</li>
              <li>If tracking shows “delivered” but you haven’t received it, notify us within <span className="font-medium">48 hours</span> so we can raise a trace.</li>
            </ul>
          </Section>

          <Section title="Damaged or Lost in Transit" defaultOpen>
            <ul className="list-disc pl-5">
              <li>Inspect your package upon delivery. If damaged, contact us within <span className="font-medium">7 days</span> with photos/video and Order ID.</li>
              <li>For confirmed damage/loss, we’ll arrange a free reprint & reship or provide a refund as per our Refund Policy.</li>
            </ul>
          </Section>

          <Section title="Packaging">
            <p>Orders are securely packed to minimize transit damage. Packaging type may vary by product size and quantity.</p>
          </Section>

          <Section title="Force Majeure">
            <p>Delays caused by events beyond our control (natural disasters, strikes, lockdowns, etc.) are excluded from guaranteed timelines.</p>
          </Section>

          <Section title="Contact">
            <p>Need help with delivery? Email <span className="font-medium">{/* TODO: support@clickbook.in */}</span>. Return/warehouse address: <span className="font-medium">{/* TODO: Full address */}</span>.</p>
          </Section>

          <Section title="Updates to this Policy">
            <p>We may update this policy from time to time. The latest version will always be available at this page with the Effective Date above.</p>
          </Section>
        </div>
      </div>
    </main>
  );
}

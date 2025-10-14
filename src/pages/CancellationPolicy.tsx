import React from "react";

/**
 * Refund & Cancellation Policy — ClickBook
 * Stack: React (Vite) + TSX + Tailwind CSS
 * Route: /refund-policy
 *
 * Instructions:
 * - Save as src/pages/RefundPolicyPage.tsx and add a route to "/refund-policy".
 * - Replace TODO fields (support email, return address, effective date).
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

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Refund & Cancellation Policy</h1>
          <p className="mt-2 text-sm text-gray-600">
            Effective Date: <span className="font-medium">{/* TODO: e.g., 14 Oct 2025 */}</span>
          </p>
        </header>

        {/* Intro Card */}
        <div className="mb-6 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-900">
          <p className="text-sm">
            We want you to love your ClickBook. Because each book is custom‑printed, cancellations and refunds are limited to the
            cases below. This page explains when you can cancel, request a refund, or get a reprint/replacement.
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-4">
          <Section title="Order Cancellation" defaultOpen>
            <ul className="list-disc pl-5">
              <li>You may cancel an order <span className="font-medium">only before printing starts</span>.</li>
              <li>Once an order is in <span className="font-medium">production/printing</span>, it cannot be cancelled.</li>
              <li>To cancel quickly, email <span className="font-medium">{/* TODO: support@clickbook.in */}</span> with your Order ID.</li>
            </ul>
          </Section>

          <Section title="Eligibility for Refunds / Reprints" defaultOpen>
            <p>We offer a <span className="font-medium">refund or free reprint</span> for the following:</p>
            <ul className="list-disc pl-5">
              <li><span className="font-medium">Production defects</span>: incorrect binding, missing pages, severe misprints.</li>
              <li><span className="font-medium">Transit damage</span>: item received damaged due to courier handling.</li>
              <li><span className="font-medium">Wrong item</span>: you received a different product than ordered.</li>
            </ul>
            <p>Report within <span className="font-medium">7 days</span> of delivery with photos/video and your Order ID.</p>
          </Section>

          <Section title="Not Eligible (Common Cases)">
            <ul className="list-disc pl-5">
              <li>User‑uploaded issues: low resolution, pixelation, typos, wrong cropping or layout choices.</li>
              <li>Minor color variance between screens and print (due to device calibration and print processes).</li>
              <li>Normal manufacturing tolerances (slight trim/position shifts within industry standards).</li>
              <li>Delays caused by courier or circumstances beyond our control (weather, strikes, etc.).</li>
              <li>Orders placed with incorrect address/contact details provided by the user.</li>
            </ul>
          </Section>

          <Section title="How to File a Claim">
            <ol className="list-decimal pl-5 space-y-1">
              <li>Email <span className="font-medium">{/* TODO: support@clickbook.in */}</span> within 7 days of delivery.</li>
              <li>Include Order ID, a description of the issue, and clear photos/video of the defect/damage.</li>
              <li>Keep the product and original packaging until we confirm next steps.</li>
            </ol>
            <p>We typically resolve claims within 3–5 business days after receiving complete information.</p>
          </Section>

          <Section title="Resolution Options">
            <ul className="list-disc pl-5">
              <li><span className="font-medium">Free reprint & reship</span> for eligible defects/damages; or</li>
              <li><span className="font-medium">Refund</span> to the original payment method (see timeline below).</li>
            </ul>
            <p>We may request return of the defective item to improve quality checks.</p>
          </Section>

          <Section title="Return Shipping">
            <p>If a return is required, we will provide a prepaid label or arrange a pickup. Returns sent without authorization may not be reimbursed.</p>
            <p>Return address: <span className="font-medium">{/* TODO: Your return address */}</span></p>
          </Section>

          <Section title="Refund Timeline">
            <p>Once approved, refunds are initiated within <span className="font-medium">2–4 business days</span>. Depending on your bank/payment method, funds typically appear in <span className="font-medium">5–10 business days</span>.</p>
          </Section>

          <Section title="Payments via PhonePe (Important)">
            <p>Payments are processed securely via PhonePe or other payment gateways. We do not store your card/UPI credentials. Refunds for eligible orders are issued back to the <span className="font-medium">original payment method</span> used at checkout, subject to gateway and bank processing timelines.</p>
          </Section>

          <Section title="Order Not Received / RTO">
            <ul className="list-disc pl-5">
              <li>If tracking shows delivered but you haven’t received it, contact us within 48 hours so we can raise a courier trace.</li>
              <li>For RTO (return‑to‑origin) due to incorrect address/unreachable phone, we can reship after address confirmation (reship charges may apply).</li>
            </ul>
          </Section>

          <Section title="Changes & Updates">
            <p>We may update this policy to reflect improvements or legal requirements. The updated version will be posted on this page with a new Effective Date.</p>
          </Section>

          <Section title="Contact">
            <p>Questions or claims? Email <span className="font-medium">{/* TODO: support@clickbook.in */}</span>. We’re here to help.</p>
          </Section>
        </div>
      </div>
    </main>
  );
}
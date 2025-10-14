import React from "react";


const Section: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }>
  = ({ title, children, defaultOpen = false }) => (
  <details className="group border border-gray-200 rounded-xl p-4 open:shadow-sm open:border-gray-300 transition-all bg-white" open={defaultOpen}>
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

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Privacy Policy</h1>
          <p className="mt-2 text-sm text-gray-600">
            Effective Date: <span className="font-medium">{/* TODO: e.g., 14 Oct 2025 */}</span>
          </p>
          <p className="mt-1 text-sm text-gray-600">Last Updated: <span className="font-medium">{/* TODO */}</span></p>
        </header>

        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-900">
          <p className="text-sm">
            <span className="font-semibold">ClickBook</span> ("we", "us", or "our") provides an online service to design and print
            custom photo books. We respect your privacy and are committed to protecting your personal information and photos.
          </p>
        </div>

        <div className="space-y-4">
          <Section title="Who we are" defaultOpen>
            <p>
              Legal Entity: <span className="font-medium">{/* TODO: Your company legal name */}</span>
            </p>
            <p>
              Registered Address: <span className="font-medium">{/* TODO: Full postal address */}</span>
            </p>
            <p>
              Contact Email: <span className="font-medium">{/* TODO: support@yourdomain.com */}</span>
            </p>
          </Section>

          <Section title="What information we collect" defaultOpen>
            <ul className="list-disc pl-5">
              <li>
                <span className="font-medium">Account & Order Info</span>: name, email, phone number, shipping address, and order details.
              </li>
              <li>
                <span className="font-medium">Payment Info</span>: Payments are processed securely by our payment gateway partners. We do not
                store your card, UPI, netbanking, or wallet credentials on our servers.
              </li>
              <li>
                <span className="font-medium">Photos & Project Files</span>: images and content you upload solely to create and print your ClickBook.
              </li>
              <li>
                <span className="font-medium">Technical Data</span>: IP address, device/browser information, and cookies strictly necessary for
                site functionality and fraud prevention.
              </li>
            </ul>
          </Section>

          <Section title="How we use your information" defaultOpen>
            <ul className="list-disc pl-5">
              <li>Create, print, and deliver your photo book(s).</li>
              <li>Provide customer support and service updates.</li>
              <li>Detect and prevent fraud, abuse, and security incidents.</li>
              <li>Comply with legal obligations (e.g., taxation and accounting).</li>
            </ul>
            <p className="mt-2">
              <span className="font-semibold">No Selling of Data</span>: We do not sell, rent, or trade your personal information or photos.
            </p>
          </Section>

          <Section title="Your photos: retention & deletion (very important)" defaultOpen>
            <p>
              We only keep your photos and project files for as long as needed to print and deliver your order. After successful
              delivery or after the applicable return window ends (whichever is earlier), we permanently delete your uploaded
              photos and related project files from our active systems. We do not keep backup copies of your photos after this point.
            </p>
            <p>
              If you want us to delete your photos earlier, please contact us using the details below and we will do so, provided the
              deletion does not affect an order currently in production or delivery.
            </p>
          </Section>

          <Section title="Payment processing (PhonePe and other gateways)" defaultOpen>
            <p>
              We use trusted payment processors, including <span className="font-medium">PhonePe</span>, to handle payments. Your payment
              information is transmitted directly to the payment processor via encrypted connections. We do not collect or store
              your full payment credentials. Payment processors may collect limited information required to process your transaction
              and for compliance with applicable laws and network rules.
            </p>
            <p>
              By completing a payment, you also agree to the payment processor&apos;s terms and privacy policy.
            </p>
          </Section>

          <Section title="Data sharing" defaultOpen>
            <p>
              We share personal information only with service providers who help us operate our services, such as printing partners,
              payment processors, customer support tools, analytics strictly necessary for site performance, and shipping/courier
              partners. These providers are bound by confidentiality and data protection obligations and may only use the data to
              perform services for us.
            </p>
          </Section>

          <Section title="Cookies & tracking">
            <p>
              We use only strictly necessary cookies to enable core functionality like secure login, cart, and checkout. We do not
              use third‑party advertising cookies. You can control cookies through your browser settings, but the site may not
              function correctly without essential cookies.
            </p>
          </Section>

          <Section title="Security measures">
            <ul className="list-disc pl-5">
              <li>HTTPS/TLS encryption for data in transit.</li>
              <li>Restricted access to production systems and photos on a need‑to‑know basis.</li>
              <li>Regular monitoring for vulnerabilities and abuse.</li>
            </ul>
            <p>
              While no online service is 100% secure, we implement reasonable and appropriate controls to protect your information.
            </p>
          </Section>

          <Section title="Your rights & choices">
            <ul className="list-disc pl-5">
              <li>Request access to or deletion of your personal data and uploaded photos.</li>
              <li>Correct inaccurate personal information.</li>
              <li>Withdraw consent where we rely on consent (if applicable).</li>
            </ul>
            <p>
              To exercise your rights, contact us using the details below. For identity protection, we may verify your request.
            </p>
          </Section>

          <Section title="Children’s privacy">
            <p>
              Our services are intended for individuals who can lawfully enter into a contract. We do not knowingly collect personal
              data from children without appropriate parental/guardian consent where required by law.
            </p>
          </Section>

          <Section title="Data retention (non-photo records)">
            <p>
              We may retain order records, invoices, and communications as required by law (e.g., tax and accounting) even after
              photos are deleted. Such records will not include your photos once deletion is completed.
            </p>
          </Section>

          <Section title="International transfers (if applicable)">
            <p>
              If we transfer information outside your country, we will ensure appropriate safeguards are in place in accordance with
              applicable data protection laws.
            </p>
          </Section>

          <Section title="Grievance & contact details (India specific)">
            <p>
              Grievance Officer: <span className="font-medium">{/* TODO: Name of Grievance Officer */}</span>
            </p>
            <p>
              Email: <span className="font-medium">{/* TODO: grievance@yourdomain.com */}</span>
            </p>
            <p>
              Address: <span className="font-medium">{/* TODO: Full postal address */}</span>
            </p>
            <p>
              For any questions, concerns, or deletion requests, please contact us. We aim to acknowledge and resolve complaints
              within the timelines prescribed by applicable law.
            </p>
          </Section>

          <Section title="Changes to this policy">
            <p>
              We may update this Privacy Policy from time to time. We will post the updated version on this page and update the
              "Last Updated" date above. Material changes will be highlighted.
            </p>
          </Section>

          <footer className="mt-10 rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
            <p>
              By using our services, you agree to this Privacy Policy. If you do not agree, please do not upload photos or place an
              order. For help, contact <span className="font-medium">{/* TODO: support@yourdomain.com */}</span>.
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}

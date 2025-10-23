import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BadgeCheck, HelpCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function FaqPage() {
  return (
    <>
    <Navbar />
    <main className="min-h-screen bg-background">

      {/* Hero */}
      <section className="border-b bg-white">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium bg-[#16A249]/10 text-[#16A249]">
              <HelpCircle className="h-4 w-4" />
              FAQ
            </div>
            <h1 className="mt-4 text-3xl md:text-5xl font-extrabold tracking-tight">
              Know your <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#16A249] to-emerald-600">ClickBook</span>
            </h1>
            <p className="mt-4 text-muted-foreground">
              Answers to the most common questions about creating, ordering, delivery, privacy, and replacements.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section>
        <div className="container mx-auto px-4 py-10 md:py-14">
          <div className="mx-auto max-w-3xl">
            <Accordion type="single" collapsible className="w-full">

              {/* Know your ClickBook */}
              <AccordionItem value="know">
                <AccordionTrigger>What is ClickBook?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      ClickBook are beautifully designed, new-age digital photo albums that make preserving your memories easier than ever.
                      Creating a phone photo album takes just <strong>60 seconds</strong>, so you can turn everyday moments into a lasting keepsake.
                    </p>
                    <p>
                      Every ClickBook is carefully <strong>handcrafted</strong> and <strong>hardbound</strong> to last a lifetime and beyond.
                      Each 8×8-inch album starts at <strong>20 pages</strong> and can be extended up to <strong>54 pages</strong>, with multiple stunning colours to choose from.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Why ClickBook */}
              <AccordionItem value="why">
                <AccordionTrigger>Why ClickBook?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      Capture and preserve life’s little joys — kids’ dance parties, goofy grins, birthdays, milestones, firsts, travels, festivals, and more.
                      Don’t let memories sit in the cloud or get buried in your phone gallery. Turn them into a <em>digital</em>, <em>online</em>, or <em>phone</em> photo album with ClickBook and relive them together.
                    </p>
                    <p>
                      Flip through the pages, share laughter, and strengthen family bonds. Your memories are handbound, beautifully printed, and made to be cherished for generations.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Delivery */}
              <AccordionItem value="delivery">
                <AccordionTrigger>How long does delivery take?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      We offer <strong>Free Pan-India Shipping</strong>. We take up to <strong>3 business days</strong> to craft your album.
                      Once shipped, delivery typically takes <strong>10–12 business days</strong>.
                    </p>
                    <p>
                      If your order hasn’t arrived within 10–12 business days from the shipping date, contact us at{" "}
                      <a className="text-[#16A249] underline" href="mailto:support@clickbook.com">support@clickbook.world</a>{" "}
                      or call <a className="text-[#16A249] underline" href="tel:9999117810">9999117810</a>. We’ll help right away.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Track order */}
              <AccordionItem value="track">
                <AccordionTrigger>How can I track my order?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      Track directly from your ClickBook account, or contact{" "}
                      <a className="text-[#16A249] underline" href="tel:9999117810">9999117810</a> for assistance.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Why create if photos already on phone */}
              <AccordionItem value="why-if-phone">
                <AccordionTrigger>“Why create a ClickBook when all my photos are already on my phone?”</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      Phone galleries are cluttered with forwards, screenshots, and random shots — so special memories get lost.
                      Storage limits and the risk of losing data don’t help either. ClickBook lets you preserve the highlights in a beautiful album you can easily access and relive.
                    </p>
                    <p>
                      Unlike digital-only memories, holding a ClickBook makes every photo tangible — something you can feel, touch, and share.
                      Each page deepens the emotional connection to your memories.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Photos count */}
              <AccordionItem value="photos">
                <AccordionTrigger>How many photos can I have in a ClickBook?</AccordionTrigger>
                <AccordionContent>
                  <p className="prose prose-neutral max-w-none">
                    Upload a minimum of <strong>20</strong> and a maximum of <strong>54</strong> high-resolution images.
                  </p>
                </AccordionContent>
              </AccordionItem>

              {/* Replacement policy */}
              <AccordionItem value="replacement">
                <AccordionTrigger>My product is defective. Can I get a replacement?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      Absolutely. We offer a <strong>replacement guarantee</strong> if:
                    </p>
                    <ul>
                      <li>Your order is damaged or defective in transit</li>
                      <li>Product quality doesn’t match the specifications</li>
                      <li>Wrong product was shipped</li>
                    </ul>
                    <p>
                      Contact us within <strong>10 days</strong> of delivery at{" "}
                      <a className="text-[#16A249] underline" href="mailto:support@clickbook.com">support@clickbook.com</a>{" "}
                      or call <a className="text-[#16A249] underline" href="tel:6364182702">6364182702</a>. We’ll arrange a reverse pickup and
                      dispatch a replacement after we receive the returned item.
                    </p>
                    <p className="text-muted-foreground text-sm">
                      Note: We don’t exchange if an incorrect item was ordered by the customer. Refunds aren’t provided; replacements are offered per the above.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Privacy policy (concise) */}
              <AccordionItem value="privacy">
                <AccordionTrigger>How does ClickBook handle my privacy?</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <p>
                      We value your privacy. We collect information you provide, some usage data, and limited info from trusted partners (e.g., analytics and social platforms).
                      We use it to process orders, provide support, improve our services, protect against fraud, and comply with the law.
                    </p>
                    <ul>
                      <li>We <strong>do not sell</strong> your personal information.</li>
                      <li>You can unsubscribe from marketing emails anytime.</li>
                      <li>Request data deletion or account deactivation at{" "}
                        <a className="text-[#16A249] underline" href="mailto:support@clickbook.world">support@clickbook.world</a>.
                      </li>
                    </ul>
                    <p className="text-muted-foreground text-sm">
                      Our services aren’t intended for users under 18.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Terms (concise) */}
              <AccordionItem value="terms">
                <AccordionTrigger>Key terms you should know</AccordionTrigger>
                <AccordionContent>
                  <div className="prose prose-neutral max-w-none">
                    <ul>
                      <li>Use of the service implies agreement with our Terms &amp; Privacy Policy.</li>
                      <li>Don’t upload illegal, infringing, or harmful content; we may remove or restrict such content.</li>
                      <li>Security: keep your account credentials safe; report unauthorized use promptly.</li>
                      <li>We may update features/policies; continued use means you accept the changes.</li>
                      <li>Disputes governed by laws of Karnataka, India; courts in Bengaluru have jurisdiction.</li>
                    </ul>
                    <p className="text-muted-foreground text-sm">
                      For the full Terms &amp; Conditions, contact us at{" "}
                      <a className="text-[#16A249] underline" href="mailto:support@clickbook.com">support@clickbook.com</a>.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* Contact Card */}
            <div className="mt-10 rounded-2xl border bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <BadgeCheck className="h-5 w-5 text-[#16A249] shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold">Still need help?</h3>
                  <p className="text-muted-foreground">
                    We’re happy to assist with orders, tracking, replacements, or general queries.
                  </p>
                  <div className="mt-3 grid gap-1 text-sm">
                    <div>
                      Phone/WhatsApp:{" "}
                      <a className="text-[#16A249] underline" href="tel:9999117810">9999117810</a>
                    </div>
                    <div>
                      Email:{" "}
                      <a className="text-[#16A249] underline" href="mailto:support@clickbook.com">support@clickbook.com</a>{" "}
                      /{" "}
                      <a className="text-[#16A249] underline" href="mailto:support@clickbook.world">support@clickbook.world</a>
                    </div>
                    <div className="text-muted-foreground">
                      Address: 298A, Sector 4, Vaishali, Ghaziabad &nbsp;|&nbsp; HO: 22 Jangpura, New Delhi 110014
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </main>
    <Footer />
    </>
  );
}

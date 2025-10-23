import React from "react";

type Step = {
  number: number;
  heading: string;
  lines?: string[]; // optional extra lines under heading
};

type HowItWorksProps = {
  titleLines?: string[];      // e.g. ["Click.", "Upload.", "Cherish."]
  badgeText?: string;         // e.g. "In 2 minutes"
  subtitle?: string;          // small copy under title
  steps?: Step[];             // 3 steps by default
  accentClass?: string;       // tailwind color utility for accents
};

const HowItWorks: React.FC<HowItWorksProps> = ({
  titleLines = ["Click.", "Upload.", "Cherish."],
  badgeText = "In 2 minutes",
  subtitle = "Simply upload your photos and let the app work its magic — or connect with us, and we’ll do it all for you!",
  steps = [
    { number: 1, heading: "Add 20+ Images", lines: ["from your phone"] },
    { number: 2, heading: "Digital Preview", lines: ["Customise & Confirm"] },
    { number: 3, heading: "Delivered", lines: ["to Your Home"] },
  ],
  accentClass = "emerald-400", // change to match your brand
}) => {
  const accent = accentClass.replace("text-", "").replace("bg-", "");

  return (
    <section className="container mx-auto px-4 py-12 md:py-16">
      {/* Headline + Badge */}
      <div className="text-center">
        <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight flex flex-wrap items-center justify-center gap-3">
          {/* Title in three chunks like the reference */}
          <span className="text-foreground">{titleLines[0] ?? ""}</span>
          <span className="text-foreground">{titleLines[1] ?? ""}</span>
          <span className="text-foreground">{titleLines[2] ?? ""}</span>

          {/* Badge */}
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-sm md:text-base font-semibold bg-yellow-300/90 text-black shadow-sm`}
          >
            {badgeText}
          </span>
        </h2>

        {/* Subtitle */}
        <p className="mt-4 md:mt-5 text-base md:text-lg text-muted-foreground max-w-3xl mx-auto">
          {subtitle}
        </p>
      </div>

      {/* Steps Timeline */}
      <div className="relative mt-10 md:mt-14">
        {/* Horizontal line (desktop) */}
        <div
          className={`hidden md:block absolute left-0 right-0 top-6 h-[3px] bg-${accent}/50 rounded`}
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-6">
          {steps.map((s, idx) => (
            <div key={idx} className="flex flex-col items-center text-center">
              {/* Connector line (mobile) */}
              {idx > 0 && (
                <div
                  className={`md:hidden w-0.5 h-8 -mb-2 bg-${accent}/40`}
                  aria-hidden="true"
                />
              )}

              {/* Numbered bubble */}
              <div
                className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-${accent} text-white font-bold shadow-md`}
              >
                {s.number}
              </div>

              {/* Connector line (mobile) */}
              {idx < steps.length - 1 && (
                <div
                  className={`md:hidden w-0.5 h-8 mt-2 bg-${accent}/40`}
                  aria-hidden="true"
                />
              )}

              {/* Step text */}
              <div className="mt-4">
                <div className="text-lg font-semibold">{s.heading}</div>
                {s.lines?.length ? (
                  <div className="mt-1 text-sm text-muted-foreground">
                    {s.lines.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;

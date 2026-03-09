import { Button } from "@/components/ui/button";

// This component mimics the Clickbook showcase page
export default function ClickbookShowcase() {
  return (
    <section className="container mx-auto px-4 py-16">
      {/* Heading */}
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-bold mb-3">From Phone to Timelesss Album</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Powered by technology. Perfected by Craftmanship.
        </p>
      </div>

      {/* Product highlight card */}
      <div className="bg-muted/30 rounded-2xl p-8 mb-10 text-center max-w-3xl mx-auto shadow-sm">
        <h2 className="text-xl md:text-2xl font-semibold mb-3">Unbeatable 12k UHD</h2>
        <p className="text-muted-foreground mb-6">
          Now print all your phone clicks and professional photos with confidence. With our unique
          No-Fade technology, photos remain crisp and vibrant for over 200 years.
        </p>
        <div className="mb-6 flex justify-center">
          <img
            src="/static/images/clickbooksample.png"
            alt="Clickbook sample preview"
            crossOrigin="anonymous"
            className="rounded-xl shadow-md object-cover"
          />
        </div>
        <div className="text-lg font-semibold">
          STARTS AT JUST <span className="text-primary">₹2249/-</span>{" "}
          <span className="line-through opacity-60 ml-1">2499</span>
        </div>
        <div className="mt-6">
          <a href="/upload">
            <Button size="lg" className="bg-emerald-400 hover:bg-emerald-500 text-white">
              Upload Photos to Begin
            </Button>
          </a>
        </div>
      </div>

      {/* Product Highlights */}
      <div className="max-w-3xl mx-auto mb-16">
        <h3 className="text-xl font-semibold mb-4">Product Highlights</h3>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
          <li>Size : 8.25 x 8.25 inch ; 10 x 10 inch</li>
          <li>20 Pages expandable up to 75 pages</li>
          <li>
            Starting from Rs <span className="line-through mr-1">2499</span>2299/-
          </li>
          <li>
            Thick hardcover with innovative laminar binding — no loose pages ever.
          </li>
          <li>Perfect for Professional photos and Everyday Phone Clicks</li>
        </ul>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 text-center">
        <div>
          <h4 className="font-semibold mb-2">HD-Perfect Print</h4>
          <p className="text-sm text-muted-foreground">
            Perfect for professional shoots and everyday phone clicks.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Build to Last</h4>
          <p className="text-sm text-muted-foreground">
            Non-tearable, Spill-proof, Stain-proof, Moisture & mold proof, Fade-proof
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">3D Preview</h4>
          <p className="text-sm text-muted-foreground">
            Real-Time Preview, AI-Powered Creation. Under 2 Minutes
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">3-4 days</h4>
          <p className="text-sm text-muted-foreground">
            Dispatched in just 3-4 days. Free and fast delivery pan India.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Excellent support</h4>
          <p className="text-sm text-muted-foreground">
            With free design and editing experts to guide you all the way
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">The Family's Choice</h4>
          <p className="text-sm text-muted-foreground">
            Designed for families with modern, clean style that fits every home.
          </p>
        </div>
      </div>
    </section>
  );
}
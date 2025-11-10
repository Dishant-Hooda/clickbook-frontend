import { Link } from "react-router-dom";
import {
  Instagram,
  Facebook,
  Twitter,
  Mail,
  Phone,
  Youtube,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

const Footer = () => {
  return (
    <footer className="bg-muted/50 border-t">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-2">
              <img src="/logo.png" alt="ClickBook Logo" className="h-8 w-auto" />
              <span className="text-lg font-semibold">ClickBook</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Transform your digital memories into beautiful, personalized photo albums.
              High-quality printing with fast delivery across India.
            </p>

            {/* Social Links */}
            <div className="flex space-x-3">
              {[
                {
                  icon: <Instagram className="h-4 w-4" />,
                  href: "https://www.instagram.com/clickbookworld/",
                  label: "Instagram",
                },
                {
                  icon: <Facebook className="h-4 w-4" />,
                  href: "https://www.facebook.com/profile.php?id=61583612152278",
                  label: "Facebook",
                },
                {
                  icon: <Twitter className="h-4 w-4" />,
                  href: "https://x.com/clickbookworld",
                  label: "Twitter / X",
                },
                {
                  icon: <Youtube className="h-4 w-4" />,
                  href: "https://www.youtube.com/@clickbookworld",
                  label: "YouTube",
                },
              ].map((item, idx) => (
                <a
                  key={idx}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.label}
                  className="flex items-center justify-center h-9 w-9 rounded-full bg-transparent border border-gray-200 text-gray-600 
                             hover:bg-[#16A249] hover:text-white transition-all duration-300"
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Quick Links</h3>
            <div className="space-y-3">
              <Link
                to="/upload"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Create Album
              </Link>
            </div>
          </div>

          {/* Support / Legal */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Support & Legal</h3>
            <div className="space-y-3">
              <Link
                to="/faq"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                FAQs
              </Link>
              <Link
                to="/shipping"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Shipping & Delivery
              </Link>
              <Link
                to="/cancellation-refund"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Refund & Cancellation
              </Link>
              <Link
                to="/privacy"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="block text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Terms & Conditions
              </Link>
            </div>
          </div>

          {/* Contact & Newsletter */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Stay Connected</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4" />
                <span>support@clickbook.world</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>+91 99999 74263</span>
              </div>
            </div>

            {/* Newsletter */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Newsletter</p>
              <div className="flex space-x-2">
                <Input placeholder="Enter your email" className="text-sm" />
                <Button size="sm" variant="default">
                  Subscribe
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Get updates on new templates and special offers.
              </p>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Bottom section */}
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} ClickBook. All rights reserved.
          </div>

          {/* Made with Love by Stork */}
          <div className="text-xs text-muted-foreground">
            Made with <span className="text-rose-500">❤️</span> by{" "}
            <a
              href="https://stork.studio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Stork
            </a>
          </div>

          <div className="flex space-x-6 text-sm">
            <Link
              to="/privacy"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Terms & Conditions
            </Link>
            <Link
              to="/shipping"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Shipping Policy
            </Link>
            <Link
              to="/cancellation-refund"
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

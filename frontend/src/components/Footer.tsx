import { Link } from "react-router-dom";
import { Heart, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CONFIG } from "@/lib/siteConfig";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <h3 className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-2xl font-bold text-transparent">
              PetOWK
            </h3>
            <p className="text-sm text-muted-foreground">
              AI-powered companion health platform for nutrition, symptoms, and wellness planning.
            </p>
            <p className="text-sm text-muted-foreground">Maintained by {SITE_CONFIG.orgName}.</p>
            <p className="text-sm font-medium text-primary">Open-source self-hostable platform</p>
          </div>

          <div>
            <h4 className="mb-4 font-semibold">Quick Links</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/chat" className="transition-colors hover:text-primary">
                  AI Vet Chat
                </Link>
              </li>
              <li>
                <Link to="/wellness/diet-plan" className="transition-colors hover:text-primary">
                  AI Wellness Tools
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition-colors hover:text-primary">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/blog" className="transition-colors hover:text-primary">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/research-lab" className="transition-colors hover:text-primary">
                  Research Lab
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-primary">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-primary">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold">Support</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="/#faq" className="transition-colors hover:text-primary">
                  FAQ
                </a>
              </li>
              <li>
                <a href="/#pricing" className="transition-colors hover:text-primary">
                  Pricing
                </a>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-primary">
                  Support desk
                </Link>
              </li>
              <li>
                <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="transition-colors hover:text-primary">
                  Email support
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold">Contact Us</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="transition-colors hover:text-primary">
                  {SITE_CONFIG.contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Available on request</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                <span>{SITE_CONFIG.officeAddress}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-8 text-center text-sm text-muted-foreground">
          <p className="flex items-center justify-center gap-1">
            Made with <Heart className="h-4 w-4 fill-destructive text-destructive" /> for pets everywhere
          </p>
          <p className="mt-2">Open Source (MIT License) · PetOWK Contributors</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

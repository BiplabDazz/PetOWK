import { Link } from "react-router-dom";
import { Menu, ChevronDown, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/NavLink";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { isLocalDemoMode } from "@/lib/api";

const aiVetItems = [
  {
    label: "Food Suggestions",
    description: "Personalized meal advice",
    mode: "food",
  },
  {
    label: "Nutrition Analysis",
    description: "Break down ingredients",
    mode: "nutrition",
  },
  {
    label: "Symptom Checker",
    description: "Assess possible causes",
    mode: "symptoms",
  },
] as const;

const aiWellnessItems = [
  {
    label: "Diet Plan Generator",
    description: "Precision nutrition blueprints",
    to: "/wellness/diet-plan",
  },
  {
    label: "Exercise Plan Generator",
    description: "Custom movement programming",
    to: "/wellness/exercise-plan",
  },
  {
    label: "Pet Mental Health & Support",
    description: "Calm-care & enrichment scripts",
    to: "/wellness/mental-health",
  },
] as const;

const Header = () => {
  const { user, openAuthModal, signOut, authUnavailable } = useAuth();
  const renderAiVetLinks = (className?: string) =>
    aiVetItems.map((item) => (
      <DropdownMenuItem key={item.mode} asChild className={className}>
        <Link
          to="/chat"
          state={{ presetMode: item.mode }}
          className="flex flex-col px-2 py-1.5"
        >
          <span className="text-sm font-medium text-foreground">{item.label}</span>
          <span className="text-xs text-muted-foreground">{item.description}</span>
        </Link>
      </DropdownMenuItem>
    ));

  const renderAiWellnessLinks = () =>
    aiWellnessItems.map((item) => (
      <DropdownMenuItem key={item.label} asChild>
        <Link to={item.to} className="flex flex-col px-2 py-1.5">
          <span className="text-sm font-medium text-foreground">{item.label}</span>
          <span className="text-xs text-muted-foreground">{item.description}</span>
        </Link>
      </DropdownMenuItem>
    ));

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center">
          <img
            src="/petOWKlogo.png"
            alt="PetOWK logo"
            className="h-28 w-28 object-contain"
            style={{ marginTop: "-22px", marginBottom: "-22px" }}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink
            to="/"
            className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            activeClassName="text-foreground"
          >
            Home
          </NavLink>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-foreground">
                AI Vet
                <ChevronDown className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {renderAiVetLinks()}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1 text-sm font-medium text-muted-foreground transition hover:text-foreground">
                AI Wellness
                <ChevronDown className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              {renderAiWellnessLinks()}
            </DropdownMenuContent>
          </DropdownMenu>
          <NavLink
            to="/about"
            className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            activeClassName="text-foreground"
          >
            About
          </NavLink>
          <NavLink
            to="/contact"
            className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            activeClassName="text-foreground"
          >
            Contact
          </NavLink>
          <NavLink
            to="/blog"
            className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            activeClassName="text-foreground"
          >
            Blog
          </NavLink>
          <NavLink
            to="/research-lab"
            className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            activeClassName="text-foreground"
          >
            Research Lab
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isLocalDemoMode && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
              Demo Mode
            </span>
          )}
          <Button asChild variant="outline">
            <Link to="/dashboard">Dashboard</Link>
          </Button>
          {user ? (
            <Button variant="secondary" onClick={signOut}>
              <User className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => openAuthModal()} disabled={authUnavailable}>
              <User className="mr-2 h-4 w-4" />
              Sign in
            </Button>
          )}
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <div className="mt-6 flex flex-col gap-4">
              <NavLink
                to="/"
                className="text-base font-semibold text-foreground"
                activeClassName="text-primary"
              >
                Home
              </NavLink>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">AI Vet</p>
                <div className="mt-2 flex flex-col gap-2">
                  {aiVetItems.map((item) => (
                    <Link
                      key={item.mode}
                      to="/chat"
                      state={{ presetMode: item.mode }}
                      className="rounded-md border border-border/60 px-3 py-2 text-sm text-foreground hover:border-primary/60 hover:text-primary"
                    >
                      <span className="block font-medium">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.description}</span>
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">AI Wellness</p>
                <div className="mt-2 flex flex-col gap-2">
                  {aiWellnessItems.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      className="rounded-md border border-border/60 px-3 py-2 text-sm text-foreground hover:border-primary/60 hover:text-primary"
                    >
                      <span className="block font-medium">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.description}</span>
                    </Link>
                  ))}
                </div>
              </div>
              <NavLink
                to="/about"
                className="text-base font-semibold text-foreground hover:text-primary"
                activeClassName="text-primary"
              >
                About
              </NavLink>
              <NavLink
                to="/contact"
                className="text-base font-semibold text-foreground hover:text-primary"
                activeClassName="text-primary"
              >
                Contact
              </NavLink>
              <NavLink
                to="/blog"
                className="text-base font-semibold text-foreground hover:text-primary"
                activeClassName="text-primary"
              >
                Blog
              </NavLink>
              <NavLink
                to="/research-lab"
                className="text-base font-semibold text-foreground hover:text-primary"
                activeClassName="text-primary"
              >
                Research Lab
              </NavLink>
              <Button asChild className="mt-2">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              {user ? (
                <Button variant="secondary" onClick={signOut}>
                  Sign out
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => openAuthModal()}
                  disabled={authUnavailable}
                >
                  Sign in
                </Button>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
};

export default Header;

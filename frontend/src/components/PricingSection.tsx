import { useEffect, useMemo, useState } from "react";
import { Check, Star, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  billingApi,
  type BillingInterval,
  type BillingIntervalPricing,
  type BillingPlansResponse,
} from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

type RazorpayInstance = {
  open: () => void;
};

type RazorpayWindow = Window & {
  Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
};

const legacyPlans = [
  {
    name: "Pet Pal",
    price: "₹0",
    cadence: "forever",
    cta: "Try Now",
    primary: false,
    features: [
      { label: "1 Pet Profile", type: "check" as const },
      { label: "Food Suggestions Chat Mode", type: "check" as const },
      { label: "No Wellness Plan Generators", type: "x" as const },
      { label: "No Server Chat History", type: "x" as const },
    ],
  },
  {
    name: "Guardian",
    price: "₹79",
    cadence: "month",
    cta: "Get Guardian",
    primary: true,
    badge: "Most Popular",
    features: [
      { label: "Up to 3 Pet Profiles", type: "check" as const },
      { label: "PDF Exports & Wellness Planners", type: "check" as const, emphasized: true },
      { label: "Access to Triage & Nutrition Modes", type: "check" as const },
      { label: "30-Day Chat History", type: "check" as const },
    ],
  },
  {
    name: "The Pack",
    price: "₹249",
    cadence: "month",
    cta: "Go Unlimited",
    primary: false,
    features: [
      { label: "Unlimited Pet Profiles", type: "check" as const },
      { label: "All AI Chat & Wellness Modes", type: "check" as const },
      { label: "Full Chat History Storage", type: "check" as const },
      { label: "Admin-Managed Tier Access", type: "star" as const },
    ],
  },
];

const formatCurrency = (amountMinor: number, currency: string) => {
  const value = amountMinor / 100;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
};

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as RazorpayWindow).Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const featureIcon = (type: "check" | "x" | "star") => {
  const base = "h-5 w-5";
  if (type === "check") return <Check className={`${base} text-orange-500`} />;
  if (type === "star") return <Star className={`${base} text-orange-500`} />;
  return <X className={`${base} text-gray-400`} />;
};

const PricingSection = () => {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();
  const [billing, setBilling] = useState<BillingPlansResponse | null>(null);
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await billingApi.getPlans();
        setBilling(data);
        if (data.base_currency) {
          setCurrency(data.base_currency);
        }
      } catch {
        setBilling(null);
      }
    };
    load();
  }, []);

  const activePlans = useMemo(() => {
    if (!billing || billing.plans.length === 0) return null;
    return billing.plans;
  }, [billing]);

  const resolveAmountLabel = (pricing?: BillingIntervalPricing) => {
    if (!pricing || pricing.amount <= 0) return null;
    const displayAmount = pricing.display?.[currency] ?? null;
    const amountToShow = displayAmount ?? (currency === pricing.currency ? pricing.amount : null);
    if (amountToShow === null || amountToShow <= 0) return null;
    return formatCurrency(amountToShow, currency);
  };

  const resolvePlanPricing = (planName: string) => {
    if (!activePlans) {
      const fallback = legacyPlans.find((plan) => plan.name === planName);
      return {
        priceLabel: fallback?.price ?? "—",
        cadenceLabel: planName === "Pet Pal" ? "forever" : interval,
        note: null,
      };
    }
    const plan = activePlans.find((entry) => entry.name === planName);
    if (!plan) {
      return { priceLabel: "—", cadenceLabel: interval, note: null };
    }
    if (plan.free) {
      return { priceLabel: "Free", cadenceLabel: "forever", note: null };
    }

    const monthPricing = plan.intervals.month;
    const yearPricing = plan.intervals.year;
    const targetPricing = interval === "year" ? yearPricing : monthPricing;
    const targetLabel = resolveAmountLabel(targetPricing);
    if (targetLabel) {
      return { priceLabel: targetLabel, cadenceLabel: interval, note: null };
    }

    if (interval === "year") {
      const fallbackLabel = resolveAmountLabel(monthPricing);
      if (fallbackLabel) {
        return {
          priceLabel: fallbackLabel,
          cadenceLabel: "month",
          note: "Annual pricing coming soon",
        };
      }
    }

    return { priceLabel: "—", cadenceLabel: interval, note: "Pricing coming soon" };
  };

  const handleSubscribe = async (planName: string) => {
    if (planName === "Pet Pal") return;
    if (!user) {
      openAuthModal();
      return;
    }
    if (!INTEGRATIONS.billing || !billing?.payment_enabled) {
      toast({
        title: "Billing not enabled",
        description:
          "Online payments are disabled in this open-source build. Self-hosters can assign plans from the Admin Console.",
      });
      return;
    }
    try {
      setLoading(true);
      const response = await billingApi.checkout({ plan_name: planName, interval });
      if (!response.payment_enabled) {
        toast({
          title: "Billing not enabled",
          description: "Payment integration is not configured on this server.",
        });
        return;
      }
      const ok = await loadRazorpay();
      const RazorpayCtor = (window as RazorpayWindow).Razorpay;
      if (!ok || !RazorpayCtor) {
        toast({
          title: "Checkout unavailable",
          description: "Failed to load Razorpay checkout. Please try again.",
          variant: "destructive",
        });
        return;
      }
      const options = {
        key: response.key_id,
        subscription_id: response.subscription_id,
        name: "PetOWK",
        description: `${planName} (${interval}) subscription`,
        prefill: {
          name: user.full_name ?? user.email,
          email: user.email,
        },
        theme: { color: "#f97316" },
        modal: {
          ondismiss: () => {
            toast({ title: "Checkout closed", description: "You can resume anytime." });
          },
        },
      };
      const rzp = new RazorpayCtor(options);
      rzp.open();
    } catch (error) {
      toast({
        title: "Checkout failed",
        description: error instanceof Error ? error.message : "Unable to start checkout.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="pricing" className="bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-24">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">
            Example Plan Tiers (Open Source)
          </p>
          <h2 className="mt-3 text-4xl font-bold text-gray-900 sm:text-5xl">Choose your PetOWK plan</h2>
          <p className="mt-4 text-base text-gray-600">
            Sample tier configuration for self-hosted deployments. Billing checkout is disabled by default unless enabled.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white p-1 text-sm">
              <button
                type="button"
                className={`rounded-full px-4 py-1 ${interval === "month" ? "bg-orange-500 text-white" : "text-gray-600"}`}
                onClick={() => setInterval("month")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`rounded-full px-4 py-1 ${interval === "year" ? "bg-orange-500 text-white" : "text-gray-600"}`}
                onClick={() => setInterval("year")}
              >
                Yearly
              </button>
            </div>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger className="w-[140px] bg-white">
                <SelectValue placeholder="Currency" />
              </SelectTrigger>
              <SelectContent>
                {(billing?.display_currencies ?? ["INR", "USD", "EUR"]).map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {legacyPlans.map((plan) => {
            const pricing = resolvePlanPricing(plan.name);
            return (
              <div
                key={plan.name}
                className={`relative rounded-2xl bg-white p-8 transition duration-200 ${
                  plan.primary
                    ? "border-2 border-orange-500 shadow-xl md:scale-105"
                    : "border border-gray-200 shadow-sm hover:-translate-y-1 hover:shadow-xl"
                }`}
              >
                {plan.badge && (
                  <span className="absolute right-4 top-4 rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white">
                    {plan.badge}
                  </span>
                )}
                <div className="mb-6 space-y-2">
                  <h3 className="text-xl font-semibold text-gray-900">{plan.name}</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-gray-900">{pricing.priceLabel}</span>
                    <span className="text-sm font-medium text-gray-500">/ {pricing.cadenceLabel}</span>
                  </div>
                  {pricing.note && <p className="text-xs text-gray-500">{pricing.note}</p>}
                </div>
                <div className="space-y-3">
                  {plan.features.map((feature) => (
                    <div key={feature.label} className="flex items-start gap-3 text-sm text-gray-700">
                      {featureIcon(feature.type)}
                      <span className={feature.emphasized ? "font-semibold text-gray-900" : ""}>
                        {feature.label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-8">
                  {plan.name === "Pet Pal" ? (
                    <Link to="/chat" state={{ requireAuth: true }}>
                      <Button
                        className={`w-full rounded-full py-5 text-base font-semibold transition ${
                          plan.primary
                            ? "bg-orange-500 text-white hover:bg-orange-600"
                            : "border border-gray-300 bg-white text-gray-700 hover:border-orange-500 hover:text-orange-600"
                        }`}
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      className={`w-full rounded-full py-5 text-base font-semibold transition ${
                        plan.primary
                          ? "bg-orange-500 text-white hover:bg-orange-600"
                          : "border border-gray-300 bg-white text-gray-700 hover:border-orange-500 hover:text-orange-600"
                      }`}
                      onClick={() => handleSubscribe(plan.name)}
                      disabled={loading}
                    >
                      {loading
                        ? "Preparing checkout..."
                        : INTEGRATIONS.billing
                        ? plan.cta
                        : "Billing Disabled (Demo)"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-10 text-center text-sm text-gray-500">
          {INTEGRATIONS.billing
            ? "Secure payment via Razorpay. Cancel anytime."
            : "Payment gateway integration is optional and disabled in this open-source distribution."}
        </p>
      </div>
    </section>
  );
};

export default PricingSection;

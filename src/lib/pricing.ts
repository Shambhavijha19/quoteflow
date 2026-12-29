import type { AddOn, BillingType, CurrencyCode, PricingTier, Proposal, ProposalStatus } from "./types";

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  INR: "en-IN",
  SGD: "en-SG",
  AUD: "en-AU",
};

export function formatMoney(amount: number, currency: CurrencyCode = "USD"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[currency] ?? "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toLocaleString("en-US")}`;
  }
}

export function formatBillingType(billingType: BillingType): string {
  switch (billingType) {
    case "monthly":
      return "/mo";
    case "milestone":
      return " / milestone";
    default:
      return " one-time";
  }
}

export function getDefaultTier(tiers: PricingTier[]): PricingTier | null {
  if (!tiers.length) return null;
  return tiers.find((t) => t.recommended) ?? tiers[0];
}

export function calculateProposalTotal(
  tier: PricingTier | null | undefined,
  addOns: AddOn[],
  selectedAddOnIds: string[]
): { tierPrice: number; addOnsTotal: number; grandTotal: number; selectedAddOns: AddOn[] } {
  const tierPrice = tier ? Math.max(0, Number(tier.price) || 0) : 0;
  const selectedSet = new Set(selectedAddOnIds);
  const selectedAddOns = addOns.filter((a) => selectedSet.has(a.id));
  const addOnsTotal = selectedAddOns.reduce((sum, item) => sum + Math.max(0, Number(item.price) || 0), 0);
  return {
    tierPrice,
    addOnsTotal,
    grandTotal: Math.round((tierPrice + addOnsTotal) * 100) / 100,
    selectedAddOns,
  };
}

export function getProposalHeadlineValue(proposal: Proposal): number {
  if (proposal.acceptance) {
    return proposal.acceptance.computedTotal;
  }
  const tier = getDefaultTier(proposal.tiers);
  return tier ? tier.price : 0;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "proposal";
}

export function statusMeta(status: ProposalStatus): {
  label: string;
  bg: string;
  text: string;
  dot: string;
  border: string;
} {
  switch (status) {
    case "accepted":
      return {
        label: "Accepted",
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        dot: "bg-emerald-500",
        border: "border-emerald-200",
      };
    case "viewed":
      return {
        label: "Viewed",
        bg: "bg-blue-50",
        text: "text-blue-700",
        dot: "bg-blue-500",
        border: "border-blue-200",
      };
    case "published":
      return {
        label: "Published",
        bg: "bg-indigo-50",
        text: "text-indigo-700",
        dot: "bg-indigo-500",
        border: "border-indigo-200",
      };
    case "changes_requested":
      return {
        label: "Changes Requested",
        bg: "bg-amber-50",
        text: "text-amber-800",
        dot: "bg-amber-500",
        border: "border-amber-200",
      };
    default:
      return {
        label: "Draft",
        bg: "bg-slate-100",
        text: "text-slate-700",
        dot: "bg-slate-400",
        border: "border-slate-200",
      };
  }
}

export function formatRelativeDate(iso: string | null): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

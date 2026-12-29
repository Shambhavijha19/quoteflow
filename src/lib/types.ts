export type CurrencyCode = "USD" | "EUR" | "GBP" | "INR" | "SGD" | "AUD";

export type BillingType = "one_time" | "monthly" | "milestone";

export type ProposalStatus =
  | "draft"
  | "published"
  | "viewed"
  | "accepted"
  | "changes_requested";

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  price: number;
  billingType: BillingType;
  recommended: boolean;
  deliverables: string[];
}

export interface AddOn {
  id: string;
  name: string;
  description: string;
  price: number;
  billingType: BillingType;
}

export interface TimelinePhase {
  id: string;
  phase: string;
  duration: string;
  outcome: string;
}

export interface ProposalAcceptance {
  acceptedAt: string;
  acceptedByName: string;
  acceptedByEmail: string;
  signatureText: string;
  selectedTierId: string;
  selectedTierName: string;
  selectedAddOnIds: string[];
  selectedAddOnNames: string[];
  computedTotal: number;
  note?: string;
}

export interface ProposalChangeRequest {
  requestedAt: string;
  requestedByName: string;
  requestedByEmail: string;
  message: string;
}

export interface ActivityEvent {
  id: string;
  type:
    | "created_via_mcp"
    | "created_manually"
    | "edited"
    | "published"
    | "unpublished"
    | "viewed"
    | "accepted"
    | "changes_requested"
    | "status_reset";
  actor: string;
  summary: string;
  timestamp: string;
}

export interface Proposal {
  id: string;
  workspaceId: string;
  slug: string;
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  senderName: string;
  senderCompany: string;
  executiveSummary: string;
  currency: CurrencyCode;
  validUntil: string | null;
  paymentTerms: string;
  notes: string;
  status: ProposalStatus;
  source: "mcp" | "manual" | "seed";
  tiers: PricingTier[];
  addOns: AddOn[];
  timeline: TimelinePhase[];
  viewCount: number;
  lastViewedAt: string | null;
  acceptance: ProposalAcceptance | null;
  changeRequest: ProposalChangeRequest | null;
  activity: ActivityEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceUser {
  id: string;
  email: string;
  name: string;
  companyName: string;
  passwordHash: string;
  mcpToken: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  companyName: string;
  mcpToken: string;
  createdAt: string;
}

export interface DashboardStats {
  totalProposals: number;
  draftCount: number;
  activeCount: number;
  acceptedCount: number;
  changesRequestedCount: number;
  totalViews: number;
  pipelineValue: number;
  acceptedValue: number;
  acceptanceRate: number;
  primaryCurrency: CurrencyCode;
}

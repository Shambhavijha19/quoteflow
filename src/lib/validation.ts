import { z } from "zod";

export const currencySchema = z.enum(["USD", "EUR", "GBP", "INR", "SGD", "AUD"]);
export const billingTypeSchema = z.enum(["one_time", "monthly", "milestone"]);
export const proposalStatusSchema = z.enum([
  "draft",
  "published",
  "viewed",
  "accepted",
  "changes_requested",
]);

export const tierInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  name: z.string().min(1).max(100),
  tagline: z.string().max(240).default(""),
  price: z.number().min(0).max(100_000_000),
  billingType: billingTypeSchema.default("one_time"),
  recommended: z.boolean().default(false),
  deliverables: z.array(z.string().min(1).max(240)).min(1).max(20),
});

export const addOnInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(280).default(""),
  price: z.number().min(0).max(100_000_000),
  billingType: billingTypeSchema.default("one_time"),
});

export const timelinePhaseInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  phase: z.string().min(1).max(120),
  duration: z.string().min(1).max(60),
  outcome: z.string().min(1).max(320),
});

export const createProposalSchema = z.object({
  title: z.string().min(2).max(160),
  clientName: z.string().min(1).max(120).default("Client Team"),
  clientCompany: z.string().min(1).max(140).default("Client Organization"),
  clientEmail: z.string().email().or(z.literal("")).default(""),
  senderName: z.string().max(120).optional(),
  senderCompany: z.string().max(140).optional(),
  executiveSummary: z.string().min(1).max(3000),
  currency: currencySchema.default("USD"),
  validUntil: z.string().max(40).nullable().optional(),
  paymentTerms: z.string().max(500).default("50% upon acceptance, 50% on final delivery. Net 14 days."),
  notes: z.string().max(2000).default(""),
  tiers: z.array(tierInputSchema).min(1).max(5),
  addOns: z.array(addOnInputSchema).max(12).default([]),
  timeline: z.array(timelinePhaseInputSchema).max(12).default([]),
  publishImmediately: z.boolean().default(false),
});

export const updateProposalSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  clientName: z.string().min(1).max(120).optional(),
  clientCompany: z.string().min(1).max(140).optional(),
  clientEmail: z.string().email().or(z.literal("")).optional(),
  senderName: z.string().max(120).optional(),
  senderCompany: z.string().max(140).optional(),
  executiveSummary: z.string().min(1).max(3000).optional(),
  currency: currencySchema.optional(),
  validUntil: z.string().max(40).nullable().optional(),
  paymentTerms: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  status: proposalStatusSchema.optional(),
  tiers: z.array(tierInputSchema).min(1).max(5).optional(),
  addOns: z.array(addOnInputSchema).max(12).optional(),
  timeline: z.array(timelinePhaseInputSchema).max(12).optional(),
  resetClientDecision: z.boolean().optional(),
});

export const acceptProposalSchema = z.object({
  acceptedByName: z.string().min(2, "Please enter your full name").max(120),
  acceptedByEmail: z.string().email("Please enter a valid work email"),
  signatureText: z.string().min(2, "Please type your signature").max(120),
  selectedTierId: z.string().min(1),
  selectedAddOnIds: z.array(z.string()).default([]),
  note: z.string().max(1000).optional(),
});

export const requestChangesSchema = z.object({
  requestedByName: z.string().min(2, "Please enter your name").max(120),
  requestedByEmail: z.string().email("Please enter a valid work email"),
  message: z.string().min(5, "Please describe the changes you need").max(1500),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  companyName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

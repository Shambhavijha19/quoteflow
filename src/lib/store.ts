import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { hashPassword, verifyPassword } from "./auth";
import { calculateProposalTotal, getProposalHeadlineValue, slugify } from "./pricing";
import { buildSeedProposals } from "./seed";
import type {
  ActivityEvent,
  AddOn,
  CurrencyCode,
  DashboardStats,
  PricingTier,
  Proposal,
  ProposalStatus,
  PublicUser,
  TimelinePhase,
  WorkspaceUser,
} from "./types";

const DEMO_EMAIL = (process.env.DEMO_USER_EMAIL || "demo@quoteflow.app").toLowerCase();
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || "QuoteFlowDemo!2026";
const DEMO_NAME = "Demo Founder";
const DEMO_COMPANY = "Studio North";
export const DEMO_MCP_TOKEN = process.env.DEMO_MCP_TOKEN || "volopay-demo-quoteflow-2026";
const DEMO_USER_ID = "ws-demo-quoteflow";

const LOCAL_STORE_DIR = path.join(process.cwd(), ".quoteflow-data");
const LOCAL_STORE_FILE = path.join(LOCAL_STORE_DIR, "store.json");

interface LocalStoreData {
  users: WorkspaceUser[];
  proposals: Proposal[];
}

function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url && url.length > 0 ? url : null;
}

function isPostgresMode(): boolean {
  return Boolean(getDatabaseUrl());
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

function toPublicUser(user: WorkspaceUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    companyName: user.companyName,
    mcpToken: user.mcpToken,
    createdAt: user.createdAt,
  };
}

function normalizeTiers(tiers: Array<Omit<PricingTier, "id"> & { id?: string }>): PricingTier[] {
  const normalized = tiers.map((t, idx) => ({
    id: t.id?.trim() || `tier-${idx + 1}-${crypto.randomBytes(3).toString("hex")}`,
    name: t.name.trim(),
    tagline: (t.tagline ?? "").trim(),
    price: Math.max(0, Number(t.price) || 0),
    billingType: t.billingType ?? "one_time",
    recommended: Boolean(t.recommended),
    deliverables: t.deliverables.map((d) => d.trim()).filter(Boolean),
  }));
  if (normalized.length > 0 && !normalized.some((t) => t.recommended)) {
    normalized[Math.min(1, normalized.length - 1)].recommended = true;
  }
  return normalized;
}

function normalizeAddOns(addOns: Array<Omit<AddOn, "id"> & { id?: string }>): AddOn[] {
  return addOns.map((a, idx) => ({
    id: a.id?.trim() || `addon-${idx + 1}-${crypto.randomBytes(3).toString("hex")}`,
    name: a.name.trim(),
    description: (a.description ?? "").trim(),
    price: Math.max(0, Number(a.price) || 0),
    billingType: a.billingType ?? "one_time",
  }));
}

function normalizeTimeline(timeline: Array<Omit<TimelinePhase, "id"> & { id?: string }>): TimelinePhase[] {
  return timeline.map((p, idx) => ({
    id: p.id?.trim() || `tl-${idx + 1}-${crypto.randomBytes(3).toString("hex")}`,
    phase: p.phase.trim(),
    duration: p.duration.trim(),
    outcome: p.outcome.trim(),
  }));
}

function makeEvent(
  type: ActivityEvent["type"],
  actor: string,
  summary: string
): ActivityEvent {
  return {
    id: makeId("act"),
    type,
    actor,
    summary,
    timestamp: new Date().toISOString(),
  };
}

// ---------- Postgres Pool (singleton) ----------
declare global {
  // eslint-disable-next-line no-var
  var __qfPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __qfInitPromise: Promise<void> | undefined;
}

function getPool(): Pool {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "DATABASE_URL is missing. In production on Vercel, connect a Postgres database (e.g., Neon or Supabase) and set DATABASE_URL."
    );
  }
  if (!global.__qfPgPool) {
    global.__qfPgPool = new Pool({
      connectionString: url,
      max: 5,
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : { rejectUnauthorized: false },
    });
  }
  return global.__qfPgPool;
}

// ---------- Local JSON Store ----------
function readLocalStore(): LocalStoreData {
  if (!fs.existsSync(LOCAL_STORE_FILE)) {
    return { users: [], proposals: [] };
  }
  try {
    const raw = fs.readFileSync(LOCAL_STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
    };
  } catch {
    return { users: [], proposals: [] };
  }
}

function writeLocalStore(data: LocalStoreData): void {
  fs.mkdirSync(LOCAL_STORE_DIR, { recursive: true });
  const tmpFile = `${LOCAL_STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpFile, LOCAL_STORE_FILE);
}

// ---------- Row mappers ----------
function rowToUser(row: Record<string, unknown>): WorkspaceUser {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    companyName: String(row.company_name),
    passwordHash: String(row.password_hash),
    mcpToken: String(row.mcp_token),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function rowToProposal(row: Record<string, unknown>): Proposal {
  return {
    id: String(row.id),
    workspaceId: String(row.workspace_id),
    slug: String(row.slug),
    title: String(row.title),
    clientName: String(row.client_name),
    clientCompany: String(row.client_company),
    clientEmail: String(row.client_email),
    senderName: String(row.sender_name),
    senderCompany: String(row.sender_company),
    executiveSummary: String(row.executive_summary),
    currency: String(row.currency) as CurrencyCode,
    validUntil: row.valid_until ? String(row.valid_until) : null,
    paymentTerms: String(row.payment_terms),
    notes: String(row.notes),
    status: String(row.status) as ProposalStatus,
    source: String(row.source) as Proposal["source"],
    tiers: (row.tiers as PricingTier[]) ?? [],
    addOns: (row.add_ons as AddOn[]) ?? [],
    timeline: (row.timeline as TimelinePhase[]) ?? [],
    viewCount: Number(row.view_count) || 0,
    lastViewedAt: row.last_viewed_at
      ? row.last_viewed_at instanceof Date
        ? row.last_viewed_at.toISOString()
        : String(row.last_viewed_at)
      : null,
    acceptance: (row.acceptance as Proposal["acceptance"]) ?? null,
    changeRequest: (row.change_request as Proposal["changeRequest"]) ?? null,
    activity: (row.activity as ActivityEvent[]) ?? [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

// ---------- Initialization & Seeding ----------
async function initializeInternal(): Promise<void> {
  if (isPostgresMode()) {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS qf_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        company_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        mcp_token TEXT UNIQUE NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS qf_proposals (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES qf_users(id) ON DELETE CASCADE,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        client_name TEXT NOT NULL,
        client_company TEXT NOT NULL,
        client_email TEXT NOT NULL DEFAULT '',
        sender_name TEXT NOT NULL,
        sender_company TEXT NOT NULL,
        executive_summary TEXT NOT NULL,
        currency TEXT NOT NULL DEFAULT 'USD',
        valid_until TEXT,
        payment_terms TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft',
        source TEXT NOT NULL DEFAULT 'manual',
        tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
        add_ons JSONB NOT NULL DEFAULT '[]'::jsonb,
        timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
        view_count INTEGER NOT NULL DEFAULT 0,
        last_viewed_at TIMESTAMPTZ,
        acceptance JSONB,
        change_request JSONB,
        activity JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_qf_proposals_ws ON qf_proposals(workspace_id);`);

    const demoCheck = await pool.query(`SELECT id FROM qf_users WHERE email = $1 OR id = $2 LIMIT 1`, [
      DEMO_EMAIL,
      DEMO_USER_ID,
    ]);
    let demoUserId = DEMO_USER_ID;
    if (demoCheck.rows.length === 0) {
      await pool.query(
        `INSERT INTO qf_users (id, email, name, company_name, password_hash, mcp_token, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (email) DO NOTHING`,
        [DEMO_USER_ID, DEMO_EMAIL, DEMO_NAME, DEMO_COMPANY, hashPassword(DEMO_PASSWORD), DEMO_MCP_TOKEN]
      );
    } else {
      demoUserId = String(demoCheck.rows[0].id);
    }

    const propCount = await pool.query(`SELECT COUNT(*)::int AS cnt FROM qf_proposals WHERE workspace_id = $1`, [
      demoUserId,
    ]);
    if ((propCount.rows[0]?.cnt ?? 0) === 0) {
      const seeds = buildSeedProposals(demoUserId, DEMO_NAME, DEMO_COMPANY);
      for (const p of seeds) {
        await insertProposalPg(pool, p);
      }
    }
    return;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is required on Vercel. Attach a free Neon/Supabase Postgres database in Vercel Storage and redeploy."
    );
  }

  const data = readLocalStore();
  let changed = false;
  let demoUser = data.users.find((u) => u.email === DEMO_EMAIL || u.id === DEMO_USER_ID);
  if (!demoUser) {
    demoUser = {
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      name: DEMO_NAME,
      companyName: DEMO_COMPANY,
      passwordHash: hashPassword(DEMO_PASSWORD),
      mcpToken: DEMO_MCP_TOKEN,
      createdAt: new Date().toISOString(),
    };
    data.users.push(demoUser);
    changed = true;
  }
  const hasDemoProposals = data.proposals.some((p) => p.workspaceId === demoUser!.id);
  if (!hasDemoProposals) {
    data.proposals.push(...buildSeedProposals(demoUser.id, demoUser.name, demoUser.companyName));
    changed = true;
  }
  if (changed) {
    writeLocalStore(data);
  }
}

export async function ensureStoreReady(): Promise<void> {
  if (!global.__qfInitPromise) {
    global.__qfInitPromise = initializeInternal().catch((err) => {
      global.__qfInitPromise = undefined;
      throw err;
    });
  }
  return global.__qfInitPromise;
}

async function insertProposalPg(pool: Pool, p: Proposal): Promise<void> {
  await pool.query(
    `INSERT INTO qf_proposals (
      id, workspace_id, slug, title, client_name, client_company, client_email,
      sender_name, sender_company, executive_summary, currency, valid_until,
      payment_terms, notes, status, source, tiers, add_ons, timeline,
      view_count, last_viewed_at, acceptance, change_request, activity,
      created_at, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18::jsonb,$19::jsonb,
      $20,$21,$22::jsonb,$23::jsonb,$24::jsonb,$25,$26
    ) ON CONFLICT (slug) DO NOTHING`,
    [
      p.id,
      p.workspaceId,
      p.slug,
      p.title,
      p.clientName,
      p.clientCompany,
      p.clientEmail,
      p.senderName,
      p.senderCompany,
      p.executiveSummary,
      p.currency,
      p.validUntil,
      p.paymentTerms,
      p.notes,
      p.status,
      p.source,
      JSON.stringify(p.tiers),
      JSON.stringify(p.addOns),
      JSON.stringify(p.timeline),
      p.viewCount,
      p.lastViewedAt,
      p.acceptance ? JSON.stringify(p.acceptance) : null,
      p.changeRequest ? JSON.stringify(p.changeRequest) : null,
      JSON.stringify(p.activity),
      p.createdAt,
      p.updatedAt,
    ]
  );
}

// ---------- User / Workspace operations ----------
export async function getUserById(id: string): Promise<PublicUser | null> {
  await ensureStoreReady();
  if (isPostgresMode()) {
    const res = await getPool().query(`SELECT * FROM qf_users WHERE id = $1 LIMIT 1`, [id]);
    return res.rows[0] ? toPublicUser(rowToUser(res.rows[0])) : null;
  }
  const user = readLocalStore().users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
}

export async function getUserByMcpToken(token: string): Promise<PublicUser | null> {
  await ensureStoreReady();
  const clean = token.trim();
  if (!clean) return null;
  if (isPostgresMode()) {
    const res = await getPool().query(`SELECT * FROM qf_users WHERE mcp_token = $1 LIMIT 1`, [clean]);
    return res.rows[0] ? toPublicUser(rowToUser(res.rows[0])) : null;
  }
  const user = readLocalStore().users.find((u) => u.mcpToken === clean);
  return user ? toPublicUser(user) : null;
}

export async function getDemoUser(): Promise<PublicUser | null> {
  await ensureStoreReady();
  if (isPostgresMode()) {
    const res = await getPool().query(`SELECT * FROM qf_users WHERE mcp_token = $1 OR email = $2 LIMIT 1`, [
      DEMO_MCP_TOKEN,
      DEMO_EMAIL,
    ]);
    return res.rows[0] ? toPublicUser(rowToUser(res.rows[0])) : null;
  }
  const user = readLocalStore().users.find((u) => u.mcpToken === DEMO_MCP_TOKEN || u.email === DEMO_EMAIL);
  return user ? toPublicUser(user) : null;
}

export async function authenticateUser(email: string, password: string): Promise<PublicUser | null> {
  await ensureStoreReady();
  const normalized = email.trim().toLowerCase();
  if (isPostgresMode()) {
    const res = await getPool().query(`SELECT * FROM qf_users WHERE LOWER(email) = $1 LIMIT 1`, [normalized]);
    if (!res.rows[0]) return null;
    const user = rowToUser(res.rows[0]);
    return verifyPassword(password, user.passwordHash) ? toPublicUser(user) : null;
  }
  const user = readLocalStore().users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? toPublicUser(user) : null;
}

export async function registerUser(input: {
  name: string;
  companyName: string;
  email: string;
  password: string;
}): Promise<PublicUser> {
  await ensureStoreReady();
  const email = input.email.trim().toLowerCase();
  const id = makeId("ws");
  const mcpToken = `qf-${crypto.randomBytes(12).toString("hex")}`;
  const createdAt = new Date().toISOString();
  const newUser: WorkspaceUser = {
    id,
    email,
    name: input.name.trim(),
    companyName: input.companyName.trim(),
    passwordHash: hashPassword(input.password),
    mcpToken,
    createdAt,
  };

  if (isPostgresMode()) {
    const pool = getPool();
    const existing = await pool.query(`SELECT id FROM qf_users WHERE LOWER(email) = $1 LIMIT 1`, [email]);
    if (existing.rows.length > 0) {
      throw new Error("An account with this email already exists.");
    }
    await pool.query(
      `INSERT INTO qf_users (id, email, name, company_name, password_hash, mcp_token, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [newUser.id, newUser.email, newUser.name, newUser.companyName, newUser.passwordHash, newUser.mcpToken, createdAt]
    );
    return toPublicUser(newUser);
  }

  const data = readLocalStore();
  if (data.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error("An account with this email already exists.");
  }
  data.users.push(newUser);
  writeLocalStore(data);
  return toPublicUser(newUser);
}

export async function rotateMcpToken(userId: string): Promise<string> {
  await ensureStoreReady();
  const newToken = `qf-${crypto.randomBytes(12).toString("hex")}`;
  if (isPostgresMode()) {
    await getPool().query(`UPDATE qf_users SET mcp_token = $1 WHERE id = $2`, [newToken, userId]);
    return newToken;
  }
  const data = readLocalStore();
  const user = data.users.find((u) => u.id === userId);
  if (!user) throw new Error("User not found");
  user.mcpToken = newToken;
  writeLocalStore(data);
  return newToken;
}

// ---------- Proposal operations ----------
async function ensureUniqueSlug(desired: string): Promise<string> {
  const base = slugify(desired);
  if (isPostgresMode()) {
    const pool = getPool();
    const exists = await pool.query(`SELECT id FROM qf_proposals WHERE slug = $1 LIMIT 1`, [base]);
    if (exists.rows.length === 0) return base;
    for (let i = 0; i < 6; i++) {
      const candidate = `${base}-${crypto.randomBytes(2).toString("hex")}`;
      const check = await pool.query(`SELECT id FROM qf_proposals WHERE slug = $1 LIMIT 1`, [candidate]);
      if (check.rows.length === 0) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
  }
  const existing = new Set(readLocalStore().proposals.map((p) => p.slug));
  if (!existing.has(base)) return base;
  for (let i = 0; i < 6; i++) {
    const candidate = `${base}-${crypto.randomBytes(2).toString("hex")}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function listProposals(workspaceId: string, status?: ProposalStatus): Promise<Proposal[]> {
  await ensureStoreReady();
  if (isPostgresMode()) {
    const pool = getPool();
    const res = status
      ? await pool.query(
          `SELECT * FROM qf_proposals WHERE workspace_id = $1 AND status = $2 ORDER BY updated_at DESC`,
          [workspaceId, status]
        )
      : await pool.query(`SELECT * FROM qf_proposals WHERE workspace_id = $1 ORDER BY updated_at DESC`, [
          workspaceId,
        ]);
    return res.rows.map(rowToProposal);
  }
  return readLocalStore()
    .proposals.filter((p) => p.workspaceId === workspaceId && (!status || p.status === status))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function getProposalByIdOrSlug(
  idOrSlug: string,
  workspaceId?: string
): Promise<Proposal | null> {
  await ensureStoreReady();
  const key = idOrSlug.trim();
  if (!key) return null;

  if (isPostgresMode()) {
    const pool = getPool();
    const res = workspaceId
      ? await pool.query(
          `SELECT * FROM qf_proposals WHERE workspace_id = $1 AND (id = $2 OR slug = $2) LIMIT 1`,
          [workspaceId, key]
        )
      : await pool.query(`SELECT * FROM qf_proposals WHERE id = $1 OR slug = $1 LIMIT 1`, [key]);
    return res.rows[0] ? rowToProposal(res.rows[0]) : null;
  }

  const found = readLocalStore().proposals.find(
    (p) => (p.id === key || p.slug === key) && (!workspaceId || p.workspaceId === workspaceId)
  );
  return found ?? null;
}

export interface CreateProposalParams {
  workspace: PublicUser;
  source: "mcp" | "manual";
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  senderName?: string;
  senderCompany?: string;
  executiveSummary: string;
  currency: CurrencyCode;
  validUntil?: string | null;
  paymentTerms: string;
  notes: string;
  tiers: Array<Omit<PricingTier, "id"> & { id?: string }>;
  addOns: Array<Omit<AddOn, "id"> & { id?: string }>;
  timeline: Array<Omit<TimelinePhase, "id"> & { id?: string }>;
  publishImmediately?: boolean;
}

export async function createProposal(params: CreateProposalParams): Promise<Proposal> {
  await ensureStoreReady();
  const now = new Date().toISOString();
  const slug = await ensureUniqueSlug(`${params.clientCompany}-${params.title}`);
  const status: ProposalStatus = params.publishImmediately ? "published" : "draft";
  const activity: ActivityEvent[] = [
    makeEvent(
      params.source === "mcp" ? "created_via_mcp" : "created_manually",
      params.source === "mcp" ? "Claude (MCP)" : params.workspace.name,
      params.source === "mcp"
        ? `Created proposal via Claude MCP with ${params.tiers.length} tier(s) and ${params.addOns.length} add-on(s).`
        : `Created proposal manually in QuoteFlow.`
    ),
  ];
  if (params.publishImmediately) {
    activity.push(
      makeEvent("published", params.source === "mcp" ? "Claude (MCP)" : params.workspace.name, `Published live room at /p/${slug}.`)
    );
  }

  const proposal: Proposal = {
    id: makeId("prop"),
    workspaceId: params.workspace.id,
    slug,
    title: params.title.trim(),
    clientName: params.clientName.trim(),
    clientCompany: params.clientCompany.trim(),
    clientEmail: params.clientEmail.trim(),
    senderName: (params.senderName || params.workspace.name).trim(),
    senderCompany: (params.senderCompany || params.workspace.companyName).trim(),
    executiveSummary: params.executiveSummary.trim(),
    currency: params.currency,
    validUntil: params.validUntil ?? null,
    paymentTerms: params.paymentTerms.trim(),
    notes: params.notes.trim(),
    status,
    source: params.source,
    tiers: normalizeTiers(params.tiers),
    addOns: normalizeAddOns(params.addOns),
    timeline: normalizeTimeline(params.timeline),
    viewCount: 0,
    lastViewedAt: null,
    acceptance: null,
    changeRequest: null,
    activity,
    createdAt: now,
    updatedAt: now,
  };

  if (isPostgresMode()) {
    await insertProposalPg(getPool(), proposal);
    return proposal;
  }

  const data = readLocalStore();
  data.proposals.push(proposal);
  writeLocalStore(data);
  return proposal;
}

export interface UpdateProposalParams {
  idOrSlug: string;
  workspaceId: string;
  actor: string;
  patch: {
    title?: string;
    clientName?: string;
    clientCompany?: string;
    clientEmail?: string;
    senderName?: string;
    senderCompany?: string;
    executiveSummary?: string;
    currency?: CurrencyCode;
    validUntil?: string | null;
    paymentTerms?: string;
    notes?: string;
    status?: ProposalStatus;
    tiers?: Array<Omit<PricingTier, "id"> & { id?: string }>;
    addOns?: Array<Omit<AddOn, "id"> & { id?: string }>;
    timeline?: Array<Omit<TimelinePhase, "id"> & { id?: string }>;
    resetClientDecision?: boolean;
  };
}

async function persistUpdatedProposal(p: Proposal): Promise<void> {
  if (isPostgresMode()) {
    await getPool().query(
      `UPDATE qf_proposals SET
        title=$1, client_name=$2, client_company=$3, client_email=$4,
        sender_name=$5, sender_company=$6, executive_summary=$7, currency=$8,
        valid_until=$9, payment_terms=$10, notes=$11, status=$12,
        tiers=$13::jsonb, add_ons=$14::jsonb, timeline=$15::jsonb,
        view_count=$16, last_viewed_at=$17, acceptance=$18::jsonb,
        change_request=$19::jsonb, activity=$20::jsonb, updated_at=$21
       WHERE id=$22`,
      [
        p.title,
        p.clientName,
        p.clientCompany,
        p.clientEmail,
        p.senderName,
        p.senderCompany,
        p.executiveSummary,
        p.currency,
        p.validUntil,
        p.paymentTerms,
        p.notes,
        p.status,
        JSON.stringify(p.tiers),
        JSON.stringify(p.addOns),
        JSON.stringify(p.timeline),
        p.viewCount,
        p.lastViewedAt,
        p.acceptance ? JSON.stringify(p.acceptance) : null,
        p.changeRequest ? JSON.stringify(p.changeRequest) : null,
        JSON.stringify(p.activity.slice(-40)),
        p.updatedAt,
        p.id,
      ]
    );
    return;
  }

  const data = readLocalStore();
  const idx = data.proposals.findIndex((item) => item.id === p.id);
  if (idx === -1) throw new Error("Proposal not found");
  data.proposals[idx] = { ...p, activity: p.activity.slice(-40) };
  writeLocalStore(data);
}

export async function updateProposal(params: UpdateProposalParams): Promise<Proposal | null> {
  const current = await getProposalByIdOrSlug(params.idOrSlug, params.workspaceId);
  if (!current) return null;

  const { patch } = params;
  const prevStatus = current.status;
  const updated: Proposal = {
    ...current,
    title: patch.title !== undefined ? patch.title.trim() : current.title,
    clientName: patch.clientName !== undefined ? patch.clientName.trim() : current.clientName,
    clientCompany: patch.clientCompany !== undefined ? patch.clientCompany.trim() : current.clientCompany,
    clientEmail: patch.clientEmail !== undefined ? patch.clientEmail.trim() : current.clientEmail,
    senderName: patch.senderName !== undefined ? patch.senderName.trim() : current.senderName,
    senderCompany: patch.senderCompany !== undefined ? patch.senderCompany.trim() : current.senderCompany,
    executiveSummary:
      patch.executiveSummary !== undefined ? patch.executiveSummary.trim() : current.executiveSummary,
    currency: patch.currency ?? current.currency,
    validUntil: patch.validUntil !== undefined ? patch.validUntil : current.validUntil,
    paymentTerms: patch.paymentTerms !== undefined ? patch.paymentTerms.trim() : current.paymentTerms,
    notes: patch.notes !== undefined ? patch.notes.trim() : current.notes,
    tiers: patch.tiers !== undefined ? normalizeTiers(patch.tiers) : current.tiers,
    addOns: patch.addOns !== undefined ? normalizeAddOns(patch.addOns) : current.addOns,
    timeline: patch.timeline !== undefined ? normalizeTimeline(patch.timeline) : current.timeline,
    status: patch.status ?? current.status,
    acceptance: patch.resetClientDecision ? null : current.acceptance,
    changeRequest: patch.resetClientDecision ? null : current.changeRequest,
    activity: [...current.activity],
    updatedAt: new Date().toISOString(),
  };

  if (patch.resetClientDecision) {
    if (!patch.status) {
      updated.status = "published";
    }
    updated.activity.push(makeEvent("status_reset", params.actor, "Reset client decision for a fresh review."));
  } else if (patch.status && patch.status !== prevStatus) {
    if (patch.status === "published") {
      updated.activity.push(makeEvent("published", params.actor, `Published live room at /p/${updated.slug}.`));
    } else if (patch.status === "draft") {
      updated.activity.push(makeEvent("unpublished", params.actor, "Moved proposal back to Draft."));
    } else {
      updated.activity.push(makeEvent("edited", params.actor, `Changed status from ${prevStatus} to ${patch.status}.`));
    }
  } else {
    updated.activity.push(makeEvent("edited", params.actor, "Updated proposal content or pricing."));
  }

  await persistUpdatedProposal(updated);
  return updated;
}

export async function deleteProposal(idOrSlug: string, workspaceId: string): Promise<boolean> {
  const existing = await getProposalByIdOrSlug(idOrSlug, workspaceId);
  if (!existing) return false;
  if (isPostgresMode()) {
    await getPool().query(`DELETE FROM qf_proposals WHERE id = $1 AND workspace_id = $2`, [
      existing.id,
      workspaceId,
    ]);
    return true;
  }
  const data = readLocalStore();
  data.proposals = data.proposals.filter((p) => !(p.id === existing.id && p.workspaceId === workspaceId));
  writeLocalStore(data);
  return true;
}

export async function recordProposalView(slug: string): Promise<Proposal | null> {
  const current = await getProposalByIdOrSlug(slug);
  if (!current || current.status === "draft") return current;
  const now = new Date().toISOString();
  const updated: Proposal = {
    ...current,
    viewCount: current.viewCount + 1,
    lastViewedAt: now,
    status: current.status === "published" ? "viewed" : current.status,
    activity: [
      ...current.activity,
      makeEvent("viewed", "Client Viewer", `Proposal opened (${current.viewCount + 1} total views).`),
    ],
    updatedAt: current.status === "published" ? now : current.updatedAt,
  };
  await persistUpdatedProposal(updated);
  return updated;
}

export async function acceptProposal(
  slug: string,
  payload: {
    acceptedByName: string;
    acceptedByEmail: string;
    signatureText: string;
    selectedTierId: string;
    selectedAddOnIds: string[];
    note?: string;
  }
): Promise<Proposal> {
  const current = await getProposalByIdOrSlug(slug);
  if (!current || current.status === "draft") {
    throw new Error("This proposal is not available for acceptance.");
  }
  const selectedTier = current.tiers.find((t) => t.id === payload.selectedTierId);
  if (!selectedTier) {
    throw new Error("Selected pricing tier was not found.");
  }
  const { grandTotal, selectedAddOns } = calculateProposalTotal(
    selectedTier,
    current.addOns,
    payload.selectedAddOnIds
  );
  const now = new Date().toISOString();
  const updated: Proposal = {
    ...current,
    status: "accepted",
    changeRequest: null,
    acceptance: {
      acceptedAt: now,
      acceptedByName: payload.acceptedByName.trim(),
      acceptedByEmail: payload.acceptedByEmail.trim(),
      signatureText: payload.signatureText.trim(),
      selectedTierId: selectedTier.id,
      selectedTierName: selectedTier.name,
      selectedAddOnIds: selectedAddOns.map((a) => a.id),
      selectedAddOnNames: selectedAddOns.map((a) => a.name),
      computedTotal: grandTotal,
      note: payload.note?.trim() || undefined,
    },
    activity: [
      ...current.activity,
      makeEvent(
        "accepted",
        payload.acceptedByName.trim(),
        `Accepted ${selectedTier.name}${
          selectedAddOns.length ? ` + ${selectedAddOns.length} add-on(s)` : ""
        } (${current.currency} ${grandTotal.toLocaleString("en-US")}).`
      ),
    ],
    updatedAt: now,
  };
  await persistUpdatedProposal(updated);
  return updated;
}

export async function requestProposalChanges(
  slug: string,
  payload: {
    requestedByName: string;
    requestedByEmail: string;
    message: string;
  }
): Promise<Proposal> {
  const current = await getProposalByIdOrSlug(slug);
  if (!current || current.status === "draft") {
    throw new Error("This proposal is not open for feedback.");
  }
  const now = new Date().toISOString();
  const updated: Proposal = {
    ...current,
    status: "changes_requested",
    changeRequest: {
      requestedAt: now,
      requestedByName: payload.requestedByName.trim(),
      requestedByEmail: payload.requestedByEmail.trim(),
      message: payload.message.trim(),
    },
    activity: [
      ...current.activity,
      makeEvent("changes_requested", payload.requestedByName.trim(), `Requested changes: "${payload.message.trim().slice(0, 120)}"`),
    ],
    updatedAt: now,
  };
  await persistUpdatedProposal(updated);
  return updated;
}

export function computeDashboardStats(proposals: Proposal[]): DashboardStats {
  let draftCount = 0;
  let activeCount = 0;
  let acceptedCount = 0;
  let changesRequestedCount = 0;
  let totalViews = 0;
  let pipelineValue = 0;
  let acceptedValue = 0;
  const currencyCounts = new Map<CurrencyCode, number>();

  for (const p of proposals) {
    currencyCounts.set(p.currency, (currencyCounts.get(p.currency) ?? 0) + 1);
    totalViews += p.viewCount;
    const val = getProposalHeadlineValue(p);
    if (p.status === "draft") {
      draftCount++;
    } else if (p.status === "accepted") {
      acceptedCount++;
      acceptedValue += val;
      pipelineValue += val;
    } else if (p.status === "changes_requested") {
      changesRequestedCount++;
      pipelineValue += val;
    } else {
      activeCount++;
      pipelineValue += val;
    }
  }

  let primaryCurrency: CurrencyCode = "USD";
  let maxCount = 0;
  for (const [curr, cnt] of currencyCounts.entries()) {
    if (cnt > maxCount) {
      maxCount = cnt;
      primaryCurrency = curr;
    }
  }

  const decidedOrSent = activeCount + acceptedCount + changesRequestedCount;
  const acceptanceRate = decidedOrSent > 0 ? Math.round((acceptedCount / decidedOrSent) * 100) : 0;

  return {
    totalProposals: proposals.length,
    draftCount,
    activeCount,
    acceptedCount,
    changesRequestedCount,
    totalViews,
    pipelineValue,
    acceptedValue,
    acceptanceRate,
    primaryCurrency,
  };
}

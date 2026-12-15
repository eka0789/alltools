import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  icon: text("icon").notNull().default("Box"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  homeOrder: integer("home_order"), // position on homepage grid, null = not on homepage
  sortOrder: integer("sort_order").notNull().default(0),
});

export const subcategories = sqliteTable(
  "subcategories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    slug: text("slug").notNull(), // unique within its category
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("subcategories_category_slug_idx").on(t.categoryId, t.slug)],
);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const tools = sqliteTable(
  "tools",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    url: text("url").notNull(),
    description: text("description").notNull(),
    logo: text("logo"), // domain used to resolve a favicon
    installCommand: text("install_command"), // official one-liner, shown with a copy button
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    subcategoryId: integer("subcategory_id").references(() => subcategories.id),
    // JSON-encoded string arrays (v1 keeps these denormalized; see README)
    tags: text("tags").notNull().default("[]"),
    pricing: text("pricing").notNull().default("free"), // free | freemium | paid
    openSource: integer("open_source", { mode: "boolean" })
      .notNull()
      .default(false),
    selfHosted: integer("self_hosted", { mode: "boolean" })
      .notNull()
      .default(false),
    githubUrl: text("github_url"),
    documentationUrl: text("documentation_url"),
    platforms: text("platforms").notNull().default("[]"), // web | desktop | cli | mobile | extension
    languages: text("languages").notNull().default("[]"),
    frameworks: text("frameworks").notNull().default("[]"),
    useCases: text("use_cases").notNull().default("[]"),
    // Verified real-world developer use cases (JSON RealUseCase[]) & canonical task slugs (JSON string[])
    realUseCases: text("real_use_cases").notNull().default("[]"),
    tasks: text("tasks").notNull().default("[]"),
    // Editorial decision aid: honest strengths and trade-offs (top tools).
    pros: text("pros").notNull().default("[]"),
    cons: text("cons").notNull().default("[]"),
    alternatives: text("alternatives").notNull().default("[]"), // tool slugs
    relatedTools: text("related_tools").notNull().default("[]"), // tool slugs
    status: text("status").notNull().default("active"), // active | needs_review | deprecated
    verified: integer("verified", { mode: "boolean" }).notNull().default(false),
    lastVerifiedAt: integer("last_verified_at"), // unix ms
    popularity: integer("popularity"), // intentionally null until objective data exists
    // Objective GitHub signals, filled by scripts/fetch-github-stats.mjs
    // (never invented — stays null until real data lands).
    githubStars: integer("github_stars"),
    githubPushedAt: integer("github_pushed_at"), // unix ms of last push
    githubLicense: text("github_license"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    featuredOrder: integer("featured_order"), // editorial ordering on the homepage
    // Soft delete: the admin "Delete" action moves a tool to the trash
    // instead of destroying it. Public catalog builders skip these rows;
    // /admin/tools/trash can restore or purge them.
    deletedAt: integer("deleted_at"),
    // Link-health workflow: an ignored URL is hidden from the flagged list
    // and skipped by automated checks; recheckAfter defers the next check
    // until a chosen timestamp (admin "Recheck later").
    linkIgnoredAt: integer("link_ignored_at"),
    recheckAfter: integer("recheck_after"),
    // Scheduled publishing: future timestamp hides the tool from the public
    // catalog until then; admins still see it with a "scheduled" badge.
    publishAt: integer("publish_at"),
    // Optional SEO overrides. Empty = generated defaults.
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    seoNoindex: integer("seo_noindex", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    index("tools_category_idx").on(t.categoryId),
    index("tools_status_idx").on(t.status),
    uniqueIndex("tools_url_unique").on(t.url),
  ],
);

export const submissions = sqliteTable("submissions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  description: text("description").notNull(),
  categorySlug: text("category_slug").notNull(),
  githubUrl: text("github_url"),
  documentationUrl: text("documentation_url"),
  pricing: text("pricing").notNull().default("free"),
  tags: text("tags").notNull().default("[]"),
  status: text("status").notNull().default("pending"), // pending | reviewing | approved | rejected
  rejectionReason: text("rejection_reason"), // internal note when rejected
  submitterEmail: text("submitter_email"), // optional — used to notify the submitter
  assignedTo: text("assigned_to"), // admin name handling the review
  internalNotes: text("internal_notes"),
  createdAt: integer("created_at").notNull(),
  reviewedAt: integer("reviewed_at"),
});

export const linkChecks = sqliteTable(
  "link_checks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    toolId: integer("tool_id")
      .notNull()
      .references(() => tools.id),
    url: text("url").notNull(),
    httpStatus: integer("http_status"),
    ok: integer("ok", { mode: "boolean" }).notNull(),
    responseTimeMs: integer("response_time_ms"),
    error: text("error"),
    checkedAt: integer("checked_at").notNull(),
  },
  (t) => [index("link_checks_tool_idx").on(t.toolId)],
);

// Community reports from the "Report broken link / suggest edit" affordance
// on tool pages. Reviewed in the admin dashboard.
export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  toolSlug: text("tool_slug").notNull(),
  type: text("type").notNull(), // broken_link | edit_suggestion
  message: text("message").notNull().default(""),
  status: text("status").notNull().default("open"), // open | resolved | dismissed
  assignedTo: text("assigned_to"),
  internalNotes: text("internal_notes"),
  createdAt: integer("created_at").notNull(),
  resolvedAt: integer("resolved_at"),
});

// Aggregate outbound-click counters per tool slug, written by the tracking
// endpoint when visitors open a tool's website. Seeds never touch this —
// it is pure runtime signal. `weeklyClicks` is a lazy 7-day bucket: the
// click endpoint resets it whenever weekStart is older than 7 days, so
// "popular this week" needs no cron.
export const toolClicks = sqliteTable("tool_clicks", {
  slug: text("slug").primaryKey(),
  clicks: integer("clicks").notNull().default(0),
  weeklyClicks: integer("weekly_clicks").notNull().default(0),
  weekStart: integer("week_start"), // unix ms when the current 7-day bucket began
  updatedAt: integer("updated_at").notNull(),
});

// Anonymous search-query log. Powers trending searches and — more
// importantly — shows which queries return zero results, which is the
// cheapest curation signal a directory can have. No IPs, no sessions,
// only the normalized query text, its result count and a timestamp.
export const searchQueries = sqliteTable(
  "search_queries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    query: text("query").notNull(), // trimmed, lowercased, max 100 chars
    resultCount: integer("result_count").notNull().default(0),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("search_queries_created_idx").on(t.createdAt),
    index("search_queries_query_idx").on(t.query),
  ],
);

// ── Accounts (passwordless, email magic-link) ───────────────────────────
// Favorites/compare sync across devices. No passwords are stored anywhere:
// a magic link proves email ownership, sessions are opaque random tokens
// whose sha256 digests live in the DB (mirroring the admin cookie pattern).

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  createdAt: integer("created_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(), // sha256 of the cookie token
    createdAt: integer("created_at").notNull(),
    expiresAt: integer("expires_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

// Single-use magic-link tokens (sha256 hashed, 15-minute TTL).
export const authTokens = sqliteTable("auth_tokens", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  usedAt: integer("used_at"),
});

// Everything a signed-in user syncs, one row per user (JSON columns keep
// the shape flexible — the client owns ordering and caps).
export const userLists = sqliteTable("user_lists", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  favorites: text("favorites").notNull().default("[]"), // JSON string[]
  compare: text("compare").notNull().default("[]"), // JSON string[]
  updatedAt: integer("updated_at").notNull(),
});

// ── Newsletter (double opt-in, Resend delivery) ─────────────────────────
export const subscribers = sqliteTable("subscribers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  tokenHash: text("token_hash").notNull().unique(), // confirm + unsubscribe link token
  confirmedAt: integer("confirmed_at"),
  unsubscribedAt: integer("unsubscribed_at"),
  createdAt: integer("created_at").notNull(),
});

// ── AktifKoding Pro: monetization ────────────────────────────────────────
// Products are static in src/lib/products.ts (code-defined catalog — no
// admin CRUD needed); orders/entitlements record what a user bought and
// what they may use. DOKU payments land here via the webhook.

// One row per checkout attempt. status: pending | paid | expired | failed.
// Amount stored in whole rupiah (IDR has no minor units in practice).
export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    invoiceNo: text("invoice_no").notNull().unique(), // AK-YYYYMMDD-xxxx
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(), // key in src/lib/products.ts
    amount: integer("amount").notNull(), // IDR (net paid after discount)
    couponCode: text("coupon_code"),
    discountAmount: integer("discount_amount").notNull().default(0),
    status: text("status").notNull().default("pending"),
    provider: text("provider").notNull().default("doku"),
    paymentUrl: text("payment_url"), // DOKU payment page redirect
    paidAt: integer("paid_at"),
    // Raw DOKU notification payload for reconciliation/audit.
    providerPayload: text("provider_payload"),
    // Partial refunds: net revenue = amount - refundedAmount.
    refundedAmount: integer("refunded_amount").notNull().default(0),
    refundReason: text("refund_reason"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.status)],
);

// What a user may access. product_id is either the product key or the
// wildcard "pro_all" (lifetime). Team purchases create one row per seat.
export const entitlements = sqliteTable(
  "entitlements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(), // product key or "pro_all"
    orderId: integer("order_id").references(() => orders.id),
    teamId: integer("team_id").references(() => teams.id),
    createdAt: integer("created_at").notNull(),
    revokedAt: integer("revoked_at"),
  },
  (t) => [index("entitlements_user_idx").on(t.userId, t.productId)],
);

// Teams: a Team purchase creates one team; the buyer is the owner.
export const teams = sqliteTable("teams", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  ownerUserId: integer("owner_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  seats: integer("seats").notNull().default(5),
  createdAt: integer("created_at").notNull(),
});

// Membership join table. role: owner | member. The owner seat counts toward
// seats.
export const teamMembers = sqliteTable(
  "team_members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [uniqueIndex("team_members_unique").on(t.teamId, t.userId)],
);

// AI code-review usage for quota enforcement. One row per review request;
// anonymous users get a cookie anon id (no user row).
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    anonId: text("anon_id"), // cookie id when not signed in
    kind: text("kind").notNull().default("review"), // review | docs_ai
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("ai_usage_user_idx").on(t.userId, t.createdAt),
    index("ai_usage_anon_idx").on(t.anonId, t.createdAt),
  ],
);

// Pending team invites: owner adds an email; when that email first signs in
// the invite is auto-accepted (redeemMagicToken → acceptTeamInvites) and a
// teamMembers row is created.
export const teamInvites = sqliteTable(
  "team_invites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    createdAt: integer("created_at").notNull(),
    acceptedAt: integer("accepted_at"),
  },
  (t) => [index("team_invites_email_idx").on(t.email), index("team_invites_team_idx").on(t.teamId)],
);

// Promo / voucher coupons managed from /admin and validated at checkout.
export const coupons = sqliteTable("coupons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(), // uppercase trimmed, e.g. LAUNCH20
  discountType: text("discount_type").notNull().default("percent"), // percent | fixed
  discountValue: integer("discount_value").notNull(), // 1-95 for percent, IDR for fixed
  minAmountIdr: integer("min_amount_idr").notNull().default(0),
  maxUses: integer("max_uses"), // null = unlimited
  usedCount: integer("used_count").notNull().default(0),
  expiresAt: integer("expires_at"), // unix ms, null = never expires
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

// Shareable public stacks created by users from /stacks/custom or /favorites.
export const sharedStacks = sqliteTable("shared_stacks", {
  id: text("id").primaryKey(), // short url-safe slug
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  slugs: text("slugs").notNull().default("[]"), // JSON string[] of tool slugs
  authorLabel: text("author_label"), // optional display name (never raw email)
  views: integer("views").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

// Persistent fixed-window rate-limit buckets (survives restarts & shared across
// serverless instances when backed by Turso).
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(1),
  resetAt: integer("reset_at").notNull(),
});

// ── Admin operations ────────────────────────────────────────────────────
// Audit trail: one row per mutating admin action. Shows who did what when —
// the admin login itself stays passwordless (token based), so this table is
// the only record of operator activity.
export const adminAudit = sqliteTable(
  "admin_audit",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actor: text("actor").notNull(), // "<role>:<name>" from the matched admin token
    action: text("action").notNull(), // e.g. tools.bulk, order.mark_paid
    target: text("target").notNull().default(""), // e.g. order:AK-20260101-AB12
    detail: text("detail").notNull().default(""), // short human-readable summary
    beforeJson: text("before_json"), // snapshot before a mutation (rollback support)
    afterJson: text("after_json"), // snapshot after a mutation
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("admin_audit_created_idx").on(t.createdAt)],
);

// Key/value site settings toggled from /admin/settings (feature flags,
// checkout switch, announcement). Values are plain strings.
export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// Cron/background job history. Written by the cron routes (and manual ops
// actions) so the Ops center can show the last run and surface silent
// failures instead of waiting for someone to notice.
export const jobRuns = sqliteTable(
  "job_runs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    job: text("job").notNull(), // check-links | reconcile-orders | weekly-digest | github-stats
    status: text("status").notNull().default("running"), // running | success | failed | skipped
    summary: text("summary").notNull().default(""),
    error: text("error"),
    startedAt: integer("started_at").notNull(),
    finishedAt: integer("finished_at"),
  },
  (t) => [index("job_runs_job_idx").on(t.job, t.startedAt)],
);

// Permanent redirects recorded when a tool slug changes (SEO safety) plus
// manually managed entries from /admin/redirects. Served by the tool page
// fallback: unknown slug -> 308 to the recorded target.
export const redirects = sqliteTable("redirects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fromPath: text("from_path").notNull().unique(),
  toPath: text("to_path").notNull(),
  statusCode: integer("status_code").notNull().default(301),
  hits: integer("hits").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

// Admin notification center. Written by notifyAdmin() on business events
// (new submission/report/order, cron failures). Optional webhook mirrors the
// same message to Telegram/Slack.
export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type").notNull(),
    severity: text("severity").notNull().default("info"), // info | warning | success
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    link: text("link"),
    createdAt: integer("created_at").notNull(),
    readAt: integer("read_at"),
  },
  (t) => [index("notifications_created_idx").on(t.createdAt)],
);

// Order status timeline (created/paid/refunded/cancelled). Complements the
// two timestamps on the order row and powers the admin order detail view.
export const orderEvents = sqliteTable(
  "order_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    detail: text("detail").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

// Admin-editable product overrides (price, scheduled promo, active flag).
// Merged over the code-defined catalog in src/lib/products.ts so prices can
// change without a deploy while the base definitions remain the fallback.
export const productOverrides = sqliteTable("product_overrides", {
  productId: text("product_id").primaryKey(),
  name: text("name"),
  priceIdr: integer("price_idr"),
  promoPriceIdr: integer("promo_price_idr"),
  promoStartsAt: integer("promo_starts_at"),
  promoEndsAt: integer("promo_ends_at"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  updatedAt: integer("updated_at").notNull(),
});

// Daily aggregate impressions per tool. Written by the client-side
// /api/track-view beacon (real page views, not prefetches). CTR = clicks /
// impressions; shelf-ware = many impressions, zero clicks.
export const toolImpressions = sqliteTable(
  "tool_impressions",
  {
    slug: text("slug").notNull(),
    day: text("day").notNull(), // YYYY-MM-DD (UTC)
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.slug, t.day] })],
);

// Daily site-wide traffic totals across public pages on aktifkoding.biz.id.
export const siteDailyStats = sqliteTable("site_daily_stats", {
  day: text("day").primaryKey(), // YYYY-MM-DD (UTC)
  pageviews: integer("pageviews").notNull().default(0),
  uniqueVisitors: integer("unique_visitors").notNull().default(0),
});

// Privacy-preserving daily visitor deduplication (day-scoped SHA-256 hash).
export const siteDailyVisitors = sqliteTable(
  "site_daily_visitors",
  {
    day: text("day").notNull(), // YYYY-MM-DD (UTC)
    visitorHash: text("visitor_hash").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.visitorHash] })],
);

// Daily pageview counts per normalized public path (e.g. "/", "/tools").
export const sitePageViews = sqliteTable(
  "site_page_views",
  {
    path: text("path").notNull(),
    day: text("day").notNull(), // YYYY-MM-DD (UTC)
    views: integer("views").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.path, t.day] })],
);

export type SiteDailyStat = typeof siteDailyStats.$inferSelect;
export type SitePageView = typeof sitePageViews.$inferSelect;

// Marketing campaigns sent from the admin. Body is plain text rendered inside
// the shared email shell; optional CTA gets click tracking. Opens/clicks land
// in email_events.
export const emailCampaigns = sqliteTable("email_campaigns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subject: text("subject").notNull(),
  body: text("body").notNull().default(""),
  segment: text("segment").notNull().default("subscribers"), // subscribers | users | pro
  ctaLabel: text("cta_label"),
  ctaUrl: text("cta_url"),
  status: text("status").notNull().default("draft"), // draft | scheduled | sending | sent | failed
  scheduledAt: integer("scheduled_at"),
  sentAt: integer("sent_at"),
  recipients: integer("recipients").notNull().default(0),
  sentCount: integer("sent_count").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const emailEvents = sqliteTable(
  "email_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    campaignId: integer("campaign_id")
      .notNull()
      .references(() => emailCampaigns.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    type: text("type").notNull(), // open | click
    url: text("url"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [uniqueIndex("email_events_unique").on(t.campaignId, t.email, t.type)],
);

// Server-side admin sessions. The cookie carries `s.<raw token>`; only the
// sha256 lives here, enabling session listing and forced logout. Legacy
// token-digest cookies keep working (see lib/admin.ts).
export const adminSessions = sqliteTable("admin_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tokenHash: text("token_hash").notNull().unique(),
  actor: text("actor").notNull(),
  role: text("role").notNull(),
  ip: text("ip"),
  userAgent: text("user_agent"),
  createdAt: integer("created_at").notNull(),
  lastSeenAt: integer("last_seen_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  revokedAt: integer("revoked_at"),
});

// Four-eyes approvals for sensitive money/price actions. Enabled per kind via
// ADMIN_REQUIRE_APPROVAL (e.g. "refund,price"); a different admin must approve.
export const approvals = sqliteTable(
  "approvals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    kind: text("kind").notNull(), // refund | price
    target: text("target").notNull(),
    payload: text("payload").notNull().default("{}"),
    summary: text("summary").notNull().default(""),
    status: text("status").notNull().default("pending"), // pending | approved | rejected
    requestedBy: text("requested_by").notNull(),
    decidedBy: text("decided_by"),
    decidedAt: integer("decided_at"),
    note: text("note"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("approvals_status_idx").on(t.status, t.createdAt)],
);

// DB-backed editorial collections merged over src/data/collections.ts.
export const collections = sqliteTable("collections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  emoji: text("emoji").notNull().default("📦"),
  tools: text("tools").notNull().default("[]"), // JSON string[] of tool slugs
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// DB-backed glossary terms merged over src/data/glossary.ts.
export const glossaryTerms = sqliteTable("glossary_terms", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  term: text("term").notNull(),
  category: text("category").notNull(),
  short: text("short").notNull(),
  definition: text("definition").notNull(),
  example: text("example"),
  relatedTools: text("related_tools").notNull().default("[]"),
  relatedTerms: text("related_terms").notNull().default("[]"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

// ── Project Order, Fix Request & Real-Time Client Collaboration ───────────

export const userProfiles = sqliteTable("user_profiles", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  companyName: text("company_name").notNull().default(""),
  preferredContact: text("preferred_contact").notNull().default("chat"), // chat | whatsapp | email
  username: text("username"),
  headline: text("headline").notNull().default(""),
  bio: text("bio").notNull().default(""),
  githubUrl: text("github_url").notNull().default(""),
  websiteUrl: text("website_url").notNull().default(""),
  publicProfileEnabled: integer("public_profile_enabled", { mode: "boolean" }).notNull().default(false),
  featuredStackSlugs: text("featured_stack_slugs").notNull().default("[]"),
  updatedAt: integer("updated_at").notNull(),
});

export const projectOrderSequences = sqliteTable("project_order_sequences", {
  year: integer("year").primaryKey(),
  lastSeq: integer("last_seq").notNull().default(0),
});

export const projectOrders = sqliteTable(
  "project_orders",
  {
    id: text("id").primaryKey(), // UUID
    orderNumber: text("order_number").notNull().unique(), // AK-YYYY-XXXX
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    serviceCategory: text("service_category").notNull(), // new_project | fix_project | add_feature | consultation | other
    serviceSubcategory: text("service_subcategory").notNull().default(""),
    projectName: text("project_name").notNull(),
    shortDescription: text("short_description").notNull(),
    status: text("status").notNull().default("pending"),
    paymentStatus: text("payment_status").notNull().default("unpaid"),
    initialBudgetIdr: integer("initial_budget_idr"), // immutable initial client budget (integer IDR)
    isBudgetFlexible: integer("is_budget_flexible", { mode: "boolean" }).notNull().default(false),
    approvedBudgetIdr: integer("approved_budget_idr"), // set only when quotation is approved
    revisionsUsed: integer("revisions_used").notNull().default(0),
    deadlinePreset: text("deadline_preset").notNull().default("flexible"),
    deadlineDate: integer("deadline_date"), // unix ms
    confirmedDeadlineDate: integer("confirmed_deadline_date"), // unix ms
    priority: text("priority").notNull().default("normal"), // normal | urgent | critical
    contactName: text("contact_name").notNull(),
    contactEmail: text("contact_email").notNull(),
    contactWhatsapp: text("contact_whatsapp").notNull().default(""),
    companyName: text("company_name").notNull().default(""),
    preferredContact: text("preferred_contact").notNull().default("chat"),
    internalNotes: text("internal_notes").notNull().default(""),
    lastActivityAt: integer("last_activity_at").notNull(),
    deletedAt: integer("deleted_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    index("project_orders_user_idx").on(t.userId),
    index("project_orders_status_idx").on(t.status),
    index("project_orders_category_idx").on(t.serviceCategory),
    index("project_orders_priority_idx").on(t.priority),
    index("project_orders_created_idx").on(t.createdAt),
    index("project_orders_activity_idx").on(t.lastActivityAt),
  ],
);

export const projectOrderRequirements = sqliteTable("project_order_requirements", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .unique()
    .references(() => projectOrders.id, { onDelete: "cascade" }),
  detailedRequirements: text("detailed_requirements").notNull().default(""),
  currentProblems: text("current_problems").notNull().default(""),
  targetUsers: text("target_users").notNull().default(""),
  currentTechStack: text("current_tech_stack").notNull().default(""),
  desiredTechStack: text("desired_tech_stack").notNull().default(""),
  platforms: text("platforms").notNull().default("[]"), // JSON string[]
  keyFeatures: text("key_features").notNull().default(""),
  expectedOutput: text("expected_output").notNull().default(""),
  problemUrl: text("problem_url").notNull().default(""),
  errorMessage: text("error_message").notNull().default(""),
  reproductionSteps: text("reproduction_steps").notNull().default(""),
  isProduction: integer("is_production", { mode: "boolean" }),
  operationalImpact: text("operational_impact").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const projectStagedUploads = sqliteTable(
  "project_staged_uploads",
  {
    id: text("id").primaryKey(),
    uploadToken: text("upload_token").notNull().unique(),
    category: text("category").notNull().default("reference"),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageDriver: text("storage_driver").notNull().default("fs"), // fs | db
    storageKey: text("storage_key").notNull(),
    claimedOrderId: text("claimed_order_id"),
    expiresAt: integer("expires_at").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_staged_uploads_expires_idx").on(t.expiresAt)],
);

export const projectAttachmentBlobs = sqliteTable("project_attachment_blobs", {
  storageKey: text("storage_key").primaryKey(),
  dataBase64: text("data_base64").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const projectOrderAttachments = sqliteTable(
  "project_order_attachments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    uploadedByRole: text("uploaded_by_role").notNull().default("customer"),
    uploadedById: text("uploaded_by_id").notNull().default(""),
    category: text("category").notNull().default("reference"),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageDriver: text("storage_driver").notNull().default("fs"),
    storageKey: text("storage_key").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_order_attachments_order_idx").on(t.orderId)],
);

export const projectOrderLinks = sqliteTable(
  "project_order_links",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    linkType: text("link_type").notNull().default("other"), // github | figma | drive | reference | api_docs | other
    label: text("label").notNull().default(""),
    url: text("url").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_order_links_order_idx").on(t.orderId)],
);

export const projectConversations = sqliteTable("project_conversations", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .unique()
    .references(() => projectOrders.id, { onDelete: "cascade" }),
  lastMessageAt: integer("last_message_at"),
  lastMessagePreview: text("last_message_preview").notNull().default(""),
  clientLastReadAt: integer("client_last_read_at"),
  staffLastReadAt: integer("staff_last_read_at"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const projectMessages = sqliteTable(
  "project_messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => projectConversations.id, { onDelete: "cascade" }),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    senderRole: text("sender_role").notNull(), // customer | developer | admin | system
    senderId: text("sender_id").notNull().default(""),
    senderName: text("sender_name").notNull(),
    body: text("body").notNull().default(""),
    replyToMessageId: text("reply_to_message_id"),
    readAt: integer("read_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("project_messages_conv_created_idx").on(t.conversationId, t.createdAt),
    index("project_messages_order_created_idx").on(t.orderId, t.createdAt),
  ],
);

export const projectMessageAttachments = sqliteTable(
  "project_message_attachments",
  {
    id: text("id").primaryKey(),
    messageId: text("message_id")
      .notNull()
      .references(() => projectMessages.id, { onDelete: "cascade" }),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageDriver: text("storage_driver").notNull().default("fs"),
    storageKey: text("storage_key").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_msg_att_msg_idx").on(t.messageId)],
);

export const projectQuotations = sqliteTable(
  "project_quotations",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    status: text("status").notNull().default("sent"), // draft | sent | approved | revision_requested | rejected | superseded
    totalAmountIdr: integer("total_amount_idr").notNull(),
    estimatedDuration: text("estimated_duration").notNull().default(""),
    scopeOfWork: text("scope_of_work").notNull().default(""),
    deliverables: text("deliverables").notNull().default(""),
    revisionCount: integer("revision_count").notNull().default(2),
    paymentTerms: text("payment_terms").notNull().default(""),
    additionalNotes: text("additional_notes").notNull().default(""),
    createdBy: text("created_by").notNull(),
    clientResponseNote: text("client_response_note").notNull().default(""),
    respondedAt: integer("responded_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("project_quotations_order_idx").on(t.orderId, t.version)],
);

export const projectQuotationItems = sqliteTable(
  "project_quotation_items",
  {
    id: text("id").primaryKey(),
    quotationId: text("quotation_id")
      .notNull()
      .references(() => projectQuotations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    amountIdr: integer("amount_idr").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("project_quotation_items_q_idx").on(t.quotationId)],
);

export const projectStatusHistories = sqliteTable(
  "project_status_histories",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    previousStatus: text("previous_status"),
    newStatus: text("new_status").notNull(),
    actorRole: text("actor_role").notNull(),
    actorName: text("actor_name").notNull(),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_status_histories_order_idx").on(t.orderId, t.createdAt)],
);

export const projectActivityLogs = sqliteTable(
  "project_activity_logs",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull().default(""),
    actorRole: text("actor_role").notNull(),
    actorName: text("actor_name").notNull(),
    visibility: text("visibility").notNull().default("all"), // all | internal
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_activity_logs_order_idx").on(t.orderId, t.createdAt)],
);

export const developerAssignments = sqliteTable(
  "developer_assignments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    developerName: text("developer_name").notNull(),
    developerRole: text("developer_role").notNull().default("developer"),
    assignedBy: text("assigned_by").notNull(),
    notes: text("notes").notNull().default(""),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    assignedAt: integer("assigned_at").notNull(),
    unassignedAt: integer("unassigned_at"),
  },
  (t) => [
    index("developer_assignments_order_idx").on(t.orderId, t.active),
    index("developer_assignments_dev_idx").on(t.developerName, t.active),
  ],
);

export const userNotifications = sqliteTable(
  "user_notifications",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => projectOrders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    link: text("link"),
    idempotencyKey: text("idempotency_key").unique(),
    readAt: integer("read_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("user_notifications_user_created_idx").on(t.userId, t.createdAt),
    index("user_notifications_user_read_idx").on(t.userId, t.readAt),
  ],
);

export const notificationPreferences = sqliteTable("notification_preferences", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  inAppEnabled: integer("in_app_enabled", { mode: "boolean" }).notNull().default(true),
  emailEnabled: integer("email_enabled", { mode: "boolean" }).notNull().default(true),
  whatsappEnabled: integer("whatsapp_enabled", { mode: "boolean" }).notNull().default(false),
  webPushEnabled: integer("web_push_enabled", { mode: "boolean" }).notNull().default(false),
  updatedAt: integer("updated_at").notNull(),
});

// ── Project Order Payments, Milestones & Client Testimonials ────────────

export const projectOrderPayments = sqliteTable(
  "project_order_payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    quotationId: text("quotation_id").references(() => projectQuotations.id, { onDelete: "set null" }),
    invoiceNo: text("invoice_no").notNull().unique(), // AKP-YYYYMMDD-XXXXXX
    stage: text("stage").notNull().default("dp"), // dp | final | full
    amountIdr: integer("amount_idr").notNull(),
    status: text("status").notNull().default("pending"), // pending | paid | expired | failed
    provider: text("provider").notNull().default("doku"), // doku | manual
    paymentUrl: text("payment_url"),
    paidAt: integer("paid_at"),
    providerPayload: text("provider_payload"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("project_order_payments_order_idx").on(t.orderId, t.createdAt)],
);

export const projectMilestones = sqliteTable(
  "project_milestones",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("pending"), // pending | in_progress | delivered | approved | revision_requested
    stagingUrl: text("staging_url").notNull().default(""),
    deliverableNotes: text("deliverable_notes").notNull().default(""),
    progressPercent: integer("progress_percent").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    dueDate: integer("due_date"),
    completedAt: integer("completed_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [index("project_milestones_order_idx").on(t.orderId, t.sortOrder)],
);

export const projectTestimonials = sqliteTable(
  "project_testimonials",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .unique()
      .references(() => projectOrders.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    quote: text("quote").notNull(),
    authorName: text("author_name").notNull(),
    authorRole: text("author_role").notNull().default(""),
    companyName: text("company_name").notNull().default(""),
    projectTitle: text("project_title").notNull().default(""),
    serviceCategory: text("service_category").notNull().default("new_project"),
    approved: integer("approved", { mode: "boolean" }).notNull().default(false),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("project_testimonials_approved_idx").on(t.approved, t.createdAt)],
);

// ── Growth, Community, Push, AI History & CLI API Keys ──────────────────

export const affiliates = sqliteTable("affiliates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  commissionRatePct: integer("commission_rate_pct").notNull().default(20),
  payoutInfo: text("payout_info").notNull().default(""),
  totalClicks: integer("total_clicks").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

export const referralAttributions = sqliteTable("referral_attributions", {
  invoiceNo: text("invoice_no").primaryKey(),
  affiliateCode: text("affiliate_code").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const referralConversions = sqliteTable(
  "referral_conversions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    affiliateId: integer("affiliate_id")
      .notNull()
      .references(() => affiliates.id, { onDelete: "cascade" }),
    orderInvoiceNo: text("order_invoice_no").notNull().unique(),
    referredUserId: integer("referred_user_id").notNull(),
    orderAmountIdr: integer("order_amount_idr").notNull(),
    commissionIdr: integer("commission_idr").notNull(),
    status: text("status").notNull().default("pending"), // pending | approved | paid
    createdAt: integer("created_at").notNull(),
    paidAt: integer("paid_at"),
  },
  (t) => [index("referral_conversions_aff_idx").on(t.affiliateId, t.createdAt)],
);

export const sponsoredListings = sqliteTable(
  "sponsored_listings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    toolSlug: text("tool_slug").notNull(),
    sponsorName: text("sponsor_name").notNull(),
    sponsorEmail: text("sponsor_email").notNull(),
    plan: text("plan").notNull().default("featured"), // verified | featured | category
    categorySlug: text("category_slug").notNull().default(""),
    amountIdr: integer("amount_idr").notNull().default(0),
    status: text("status").notNull().default("pending"), // pending | active | expired | rejected
    startsAt: integer("starts_at"),
    endsAt: integer("ends_at"),
    notes: text("notes").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("sponsored_listings_slug_idx").on(t.toolSlug, t.status)],
);

export const webPushSubscriptions = sqliteTable(
  "web_push_subscriptions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("web_push_user_idx").on(t.userId)],
);

export const aiReviewHistory = sqliteTable(
  "ai_review_history",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Code Review"),
    language: text("language").notNull().default("typescript"),
    mode: text("mode").notNull().default("code"), // code | diff
    codeSnippet: text("code_snippet").notNull(),
    score: integer("score").notNull().default(0),
    engine: text("engine").notNull().default("heuristic"),
    summary: text("summary").notNull().default(""),
    findingsJson: text("findings_json").notNull().default("[]"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("ai_review_history_user_idx").on(t.userId, t.createdAt)],
);

export const toolUpvotes = sqliteTable(
  "tool_upvotes",
  {
    toolSlug: text("tool_slug").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.toolSlug, t.userId] })],
);

export const toolReviews = sqliteTable(
  "tool_reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    toolSlug: text("tool_slug").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    authorName: text("author_name").notNull(),
    authorRole: text("author_role").notNull().default("Fullstack"),
    rating: integer("rating").notNull(),
    pros: text("pros").notNull().default(""),
    cons: text("cons").notNull().default(""),
    comment: text("comment").notNull(),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("tool_reviews_slug_user_unique").on(t.toolSlug, t.userId),
    index("tool_reviews_slug_idx").on(t.toolSlug, t.createdAt),
  ],
);

export const apiKeys = sqliteTable(
  "api_keys",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull().unique(),
    lastUsedAt: integer("last_used_at"),
    revokedAt: integer("revoked_at"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("api_keys_user_idx").on(t.userId)],
);

export type ProjectOrderPayment = typeof projectOrderPayments.$inferSelect;
export type ProjectMilestone = typeof projectMilestones.$inferSelect;
export type ProjectTestimonial = typeof projectTestimonials.$inferSelect;
export type Affiliate = typeof affiliates.$inferSelect;
export type ReferralConversion = typeof referralConversions.$inferSelect;
export type SponsoredListing = typeof sponsoredListings.$inferSelect;
export type WebPushSubscription = typeof webPushSubscriptions.$inferSelect;
export type AiReviewHistoryRow = typeof aiReviewHistory.$inferSelect;
export type ToolReviewRow = typeof toolReviews.$inferSelect;
export type ApiKeyRow = typeof apiKeys.$inferSelect;

export type UserProfile = typeof userProfiles.$inferSelect;
export type ProjectOrder = typeof projectOrders.$inferSelect;
export type ProjectOrderRequirement = typeof projectOrderRequirements.$inferSelect;
export type ProjectStagedUpload = typeof projectStagedUploads.$inferSelect;
export type ProjectOrderAttachment = typeof projectOrderAttachments.$inferSelect;
export type ProjectOrderLink = typeof projectOrderLinks.$inferSelect;
export type ProjectConversation = typeof projectConversations.$inferSelect;
export type ProjectMessage = typeof projectMessages.$inferSelect;
export type ProjectMessageAttachment = typeof projectMessageAttachments.$inferSelect;
export type ProjectQuotation = typeof projectQuotations.$inferSelect;
export type ProjectQuotationItem = typeof projectQuotationItems.$inferSelect;
export type ProjectStatusHistory = typeof projectStatusHistories.$inferSelect;
export type ProjectActivityLog = typeof projectActivityLogs.$inferSelect;
export type DeveloperAssignment = typeof developerAssignments.$inferSelect;
export type UserNotification = typeof userNotifications.$inferSelect;
export type NotificationPreference = typeof notificationPreferences.$inferSelect;

export type Tool = typeof tools.$inferSelect;
export type NewTool = typeof tools.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Subcategory = typeof subcategories.$inferSelect;
export type Submission = typeof submissions.$inferSelect;
export type LinkCheck = typeof linkChecks.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type ToolClick = typeof toolClicks.$inferSelect;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type AuthToken = typeof authTokens.$inferSelect;
export type UserList = typeof userLists.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Entitlement = typeof entitlements.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TeamMember = typeof teamMembers.$inferSelect;
export type AiUsage = typeof aiUsage.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type SharedStack = typeof sharedStacks.$inferSelect;
export type RateLimitRow = typeof rateLimits.$inferSelect;
export type AdminAudit = typeof adminAudit.$inferSelect;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type JobRun = typeof jobRuns.$inferSelect;
export type Redirect = typeof redirects.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type OrderEvent = typeof orderEvents.$inferSelect;
export type ProductOverride = typeof productOverrides.$inferSelect;
export type ToolImpression = typeof toolImpressions.$inferSelect;
export type EmailCampaign = typeof emailCampaigns.$inferSelect;
export type EmailEvent = typeof emailEvents.$inferSelect;
export type AdminSession = typeof adminSessions.$inferSelect;
export type Approval = typeof approvals.$inferSelect;
export type CollectionRow = typeof collections.$inferSelect;
export type GlossaryTermRow = typeof glossaryTerms.$inferSelect;

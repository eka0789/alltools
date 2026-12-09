// Idempotent, additive schema sync for the coupons / shared stacks / rate
// limit release. Unlike `drizzle-kit push --force`, this never drops or
// deletes rows: SQLite supports ADD COLUMN with a non-null default, so the
// existing orders keep their data and get discount_amount = 0.
//
// Usage (CI has the secrets; locally point ALLTOOLS_DB_URL at a file: URL):
//   node scripts/db-migrate-safe.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";

function resolveUrl() {
  const raw = process.env.ALLTOOLS_DB_URL?.trim() || process.env.ALLTOOLS_DB?.trim();
  if (!raw) throw new Error("ALLTOOLS_DB_URL (or ALLTOOLS_DB) is required");
  if (/^libsql:\/\//i.test(raw)) return raw.replace(/^libsql:\/\//i, "https://");
  if (/^(https?|file):/i.test(raw)) return raw;
  return pathToFileURL(path.resolve(raw)).href;
}

const client = createClient({
  url: resolveUrl(),
  authToken: process.env.ALLTOOLS_DB_AUTH_TOKEN || undefined,
});

const ddl = [
  `CREATE TABLE IF NOT EXISTS users (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    email text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash text NOT NULL,
    created_at integer NOT NULL,
    expires_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_unique ON sessions (token_hash)`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    email text NOT NULL,
    token_hash text NOT NULL,
    created_at integer NOT NULL,
    expires_at integer NOT NULL,
    used_at integer
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS auth_tokens_token_hash_unique ON auth_tokens (token_hash)`,
  `CREATE TABLE IF NOT EXISTS user_lists (
    user_id integer PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    favorites text DEFAULT '[]' NOT NULL,
    compare text DEFAULT '[]' NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    code text NOT NULL,
    discount_type text DEFAULT 'percent' NOT NULL,
    discount_value integer NOT NULL,
    min_amount_idr integer DEFAULT 0 NOT NULL,
    max_uses integer,
    used_count integer DEFAULT 0 NOT NULL,
    expires_at integer,
    active integer DEFAULT true NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS coupons_code_unique ON coupons (code)`,
  `CREATE TABLE IF NOT EXISTS shared_stacks (
    id text PRIMARY KEY NOT NULL,
    title text NOT NULL,
    description text DEFAULT '' NOT NULL,
    slugs text DEFAULT '[]' NOT NULL,
    author_label text,
    views integer DEFAULT 0 NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key text PRIMARY KEY NOT NULL,
    count integer DEFAULT 1 NOT NULL,
    reset_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_audit (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    actor text NOT NULL,
    action text NOT NULL,
    target text DEFAULT '' NOT NULL,
    detail text DEFAULT '' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS admin_audit_created_idx ON admin_audit (created_at)`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    key text PRIMARY KEY NOT NULL,
    value text NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS job_runs (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    job text NOT NULL,
    status text DEFAULT 'running' NOT NULL,
    summary text DEFAULT '' NOT NULL,
    error text,
    started_at integer NOT NULL,
    finished_at integer
  )`,
  `CREATE INDEX IF NOT EXISTS job_runs_job_idx ON job_runs (job, started_at)`,
  `CREATE TABLE IF NOT EXISTS redirects (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    from_path text NOT NULL,
    to_path text NOT NULL,
    status_code integer DEFAULT 301 NOT NULL,
    hits integer DEFAULT 0 NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS redirects_from_unique ON redirects (from_path)`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    type text NOT NULL,
    severity text DEFAULT 'info' NOT NULL,
    title text NOT NULL,
    body text DEFAULT '' NOT NULL,
    link text,
    created_at integer NOT NULL,
    read_at integer
  )`,
  `CREATE INDEX IF NOT EXISTS notifications_created_idx ON notifications (created_at)`,
  `CREATE TABLE IF NOT EXISTS order_events (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    type text NOT NULL,
    detail text DEFAULT '' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS order_events_order_idx ON order_events (order_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS product_overrides (
    product_id text PRIMARY KEY NOT NULL,
    name text,
    price_idr integer,
    promo_price_idr integer,
    promo_starts_at integer,
    promo_ends_at integer,
    active integer DEFAULT true NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS tool_impressions (
    slug text NOT NULL,
    day text NOT NULL,
    count integer DEFAULT 0 NOT NULL,
    PRIMARY KEY (slug, day)
  )`,
  `CREATE TABLE IF NOT EXISTS email_campaigns (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    subject text NOT NULL,
    body text DEFAULT '' NOT NULL,
    segment text DEFAULT 'subscribers' NOT NULL,
    cta_label text,
    cta_url text,
    status text DEFAULT 'draft' NOT NULL,
    scheduled_at integer,
    sent_at integer,
    recipients integer DEFAULT 0 NOT NULL,
    sent_count integer DEFAULT 0 NOT NULL,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS email_events (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    campaign_id integer NOT NULL REFERENCES email_campaigns(id) ON DELETE CASCADE,
    email text NOT NULL,
    type text NOT NULL,
    url text,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS email_events_unique ON email_events (campaign_id, email, type)`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    token_hash text NOT NULL,
    actor text NOT NULL,
    role text NOT NULL,
    ip text,
    user_agent text,
    created_at integer NOT NULL,
    last_seen_at integer NOT NULL,
    expires_at integer NOT NULL,
    revoked_at integer
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS admin_sessions_token_unique ON admin_sessions (token_hash)`,
  `CREATE TABLE IF NOT EXISTS approvals (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    kind text NOT NULL,
    target text NOT NULL,
    payload text DEFAULT '{}' NOT NULL,
    summary text DEFAULT '' NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    requested_by text NOT NULL,
    decided_by text,
    decided_at integer,
    note text,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS approvals_status_idx ON approvals (status, created_at)`,
  `CREATE TABLE IF NOT EXISTS collections (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    tagline text DEFAULT '' NOT NULL,
    description text DEFAULT '' NOT NULL,
    emoji text DEFAULT '📦' NOT NULL,
    tools text DEFAULT '[]' NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    active integer DEFAULT true NOT NULL,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS collections_slug_unique ON collections (slug)`,
  `CREATE TABLE IF NOT EXISTS glossary_terms (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    slug text NOT NULL,
    term text NOT NULL,
    category text NOT NULL,
    short text NOT NULL,
    definition text NOT NULL,
    example text,
    related_tools text DEFAULT '[]' NOT NULL,
    related_terms text DEFAULT '[]' NOT NULL,
    active integer DEFAULT true NOT NULL,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS glossary_terms_slug_unique ON glossary_terms (slug)`,
  `CREATE TABLE IF NOT EXISTS user_profiles (
    user_id integer PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name text DEFAULT '' NOT NULL,
    whatsapp text DEFAULT '' NOT NULL,
    company_name text DEFAULT '' NOT NULL,
    preferred_contact text DEFAULT 'chat' NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS project_order_sequences (
    year integer PRIMARY KEY NOT NULL,
    last_seq integer DEFAULT 0 NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS project_orders (
    id text PRIMARY KEY NOT NULL,
    order_number text NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    service_category text NOT NULL,
    service_subcategory text DEFAULT '' NOT NULL,
    project_name text NOT NULL,
    short_description text NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    payment_status text DEFAULT 'unpaid' NOT NULL,
    initial_budget_idr integer,
    is_budget_flexible integer DEFAULT 0 NOT NULL,
    approved_budget_idr integer,
    deadline_preset text DEFAULT 'flexible' NOT NULL,
    deadline_date integer,
    confirmed_deadline_date integer,
    priority text DEFAULT 'normal' NOT NULL,
    contact_name text NOT NULL,
    contact_email text NOT NULL,
    contact_whatsapp text DEFAULT '' NOT NULL,
    company_name text DEFAULT '' NOT NULL,
    preferred_contact text DEFAULT 'chat' NOT NULL,
    internal_notes text DEFAULT '' NOT NULL,
    last_activity_at integer NOT NULL,
    deleted_at integer,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_orders_number_unique ON project_orders (order_number)`,
  `CREATE INDEX IF NOT EXISTS project_orders_user_idx ON project_orders (user_id)`,
  `CREATE INDEX IF NOT EXISTS project_orders_status_idx ON project_orders (status)`,
  `CREATE INDEX IF NOT EXISTS project_orders_category_idx ON project_orders (service_category)`,
  `CREATE INDEX IF NOT EXISTS project_orders_priority_idx ON project_orders (priority)`,
  `CREATE INDEX IF NOT EXISTS project_orders_created_idx ON project_orders (created_at)`,
  `CREATE INDEX IF NOT EXISTS project_orders_activity_idx ON project_orders (last_activity_at)`,
  `CREATE TABLE IF NOT EXISTS project_order_requirements (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    detailed_requirements text DEFAULT '' NOT NULL,
    current_problems text DEFAULT '' NOT NULL,
    target_users text DEFAULT '' NOT NULL,
    current_tech_stack text DEFAULT '' NOT NULL,
    desired_tech_stack text DEFAULT '' NOT NULL,
    platforms text DEFAULT '[]' NOT NULL,
    key_features text DEFAULT '' NOT NULL,
    expected_output text DEFAULT '' NOT NULL,
    problem_url text DEFAULT '' NOT NULL,
    error_message text DEFAULT '' NOT NULL,
    reproduction_steps text DEFAULT '' NOT NULL,
    is_production integer,
    operational_impact text DEFAULT '' NOT NULL,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_order_req_order_unique ON project_order_requirements (order_id)`,
  `CREATE TABLE IF NOT EXISTS project_staged_uploads (
    id text PRIMARY KEY NOT NULL,
    upload_token text NOT NULL,
    category text DEFAULT 'reference' NOT NULL,
    original_name text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    storage_driver text DEFAULT 'fs' NOT NULL,
    storage_key text NOT NULL,
    claimed_order_id text,
    expires_at integer NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_staged_uploads_token_unique ON project_staged_uploads (upload_token)`,
  `CREATE INDEX IF NOT EXISTS project_staged_uploads_expires_idx ON project_staged_uploads (expires_at)`,
  `CREATE TABLE IF NOT EXISTS project_attachment_blobs (
    storage_key text PRIMARY KEY NOT NULL,
    data_base64 text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS project_order_attachments (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    uploaded_by_role text DEFAULT 'customer' NOT NULL,
    uploaded_by_id text DEFAULT '' NOT NULL,
    category text DEFAULT 'reference' NOT NULL,
    original_name text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    storage_driver text DEFAULT 'fs' NOT NULL,
    storage_key text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_order_attachments_order_idx ON project_order_attachments (order_id)`,
  `CREATE TABLE IF NOT EXISTS project_order_links (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    link_type text DEFAULT 'other' NOT NULL,
    label text DEFAULT '' NOT NULL,
    url text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_order_links_order_idx ON project_order_links (order_id)`,
  `CREATE TABLE IF NOT EXISTS project_conversations (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    last_message_at integer,
    last_message_preview text DEFAULT '' NOT NULL,
    client_last_read_at integer,
    staff_last_read_at integer,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_conversations_order_unique ON project_conversations (order_id)`,
  `CREATE TABLE IF NOT EXISTS project_messages (
    id text PRIMARY KEY NOT NULL,
    conversation_id text NOT NULL REFERENCES project_conversations(id) ON DELETE CASCADE,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    sender_role text NOT NULL,
    sender_id text DEFAULT '' NOT NULL,
    sender_name text NOT NULL,
    body text DEFAULT '' NOT NULL,
    reply_to_message_id text,
    read_at integer,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_messages_conv_created_idx ON project_messages (conversation_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS project_messages_order_created_idx ON project_messages (order_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS project_message_attachments (
    id text PRIMARY KEY NOT NULL,
    message_id text NOT NULL REFERENCES project_messages(id) ON DELETE CASCADE,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    original_name text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    storage_driver text DEFAULT 'fs' NOT NULL,
    storage_key text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_msg_att_msg_idx ON project_message_attachments (message_id)`,
  `CREATE TABLE IF NOT EXISTS project_quotations (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    version integer DEFAULT 1 NOT NULL,
    status text DEFAULT 'sent' NOT NULL,
    total_amount_idr integer NOT NULL,
    estimated_duration text DEFAULT '' NOT NULL,
    scope_of_work text DEFAULT '' NOT NULL,
    deliverables text DEFAULT '' NOT NULL,
    revision_count integer DEFAULT 2 NOT NULL,
    payment_terms text DEFAULT '' NOT NULL,
    additional_notes text DEFAULT '' NOT NULL,
    created_by text NOT NULL,
    client_response_note text DEFAULT '' NOT NULL,
    responded_at integer,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_quotations_order_idx ON project_quotations (order_id, version)`,
  `CREATE TABLE IF NOT EXISTS project_quotation_items (
    id text PRIMARY KEY NOT NULL,
    quotation_id text NOT NULL REFERENCES project_quotations(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text DEFAULT '' NOT NULL,
    amount_idr integer NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_quotation_items_q_idx ON project_quotation_items (quotation_id)`,
  `CREATE TABLE IF NOT EXISTS project_status_histories (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    previous_status text,
    new_status text NOT NULL,
    actor_role text NOT NULL,
    actor_name text NOT NULL,
    notes text DEFAULT '' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_status_histories_order_idx ON project_status_histories (order_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS project_activity_logs (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    event_type text NOT NULL,
    title text NOT NULL,
    detail text DEFAULT '' NOT NULL,
    actor_role text NOT NULL,
    actor_name text NOT NULL,
    visibility text DEFAULT 'all' NOT NULL,
    metadata_json text DEFAULT '{}' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_activity_logs_order_idx ON project_activity_logs (order_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS developer_assignments (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    developer_name text NOT NULL,
    developer_role text DEFAULT 'developer' NOT NULL,
    assigned_by text NOT NULL,
    notes text DEFAULT '' NOT NULL,
    active integer DEFAULT 1 NOT NULL,
    assigned_at integer NOT NULL,
    unassigned_at integer
  )`,
  `CREATE INDEX IF NOT EXISTS developer_assignments_order_idx ON developer_assignments (order_id, active)`,
  `CREATE INDEX IF NOT EXISTS developer_assignments_dev_idx ON developer_assignments (developer_name, active)`,
  `CREATE TABLE IF NOT EXISTS user_notifications (
    id text PRIMARY KEY NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_id text REFERENCES project_orders(id) ON DELETE CASCADE,
    type text NOT NULL,
    title text NOT NULL,
    body text DEFAULT '' NOT NULL,
    link text,
    idempotency_key text,
    read_at integer,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_notifications_idempotency_unique ON user_notifications (idempotency_key)`,
  `CREATE INDEX IF NOT EXISTS user_notifications_user_created_idx ON user_notifications (user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS user_notifications_user_read_idx ON user_notifications (user_id, read_at)`,
  `CREATE TABLE IF NOT EXISTS notification_preferences (
    user_id integer PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    in_app_enabled integer DEFAULT 1 NOT NULL,
    email_enabled integer DEFAULT 1 NOT NULL,
    whatsapp_enabled integer DEFAULT 0 NOT NULL,
    web_push_enabled integer DEFAULT 0 NOT NULL,
    updated_at integer NOT NULL
  )`,
];

async function columnsOf(table) {
  const result = await client.execute(`PRAGMA table_info('${table}')`);
  return new Set(result.rows.map((row) => String(row.name)));
}

const orderColumns = await columnsOf("orders");
if (orderColumns.size > 0) {
  if (!orderColumns.has("coupon_code")) {
    ddl.push("ALTER TABLE `orders` ADD `coupon_code` text");
  }
  if (!orderColumns.has("discount_amount")) {
    ddl.push("ALTER TABLE `orders` ADD `discount_amount` integer NOT NULL DEFAULT 0");
  }
}

// Admin expansion: soft delete for tools + rejection notes for submissions.
const toolColumns = await columnsOf("tools");
if (toolColumns.size > 0) {
  if (!toolColumns.has("deleted_at")) {
    ddl.push("ALTER TABLE `tools` ADD `deleted_at` integer");
  }
  if (!toolColumns.has("link_ignored_at")) {
    ddl.push("ALTER TABLE `tools` ADD `link_ignored_at` integer");
  }
  if (!toolColumns.has("recheck_after")) {
    ddl.push("ALTER TABLE `tools` ADD `recheck_after` integer");
  }
  if (!toolColumns.has("publish_at")) {
    ddl.push("ALTER TABLE `tools` ADD `publish_at` integer");
  }
  if (!toolColumns.has("seo_title")) {
    ddl.push("ALTER TABLE `tools` ADD `seo_title` text");
  }
  if (!toolColumns.has("seo_description")) {
    ddl.push("ALTER TABLE `tools` ADD `seo_description` text");
  }
  if (!toolColumns.has("seo_noindex")) {
    ddl.push("ALTER TABLE `tools` ADD `seo_noindex` integer NOT NULL DEFAULT 0");
  }
  if (!toolColumns.has("featured_order")) {
    ddl.push("ALTER TABLE `tools` ADD `featured_order` integer");
  }
}
const submissionColumns = await columnsOf("submissions");
if (submissionColumns.size > 0) {
  if (!submissionColumns.has("rejection_reason")) {
    ddl.push("ALTER TABLE `submissions` ADD `rejection_reason` text");
  }
  if (!submissionColumns.has("submitter_email")) {
    ddl.push("ALTER TABLE `submissions` ADD `submitter_email` text");
  }
  if (!submissionColumns.has("assigned_to")) {
    ddl.push("ALTER TABLE `submissions` ADD `assigned_to` text");
  }
  if (!submissionColumns.has("internal_notes")) {
    ddl.push("ALTER TABLE `submissions` ADD `internal_notes` text");
  }
}
const feedbackColumns = await columnsOf("feedback");
if (feedbackColumns.size > 0) {
  if (!feedbackColumns.has("assigned_to")) {
    ddl.push("ALTER TABLE `feedback` ADD `assigned_to` text");
  }
  if (!feedbackColumns.has("internal_notes")) {
    ddl.push("ALTER TABLE `feedback` ADD `internal_notes` text");
  }
}
const categoryColumns = await columnsOf("categories");
if (categoryColumns.size > 0) {
  if (!categoryColumns.has("seo_title")) {
    ddl.push("ALTER TABLE `categories` ADD `seo_title` text");
  }
  if (!categoryColumns.has("seo_description")) {
    ddl.push("ALTER TABLE `categories` ADD `seo_description` text");
  }
}
const orderColumnsExtra = await columnsOf("orders");
if (orderColumnsExtra.size > 0) {
  if (!orderColumnsExtra.has("refunded_amount")) {
    ddl.push("ALTER TABLE `orders` ADD `refunded_amount` integer NOT NULL DEFAULT 0");
  }
  if (!orderColumnsExtra.has("refund_reason")) {
    ddl.push("ALTER TABLE `orders` ADD `refund_reason` text");
  }
}
const auditColumns = await columnsOf("admin_audit");
if (auditColumns.size > 0) {
  if (!auditColumns.has("before_json")) {
    ddl.push("ALTER TABLE `admin_audit` ADD `before_json` text");
  }
  if (!auditColumns.has("after_json")) {
    ddl.push("ALTER TABLE `admin_audit` ADD `after_json` text");
  }
}

for (const statement of ddl) {
  await client.execute(statement);
  console.log("✓", statement.split("\n")[0].trim());
}

// Mark the admin/self-healing schema as applied so containers skip the ~50
// idempotent DDL statements on cold start (they blocked the event loop for
// ~30 s against Turso). Keep in sync with ADMIN_SCHEMA_VERSION in
// src/db/ensure-admin-schema.ts.
const ADMIN_SCHEMA_VERSION = 2;
await client.execute({
  sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('schema_version', ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  args: [String(ADMIN_SCHEMA_VERSION), Date.now()],
});
console.log(`✓ site_settings.schema_version = ${ADMIN_SCHEMA_VERSION}`);

if (orderColumns.size > 0) {
  const finalColumns = await columnsOf("orders");
  const ordersCount = await client.execute("SELECT COUNT(*) AS c FROM orders");
  console.log("orders columns:", [...finalColumns].join(", "));
  console.log("orders rows (preserved):", ordersCount.rows[0].c);
}

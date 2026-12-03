import { dbClient } from "./client";
import { ensureAuthSchema } from "@/lib/auth";

// Self-healing DDL bootstrap for the Project Order, Fix Request & Real-Time
// Client Collaboration System. Mirrors ensureAuthSchema() and ensureAdminSchema()
// so both local SQLite, Turso, and production deployments automatically have
// all required tables and indexes without requiring a separate manual push.

export const PROJECT_ORDER_DDL = [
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
  `CREATE TABLE IF NOT EXISTS project_order_payments (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    quotation_id text REFERENCES project_quotations(id) ON DELETE SET NULL,
    invoice_no text NOT NULL,
    stage text DEFAULT 'dp' NOT NULL,
    amount_idr integer NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    provider text DEFAULT 'doku' NOT NULL,
    payment_url text,
    paid_at integer,
    provider_payload text,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_order_payments_invoice_unique ON project_order_payments (invoice_no)`,
  `CREATE INDEX IF NOT EXISTS project_order_payments_order_idx ON project_order_payments (order_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS project_milestones (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text DEFAULT '' NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    staging_url text DEFAULT '' NOT NULL,
    deliverable_notes text DEFAULT '' NOT NULL,
    progress_percent integer DEFAULT 0 NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    due_date integer,
    completed_at integer,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS project_milestones_order_idx ON project_milestones (order_id, sort_order)`,
  `CREATE TABLE IF NOT EXISTS project_testimonials (
    id text PRIMARY KEY NOT NULL,
    order_id text NOT NULL REFERENCES project_orders(id) ON DELETE CASCADE,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating integer NOT NULL,
    quote text NOT NULL,
    author_name text NOT NULL,
    author_role text DEFAULT '' NOT NULL,
    company_name text DEFAULT '' NOT NULL,
    project_title text DEFAULT '' NOT NULL,
    service_category text DEFAULT 'new_project' NOT NULL,
    approved integer DEFAULT 0 NOT NULL,
    featured integer DEFAULT 0 NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS project_testimonials_order_unique ON project_testimonials (order_id)`,
  `CREATE INDEX IF NOT EXISTS project_testimonials_approved_idx ON project_testimonials (approved, created_at)`,
];

async function ensureColumns(): Promise<void> {
  const poCols = await dbClient.execute(`PRAGMA table_info(project_orders)`);
  const poNames = new Set(poCols.rows.map((r) => String(r.name)));
  if (!poNames.has("revisions_used")) {
    await dbClient.execute(`ALTER TABLE project_orders ADD COLUMN revisions_used integer DEFAULT 0 NOT NULL`);
  }

  const upCols = await dbClient.execute(`PRAGMA table_info(user_profiles)`);
  const upNames = new Set(upCols.rows.map((r) => String(r.name)));
  const upAdditions: [string, string][] = [
    ["username", `ALTER TABLE user_profiles ADD COLUMN username text`],
    ["headline", `ALTER TABLE user_profiles ADD COLUMN headline text DEFAULT '' NOT NULL`],
    ["bio", `ALTER TABLE user_profiles ADD COLUMN bio text DEFAULT '' NOT NULL`],
    ["github_url", `ALTER TABLE user_profiles ADD COLUMN github_url text DEFAULT '' NOT NULL`],
    ["website_url", `ALTER TABLE user_profiles ADD COLUMN website_url text DEFAULT '' NOT NULL`],
    ["public_profile_enabled", `ALTER TABLE user_profiles ADD COLUMN public_profile_enabled integer DEFAULT 0 NOT NULL`],
    ["featured_stack_slugs", `ALTER TABLE user_profiles ADD COLUMN featured_stack_slugs text DEFAULT '[]' NOT NULL`],
  ];
  for (const [col, ddl] of upAdditions) {
    if (!upNames.has(col)) {
      await dbClient.execute(ddl);
    }
  }
  await dbClient.execute(
    `CREATE UNIQUE INDEX IF NOT EXISTS user_profiles_username_unique ON user_profiles (username)`,
  );
}

let projectOrderSchemaReady: Promise<void> | null = null;

export function resetProjectOrderSchemaCache(): void {
  projectOrderSchemaReady = null;
}

export async function ensureProjectOrderSchema(): Promise<void> {
  await ensureAuthSchema();
  if (!projectOrderSchemaReady) {
    projectOrderSchemaReady = (async () => {
      for (const stmt of PROJECT_ORDER_DDL) {
        await dbClient.execute(stmt);
      }
      await ensureColumns();
    })().catch((err) => {
      projectOrderSchemaReady = null;
      throw err;
    });
  }
  await projectOrderSchemaReady;
}

import { dbClient } from "./client";
import { ensureAuthSchema } from "@/lib/auth";

export const GROWTH_DDL = [
  `CREATE TABLE IF NOT EXISTS affiliates (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code text NOT NULL,
    commission_rate_pct integer DEFAULT 20 NOT NULL,
    payout_info text DEFAULT '' NOT NULL,
    total_clicks integer DEFAULT 0 NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS affiliates_user_unique ON affiliates (user_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS affiliates_code_unique ON affiliates (code)`,
  `CREATE TABLE IF NOT EXISTS referral_attributions (
    invoice_no text PRIMARY KEY NOT NULL,
    affiliate_code text NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS referral_conversions (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    affiliate_id integer NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
    order_invoice_no text NOT NULL,
    referred_user_id integer NOT NULL,
    order_amount_idr integer NOT NULL,
    commission_idr integer NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    created_at integer NOT NULL,
    paid_at integer
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS referral_conversions_invoice_unique ON referral_conversions (order_invoice_no)`,
  `CREATE INDEX IF NOT EXISTS referral_conversions_aff_idx ON referral_conversions (affiliate_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS sponsored_listings (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    tool_slug text NOT NULL,
    sponsor_name text NOT NULL,
    sponsor_email text NOT NULL,
    plan text DEFAULT 'featured' NOT NULL,
    category_slug text DEFAULT '' NOT NULL,
    amount_idr integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'pending' NOT NULL,
    starts_at integer,
    ends_at integer,
    notes text DEFAULT '' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sponsored_listings_slug_idx ON sponsored_listings (tool_slug, status)`,
  `CREATE TABLE IF NOT EXISTS web_push_subscriptions (
    id text PRIMARY KEY NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    user_agent text DEFAULT '' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS web_push_endpoint_unique ON web_push_subscriptions (endpoint)`,
  `CREATE INDEX IF NOT EXISTS web_push_user_idx ON web_push_subscriptions (user_id)`,
  `CREATE TABLE IF NOT EXISTS ai_review_history (
    id text PRIMARY KEY NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title text DEFAULT 'Code Review' NOT NULL,
    language text DEFAULT 'typescript' NOT NULL,
    mode text DEFAULT 'code' NOT NULL,
    code_snippet text NOT NULL,
    score integer DEFAULT 0 NOT NULL,
    engine text DEFAULT 'heuristic' NOT NULL,
    summary text DEFAULT '' NOT NULL,
    findings_json text DEFAULT '[]' NOT NULL,
    created_at integer NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS ai_review_history_user_idx ON ai_review_history (user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS tool_upvotes (
    tool_slug text NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at integer NOT NULL,
    PRIMARY KEY (tool_slug, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS tool_reviews (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    tool_slug text NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name text NOT NULL,
    author_role text DEFAULT 'Fullstack' NOT NULL,
    rating integer NOT NULL,
    pros text DEFAULT '' NOT NULL,
    cons text DEFAULT '' NOT NULL,
    comment text NOT NULL,
    created_at integer NOT NULL,
    updated_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tool_reviews_slug_user_unique ON tool_reviews (tool_slug, user_id)`,
  `CREATE INDEX IF NOT EXISTS tool_reviews_slug_idx ON tool_reviews (tool_slug, created_at)`,
  `CREATE TABLE IF NOT EXISTS api_keys (
    id text PRIMARY KEY NOT NULL,
    user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    key_prefix text NOT NULL,
    key_hash text NOT NULL,
    last_used_at integer,
    revoked_at integer,
    created_at integer NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS api_keys_hash_unique ON api_keys (key_hash)`,
  `CREATE INDEX IF NOT EXISTS api_keys_user_idx ON api_keys (user_id)`,
];

let growthSchemaReady: Promise<void> | null = null;

export function resetGrowthSchemaCache(): void {
  growthSchemaReady = null;
}

export async function ensureGrowthSchema(): Promise<void> {
  await ensureAuthSchema();
  if (!growthSchemaReady) {
    growthSchemaReady = (async () => {
      for (const stmt of GROWTH_DDL) {
        await dbClient.execute(stmt);
      }
    })().catch((err) => {
      growthSchemaReady = null;
      throw err;
    });
  }
  await growthSchemaReady;
}

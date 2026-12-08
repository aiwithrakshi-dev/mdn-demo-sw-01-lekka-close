// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import type { Buffer } from "node:buffer";
import {
  bigint,
  boolean,
  char,
  customType,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Starter OAuth identity table is retained for compatibility; Lekka uses lc_* product tables. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

const longblob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "longblob",
});

export const lcOrganizations = mysqlTable(
  "lc_organizations",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [uniqueIndex("lc_org_slug").on(table.slug)],
);

export const lcUsers = mysqlTable(
  "lc_users",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: varchar("password_hash", { length: 100 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    isPlatformAdmin: boolean("is_platform_admin").notNull().default(false),
    failedAttempts: int("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [uniqueIndex("lc_user_email").on(table.email)],
);

export const lcMemberships = mysqlTable(
  "lc_memberships",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    role: varchar("role", { length: 20 }).notNull(),
    clientId: varchar("client_id", { length: 36 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("lc_membership_user_org").on(table.userId, table.orgId),
    index("lc_membership_org").on(table.orgId),
  ],
);

export const lcSessions = mysqlTable(
  "lc_sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (table) => [
    uniqueIndex("lc_session_hash").on(table.tokenHash),
    index("lc_session_expiry").on(table.expiresAt),
  ],
);

export const lcResetTokens = mysqlTable(
  "lc_reset_tokens",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: varchar("user_id", { length: 36 }).notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
  },
  (table) => [uniqueIndex("lc_reset_hash").on(table.tokenHash)],
);

export const lcClients = mysqlTable(
  "lc_clients",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    legalName: varchar("legal_name", { length: 200 }).notNull(),
    tradeName: varchar("trade_name", { length: 200 }).notNull(),
    gstin: varchar("gstin", { length: 15 }).notNull(),
    industry: varchar("industry", { length: 100 }).notNull().default(""),
    frequency: varchar("frequency", { length: 12 }).notNull().default("Monthly"),
    owner: varchar("owner", { length: 120 }).notNull().default(""),
    ownerUserId: varchar("owner_user_id", { length: 36 }),
    email: varchar("email", { length: 320 }).notNull().default(""),
    phone: varchar("phone", { length: 32 }).notNull().default(""),
    language: varchar("language", { length: 2 }).notNull().default("en"),
    software: varchar("software", { length: 30 }).notNull().default("Tally"),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    uniqueIndex("lc_client_gstin").on(table.orgId, table.gstin),
    index("lc_clients_org").on(table.orgId, table.status),
  ],
);

export const lcPeriods = mysqlTable(
  "lc_periods",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }).notNull(),
    yyyymm: char("yyyymm", { length: 7 }).notNull(),
    status: varchar("status", { length: 30 }).notNull().default("not_started"),
    preparedBy: varchar("prepared_by", { length: 36 }),
    reviewedBy: varchar("reviewed_by", { length: 36 }),
    arn: varchar("arn", { length: 80 }),
    checklistJson: json("checklist_json").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    uniqueIndex("lc_period_client_month").on(table.clientId, table.yyyymm),
    index("lc_period_org_month").on(table.orgId, table.yyyymm),
  ],
);

export const lcRows = mysqlTable(
  "lc_rows",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }).notNull(),
    periodId: varchar("period_id", { length: 36 }).notNull(),
    kind: varchar("kind", { length: 20 }).notNull(),
    payload: json("payload").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("lc_rows_period_kind").on(table.periodId, table.kind),
    index("lc_rows_org_client").on(table.orgId, table.clientId),
  ],
);

export const lcExceptions = mysqlTable(
  "lc_exceptions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }).notNull(),
    periodId: varchar("period_id", { length: 36 }).notNull(),
    kind: varchar("kind", { length: 40 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull().default(0),
    status: varchar("status", { length: 30 }).notNull().default("open"),
    owner: varchar("owner", { length: 120 }).notNull().default(""),
    invoiceNo: varchar("invoice_no", { length: 100 }).notNull().default(""),
    note: text("note"),
    refsJson: json("refs_json"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("lc_exceptions_org_period").on(table.orgId, table.periodId, table.status),
  ],
);

export const lcQueries = mysqlTable(
  "lc_queries",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }).notNull(),
    periodId: varchar("period_id", { length: 36 }).notNull(),
    subject: varchar("subject", { length: 240 }).notNull(),
    body: text("body").notNull(),
    channel: varchar("channel", { length: 20 }).notNull().default("email"),
    language: varchar("language", { length: 2 }).notNull().default("en"),
    status: varchar("status", { length: 20 }).notNull().default("sent"),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    sentAt: timestamp("sent_at").defaultNow().notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    answer: text("answer"),
    exceptionIdsJson: json("exception_ids_json"),
    remindersSent: int("reminders_sent").notNull().default(0),
  },
  (table) => [
    uniqueIndex("lc_query_token").on(table.tokenHash),
    index("lc_query_org").on(table.orgId, table.clientId),
  ],
);

export const lcDocuments = mysqlTable(
  "lc_documents",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }).notNull(),
    periodId: varchar("period_id", { length: 36 }).notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    kind: varchar("kind", { length: 40 }).notNull(),
    rowsCount: int("rows_count").notNull().default(0),
    status: varchar("status", { length: 20 }).notNull().default("parsed"),
    mime: varchar("mime", { length: 120 }).notNull().default(""),
    storageKey: varchar("storage_key", { length: 300 }),
    contentBlob: longblob("content_blob"),
    summaryJson: json("summary_json"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("lc_documents_period").on(table.periodId)],
);

export const lcRules = mysqlTable(
  "lc_rules",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    clientId: varchar("client_id", { length: 36 }),
    pattern: varchar("pattern", { length: 160 }).notNull(),
    ledger: varchar("ledger", { length: 100 }).notNull(),
    direction: varchar("direction", { length: 20 }).notNull().default("any"),
    hits: int("hits").notNull().default(0),
    enabled: boolean("enabled").notNull().default(true),
  },
  (table) => [index("lc_rules_org").on(table.orgId, table.clientId)],
);

export const lcSettings = mysqlTable("lc_settings", {
  orgId: varchar("org_id", { length: 36 }).primaryKey(),
  settingsJson: json("settings_json").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const lcActivity = mysqlTable(
  "lc_activity",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    actor: varchar("actor", { length: 160 }).notNull(),
    action: varchar("action", { length: 240 }).notNull(),
    clientName: varchar("client_name", { length: 200 }).notNull().default(""),
    type: varchar("type", { length: 40 }).notNull().default("audit"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("lc_activity_org").on(table.orgId, table.createdAt)],
);

export const lcOutbox = mysqlTable(
  "lc_outbox",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    recipient: varchar("recipient", { length: 320 }).notNull().default(""),
    channel: varchar("channel", { length: 20 }).notNull().default("email"),
    body: text("body").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("simulated"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("lc_outbox_org").on(table.orgId)],
);

export const lcSeedVersions = mysqlTable("lc_seed_versions", {
  orgId: varchar("org_id", { length: 36 }).primaryKey(),
  version: int("version").notNull(),
  seededAt: timestamp("seeded_at").defaultNow().notNull(),
});

export const lcInvitations = mysqlTable(
  "lc_invitations",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    orgId: varchar("org_id", { length: 36 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    role: varchar("role", { length: 20 }).notNull(),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("lc_invitation_hash").on(table.tokenHash),
    index("lc_invitation_org").on(table.orgId, table.email),
  ],
);

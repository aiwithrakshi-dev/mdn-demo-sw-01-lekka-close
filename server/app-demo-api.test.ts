// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { installLekkaApi } from "./src/api";

const db = vi.hoisted(() => ({
  query: vi.fn(),
  run: vi.fn(),
  storagePutPrivate: vi.fn(),
}));
vi.mock("./src/db", () => ({ query: db.query, run: db.run, migrate: vi.fn() }));
vi.mock("./storage", () => ({
  storageGetSignedUrl: vi.fn(),
  storagePutPrivate: db.storagePutPrivate,
}));
vi.mock("./src/seed", () => ({ seedDemo: vi.fn(), resetDemoFirm: vi.fn() }));
const org = "00000000-0000-4000-8000-000000000001";
const clientId = "10000000-0000-4000-8000-000000000001";
const periodId = "33333333-3333-4333-8333-333333333333";
const route = `/api/v1/clients/${clientId}/periods/2026-11`;
let admin = false;
let saleRows: Array<{ id: string; payload: unknown }> = [];
function app() {
  const value = express();
  installLekkaApi(value);
  return value;
}
function session(req: request.Test) {
  return req
    .set("Cookie", "lc_session=demo-api-unit-session")
    .set("X-Requested-With", "LekkaClose");
}

beforeEach(() => {
  vi.clearAllMocks();
  admin = false;
  saleRows = [];
  db.storagePutPrivate.mockResolvedValue({ key: "private/demo-unit.csv" });
  db.query.mockImplementation(async (sql: string, params: unknown[] = []) => {
    if (sql.includes("FROM lc_sessions s JOIN lc_users"))
      return [
        {
          user_id: "55555555-5555-4555-8555-555555555555",
          email: "partner@sahyadri.demo",
          name: "Demo Partner",
          is_platform_admin: admin,
          org_id: org,
          role: "partner",
        },
      ];
    if (sql.includes("FROM lc_clients WHERE id=? AND org_id=?"))
      return params[0] === clientId && params[1] === org
        ? [
            {
              id: clientId,
              org_id: org,
              trade_name: "Demo Client",
              owner: "Demo Partner",
              frequency: "Monthly",
              status: "active",
            },
          ]
        : [];
    if (
      sql.includes(
        "FROM lc_periods WHERE client_id=? AND org_id=? AND yyyymm=?"
      )
    )
      return [
        {
          id: periodId,
          org_id: org,
          client_id: clientId,
          yyyymm: "2026-11",
          status: "data_received",
          checklist_json: "[]",
        },
      ];
    if (sql.includes("kind='sales'")) return saleRows;
    if (sql.includes("a.type='demo_job'"))
      return [
        {
          name: "[Simulated — not executed] Import example",
          status: "simulated — not executed",
        },
      ];
    if (
      sql.includes(
        "SELECT id,org_id,recipient,channel,body,status,created_at FROM lc_outbox"
      )
    )
      return [
        { body: "[Seeded demo message — not delivered]", status: "simulated" },
      ];
    return [];
  });
});

describe("app-wide dummy-data API wiring", () => {
  it("returns sales summaries with stored tax heads and real source IDs", async () => {
    saleRows = [
      {
        id: "sale-source",
        payload: JSON.stringify({
          supplyType: "taxable",
          taxablePaise: 100_000,
          igstPaise: 18_000,
        }),
      },
    ];
    const response = await session(request(app()).get(route));
    expect(response.status).toBe(200);
    expect(
      response.body.worksheet.rows.filter((r: any) => r.section === "3.1")
    ).toHaveLength(5);
    expect(response.body.worksheet.rows[0]).toMatchObject({
      taxablePaise: 100_000,
      igstPaise: 18_000,
      cgstPaise: 0,
      sourceIds: ["sale-source"],
    });
    const sql = db.query.mock.calls.find(([q]) =>
      String(q).includes("kind='sales'")
    );
    expect(sql?.[1]).toEqual([periodId, org]);
  });

  it("retains recognized sales supply type and tax split during a CSV import", async () => {
    const response = await session(request(app()).post("/api/v1/imports"))
      .field("clientId", clientId)
      .field("period", "2026-11")
      .field("kind", "sales")
      .attach(
        "file",
        Buffer.from(
          "invoice_no,invoice_date,supply_type,taxable_value,igst,cgst,sgst,cess\nDEMO-SALE-1,2026-11-10,b2b,1000.00,0,90.00,90.00,0\n"
        ),
        { filename: "demo-sales.csv", contentType: "text/csv" }
      );
    expect(response.status).toBe(201);
    expect(response.body.imported).toBe(1);
    expect(response.body.errors).toEqual([]);
    const inserted = db.run.mock.calls.find(([q]) =>
      String(q).startsWith("INSERT INTO lc_rows")
    );
    expect(inserted).toBeTruthy();
    const payload = JSON.parse(inserted![1][5]);
    expect(payload).toMatchObject({
      supplyType: "taxable",
      taxablePaise: 100_000,
      igstPaise: 0,
      cgstPaise: 9_000,
      sgstPaise: 9_000,
    });
  });

  it.each(["unsupported", ""])(
    "reports an unsupported or missing supply type as a row error (%s)",
    async type => {
      const response = await session(request(app()).post("/api/v1/imports"))
        .field("clientId", clientId)
        .field("period", "2026-11")
        .field("kind", "sales")
        .attach(
          "file",
          Buffer.from(
            `invoice_no,invoice_date,supply_type,taxable_value\nDEMO-SALE-2,2026-11-10,${type},1000\n`
          ),
          { filename: "demo-sales-invalid.csv", contentType: "text/csv" }
        );
      expect(response.status).toBe(201);
      expect(response.body.imported).toBe(0);
      expect(response.body.errors[0]).toMatchObject({
        row: 2,
        message: expect.stringContaining("Invalid supplyType"),
      });
      expect(
        db.run.mock.calls.some(([q]) =>
          String(q).startsWith("INSERT INTO lc_rows")
        )
      ).toBe(false);
    }
  );

  it("exposes only labelled demo job examples and actual message bodies to an admin", async () => {
    admin = true;
    const response = await session(request(app()).get("/api/v1/admin"));
    expect(response.status).toBe(200);
    expect(response.body.jobs[0].status).toBe("simulated — not executed");
    expect(response.body.outbox[0].body).toContain("not delivered");
    const jobQuery = db.query.mock.calls.find(([q]) =>
      String(q).includes("a.type='demo_job'")
    );
    expect(jobQuery?.[0]).toContain("o.is_demo=true");
    expect(jobQuery?.[1]).toEqual([
      org,
      "00000000-0000-4000-8000-000000000002",
    ]);
  });

  it("does not query admin examples or outbox for firm staff", async () => {
    const response = await session(request(app()).get("/api/v1/admin"));
    expect(response.status).toBe(403);
    expect(
      db.query.mock.calls.some(([q]) => String(q).includes("a.type='demo_job'"))
    ).toBe(false);
  });
});

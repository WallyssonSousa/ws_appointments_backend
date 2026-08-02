import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { registerAndCreateEstablishment } from "../helpers/factory";
import { PlanType } from "../../src/entities/enums";

describe("Feature gates por plano", () => {
  let app: Express;

  beforeAll(async () => {
    await initTestDatabase();
    app = buildTestApp();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it("bloqueia acesso ao financeiro no plano Essencial", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.ESSENTIAL });
    const res = await request(app)
      .get("/api/financial/summary")
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FEATURE_NOT_ALLOWED");
  });

  it("libera o financeiro no plano Profissional", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.PROFESSIONAL });
    const res = await request(app)
      .get("/api/financial/summary")
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(200);
  });

  it("bloqueia o assistente virtual fora do plano Assistente", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.PROFESSIONAL });
    const res = await request(app)
      .get("/api/assistant/config")
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(403);
  });

  it("libera o assistente virtual no plano Assistente", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.ASSISTANT });
    const res = await request(app)
      .get("/api/assistant/config")
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(200);
  });

  it("bloqueia o widget público do assistente para estabelecimentos fora do plano Assistente", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.PROFESSIONAL });
    const res = await request(app).post(`/public/assistant/${tenant.establishment.slug}/start`).send({});
    expect(res.status).toBe(403);
  });
});

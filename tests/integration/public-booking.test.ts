import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { createService, openAllWeek, registerAndCreateEstablishment } from "../helpers/factory";
import { PlanType } from "../../src/entities/enums";

function futureDateStr(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

describe("Página pública de agendamento", () => {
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

  it("não expõe personalização (descrição/contato/endereço) no plano Essencial", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.ESSENTIAL });
    await request(app)
      .patch("/api/establishments/me")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ description: "Descrição secreta", phone: "11999999999" });

    const res = await request(app).get(`/public/establishments/${tenant.establishment.slug}`);

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe(tenant.establishment.name);
    expect(res.body.data.description).toBeUndefined();
    expect(res.body.data.phone).toBeUndefined();
  });

  it("expõe personalização completa no plano Profissional", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.PROFESSIONAL });
    await request(app)
      .patch("/api/establishments/me")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ description: "Descrição pública", phone: "11999999999" });

    const res = await request(app).get(`/public/establishments/${tenant.establishment.slug}`);

    expect(res.status).toBe(200);
    expect(res.body.data.description).toBe("Descrição pública");
    expect(res.body.data.phone).toBe("11999999999");
  });

  it("permite que um cliente final crie um agendamento sem autenticação", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken);
    const date = futureDateStr(3);

    const availabilityRes = await request(app).get(
      `/public/establishments/${tenant.establishment.slug}/availability?serviceId=${service.id}&date=${date}`
    );
    expect(availabilityRes.status).toBe(200);
    expect(availabilityRes.body.data.slots.length).toBeGreaterThan(0);

    const slot = availabilityRes.body.data.slots[0];

    const bookRes = await request(app).post(`/public/establishments/${tenant.establishment.slug}/appointments`).send({
      serviceId: service.id,
      date,
      startTime: slot.startTime,
      customerName: "Cliente Público",
      customerPhone: "11966665555",
    });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.source).toBe("public_booking");
  });

  it("retorna 404 para um slug inexistente", async () => {
    const res = await request(app).get("/public/establishments/nao-existe-123");
    expect(res.status).toBe(404);
  });
});

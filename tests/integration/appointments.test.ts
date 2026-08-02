import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { createService, openAllWeek, registerAndCreateEstablishment } from "../helpers/factory";

function futureDateStr(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

describe("Agendamentos", () => {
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

  it("cria um agendamento com sucesso identificando o cliente pelo telefone", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken);
    const date = futureDateStr(5);

    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({
        serviceId: service.id,
        date,
        startTime: "10:00",
        customerName: "Cliente Teste",
        customerPhone: "11988887777",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("scheduled");
    expect(res.body.data.source).toBe("dashboard");
  });

  it("nunca permite double-booking, mesmo em requisições concorrentes (condição de corrida)", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken, { durationMinutes: 30 });
    const date = futureDateStr(6);

    const payload = {
      serviceId: service.id,
      date,
      startTime: "11:00",
      customerName: "Concorrente",
      customerPhone: "11977776666",
    };

    // Duas requisições disparadas "ao mesmo tempo" para o mesmo horário
    const [res1, res2] = await Promise.all([
      request(app).post("/api/appointments").set("Authorization", `Bearer ${tenant.accessToken}`).send(payload),
      request(app).post("/api/appointments").set("Authorization", `Bearer ${tenant.accessToken}`).send(payload),
    ]);

    const statuses = [res1.status, res2.status].sort();
    // Uma deve ter sucesso (201) e a outra deve falhar por conflito (409)
    expect(statuses).toEqual([201, 409]);
  });

  it("rejeita a criação de agendamento em horário já ocupado", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken, { durationMinutes: 30 });
    const date = futureDateStr(7);

    const first = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "14:00", customerName: "A", customerPhone: "11900000001" });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "14:15", customerName: "B", customerPhone: "11900000002" });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("SLOT_UNAVAILABLE");
  });

  it("cancela um agendamento", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken);
    const date = futureDateStr(8);

    const created = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "09:00", customerName: "C", customerPhone: "11900000003" });

    const cancelRes = await request(app)
      .post(`/api/appointments/${created.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ reason: "Cliente desistiu" });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("cancelled");
  });

  it("permite reagendar para um novo horário livre e libera o horário antigo", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken, { durationMinutes: 30 });
    const date = futureDateStr(9);

    const created = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "10:00", customerName: "D", customerPhone: "11900000004" });

    const rescheduleRes = await request(app)
      .patch(`/api/appointments/${created.body.data.id}/reschedule`)
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ date, startTime: "16:00" });

    expect(rescheduleRes.status).toBe(200);

    // O horário antigo (10:00) deve estar livre novamente
    const another = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "10:00", customerName: "E", customerPhone: "11900000005" });

    expect(another.status).toBe(201);
  });

  it("ao concluir um agendamento, gera um registro financeiro pendente (plano Profissional)", async () => {
    const { PlanType } = await import("../../src/entities/enums");
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.PROFESSIONAL });
    await openAllWeek(app, tenant.accessToken);
    const service = await createService(app, tenant.accessToken, { price: 50 });
    const date = futureDateStr(1);

    const created = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "09:00", customerName: "F", customerPhone: "11900000006" });

    const completeRes = await request(app)
      .post(`/api/appointments/${created.body.data.id}/complete`)
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({});
    expect(completeRes.status).toBe(200);

    const financeRes = await request(app)
      .get("/api/financial/records")
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(financeRes.status).toBe(200);
    expect(financeRes.body.data.length).toBeGreaterThan(0);
    expect(financeRes.body.data[0].status).toBe("pending");
  });
});

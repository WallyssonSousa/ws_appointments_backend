import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { createService, registerAndCreateEstablishment } from "../helpers/factory";

function futureDateStr(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

describe("Motor de disponibilidade", () => {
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

  it("não retorna horários em um dia marcado como fechado", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    const service = await createService(app, tenant.accessToken);

    // Fecha todos os dias da semana
    const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isClosed: true }));
    await request(app)
      .put("/api/business-hours")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ days });

    const date = futureDateStr(3);
    const res = await request(app)
      .get(`/api/availability?serviceId=${service.id}&date=${date}`)
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.closed).toBe(true);
    expect(res.body.data.slots).toHaveLength(0);
  });

  it("respeita o horário de funcionamento configurado", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    const service = await createService(app, tenant.accessToken, { durationMinutes: 30 });

    const date = futureDateStr(4);
    const targetWeekday = new Date(`${date}T12:00:00`).getDay();

    const days = Array.from({ length: 7 }, (_, weekday) => ({
      weekday,
      isClosed: weekday !== targetWeekday,
      startTime: weekday === targetWeekday ? "10:00" : undefined,
      endTime: weekday === targetWeekday ? "11:00" : undefined,
    }));
    await request(app)
      .put("/api/business-hours")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ days });

    const res = await request(app)
      .get(`/api/availability?serviceId=${service.id}&date=${date}`)
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.closed).toBe(false);
    const times = res.body.data.slots.map((s: any) => s.startTime);
    expect(times).toContain("10:00");
    expect(times).not.toContain("11:00"); // não cabe mais um serviço de 30min às 11:00 (janela fecha às 11:00)
    expect(times.every((t: string) => t >= "10:00" && t < "11:00")).toBe(true);
  });

  it("remove da disponibilidade os horários já ocupados por agendamentos existentes", async () => {
    const tenant = await registerAndCreateEstablishment(app);
    const service = await createService(app, tenant.accessToken, { durationMinutes: 30 });
    const date = futureDateStr(5);
    const targetWeekday = new Date(`${date}T12:00:00`).getDay();

    const days = Array.from({ length: 7 }, (_, weekday) => ({
      weekday,
      isClosed: weekday !== targetWeekday,
      startTime: weekday === targetWeekday ? "09:00" : undefined,
      endTime: weekday === targetWeekday ? "12:00" : undefined,
    }));
    await request(app)
      .put("/api/business-hours")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ days });

    await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`)
      .send({ serviceId: service.id, date, startTime: "10:00", customerName: "X", customerPhone: "11911112222" });

    const res = await request(app)
      .get(`/api/availability?serviceId=${service.id}&date=${date}`)
      .set("Authorization", `Bearer ${tenant.accessToken}`);

    const times = res.body.data.slots.map((s: any) => s.startTime);
    expect(times).not.toContain("10:00");
    expect(times).toContain("09:00");
  });
});

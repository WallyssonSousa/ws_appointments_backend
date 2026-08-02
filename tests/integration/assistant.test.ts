import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { createService, openAllWeek, registerAndCreateEstablishment } from "../helpers/factory";
import { PlanType } from "../../src/entities/enums";

function futureDateStrBR(daysAhead: number): { iso: string; br: string } {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const iso = d.toISOString().slice(0, 10);
  const [, month, day] = iso.split("-");
  return { iso, br: `${day}/${month}` };
}

describe("Assistente virtual (fluxo determinístico)", () => {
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

  it("inicia uma sessão e apresenta o menu principal", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.ASSISTANT });

    const res = await request(app).post(`/public/assistant/${tenant.establishment.slug}/start`).send({});

    expect(res.status).toBe(201);
    expect(res.body.data.sessionId).toEqual(expect.any(String));
    expect(res.body.data.reply).toContain("O que você gostaria de fazer?");
  });

  it("completa um agendamento inteiro por meio da conversa", async () => {
    const tenant = await registerAndCreateEstablishment(app, { plan: PlanType.ASSISTANT });
    await openAllWeek(app, tenant.accessToken);
    await createService(app, tenant.accessToken, { name: "Corte masculino", durationMinutes: 30 });

    const start = await request(app).post(`/public/assistant/${tenant.establishment.slug}/start`).send({});
    const { sessionId } = start.body.data;

    const send = (input: string) =>
      request(app).post(`/public/assistant/${tenant.establishment.slug}/message`).send({ sessionId, input });

    // Seleciona "Agendar horário" (opção 1, já que é a primeira habilitada por padrão)
    const menuChoice = await send("1");
    expect(menuChoice.status).toBe(200);
    expect(menuChoice.body.data.reply.toLowerCase()).toContain("escolha o serviço");

    const serviceChoice = await send("1");
    expect(serviceChoice.body.data.reply.toLowerCase()).toContain("informe a data");

    const { br } = futureDateStrBR(5);
    const dateChoice = await send(br);
    expect(dateChoice.status).toBe(200);
    expect(dateChoice.body.data.reply).toMatch(/horários disponíveis/i);

    const timeChoice = await send("1");
    expect(timeChoice.body.data.reply.toLowerCase()).toContain("qual o seu nome");

    const nameChoice = await send("Cliente do Assistente");
    expect(nameChoice.body.data.reply.toLowerCase()).toContain("telefone");

    const phoneChoice = await send("11955554444");
    expect(phoneChoice.body.data.reply.toLowerCase()).toContain("confirme seu agendamento");

    const confirm = await send("sim");
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.reply.toLowerCase()).toContain("confirmado");

    // Verifica que o agendamento foi realmente criado no sistema
    const appointments = await request(app)
      .get("/api/appointments")
      .set("Authorization", `Bearer ${tenant.accessToken}`);
    expect(appointments.body.data.length).toBe(1);
    expect(appointments.body.data[0].source).toBe("assistant");
  });
});

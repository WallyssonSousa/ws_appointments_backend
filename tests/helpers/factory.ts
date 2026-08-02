import { Express } from "express";
import request from "supertest";
import { PlanType } from "../../src/entities/enums";

let counter = 0;

export async function registerAndCreateEstablishment(
  app: Express,
  opts: { plan?: PlanType; name?: string } = {}
) {
  counter += 1;
  const email = `owner${counter}.${Date.now()}@example.com`;

  const registerRes = await request(app).post("/api/auth/register").send({
    name: `Dono Teste ${counter}`,
    email,
    password: "SenhaForte123",
  });

  const accessToken: string = registerRes.body.data.accessToken;
  const refreshToken: string = registerRes.body.data.refreshToken;

  const establishmentRes = await request(app)
    .post("/api/establishments")
    .set("Authorization", `Bearer ${accessToken}`)
    .send({ name: opts.name ?? `Estabelecimento Teste ${counter}` });

  let establishment = establishmentRes.body.data;

  if (opts.plan && opts.plan !== PlanType.FREE) {
    const planRes = await request(app)
      .patch("/api/establishments/me/plan")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ plan: opts.plan });
    establishment = planRes.body.data;
  }

  return { accessToken, refreshToken, establishment, email };
}

export async function createService(
  app: Express,
  accessToken: string,
  overrides: Partial<{ name: string; price: number; durationMinutes: number }> = {}
) {
  const res = await request(app)
    .post("/api/services")
    .set("Authorization", `Bearer ${accessToken}`)
    .send({
      name: overrides.name ?? "Corte masculino",
      price: overrides.price ?? 35,
      durationMinutes: overrides.durationMinutes ?? 30,
    });
  return res.body.data;
}

/** Configura o estabelecimento com horário de funcionamento amplo (todos os dias, 00:00-23:45) para simplificar testes de disponibilidade. */
export async function openAllWeek(app: Express, accessToken: string) {
  const days = Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    isClosed: false,
    startTime: "00:00",
    endTime: "23:45",
  }));
  await request(app).put("/api/business-hours").set("Authorization", `Bearer ${accessToken}`).send({ days });
}

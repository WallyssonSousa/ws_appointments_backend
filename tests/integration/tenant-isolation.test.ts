import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";
import { createService, registerAndCreateEstablishment } from "../helpers/factory";

describe("Isolamento multi-tenant", () => {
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

  it("um estabelecimento não consegue ver serviços de outro estabelecimento", async () => {
    const tenantA = await registerAndCreateEstablishment(app);
    const tenantB = await registerAndCreateEstablishment(app);

    const serviceA = await createService(app, tenantA.accessToken, { name: "Serviço A" });

    const getFromB = await request(app)
      .get(`/api/services/${serviceA.id}`)
      .set("Authorization", `Bearer ${tenantB.accessToken}`);

    expect(getFromB.status).toBe(404);
  });

  it("um estabelecimento não consegue editar ou excluir serviços de outro estabelecimento", async () => {
    const tenantA = await registerAndCreateEstablishment(app);
    const tenantB = await registerAndCreateEstablishment(app);
    const serviceA = await createService(app, tenantA.accessToken);

    const patchRes = await request(app)
      .patch(`/api/services/${serviceA.id}`)
      .set("Authorization", `Bearer ${tenantB.accessToken}`)
      .send({ name: "Hackeado" });
    expect(patchRes.status).toBe(404);

    const deleteRes = await request(app)
      .delete(`/api/services/${serviceA.id}`)
      .set("Authorization", `Bearer ${tenantB.accessToken}`);
    expect(deleteRes.status).toBe(404);
  });

  it("a listagem de serviços retorna apenas os do próprio estabelecimento", async () => {
    const tenantA = await registerAndCreateEstablishment(app);
    const tenantB = await registerAndCreateEstablishment(app);

    await createService(app, tenantA.accessToken, { name: "Serviço do A" });
    await createService(app, tenantB.accessToken, { name: "Serviço do B" });

    const listA = await request(app).get("/api/services").set("Authorization", `Bearer ${tenantA.accessToken}`);

    expect(listA.status).toBe(200);
    expect(listA.body.data).toHaveLength(1);
    expect(listA.body.data[0].name).toBe("Serviço do A");
  });

  it("o cabeçalho x-establishment-id não permite acessar estabelecimento de outro dono", async () => {
    const tenantA = await registerAndCreateEstablishment(app);
    const tenantB = await registerAndCreateEstablishment(app);

    const res = await request(app)
      .get("/api/establishments/me")
      .set("Authorization", `Bearer ${tenantB.accessToken}`)
      .set("x-establishment-id", tenantA.establishment.id);

    // Como o establishment de A não pertence a B, o middleware deve rejeitar
    expect(res.status).toBe(404);
  });
});

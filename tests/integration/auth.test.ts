import { Express } from "express";
import request from "supertest";
import { buildTestApp } from "../helpers/app";
import { initTestDatabase, clearTestDatabase, closeTestDatabase } from "../helpers/db";

describe("Auth", () => {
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

  it("registra um novo usuário e retorna tokens", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Maria Teste",
      email: "maria@example.com",
      password: "SenhaForte123",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.body.data.refreshToken).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe("maria@example.com");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("não permite registrar duas contas com o mesmo e-mail", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Maria",
      email: "duplicado@example.com",
      password: "SenhaForte123",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Maria 2",
      email: "duplicado@example.com",
      password: "OutraSenha123",
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("autentica com credenciais válidas", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Login Teste",
      email: "login@example.com",
      password: "SenhaForte123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "login@example.com",
      password: "SenhaForte123",
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
  });

  it("rejeita login com senha incorreta", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Login Teste 2",
      email: "login2@example.com",
      password: "SenhaForte123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "login2@example.com",
      password: "SenhaErrada",
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("bloqueia acesso a rota protegida sem token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("permite acessar /me com token válido e renovar via refresh token", async () => {
    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Refresh Teste",
      email: "refresh@example.com",
      password: "SenhaForte123",
    });

    const { accessToken, refreshToken } = registerRes.body.data;

    const meRes = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("refresh@example.com");

    const refreshRes = await request(app).post("/api/auth/refresh").send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toEqual(expect.any(String));

    // O refresh token antigo deve ter sido revogado (rotação de tokens)
    const reuseRes = await request(app).post("/api/auth/refresh").send({ refreshToken });
    expect(reuseRes.status).toBe(401);
  });
});

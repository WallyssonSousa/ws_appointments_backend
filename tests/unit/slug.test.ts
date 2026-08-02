import { slugify } from "../../src/utils/slug";

describe("slugify", () => {
  it("remove acentos e converte para minúsculas", () => {
    expect(slugify("Barbearia São João")).toBe("barbearia-sao-joao");
  });

  it("remove caracteres especiais", () => {
    expect(slugify("Studio Bella & Cia!")).toBe("studio-bella-cia");
  });

  it("colapsa espaços múltiplos em um único hífen", () => {
    expect(slugify("Nome   Com   Espaços")).toBe("nome-com-espacos");
  });

  it("remove hífens nas extremidades", () => {
    expect(slugify("  -Teste-  ")).toBe("teste");
  });
});

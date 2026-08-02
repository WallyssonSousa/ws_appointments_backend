import {
  addMinutes,
  getWeekdayForDate,
  localToUtc,
  minutesToTimeStr,
  timeStrToMinutes,
  utcToLocalTime,
} from "../../src/utils/date";

describe("date utils", () => {
  const TZ = "America/Sao_Paulo";

  it("converte horário local para UTC considerando o timezone do estabelecimento", () => {
    // América/São Paulo está UTC-3 (sem horário de verão desde 2019)
    const utc = localToUtc("2026-08-10", "09:00", TZ);
    expect(utc.toISOString()).toBe("2026-08-10T12:00:00.000Z");
  });

  it("converte de volta UTC para horário local", () => {
    const utc = localToUtc("2026-08-10", "14:30", TZ);
    expect(utcToLocalTime(utc, TZ)).toBe("14:30");
  });

  it("calcula corretamente o dia da semana considerando o timezone", () => {
    // 2026-08-10 é uma segunda-feira
    expect(getWeekdayForDate("2026-08-10", TZ)).toBe(1);
    // 2026-08-16 é um domingo
    expect(getWeekdayForDate("2026-08-16", TZ)).toBe(0);
  });

  it("converte strings de horário para minutos e vice-versa", () => {
    expect(timeStrToMinutes("09:30")).toBe(570);
    expect(minutesToTimeStr(570)).toBe("09:30");
    expect(timeStrToMinutes("00:00")).toBe(0);
    expect(minutesToTimeStr(0)).toBe("00:00");
  });

  it("soma minutos a uma data", () => {
    const base = new Date("2026-08-10T12:00:00.000Z");
    const result = addMinutes(base, 45);
    expect(result.toISOString()).toBe("2026-08-10T12:45:00.000Z");
  });
});

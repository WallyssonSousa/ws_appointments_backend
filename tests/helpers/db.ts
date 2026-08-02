import { AppDataSource } from "../../src/database/data-source";

const TABLES = [
  "finance_records",
  "appointments",
  "assistant_sessions",
  "assistant_configs",
  "schedule_exceptions",
  "business_hours",
  "customers",
  "services",
  "establishments",
  "password_reset_tokens",
  "refresh_tokens",
  "users",
];

export async function initTestDatabase() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const pending = await AppDataSource.showMigrations();
  if (pending) {
    await AppDataSource.runMigrations();
  }
}

export async function clearTestDatabase() {
  const runner = AppDataSource.createQueryRunner();
  await runner.query(`TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`);
  await runner.release();
}

export async function closeTestDatabase() {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}

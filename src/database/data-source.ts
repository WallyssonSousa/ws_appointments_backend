import "reflect-metadata";
import { DataSource } from "typeorm";
import { env, isTest } from "../config/env";
import {
  User,
  RefreshToken,
  PasswordResetToken,
  Establishment,
  Service,
  Customer,
  BusinessHour,
  ScheduleException,
  Appointment,
  FinanceRecord,
  AssistantConfig,
  AssistantSession,
} from "../entities";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  username: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
  synchronize: false,
  logging: isTest ? false : ["error", "warn"],
  entities: [
    User,
    RefreshToken,
    PasswordResetToken,
    Establishment,
    Service,
    Customer,
    BusinessHour,
    ScheduleException,
    Appointment,
    FinanceRecord,
    AssistantConfig,
    AssistantSession,
  ],
  migrations: [__dirname + "/migrations/*.{ts,js}"],
  migrationsTableName: "migrations",
});

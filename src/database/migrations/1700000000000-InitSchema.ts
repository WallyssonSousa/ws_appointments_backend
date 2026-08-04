import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1700000000000 implements MigrationInterface {
  name = "InitSchema1700000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "btree_gist"`);

    // ================= ENUM TYPES =================
    await queryRunner.query(`CREATE TYPE "establishments_plan_enum" AS ENUM ('free','essential','professional','assistant')`);
    await queryRunner.query(`CREATE TYPE "appointments_status_enum" AS ENUM ('scheduled','confirmed','completed','cancelled','no_show')`);
    await queryRunner.query(`CREATE TYPE "appointments_source_enum" AS ENUM ('dashboard','public_booking','assistant')`);
    await queryRunner.query(`CREATE TYPE "finance_records_status_enum" AS ENUM ('pending','paid','cancelled')`);
    await queryRunner.query(`CREATE TYPE "finance_records_payment_method_enum" AS ENUM ('cash','pix','debit','credit','other')`);
    await queryRunner.query(`CREATE TYPE "schedule_exceptions_type_enum" AS ENUM ('closed_day','closed_period','custom_hours')`);

    // ================= USERS =================
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(150) NOT NULL,
        "email" varchar(180) NOT NULL,
        "password_hash" varchar NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_email" ON "users" ("email")`);

    // ================= REFRESH TOKENS =================
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" varchar NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "revoked" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_refresh_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_refresh_tokens_token_hash" ON "refresh_tokens" ("token_hash")`);

    // ================= PASSWORD RESET TOKENS =================
    await queryRunner.query(`
      CREATE TABLE "password_reset_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" varchar NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "used" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_password_reset_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "FK_password_reset_tokens_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_password_reset_tokens_token_hash" ON "password_reset_tokens" ("token_hash")`);

    // ================= ESTABLISHMENTS =================
    await queryRunner.query(`
      CREATE TABLE "establishments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "owner_id" uuid NOT NULL,
        "name" varchar(150) NOT NULL,
        "slug" varchar(180) NOT NULL,
        "description" text,
        "logo_url" varchar,
        "cover_image_url" varchar,
        "phone" varchar(30),
        "email" varchar(180),
        "address" varchar(255),
        "city" varchar(100),
        "state" varchar(60),
        "zip_code" varchar(20),
        "timezone" varchar(60) NOT NULL DEFAULT 'America/Sao_Paulo',
        "primary_color" varchar(20) NOT NULL DEFAULT '#111827',
        "secondary_color" varchar(20) NOT NULL DEFAULT '#6366F1',
        "plan" "establishments_plan_enum" NOT NULL DEFAULT 'free',
        "plan_expires_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_establishments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_establishments_owner" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_establishments_slug" ON "establishments" ("slug")`);
    await queryRunner.query(`CREATE INDEX "IDX_establishments_owner_id" ON "establishments" ("owner_id")`);

    // ================= SERVICES =================
    await queryRunner.query(`
      CREATE TABLE "services" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "name" varchar(150) NOT NULL,
        "description" text,
        "price" decimal(10,2) NOT NULL,
        "duration_minutes" int NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_services" PRIMARY KEY ("id"),
        CONSTRAINT "FK_services_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_services_establishment_id" ON "services" ("establishment_id")`);

    // ================= CUSTOMERS =================
    await queryRunner.query(`
      CREATE TABLE "customers" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "name" varchar(150) NOT NULL,
        "phone" varchar(30) NOT NULL,
        "email" varchar(180),
        "notes" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_customers" PRIMARY KEY ("id"),
        CONSTRAINT "FK_customers_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_customers_establishment_id" ON "customers" ("establishment_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_customers_establishment_id_phone" ON "customers" ("establishment_id", "phone")`);

    // ================= BUSINESS HOURS =================
    await queryRunner.query(`
      CREATE TABLE "business_hours" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "weekday" int NOT NULL,
        "is_closed" boolean NOT NULL DEFAULT false,
        "start_time" varchar(5),
        "end_time" varchar(5),
        "break_start" varchar(5),
        "break_end" varchar(5),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_business_hours" PRIMARY KEY ("id"),
        CONSTRAINT "FK_business_hours_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_business_hours_establishment_weekday" ON "business_hours" ("establishment_id", "weekday")`);

    // ================= SCHEDULE EXCEPTIONS =================
    await queryRunner.query(`
      CREATE TABLE "schedule_exceptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "date" date NOT NULL,
        "type" "schedule_exceptions_type_enum" NOT NULL,
        "start_time" varchar(5),
        "end_time" varchar(5),
        "reason" varchar(255),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_schedule_exceptions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_schedule_exceptions_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_schedule_exceptions_establishment_date" ON "schedule_exceptions" ("establishment_id", "date")`);

    // ================= APPOINTMENTS =================
    await queryRunner.query(`
      CREATE TABLE "appointments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "customer_id" uuid NOT NULL,
        "service_id" uuid NOT NULL,
        "start_at" timestamptz NOT NULL,
        "end_at" timestamptz NOT NULL,
        "status" "appointments_status_enum" NOT NULL DEFAULT 'scheduled',
        "notes" text,
        "source" "appointments_source_enum" NOT NULL DEFAULT 'dashboard',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_appointments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_appointments_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointments_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_appointments_service" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_appointments_establishment_id" ON "appointments" ("establishment_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_appointments_establishment_start" ON "appointments" ("establishment_id", "start_at")`);
    await queryRunner.query(`CREATE INDEX "IDX_appointments_customer_id" ON "appointments" ("customer_id")`);

    // Garante, em nível de banco de dados, que nunca existam dois
    // agendamentos ativos (status <> 'cancelled') com intervalos de tempo
    // sobrepostos para o mesmo estabelecimento. Isso elimina definitivamente
    // a condição de corrida de double-booking, mesmo sob alta concorrência,
    // independentemente de qualquer checagem feita na camada de aplicação.
    await queryRunner.query(`
      ALTER TABLE "appointments"
      ADD CONSTRAINT "EXCL_appointments_no_overlap"
      EXCLUDE USING gist (
        "establishment_id" WITH =,
        tstzrange("start_at", "end_at") WITH &&
      )
      WHERE ("status" <> 'cancelled')
    `);

    // ================= FINANCE RECORDS =================
    await queryRunner.query(`
      CREATE TABLE "finance_records" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "appointment_id" uuid,
        "amount" decimal(10,2) NOT NULL,
        "status" "finance_records_status_enum" NOT NULL DEFAULT 'pending',
        "payment_method" "finance_records_payment_method_enum",
        "paid_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_finance_records" PRIMARY KEY ("id"),
        CONSTRAINT "FK_finance_records_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_finance_records_appointment" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE SET NULL,
        CONSTRAINT "UQ_finance_records_appointment" UNIQUE ("appointment_id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_finance_records_establishment_id" ON "finance_records" ("establishment_id")`);

    // ================= ASSISTANT CONFIGS =================
    await queryRunner.query(`
      CREATE TABLE "assistant_configs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "welcome_message" text NOT NULL DEFAULT 'Olá! 👋 Como podemos ajudar você hoje?',
        "closing_message" text NOT NULL DEFAULT 'Obrigado pelo contato! Até logo. 👋',
        "confirmation_message" text NOT NULL DEFAULT 'Seu agendamento foi confirmado com sucesso! ✅',
        "cancellation_message" text NOT NULL DEFAULT 'Seu agendamento foi cancelado. Se precisar, é só chamar novamente.',
        "rescheduling_message" text NOT NULL DEFAULT 'Vamos reagendar seu horário. Escolha uma nova data.',
        "closed_message" text NOT NULL DEFAULT 'No momento estamos fechados. Consulte nosso horário de funcionamento.',
        "fallback_message" text NOT NULL DEFAULT 'Desculpe, não entendi. Vamos tentar de novo?',
        "enabled_options" jsonb NOT NULL DEFAULT '["BOOKING","SERVICES","PRICES","BUSINESS_HOURS","ADDRESS","CONTACT"]',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assistant_configs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_assistant_configs_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_assistant_configs_establishment" UNIQUE ("establishment_id")
      )
    `);

    // ================= ASSISTANT SESSIONS =================
    await queryRunner.query(`
      CREATE TABLE "assistant_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL,
        "customer_id" uuid,
        "session_id" varchar NOT NULL,
        "current_state" varchar(60) NOT NULL DEFAULT 'START',
        "context" jsonb NOT NULL DEFAULT '{}',
        "expires_at" timestamptz NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_assistant_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_assistant_sessions_establishment" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_assistant_sessions_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_assistant_sessions_session_id" ON "assistant_sessions" ("session_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "assistant_sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "assistant_configs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "finance_records"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "appointments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "schedule_exceptions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "business_hours"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "customers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "services"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "establishments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "password_reset_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);

    await queryRunner.query(`DROP TYPE IF EXISTS "schedule_exceptions_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "finance_records_payment_method_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "finance_records_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "appointments_source_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "appointments_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "establishments_plan_enum"`);
  }
}

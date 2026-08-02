import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Establishment } from "./Establishment";

@Entity("assistant_configs")
export class AssistantConfig {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index({ unique: true })
  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @OneToOne(() => Establishment, (establishment) => establishment.assistantConfig, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  @Column({
    name: "welcome_message",
    type: "text",
    default: "Olá! 👋 Como podemos ajudar você hoje?",
  })
  welcomeMessage!: string;

  @Column({
    name: "closing_message",
    type: "text",
    default: "Obrigado pelo contato! Até logo. 👋",
  })
  closingMessage!: string;

  @Column({
    name: "confirmation_message",
    type: "text",
    default: "Seu agendamento foi confirmado com sucesso! ✅",
  })
  confirmationMessage!: string;

  @Column({
    name: "cancellation_message",
    type: "text",
    default: "Seu agendamento foi cancelado. Se precisar, é só chamar novamente.",
  })
  cancellationMessage!: string;

  @Column({
    name: "rescheduling_message",
    type: "text",
    default: "Vamos reagendar seu horário. Escolha uma nova data.",
  })
  reschedulingMessage!: string;

  @Column({
    name: "closed_message",
    type: "text",
    default: "No momento estamos fechados. Consulte nosso horário de funcionamento.",
  })
  closedMessage!: string;

  @Column({
    name: "fallback_message",
    type: "text",
    default: "Desculpe, não entendi. Vamos tentar de novo?",
  })
  fallbackMessage!: string;

  /**
   * Opções habilitadas no menu principal do assistente.
   * Ex: ["BOOKING","SERVICES","PRICES","BUSINESS_HOURS","ADDRESS","CONTACT"]
   */
  @Column({ name: "enabled_options", type: "jsonb", default: () => `'["BOOKING","SERVICES","PRICES","BUSINESS_HOURS","ADDRESS","CONTACT"]'` })
  enabledOptions!: string[];

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

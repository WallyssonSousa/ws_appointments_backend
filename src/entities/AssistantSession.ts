import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Establishment } from "./Establishment";
import { Customer } from "./Customer";

export interface AssistantSessionContext {
  serviceId?: string;
  serviceName?: string;
  date?: string;
  selectedSlot?: string;
  customerName?: string;
  customerPhone?: string;
  appointmentId?: string;
  [key: string]: unknown;
}

@Entity("assistant_sessions")
export class AssistantSession {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @ManyToOne(() => Establishment, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  @Column({ name: "customer_id", type: "uuid", nullable: true })
  customerId!: string | null;

  @ManyToOne(() => Customer, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "customer_id" })
  customer!: Customer | null;

  @Index({ unique: true })
  @Column({ name: "session_id", type: "varchar" })
  sessionId!: string;

  @Column({ name: "current_state", type: "varchar", length: 60, default: "START" })
  currentState!: string;

  @Column({ type: "jsonb", default: () => `'{}'` })
  context!: AssistantSessionContext;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

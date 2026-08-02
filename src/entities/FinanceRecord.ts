import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Establishment } from "./Establishment";
import { Appointment } from "./Appointment";
import { FinanceStatus, PaymentMethod } from "./enums";

@Entity("finance_records")
export class FinanceRecord {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @ManyToOne(() => Establishment, (establishment) => establishment.financeRecords, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  @Column({ name: "appointment_id", type: "uuid", nullable: true })
  appointmentId!: string | null;

  @OneToOne(() => Appointment, (appointment) => appointment.financeRecord, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "appointment_id" })
  appointment!: Appointment | null;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount!: string;

  @Column({ type: "enum", enum: FinanceStatus, default: FinanceStatus.PENDING })
  status!: FinanceStatus;

  @Column({ name: "payment_method", type: "enum", enum: PaymentMethod, nullable: true })
  paymentMethod!: PaymentMethod | null;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paidAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

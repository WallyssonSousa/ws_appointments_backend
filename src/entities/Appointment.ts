import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Establishment } from "./Establishment";
import { Customer } from "./Customer";
import { Service } from "./Service";
import { AppointmentSource, AppointmentStatus } from "./enums";
import { FinanceRecord } from "./FinanceRecord";

@Entity("appointments")
@Index(["establishmentId", "startAt"])
export class Appointment {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @ManyToOne(() => Establishment, (establishment) => establishment.appointments, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  @Column({ name: "customer_id", type: "uuid" })
  customerId!: string;

  @ManyToOne(() => Customer, { onDelete: "CASCADE" })
  @JoinColumn({ name: "customer_id" })
  customer!: Customer;

  @Column({ name: "service_id", type: "uuid" })
  serviceId!: string;

  @ManyToOne(() => Service, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "service_id" })
  service!: Service;

  @Column({ name: "start_at", type: "timestamptz" })
  startAt!: Date;

  @Column({ name: "end_at", type: "timestamptz" })
  endAt!: Date;

  @Column({ type: "enum", enum: AppointmentStatus, default: AppointmentStatus.SCHEDULED })
  status!: AppointmentStatus;

  @Column({ type: "text", nullable: true })
  notes!: string | null;

  @Column({ type: "enum", enum: AppointmentSource, default: AppointmentSource.DASHBOARD })
  source!: AppointmentSource;

  @OneToOne(() => FinanceRecord, (record) => record.appointment)
  financeRecord!: FinanceRecord | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

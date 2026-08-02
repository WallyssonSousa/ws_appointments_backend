import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "./User";
import { PlanType } from "./enums";
import { Service } from "./Service";
import { Customer } from "./Customer";
import { Appointment } from "./Appointment";
import { BusinessHour } from "./BusinessHour";
import { ScheduleException } from "./ScheduleException";
import { FinanceRecord } from "./FinanceRecord";
import { AssistantConfig } from "./AssistantConfig";

@Entity("establishments")
export class Establishment {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "owner_id", type: "uuid" })
  ownerId!: string;

  @ManyToOne(() => User, (user) => user.establishments, { onDelete: "CASCADE" })
  @JoinColumn({ name: "owner_id" })
  owner!: User;

  @Column({ type: "varchar", length: 150 })
  name!: string;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 180 })
  slug!: string;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column({ name: "logo_url", type: "varchar", nullable: true })
  logoUrl!: string | null;

  @Column({ name: "cover_image_url", type: "varchar", nullable: true })
  coverImageUrl!: string | null;

  @Column({ type: "varchar", length: 30, nullable: true })
  phone!: string | null;

  @Column({ type: "varchar", length: 180, nullable: true })
  email!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  address!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  city!: string | null;

  @Column({ type: "varchar", length: 60, nullable: true })
  state!: string | null;

  @Column({ name: "zip_code", type: "varchar", length: 20, nullable: true })
  zipCode!: string | null;

  @Column({ type: "varchar", length: 60, default: "America/Sao_Paulo" })
  timezone!: string;

  @Column({ name: "primary_color", type: "varchar", length: 20, default: "#111827" })
  primaryColor!: string;

  @Column({ name: "secondary_color", type: "varchar", length: 20, default: "#6366F1" })
  secondaryColor!: string;

  @Column({ type: "enum", enum: PlanType, default: PlanType.FREE })
  plan!: PlanType;

  @Column({ name: "plan_expires_at", type: "timestamptz", nullable: true })
  planExpiresAt!: Date | null;

  @OneToMany(() => Service, (service) => service.establishment)
  services!: Service[];

  @OneToMany(() => Customer, (customer) => customer.establishment)
  customers!: Customer[];

  @OneToMany(() => Appointment, (appointment) => appointment.establishment)
  appointments!: Appointment[];

  @OneToMany(() => BusinessHour, (bh) => bh.establishment)
  businessHours!: BusinessHour[];

  @OneToMany(() => ScheduleException, (ex) => ex.establishment)
  scheduleExceptions!: ScheduleException[];

  @OneToMany(() => FinanceRecord, (fr) => fr.establishment)
  financeRecords!: FinanceRecord[];

  @OneToOne(() => AssistantConfig, (config) => config.establishment)
  assistantConfig!: AssistantConfig;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

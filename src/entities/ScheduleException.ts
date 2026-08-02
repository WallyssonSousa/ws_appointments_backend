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
import { ScheduleExceptionType } from "./enums";

/**
 * Bloqueios/exceções pontuais na agenda: dia fechado, período bloqueado
 * dentro de um dia normalmente aberto, ou horário customizado num dia.
 */
@Entity("schedule_exceptions")
@Index(["establishmentId", "date"])
export class ScheduleException {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @ManyToOne(() => Establishment, (establishment) => establishment.scheduleExceptions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  /** Data local (YYYY-MM-DD) do estabelecimento */
  @Column({ type: "date" })
  date!: string;

  @Column({ type: "enum", enum: ScheduleExceptionType })
  type!: ScheduleExceptionType;

  /** Usado quando type = closed_period ou custom_hours */
  @Column({ name: "start_time", type: "varchar", length: 5, nullable: true })
  startTime!: string | null;

  @Column({ name: "end_time", type: "varchar", length: 5, nullable: true })
  endTime!: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  reason!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

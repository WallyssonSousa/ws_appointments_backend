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

/**
 * Uma linha por dia da semana (0=domingo ... 6=sábado) por estabelecimento.
 */
@Entity("business_hours")
@Index(["establishmentId", "weekday"], { unique: true })
export class BusinessHour {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "establishment_id", type: "uuid" })
  establishmentId!: string;

  @ManyToOne(() => Establishment, (establishment) => establishment.businessHours, { onDelete: "CASCADE" })
  @JoinColumn({ name: "establishment_id" })
  establishment!: Establishment;

  /** 0 = domingo, 1 = segunda ... 6 = sábado */
  @Column({ type: "int" })
  weekday!: number;

  @Column({ name: "is_closed", type: "boolean", default: false })
  isClosed!: boolean;

  /** Horário no formato HH:mm, hora local do estabelecimento */
  @Column({ name: "start_time", type: "varchar", length: 5, nullable: true })
  startTime!: string | null;

  @Column({ name: "end_time", type: "varchar", length: 5, nullable: true })
  endTime!: string | null;

  /** Intervalo opcional (ex: almoço) */
  @Column({ name: "break_start", type: "varchar", length: 5, nullable: true })
  breakStart!: string | null;

  @Column({ name: "break_end", type: "varchar", length: 5, nullable: true })
  breakEnd!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

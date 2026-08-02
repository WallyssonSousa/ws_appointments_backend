import { AppDataSource } from "../../database/data-source";
import { FinanceRecord } from "../../entities/FinanceRecord";
import { FinanceStatus } from "../../entities/enums";
import { getOffset } from "../../shared/pagination";
import { ListFinanceQuery } from "./financial.schemas";

export const FinancialRepository = {
  repo: () => AppDataSource.getRepository(FinanceRecord),

  findByIdForEstablishment(id: string, establishmentId: string) {
    return FinancialRepository.repo().findOne({
      where: { id, establishmentId },
      relations: { appointment: { customer: true, service: true } },
    });
  },

  findByAppointmentId(appointmentId: string) {
    return FinancialRepository.repo().findOne({ where: { appointmentId } });
  },

  async create(establishmentId: string, data: Partial<FinanceRecord>) {
    const repo = FinancialRepository.repo();
    const record = repo.create({ ...data, establishmentId });
    return repo.save(record);
  },

  async update(id: string, establishmentId: string, data: Partial<FinanceRecord>) {
    await FinancialRepository.repo().update({ id, establishmentId }, data);
    return FinancialRepository.findByIdForEstablishment(id, establishmentId);
  },

  async list(establishmentId: string, query: ListFinanceQuery) {
    const qb = FinancialRepository.repo()
      .createQueryBuilder("fr")
      .leftJoinAndSelect("fr.appointment", "appointment")
      .leftJoinAndSelect("appointment.customer", "customer")
      .leftJoinAndSelect("appointment.service", "service")
      .where("fr.establishment_id = :establishmentId", { establishmentId });

    if (query.status) qb.andWhere("fr.status = :status", { status: query.status });
    if (query.from && query.to) {
      qb.andWhere("fr.created_at BETWEEN :from AND :to", {
        from: `${query.from}T00:00:00.000Z`,
        to: `${query.to}T23:59:59.999Z`,
      });
    }

    qb.orderBy("fr.created_at", "DESC")
      .skip(getOffset(query.page, query.limit))
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  },

  async getSummary(establishmentId: string, from?: string, to?: string) {
    const qb = FinancialRepository.repo()
      .createQueryBuilder("fr")
      .where("fr.establishment_id = :establishmentId", { establishmentId });

    if (from && to) {
      qb.andWhere("fr.created_at BETWEEN :from AND :to", {
        from: `${from}T00:00:00.000Z`,
        to: `${to}T23:59:59.999Z`,
      });
    }

    const records = await qb.getMany();

    const paid = records.filter((r) => r.status === FinanceStatus.PAID);
    const pending = records.filter((r) => r.status === FinanceStatus.PENDING);
    const cancelled = records.filter((r) => r.status === FinanceStatus.CANCELLED);

    const sum = (list: FinanceRecord[]) => list.reduce((acc, r) => acc + Number(r.amount), 0);

    const totalReceived = sum(paid);
    const totalPending = sum(pending);
    const totalCancelled = sum(cancelled);
    const averageTicket = paid.length > 0 ? totalReceived / paid.length : 0;

    return {
      totalReceived: Number(totalReceived.toFixed(2)),
      totalPending: Number(totalPending.toFixed(2)),
      totalCancelled: Number(totalCancelled.toFixed(2)),
      appointmentsCount: records.length,
      paidCount: paid.length,
      averageTicket: Number(averageTicket.toFixed(2)),
    };
  },
};

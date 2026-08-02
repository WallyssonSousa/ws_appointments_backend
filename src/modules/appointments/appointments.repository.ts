import { AppDataSource } from "../../database/data-source";
import { Appointment } from "../../entities/Appointment";
import { getOffset, parseSort } from "../../shared/pagination";
import { ListAppointmentsQuery } from "./appointments.schemas";

const SORTABLE_FIELDS = ["startAt", "createdAt", "status"];

export const AppointmentsRepository = {
  repo: () => AppDataSource.getRepository(Appointment),

  async list(establishmentId: string, query: ListAppointmentsQuery) {
    const { field, direction } = parseSort(query.sort, SORTABLE_FIELDS, "startAt");

    const qb = AppointmentsRepository.repo()
      .createQueryBuilder("a")
      .leftJoinAndSelect("a.customer", "customer")
      .leftJoinAndSelect("a.service", "service")
      .where("a.establishment_id = :establishmentId", { establishmentId });

    if (query.from && query.to) {
      qb.andWhere("a.start_at BETWEEN :from AND :to", {
        from: `${query.from}T00:00:00.000Z`,
        to: `${query.to}T23:59:59.999Z`,
      });
    }
    if (query.status) qb.andWhere("a.status = :status", { status: query.status });
    if (query.customerId) qb.andWhere("a.customer_id = :customerId", { customerId: query.customerId });
    if (query.serviceId) qb.andWhere("a.service_id = :serviceId", { serviceId: query.serviceId });

    qb.orderBy(`a.${field}`, direction)
      .skip(getOffset(query.page, query.limit))
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  },

  findByIdForEstablishment(id: string, establishmentId: string) {
    return AppointmentsRepository.repo().findOne({
      where: { id, establishmentId },
      relations: { customer: true, service: true },
    });
  },

  async create(establishmentId: string, data: Partial<Appointment>) {
    const repo = AppointmentsRepository.repo();
    const appointment = repo.create({ ...data, establishmentId });
    return repo.save(appointment);
  },

  async update(id: string, establishmentId: string, data: Partial<Appointment>) {
    await AppointmentsRepository.repo().update({ id, establishmentId }, data);
    return AppointmentsRepository.findByIdForEstablishment(id, establishmentId);
  },

  findOverlappingCount(establishmentId: string, startAt: Date, endAt: Date, excludeId?: string) {
    const qb = AppointmentsRepository.repo()
      .createQueryBuilder("a")
      .where("a.establishment_id = :establishmentId", { establishmentId })
      .andWhere("a.status <> 'cancelled'")
      .andWhere("a.start_at < :endAt AND a.end_at > :startAt", { startAt, endAt });
    if (excludeId) qb.andWhere("a.id <> :excludeId", { excludeId });
    return qb.getCount();
  },
};

import { ILike } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { Service } from "../../entities/Service";
import { getOffset, parseSort } from "../../shared/pagination";
import { ListServicesQuery } from "./services.schemas";

const SORTABLE_FIELDS = ["name", "price", "durationMinutes", "createdAt"];

export const ServicesRepository = {
  repo: () => AppDataSource.getRepository(Service),

  async list(establishmentId: string, query: ListServicesQuery) {
    const { field, direction } = parseSort(query.sort, SORTABLE_FIELDS, "createdAt");

    const [items, total] = await ServicesRepository.repo().findAndCount({
      where: {
        establishmentId,
        ...(query.search ? { name: ILike(`%${query.search}%`) } : {}),
        ...(query.active !== undefined ? { active: query.active } : {}),
      },
      order: { [field]: direction } as any,
      skip: getOffset(query.page, query.limit),
      take: query.limit,
    });

    return { items, total };
  },

  findByIdForEstablishment(id: string, establishmentId: string) {
    return ServicesRepository.repo().findOne({ where: { id, establishmentId } });
  },

  async create(establishmentId: string, data: Partial<Service>) {
    const repo = ServicesRepository.repo();
    const service = repo.create({ ...data, establishmentId });
    return repo.save(service);
  },

  async update(id: string, establishmentId: string, data: Partial<Service>) {
    await ServicesRepository.repo().update({ id, establishmentId }, data);
    return ServicesRepository.findByIdForEstablishment(id, establishmentId);
  },

  async delete(id: string, establishmentId: string) {
    const result = await ServicesRepository.repo().delete({ id, establishmentId });
    return (result.affected ?? 0) > 0;
  },
};

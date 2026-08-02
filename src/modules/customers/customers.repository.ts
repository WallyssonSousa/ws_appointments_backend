import { ILike } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { Customer } from "../../entities/Customer";
import { getOffset, parseSort } from "../../shared/pagination";
import { ListCustomersQuery } from "./customers.schemas";

const SORTABLE_FIELDS = ["name", "phone", "createdAt"];

export const CustomersRepository = {
  repo: () => AppDataSource.getRepository(Customer),

  async list(establishmentId: string, query: ListCustomersQuery) {
    const { field, direction } = parseSort(query.sort, SORTABLE_FIELDS, "createdAt");

    const [items, total] = await CustomersRepository.repo().findAndCount({
      where: [
        ...(query.search
          ? [
              { establishmentId, name: ILike(`%${query.search}%`) },
              { establishmentId, phone: ILike(`%${query.search}%`) },
            ]
          : [{ establishmentId }]),
      ],
      order: { [field]: direction } as any,
      skip: getOffset(query.page, query.limit),
      take: query.limit,
    });

    return { items, total };
  },

  findByIdForEstablishment(id: string, establishmentId: string) {
    return CustomersRepository.repo().findOne({ where: { id, establishmentId } });
  },

  findByPhone(establishmentId: string, phone: string) {
    return CustomersRepository.repo().findOne({ where: { establishmentId, phone } });
  },

  async create(establishmentId: string, data: Partial<Customer>) {
    const repo = CustomersRepository.repo();
    const customer = repo.create({ ...data, establishmentId });
    return repo.save(customer);
  },

  async update(id: string, establishmentId: string, data: Partial<Customer>) {
    await CustomersRepository.repo().update({ id, establishmentId }, data);
    return CustomersRepository.findByIdForEstablishment(id, establishmentId);
  },

  async delete(id: string, establishmentId: string) {
    const result = await CustomersRepository.repo().delete({ id, establishmentId });
    return (result.affected ?? 0) > 0;
  },
};

import { AppDataSource } from "../../database/data-source";
import { Establishment } from "../../entities/Establishment";

export const EstablishmentsRepository = {
  repo: () => AppDataSource.getRepository(Establishment),

  findBySlug(slug: string) {
    return EstablishmentsRepository.repo().findOne({ where: { slug } });
  },

  findById(id: string) {
    return EstablishmentsRepository.repo().findOne({ where: { id } });
  },

  findByOwner(ownerId: string) {
    return EstablishmentsRepository.repo().find({ where: { ownerId }, order: { createdAt: "ASC" } });
  },

  countByOwner(ownerId: string) {
    return EstablishmentsRepository.repo().count({ where: { ownerId } });
  },

  async create(data: Partial<Establishment>) {
    const repo = EstablishmentsRepository.repo();
    const establishment = repo.create(data);
    return repo.save(establishment);
  },

  async update(id: string, data: Partial<Establishment>) {
    await EstablishmentsRepository.repo().update({ id }, data);
    return EstablishmentsRepository.findById(id);
  },
};

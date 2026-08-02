import { AppError } from "../../shared/errors/AppError";
import { ServicesRepository } from "./services.repository";
import { CreateServiceInput, ListServicesQuery, UpdateServiceInput } from "./services.schemas";

export const ServicesService = {
  async list(establishmentId: string, query: ListServicesQuery) {
    const { items, total } = await ServicesRepository.list(establishmentId, query);
    return { items, total, page: query.page, limit: query.limit };
  },

  async getById(establishmentId: string, id: string) {
    const service = await ServicesRepository.findByIdForEstablishment(id, establishmentId);
    if (!service) {
      throw AppError.notFound("Serviço não encontrado");
    }
    return service;
  },

  async create(establishmentId: string, input: CreateServiceInput) {
    return ServicesRepository.create(establishmentId, {
      name: input.name,
      description: input.description ?? null,
      price: input.price.toFixed(2),
      durationMinutes: input.durationMinutes,
      active: input.active ?? true,
    });
  },

  async update(establishmentId: string, id: string, input: UpdateServiceInput) {
    await ServicesService.getById(establishmentId, id);

    const updated = await ServicesRepository.update(id, establishmentId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description ?? null } : {}),
      ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    });

    if (!updated) {
      throw AppError.notFound("Serviço não encontrado");
    }
    return updated;
  },

  async delete(establishmentId: string, id: string) {
    await ServicesService.getById(establishmentId, id);
    try {
      const deleted = await ServicesRepository.delete(id, establishmentId);
      if (!deleted) throw AppError.notFound("Serviço não encontrado");
    } catch (err: any) {
      if (err?.code === "23503") {
        throw AppError.conflict(
          "Este serviço possui agendamentos vinculados e não pode ser excluído. Desative-o em vez de excluir."
        );
      }
      throw err;
    }
  },
};

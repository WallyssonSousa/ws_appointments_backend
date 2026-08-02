import { AppDataSource } from "../../database/data-source";
import { AppError } from "../../shared/errors/AppError";
import { slugify } from "../../utils/slug";
import { Establishment } from "../../entities/Establishment";
import { BusinessHour } from "../../entities/BusinessHour";
import { AssistantConfig } from "../../entities/AssistantConfig";
import { PlanType } from "../../entities/enums";
import { EstablishmentsRepository } from "./establishments.repository";
import { CreateEstablishmentInput, UpdateEstablishmentInput } from "./establishments.schemas";

const DEFAULT_BUSINESS_HOURS = [
  { weekday: 0, isClosed: true, startTime: null, endTime: null }, // domingo
  { weekday: 1, isClosed: false, startTime: "09:00", endTime: "18:00" },
  { weekday: 2, isClosed: false, startTime: "09:00", endTime: "18:00" },
  { weekday: 3, isClosed: false, startTime: "09:00", endTime: "18:00" },
  { weekday: 4, isClosed: false, startTime: "09:00", endTime: "18:00" },
  { weekday: 5, isClosed: false, startTime: "09:00", endTime: "18:00" },
  { weekday: 6, isClosed: false, startTime: "09:00", endTime: "13:00" },
];

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "estabelecimento";
  let candidate = base;
  let attempt = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await EstablishmentsRepository.findBySlug(candidate);
    if (!existing) return candidate;
    attempt += 1;
    candidate = `${base}-${attempt + 1}`;
  }
}

export const EstablishmentsService = {
  async createForOwner(ownerId: string, input: CreateEstablishmentInput) {
    // MVP: um estabelecimento por usuário. A checagem fica isolada aqui,
    // então remover essa regra no futuro (multi-estabelecimento) é trivial
    // e não afeta o restante do sistema, que sempre resolve o establishment
    // pelo owner autenticado.
    const existingCount = await EstablishmentsRepository.countByOwner(ownerId);
    if (existingCount > 0) {
      throw AppError.conflict("Este usuário já possui um estabelecimento cadastrado");
    }

    const slug = await generateUniqueSlug(input.name);

    return AppDataSource.transaction(async (manager) => {
      const establishmentRepo = manager.getRepository(Establishment);
      const establishment = establishmentRepo.create({
        ownerId,
        name: input.name,
        slug,
        description: input.description ?? null,
        phone: input.phone ?? null,
        email: input.email ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        state: input.state ?? null,
        zipCode: input.zipCode ?? null,
        timezone: input.timezone,
        primaryColor: input.primaryColor ?? "#111827",
        secondaryColor: input.secondaryColor ?? "#6366F1",
        plan: PlanType.FREE,
      });
      const saved = await establishmentRepo.save(establishment);

      const businessHoursRepo = manager.getRepository(BusinessHour);
      const hours = DEFAULT_BUSINESS_HOURS.map((h) =>
        businessHoursRepo.create({ establishmentId: saved.id, ...h })
      );
      await businessHoursRepo.save(hours);

      const assistantConfigRepo = manager.getRepository(AssistantConfig);
      await assistantConfigRepo.save(assistantConfigRepo.create({ establishmentId: saved.id }));

      return saved;
    });
  },

  async getMine(ownerId: string) {
    const establishments = await EstablishmentsRepository.findByOwner(ownerId);
    if (establishments.length === 0) {
      throw AppError.notFound("Nenhum estabelecimento encontrado para este usuário");
    }
    return establishments[0];
  },

  async update(establishmentId: string, input: UpdateEstablishmentInput) {
    const updated = await EstablishmentsRepository.update(establishmentId, input as Partial<Establishment>);
    if (!updated) {
      throw AppError.notFound("Estabelecimento não encontrado");
    }
    return updated;
  },

  async changePlan(establishmentId: string, plan: PlanType) {
    const updated = await EstablishmentsRepository.update(establishmentId, { plan });
    if (!updated) {
      throw AppError.notFound("Estabelecimento não encontrado");
    }
    return updated;
  },
};

import { AppDataSource } from "../../database/data-source";
import { AssistantConfig } from "../../entities/AssistantConfig";
import { AssistantSession } from "../../entities/AssistantSession";

export const AssistantRepository = {
  configRepo: () => AppDataSource.getRepository(AssistantConfig),
  sessionRepo: () => AppDataSource.getRepository(AssistantSession),

  findConfigByEstablishment(establishmentId: string) {
    return AssistantRepository.configRepo().findOne({ where: { establishmentId } });
  },

  async upsertConfig(establishmentId: string, data: Partial<AssistantConfig>) {
    const existing = await AssistantRepository.findConfigByEstablishment(establishmentId);
    const repo = AssistantRepository.configRepo();
    if (existing) {
      await repo.update({ id: existing.id }, data);
      return repo.findOne({ where: { id: existing.id } });
    }
    const created = repo.create({ establishmentId, ...data });
    return repo.save(created);
  },

  findSessionBySessionId(sessionId: string) {
    return AssistantRepository.sessionRepo().findOne({ where: { sessionId } });
  },

  async createSession(data: Partial<AssistantSession>) {
    const repo = AssistantRepository.sessionRepo();
    const session = repo.create(data);
    return repo.save(session);
  },

  async updateSession(id: string, data: Partial<AssistantSession>) {
    // O campo `context` é jsonb com índice de assinatura livre; o TypeORM
    // exige um cast para QueryDeepPartialEntity nesse caso.
    await AssistantRepository.sessionRepo().update({ id }, data as any);
    return AssistantRepository.sessionRepo().findOne({ where: { id } });
  },
};

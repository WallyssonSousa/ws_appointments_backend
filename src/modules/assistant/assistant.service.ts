import { AppError } from "../../shared/errors/AppError";
import { AssistantRepository } from "./assistant.repository";
import { UpdateAssistantConfigInput } from "./assistant.schemas";

export const AssistantService = {
  async getConfig(establishmentId: string) {
    const config = await AssistantRepository.findConfigByEstablishment(establishmentId);
    if (!config) {
      throw AppError.notFound("Configuração do assistente não encontrada");
    }
    return config;
  },

  async updateConfig(establishmentId: string, input: UpdateAssistantConfigInput) {
    const updated = await AssistantRepository.upsertConfig(establishmentId, input as any);
    if (!updated) throw AppError.notFound("Configuração do assistente não encontrada");
    return updated;
  },
};

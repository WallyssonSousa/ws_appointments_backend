import { v4 as uuid } from "uuid";
import { AppError } from "../../shared/errors/AppError";
import { env } from "../../config/env";
import { EstablishmentsRepository } from "../establishments/establishments.repository";
import { FeatureGateService } from "../plans/feature-gate.service";
import { Feature } from "../plans/plans.constants";
import { AssistantRepository } from "./assistant.repository";
import { AssistantFlowService, AssistantState } from "./assistant-flow.service";

function newExpiry(): Date {
  return new Date(Date.now() + env.ASSISTANT_SESSION_TTL_MINUTES * 60 * 1000);
}

async function getEstablishmentWithAssistantFeature(slug: string) {
  const establishment = await EstablishmentsRepository.findBySlug(slug);
  if (!establishment) throw AppError.notFound("Estabelecimento não encontrado");
  FeatureGateService.assertFeature(establishment, Feature.ASSISTANT);
  return establishment;
}

export const AssistantSessionService = {
  async start(slug: string, sessionIdInput?: string) {
    const establishment = await getEstablishmentWithAssistantFeature(slug);
    const config = await AssistantRepository.findConfigByEstablishment(establishment.id);
    if (!config) throw AppError.notFound("Configuração do assistente não encontrada");

    const sessionId = sessionIdInput ?? uuid();

    const result = await AssistantFlowService.process({
      establishment,
      config,
      currentState: AssistantState.START,
      context: {},
      input: "",
    });

    const existing = await AssistantRepository.findSessionBySessionId(sessionId);
    const session = existing
      ? await AssistantRepository.updateSession(existing.id, {
          currentState: result.nextState,
          context: result.context,
          expiresAt: newExpiry(),
        })
      : await AssistantRepository.createSession({
          establishmentId: establishment.id,
          sessionId,
          currentState: result.nextState,
          context: result.context,
          expiresAt: newExpiry(),
        });

    return { sessionId, reply: result.reply, options: result.options, state: session!.currentState };
  },

  async sendMessage(slug: string, sessionId: string, input: string) {
    const establishment = await getEstablishmentWithAssistantFeature(slug);
    const config = await AssistantRepository.findConfigByEstablishment(establishment.id);
    if (!config) throw AppError.notFound("Configuração do assistente não encontrada");

    let session = await AssistantRepository.findSessionBySessionId(sessionId);

    if (!session || session.establishmentId !== establishment.id || session.expiresAt < new Date()) {
      // Sessão inexistente/expirada: reinicia do zero de forma transparente
      const started = await AssistantSessionService.start(slug, sessionId);
      return started;
    }

    const result = await AssistantFlowService.process({
      establishment,
      config,
      currentState: session.currentState,
      context: session.context,
      input,
    });

    session = await AssistantRepository.updateSession(session.id, {
      currentState: result.nextState,
      context: result.context,
      expiresAt: newExpiry(),
    });

    return { sessionId, reply: result.reply, options: result.options, state: session!.currentState };
  },
};

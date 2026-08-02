import { PlanType } from "../../entities/enums";

export enum Feature {
  CORE_AGENDA = "CORE_AGENDA",
  BASIC_HISTORY = "BASIC_HISTORY",
  FULL_HISTORY = "FULL_HISTORY",
  BASIC_BOOKING_PAGE = "BASIC_BOOKING_PAGE",
  CUSTOM_BOOKING_PAGE = "CUSTOM_BOOKING_PAGE",
  FINANCIAL = "FINANCIAL",
  ASSISTANT = "ASSISTANT",
}

export interface PlanDefinition {
  id: PlanType;
  name: string;
  priceInCents: number;
  features: Feature[];
  description: string;
}

export const PLAN_CATALOG: Record<PlanType, PlanDefinition> = {
  [PlanType.FREE]: {
    id: PlanType.FREE,
    name: "Teste / Demonstração",
    priceInCents: 0,
    description: "Plano de demonstração com recursos básicos, sem custo.",
    features: [Feature.CORE_AGENDA, Feature.BASIC_HISTORY, Feature.BASIC_BOOKING_PAGE],
  },
  [PlanType.ESSENTIAL]: {
    id: PlanType.ESSENTIAL,
    name: "Essencial",
    priceInCents: 1500,
    description: "Agenda, clientes, serviços, horários, agendamentos, histórico básico e página pública básica.",
    features: [Feature.CORE_AGENDA, Feature.BASIC_HISTORY, Feature.BASIC_BOOKING_PAGE],
  },
  [PlanType.PROFESSIONAL]: {
    id: PlanType.PROFESSIONAL,
    name: "Profissional",
    priceInCents: 2500,
    description: "Tudo do Essencial + personalização da página pública, histórico completo e financeiro básico.",
    features: [
      Feature.CORE_AGENDA,
      Feature.FULL_HISTORY,
      Feature.BASIC_BOOKING_PAGE,
      Feature.CUSTOM_BOOKING_PAGE,
      Feature.FINANCIAL,
    ],
  },
  [PlanType.ASSISTANT]: {
    id: PlanType.ASSISTANT,
    name: "Assistente",
    priceInCents: 3000,
    description: "Tudo do Profissional + assistente virtual de agendamento por fluxos (sem IA generativa).",
    features: [
      Feature.CORE_AGENDA,
      Feature.FULL_HISTORY,
      Feature.BASIC_BOOKING_PAGE,
      Feature.CUSTOM_BOOKING_PAGE,
      Feature.FINANCIAL,
      Feature.ASSISTANT,
    ],
  },
};

export function getPlanList() {
  return Object.values(PLAN_CATALOG);
}

import { Establishment } from "../../entities/Establishment";
import { AppError } from "../../shared/errors/AppError";
import { Feature, PLAN_CATALOG } from "./plans.constants";

/**
 * Ponto único de verificação de acesso a recursos por plano.
 * Nenhuma outra parte do código deve checar `establishment.plan` diretamente.
 */
export const FeatureGateService = {
  canUseFeature(establishment: Pick<Establishment, "plan">, feature: Feature): boolean {
    const plan = PLAN_CATALOG[establishment.plan];
    if (!plan) return false;
    return plan.features.includes(feature);
  },

  assertFeature(establishment: Pick<Establishment, "plan">, feature: Feature): void {
    if (!this.canUseFeature(establishment, feature)) {
      throw AppError.featureNotAllowed(
        `Este recurso (${feature}) não está disponível no seu plano atual. Faça upgrade para utilizá-lo.`
      );
    }
  },
};

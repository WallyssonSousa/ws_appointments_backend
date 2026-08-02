import { FeatureGateService } from "../../src/modules/plans/feature-gate.service";
import { Feature } from "../../src/modules/plans/plans.constants";
import { PlanType } from "../../src/entities/enums";

describe("FeatureGateService", () => {
  it("permite apenas recursos básicos no plano Essencial", () => {
    const establishment = { plan: PlanType.ESSENTIAL };
    expect(FeatureGateService.canUseFeature(establishment, Feature.CORE_AGENDA)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.BASIC_HISTORY)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.CUSTOM_BOOKING_PAGE)).toBe(false);
    expect(FeatureGateService.canUseFeature(establishment, Feature.FINANCIAL)).toBe(false);
    expect(FeatureGateService.canUseFeature(establishment, Feature.ASSISTANT)).toBe(false);
  });

  it("libera personalização e financeiro no plano Profissional, mas não o assistente", () => {
    const establishment = { plan: PlanType.PROFESSIONAL };
    expect(FeatureGateService.canUseFeature(establishment, Feature.CUSTOM_BOOKING_PAGE)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.FINANCIAL)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.FULL_HISTORY)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.ASSISTANT)).toBe(false);
  });

  it("libera todos os recursos, incluindo o assistente, no plano Assistente", () => {
    const establishment = { plan: PlanType.ASSISTANT };
    expect(FeatureGateService.canUseFeature(establishment, Feature.ASSISTANT)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.FINANCIAL)).toBe(true);
    expect(FeatureGateService.canUseFeature(establishment, Feature.CUSTOM_BOOKING_PAGE)).toBe(true);
  });

  it("assertFeature lança AppError com código FEATURE_NOT_ALLOWED quando o plano não permite", () => {
    const establishment = { plan: PlanType.ESSENTIAL };
    expect(() => FeatureGateService.assertFeature(establishment, Feature.ASSISTANT)).toThrow();
    try {
      FeatureGateService.assertFeature(establishment, Feature.ASSISTANT);
    } catch (err: any) {
      expect(err.code).toBe("FEATURE_NOT_ALLOWED");
      expect(err.statusCode).toBe(403);
    }
  });
});

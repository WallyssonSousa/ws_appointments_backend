import { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError";
import { Feature } from "../modules/plans/plans.constants";
import { FeatureGateService } from "../modules/plans/feature-gate.service";

export function requireFeature(feature: Feature) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.establishment) {
      return next(AppError.unauthorized());
    }
    try {
      FeatureGateService.assertFeature(req.establishment, feature);
      next();
    } catch (err) {
      next(err);
    }
  };
}

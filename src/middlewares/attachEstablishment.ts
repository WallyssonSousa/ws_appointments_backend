import { NextFunction, Request, Response } from "express";
import { AppDataSource } from "../database/data-source";
import { Establishment } from "../entities/Establishment";
import { AppError } from "../shared/errors/AppError";

/**
 * Resolve o estabelecimento do usuário autenticado e o anexa à requisição.
 *
 * IMPORTANTE (multi-tenant): nunca confiamos em um establishmentId vindo do
 * corpo/query do frontend para fins de autorização. O header opcional
 * "x-establishment-id" só é aceito se, ao consultar o banco, o
 * establishment pertencer (owner_id) ao usuário autenticado. Isso já deixa
 * o código pronto para múltiplos estabelecimentos por usuário no futuro,
 * sem abrir brecha de acesso cross-tenant.
 */
export async function attachEstablishment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(AppError.unauthorized());
    }

    const repo = AppDataSource.getRepository(Establishment);
    const requestedId = req.header("x-establishment-id");

    const establishment = requestedId
      ? await repo.findOne({ where: { id: requestedId, ownerId: req.user.id } })
      : await repo.findOne({ where: { ownerId: req.user.id }, order: { createdAt: "ASC" } });

    if (!establishment) {
      return next(AppError.notFound("Estabelecimento não encontrado para este usuário"));
    }

    req.establishment = establishment;
    req.establishmentId = establishment.id;
    next();
  } catch (err) {
    next(err);
  }
}

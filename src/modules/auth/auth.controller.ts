import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AuthService } from "./auth.service";
import { AppError } from "../../shared/errors/AppError";

export const AuthController = {
  async register(req: Request, res: Response) {
    const result = await AuthService.register(req.body);
    return sendSuccess(res, result, 201);
  },

  async login(req: Request, res: Response) {
    const result = await AuthService.login(req.body);
    return sendSuccess(res, result);
  },

  async refresh(req: Request, res: Response) {
    const result = await AuthService.refresh(req.body.refreshToken);
    return sendSuccess(res, result);
  },

  async logout(req: Request, res: Response) {
    await AuthService.logout(req.body.refreshToken);
    return sendSuccess(res, { message: "Sessão encerrada com sucesso" });
  },

  async me(req: Request, res: Response) {
    if (!req.user) throw AppError.unauthorized();
    const user = await AuthService.me(req.user.id);
    return sendSuccess(res, user);
  },

  async forgotPassword(req: Request, res: Response) {
    const result = await AuthService.forgotPassword(req.body.email);
    return sendSuccess(res, result);
  },

  async resetPassword(req: Request, res: Response) {
    const result = await AuthService.resetPassword(req.body);
    return sendSuccess(res, result);
  },

  async changePassword(req: Request, res: Response) {
    if (!req.user) throw AppError.unauthorized();
    const result = await AuthService.changePassword(req.user.id, req.body);
    return sendSuccess(res, result);
  },
};

import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AssistantSessionService } from "./assistant-session.service";

export const AssistantPublicController = {
  async start(req: Request, res: Response) {
    const result = await AssistantSessionService.start(req.params.slug, req.body?.sessionId);
    return sendSuccess(res, result, 201);
  },

  async message(req: Request, res: Response) {
    const result = await AssistantSessionService.sendMessage(req.params.slug, req.body.sessionId, req.body.input);
    return sendSuccess(res, result);
  },
};

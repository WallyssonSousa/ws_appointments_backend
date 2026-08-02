import { Establishment } from "../entities/Establishment";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
      };
      establishmentId?: string;
      establishment?: Establishment;
    }
  }
}

export {};

import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes";
import { establishmentsRouter } from "../modules/establishments/establishments.routes";
import { plansRouter } from "../modules/plans/plans.routes";
import { servicesRouter } from "../modules/services/services.routes";
import { customersRouter } from "../modules/customers/customers.routes";
import { businessHoursRouter } from "../modules/business-hours/business-hours.routes";
import { availabilityRouter } from "../modules/availability/availability.routes";
import { appointmentsRouter } from "../modules/appointments/appointments.routes";
import { financialRouter } from "../modules/financial/financial.routes";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes";
import { assistantRouter } from "../modules/assistant/assistant.routes";
import { publicBookingRouter } from "../modules/public-booking/public-booking.routes";
import { assistantPublicRouter } from "../modules/assistant/assistant-public.routes";

export const apiRouter = Router();

// ================= Rotas protegidas (prefixo /api) =================
apiRouter.use("/auth", authRouter);
apiRouter.use("/establishments", establishmentsRouter);
apiRouter.use("/plans", plansRouter);
apiRouter.use("/services", servicesRouter);
apiRouter.use("/customers", customersRouter);
apiRouter.use("/business-hours", businessHoursRouter);
apiRouter.use("/availability", availabilityRouter);
apiRouter.use("/appointments", appointmentsRouter);
apiRouter.use("/financial", financialRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/assistant", assistantRouter);

export const publicRouter = Router();

// ================= Rotas públicas (prefixo /public) =================
publicRouter.use("/establishments", publicBookingRouter);
publicRouter.use("/assistant", assistantPublicRouter);

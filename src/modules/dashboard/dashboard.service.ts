import { AppDataSource } from "../../database/data-source";
import { Appointment } from "../../entities/Appointment";
import { Customer } from "../../entities/Customer";
import { Establishment } from "../../entities/Establishment";
import { Service } from "../../entities/Service";
import { AppointmentStatus } from "../../entities/enums";
import { AppError } from "../../shared/errors/AppError";
import { localToUtc, todayInTimezone } from "../../utils/date";
import { FeatureGateService } from "../plans/feature-gate.service";
import { Feature } from "../plans/plans.constants";
import { FinancialRepository } from "../financial/financial.repository";

export const DashboardService = {
  async getOverview(establishmentId: string) {
    const establishment = await AppDataSource.getRepository(Establishment).findOne({
      where: { id: establishmentId },
    });
    if (!establishment) throw AppError.notFound("Estabelecimento não encontrado");

    const timezone = establishment.timezone;
    const todayStr = todayInTimezone(timezone);
    const todayStartUtc = localToUtc(todayStr, "00:00", timezone);
    const todayEndUtc = localToUtc(todayStr, "23:59", timezone);

    const appointmentRepo = AppDataSource.getRepository(Appointment);

    const todayAppointments = await appointmentRepo.find({
      where: { establishmentId },
      relations: { customer: true, service: true },
      order: { startAt: "ASC" },
    }).then((all) =>
      all.filter((a) => a.startAt >= todayStartUtc && a.startAt <= todayEndUtc && a.status !== AppointmentStatus.CANCELLED)
    );

    const upcomingAppointments = await appointmentRepo
      .createQueryBuilder("a")
      .leftJoinAndSelect("a.customer", "customer")
      .leftJoinAndSelect("a.service", "service")
      .where("a.establishment_id = :establishmentId", { establishmentId })
      .andWhere("a.start_at > :now", { now: new Date() })
      .andWhere("a.status IN (:...statuses)", { statuses: [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED] })
      .orderBy("a.start_at", "ASC")
      .take(5)
      .getMany();

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const monthlyAppointments = await appointmentRepo
      .createQueryBuilder("a")
      .where("a.establishment_id = :establishmentId", { establishmentId })
      .andWhere("a.start_at >= :monthStart", { monthStart })
      .getMany();

    const cancellations = monthlyAppointments.filter((a) => a.status === AppointmentStatus.CANCELLED).length;
    const noShows = monthlyAppointments.filter((a) => a.status === AppointmentStatus.NO_SHOW).length;

    const totalCustomers = await AppDataSource.getRepository(Customer).count({ where: { establishmentId } });

    const services = await AppDataSource.getRepository(Service).find({ where: { establishmentId } });
    const serviceNameById = new Map(services.map((s) => [s.id, s.name]));

    const serviceUsage = new Map<string, { name: string; count: number }>();
    for (const appt of monthlyAppointments) {
      if (appt.status === AppointmentStatus.CANCELLED) continue;
      const name = serviceNameById.get(appt.serviceId) ?? "Serviço removido";
      const current = serviceUsage.get(appt.serviceId) ?? { name, count: 0 };
      current.count += 1;
      serviceUsage.set(appt.serviceId, current);
    }
    const topServices = Array.from(serviceUsage.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const overview: Record<string, unknown> = {
      today: {
        date: todayStr,
        appointments: todayAppointments.map((a) => ({
          id: a.id,
          customerName: a.customer?.name,
          serviceName: a.service?.name,
          startAt: a.startAt,
          endAt: a.endAt,
          status: a.status,
        })),
      },
      upcomingAppointments: upcomingAppointments.map((a) => ({
        id: a.id,
        customerName: a.customer?.name,
        serviceName: a.service?.name,
        startAt: a.startAt,
        endAt: a.endAt,
        status: a.status,
      })),
      totalCustomers,
      topServices,
      cancellationsThisMonth: cancellations,
      noShowsThisMonth: noShows,
    };

    if (FeatureGateService.canUseFeature(establishment, Feature.FINANCIAL)) {
      overview.financial = await FinancialRepository.getSummary(establishmentId);
    }

    return overview;
  },
};

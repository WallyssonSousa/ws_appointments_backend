import { AppDataSource } from "../../database/data-source";
import { AppError } from "../../shared/errors/AppError";
import { Establishment } from "../../entities/Establishment";
import { FinanceRecord } from "../../entities/FinanceRecord";
import { AppointmentSource, AppointmentStatus, FinanceStatus } from "../../entities/enums";
import { addMinutes, localToUtc } from "../../utils/date";
import { AvailabilityService } from "../availability/availability.service";
import { ServicesRepository } from "../services/services.repository";
import { CustomersRepository } from "../customers/customers.repository";
import { CustomersService } from "../customers/customers.service";
import { AppointmentsRepository } from "./appointments.repository";
import { CreateAppointmentInput, ListAppointmentsQuery, RescheduleAppointmentInput } from "./appointments.schemas";

const EXCLUSION_VIOLATION_CODE = "23P01";

async function getEstablishmentTimezone(establishmentId: string): Promise<string> {
  const establishment = await AppDataSource.getRepository(Establishment).findOne({
    where: { id: establishmentId },
  });
  if (!establishment) throw AppError.notFound("Estabelecimento não encontrado");
  return establishment.timezone;
}

async function resolveCustomerId(
  establishmentId: string,
  input: Pick<CreateAppointmentInput, "customerId" | "customerName" | "customerPhone" | "customerEmail">
): Promise<string> {
  if (input.customerId) {
    const customer = await CustomersRepository.findByIdForEstablishment(input.customerId, establishmentId);
    if (!customer) throw AppError.notFound("Cliente não encontrado");
    return customer.id;
  }

  const customer = await CustomersService.findOrCreateByPhone(establishmentId, {
    name: input.customerName!,
    phone: input.customerPhone!,
    email: input.customerEmail ?? null,
  });
  return customer!.id;
}

export const AppointmentsService = {
  async list(establishmentId: string, query: ListAppointmentsQuery) {
    const { items, total } = await AppointmentsRepository.list(establishmentId, query);
    return { items, total, page: query.page, limit: query.limit };
  },

  async getById(establishmentId: string, id: string) {
    const appointment = await AppointmentsRepository.findByIdForEstablishment(id, establishmentId);
    if (!appointment) throw AppError.notFound("Agendamento não encontrado");
    return appointment;
  },

  async create(
    establishmentId: string,
    input: CreateAppointmentInput,
    source: AppointmentSource = AppointmentSource.DASHBOARD
  ) {
    const service = await ServicesRepository.findByIdForEstablishment(input.serviceId, establishmentId);
    if (!service || !service.active) {
      throw AppError.notFound("Serviço não encontrado ou inativo");
    }

    const timezone = await getEstablishmentTimezone(establishmentId);
    const customerId = await resolveCustomerId(establishmentId, input);

    const stillAvailable = await AvailabilityService.isSlotStillAvailable({
      establishmentId,
      serviceId: input.serviceId,
      date: input.date,
      startTime: input.startTime,
    });

    if (!stillAvailable) {
      throw AppError.slotUnavailable("Este horário não está mais disponível. Escolha outro horário.");
    }

    const startAt = localToUtc(input.date, input.startTime, timezone);
    const endAt = addMinutes(startAt, service.durationMinutes);

    try {
      return await AppointmentsRepository.create(establishmentId, {
        customerId,
        serviceId: input.serviceId,
        startAt,
        endAt,
        status: AppointmentStatus.SCHEDULED,
        notes: input.notes ?? null,
        source,
      });
    } catch (err: any) {
      if (err?.code === EXCLUSION_VIOLATION_CODE) {
        throw AppError.slotUnavailable("Este horário acabou de ser reservado por outra pessoa. Escolha outro horário.");
      }
      throw err;
    }
  },

  async reschedule(establishmentId: string, id: string, input: RescheduleAppointmentInput) {
    const appointment = await AppointmentsService.getById(establishmentId, id);

    if ([AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED].includes(appointment.status)) {
      throw AppError.conflict("Não é possível reagendar um agendamento cancelado ou concluído");
    }

    const timezone = await getEstablishmentTimezone(establishmentId);

    const stillAvailable = await AvailabilityService.isSlotStillAvailable({
      establishmentId,
      serviceId: appointment.serviceId,
      date: input.date,
      startTime: input.startTime,
      excludeAppointmentId: id,
    });

    if (!stillAvailable) {
      throw AppError.slotUnavailable("Este horário não está disponível. Escolha outro horário.");
    }

    const startAt = localToUtc(input.date, input.startTime, timezone);
    const endAt = addMinutes(startAt, appointment.service.durationMinutes);

    try {
      const updated = await AppointmentsRepository.update(id, establishmentId, {
        startAt,
        endAt,
        status: AppointmentStatus.SCHEDULED,
      });
      if (!updated) throw AppError.notFound("Agendamento não encontrado");
      return updated;
    } catch (err: any) {
      if (err?.code === EXCLUSION_VIOLATION_CODE) {
        throw AppError.slotUnavailable("Este horário acabou de ser reservado por outra pessoa. Escolha outro horário.");
      }
      throw err;
    }
  },

  async updateNotes(establishmentId: string, id: string, notes: string | null) {
    await AppointmentsService.getById(establishmentId, id);
    const updated = await AppointmentsRepository.update(id, establishmentId, { notes });
    if (!updated) throw AppError.notFound("Agendamento não encontrado");
    return updated;
  },

  async confirm(establishmentId: string, id: string) {
    const appointment = await AppointmentsService.getById(establishmentId, id);
    if (appointment.status !== AppointmentStatus.SCHEDULED) {
      throw AppError.conflict("Somente agendamentos com status 'scheduled' podem ser confirmados");
    }
    return AppointmentsRepository.update(id, establishmentId, { status: AppointmentStatus.CONFIRMED });
  },

  async cancel(establishmentId: string, id: string, reason?: string) {
    const appointment = await AppointmentsService.getById(establishmentId, id);
    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw AppError.conflict("Não é possível cancelar um agendamento já concluído");
    }
    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw AppError.conflict("Este agendamento já está cancelado");
    }

    const notes = reason ? `${appointment.notes ? appointment.notes + " | " : ""}Cancelado: ${reason}` : appointment.notes;

    return AppointmentsRepository.update(id, establishmentId, {
      status: AppointmentStatus.CANCELLED,
      notes,
    });
  },

  async complete(establishmentId: string, id: string) {
    const appointment = await AppointmentsService.getById(establishmentId, id);
    if (![AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED].includes(appointment.status)) {
      throw AppError.conflict("Somente agendamentos agendados ou confirmados podem ser concluídos");
    }

    const updated = await AppointmentsRepository.update(id, establishmentId, {
      status: AppointmentStatus.COMPLETED,
    });

    const financeRepo = AppDataSource.getRepository(FinanceRecord);
    const existingRecord = await financeRepo.findOne({ where: { appointmentId: id } });
    if (!existingRecord) {
      await financeRepo.save(
        financeRepo.create({
          establishmentId,
          appointmentId: id,
          amount: appointment.service.price,
          status: FinanceStatus.PENDING,
        })
      );
    }

    return updated;
  },

  async noShow(establishmentId: string, id: string) {
    const appointment = await AppointmentsService.getById(establishmentId, id);
    if (![AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED].includes(appointment.status)) {
      throw AppError.conflict("Somente agendamentos agendados ou confirmados podem ser marcados como não comparecimento");
    }
    return AppointmentsRepository.update(id, establishmentId, { status: AppointmentStatus.NO_SHOW });
  },
};

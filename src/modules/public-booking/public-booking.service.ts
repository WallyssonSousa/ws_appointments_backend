import { AppError } from "../../shared/errors/AppError";
import { Establishment } from "../../entities/Establishment";
import { AppointmentSource } from "../../entities/enums";
import { EstablishmentsRepository } from "../establishments/establishments.repository";
import { ServicesRepository } from "../services/services.repository";
import { BusinessHoursRepository } from "../business-hours/business-hours.repository";
import { AvailabilityService } from "../availability/availability.service";
import { AppointmentsService } from "../appointments/appointments.service";
import { FeatureGateService } from "../plans/feature-gate.service";
import { Feature } from "../plans/plans.constants";
import { CreatePublicAppointmentInput } from "./public-booking.schemas";

async function getEstablishmentOrThrow(slug: string): Promise<Establishment> {
  const establishment = await EstablishmentsRepository.findBySlug(slug);
  if (!establishment) {
    throw AppError.notFound("Página de agendamento não encontrada");
  }
  return establishment;
}

function toPublicProfile(establishment: Establishment) {
  const canCustomize = FeatureGateService.canUseFeature(establishment, Feature.CUSTOM_BOOKING_PAGE);

  const base = {
    id: establishment.id,
    name: establishment.name,
    slug: establishment.slug,
    timezone: establishment.timezone,
  };

  if (!canCustomize) {
    return base;
  }

  return {
    ...base,
    description: establishment.description,
    logoUrl: establishment.logoUrl,
    coverImageUrl: establishment.coverImageUrl,
    primaryColor: establishment.primaryColor,
    secondaryColor: establishment.secondaryColor,
    phone: establishment.phone,
    email: establishment.email,
    address: establishment.address,
    city: establishment.city,
    state: establishment.state,
    zipCode: establishment.zipCode,
  };
}

export const PublicBookingService = {
  async getProfile(slug: string) {
    const establishment = await getEstablishmentOrThrow(slug);
    return toPublicProfile(establishment);
  },

  async getServices(slug: string) {
    const establishment = await getEstablishmentOrThrow(slug);
    const { items } = await ServicesRepository.list(establishment.id, {
      page: 1,
      limit: 100,
      active: true,
    } as any);
    return items.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      price: s.price,
      durationMinutes: s.durationMinutes,
    }));
  },

  async getBusinessHours(slug: string) {
    const establishment = await getEstablishmentOrThrow(slug);
    return BusinessHoursRepository.findWeek(establishment.id);
  },

  async getAvailability(slug: string, serviceId: string, date: string) {
    const establishment = await getEstablishmentOrThrow(slug);
    return AvailabilityService.getAvailableSlots({ establishmentId: establishment.id, serviceId, date });
  },

  async createAppointment(slug: string, input: CreatePublicAppointmentInput) {
    const establishment = await getEstablishmentOrThrow(slug);

    const appointment = await AppointmentsService.create(
      establishment.id,
      {
        serviceId: input.serviceId,
        date: input.date,
        startTime: input.startTime,
        notes: input.notes,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
      },
      AppointmentSource.PUBLIC_BOOKING
    );

    return appointment;
  },
};

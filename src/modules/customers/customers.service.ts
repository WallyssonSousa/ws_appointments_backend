import { AppDataSource } from "../../database/data-source";
import { AppError } from "../../shared/errors/AppError";
import { Appointment } from "../../entities/Appointment";
import { FinanceRecord } from "../../entities/FinanceRecord";
import { AppointmentStatus, FinanceStatus } from "../../entities/enums";
import { CustomersRepository } from "./customers.repository";
import { CreateCustomerInput, ListCustomersQuery, UpdateCustomerInput } from "./customers.schemas";

export const CustomersService = {
  async list(establishmentId: string, query: ListCustomersQuery) {
    const { items, total } = await CustomersRepository.list(establishmentId, query);
    return { items, total, page: query.page, limit: query.limit };
  },

  async getById(establishmentId: string, id: string) {
    const customer = await CustomersRepository.findByIdForEstablishment(id, establishmentId);
    if (!customer) {
      throw AppError.notFound("Cliente não encontrado");
    }
    return customer;
  },

  async create(establishmentId: string, input: CreateCustomerInput) {
    const existing = await CustomersRepository.findByPhone(establishmentId, input.phone);
    if (existing) {
      throw AppError.conflict("Já existe um cliente cadastrado com este telefone");
    }
    return CustomersRepository.create(establishmentId, {
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      notes: input.notes ?? null,
    });
  },

  /**
   * Usado pela página pública e pelo assistente virtual: o cliente final
   * não precisa ter conta. Identificamos clientes existentes pelo telefone
   * dentro do mesmo estabelecimento; caso não exista, criamos um novo.
   */
  async findOrCreateByPhone(
    establishmentId: string,
    data: { name: string; phone: string; email?: string | null }
  ) {
    const existing = await CustomersRepository.findByPhone(establishmentId, data.phone);
    if (existing) {
      if (existing.name !== data.name) {
        return CustomersRepository.update(existing.id, establishmentId, { name: data.name });
      }
      return existing;
    }
    return CustomersRepository.create(establishmentId, {
      name: data.name,
      phone: data.phone,
      email: data.email ?? null,
    });
  },

  async update(establishmentId: string, id: string, input: UpdateCustomerInput) {
    await CustomersService.getById(establishmentId, id);
    const updated = await CustomersRepository.update(id, establishmentId, input);
    if (!updated) throw AppError.notFound("Cliente não encontrado");
    return updated;
  },

  async delete(establishmentId: string, id: string) {
    await CustomersService.getById(establishmentId, id);
    const deleted = await CustomersRepository.delete(id, establishmentId);
    if (!deleted) throw AppError.notFound("Cliente não encontrado");
  },

  async getHistory(establishmentId: string, id: string) {
    const customer = await CustomersService.getById(establishmentId, id);

    const appointmentRepo = AppDataSource.getRepository(Appointment);
    const appointments = await appointmentRepo.find({
      where: { establishmentId, customerId: id },
      relations: { service: true, financeRecord: true },
      order: { startAt: "DESC" },
    });

    const completed = appointments.filter((a) => a.status === AppointmentStatus.COMPLETED);

    const financeRepo = AppDataSource.getRepository(FinanceRecord);
    const paidRecords = await financeRepo
      .createQueryBuilder("fr")
      .innerJoin("fr.appointment", "appointment")
      .where("appointment.customer_id = :customerId", { customerId: id })
      .andWhere("fr.establishment_id = :establishmentId", { establishmentId })
      .andWhere("fr.status = :status", { status: FinanceStatus.PAID })
      .getMany();

    const totalSpent = paidRecords.reduce((sum, r) => sum + Number(r.amount), 0);
    const servicesUsed = Array.from(new Set(completed.map((a) => a.service?.name).filter(Boolean)));

    return {
      customer,
      summary: {
        totalAppointments: completed.length,
        lastAppointmentAt: completed[0]?.startAt ?? null,
        totalSpent: Number(totalSpent.toFixed(2)),
        servicesUsed,
      },
      appointments: appointments.map((a) => ({
        id: a.id,
        serviceName: a.service?.name,
        startAt: a.startAt,
        endAt: a.endAt,
        status: a.status,
        amount: a.financeRecord?.amount ?? a.service?.price ?? null,
      })),
    };
  },
};

import { AppError } from "../../shared/errors/AppError";
import { FinanceStatus } from "../../entities/enums";
import { FinancialRepository } from "./financial.repository";
import {
  CreateFinanceRecordInput,
  FinanceSummaryQuery,
  ListFinanceQuery,
  UpdateFinanceRecordInput,
} from "./financial.schemas";

export const FinancialService = {
  async list(establishmentId: string, query: ListFinanceQuery) {
    const { items, total } = await FinancialRepository.list(establishmentId, query);
    return { items, total, page: query.page, limit: query.limit };
  },

  async getById(establishmentId: string, id: string) {
    const record = await FinancialRepository.findByIdForEstablishment(id, establishmentId);
    if (!record) throw AppError.notFound("Registro financeiro não encontrado");
    return record;
  },

  async create(establishmentId: string, input: CreateFinanceRecordInput) {
    if (input.appointmentId) {
      const existing = await FinancialRepository.findByAppointmentId(input.appointmentId);
      if (existing) {
        throw AppError.conflict("Já existe um registro financeiro para este agendamento");
      }
    }

    return FinancialRepository.create(establishmentId, {
      appointmentId: input.appointmentId ?? null,
      amount: input.amount.toFixed(2),
      status: input.status,
      paymentMethod: input.paymentMethod ?? null,
      paidAt: input.status === FinanceStatus.PAID ? new Date(input.paidAt ?? Date.now()) : null,
    });
  },

  async update(establishmentId: string, id: string, input: UpdateFinanceRecordInput) {
    await FinancialService.getById(establishmentId, id);

    const updated = await FinancialRepository.update(id, establishmentId, {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}),
      ...(input.status === FinanceStatus.PAID
        ? { paidAt: new Date(input.paidAt ?? Date.now()) }
        : input.status
        ? { paidAt: null }
        : {}),
    });

    if (!updated) throw AppError.notFound("Registro financeiro não encontrado");
    return updated;
  },

  async getSummary(establishmentId: string, query: FinanceSummaryQuery) {
    return FinancialRepository.getSummary(establishmentId, query.from, query.to);
  },
};

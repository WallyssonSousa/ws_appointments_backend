import { Establishment } from "../../entities/Establishment";
import { AssistantConfig } from "../../entities/AssistantConfig";
import { AssistantSessionContext } from "../../entities/AssistantSession";
import { AppointmentSource, AppointmentStatus } from "../../entities/enums";
import { formatDayMonth, todayInTimezone, utcToLocalTime } from "../../utils/date";
import { ServicesRepository } from "../services/services.repository";
import { BusinessHoursRepository } from "../business-hours/business-hours.repository";
import { AvailabilityService, AvailableSlot } from "../availability/availability.service";
import { AppointmentsService } from "../appointments/appointments.service";
import { AppointmentsRepository } from "../appointments/appointments.repository";
import { CustomersRepository } from "../customers/customers.repository";

export const AssistantState = {
  START: "START",
  MENU: "MENU",
  SERVICES: "SERVICES",
  PRICES: "PRICES",
  BUSINESS_HOURS: "BUSINESS_HOURS",
  ADDRESS: "ADDRESS",
  CONTACT: "CONTACT",
  BOOKING_SELECT_SERVICE: "BOOKING_SELECT_SERVICE",
  BOOKING_SELECT_DATE: "BOOKING_SELECT_DATE",
  BOOKING_SELECT_TIME: "BOOKING_SELECT_TIME",
  BOOKING_CUSTOMER_NAME: "BOOKING_CUSTOMER_NAME",
  BOOKING_CUSTOMER_PHONE: "BOOKING_CUSTOMER_PHONE",
  BOOKING_CONFIRM: "BOOKING_CONFIRM",
  APPOINTMENT_CREATED: "APPOINTMENT_CREATED",
  MY_APPTS_ASK_PHONE: "MY_APPTS_ASK_PHONE",
  MY_APPTS_LIST: "MY_APPTS_LIST",
  MY_APPTS_CHOOSE_ACTION: "MY_APPTS_CHOOSE_ACTION",
  MY_APPTS_RESCHEDULE_DATE: "MY_APPTS_RESCHEDULE_DATE",
  MY_APPTS_RESCHEDULE_TIME: "MY_APPTS_RESCHEDULE_TIME",
} as const;

const OPTION_LABELS: Record<string, string> = {
  BOOKING: "Agendar horário",
  SERVICES: "Ver serviços",
  PRICES: "Ver preços",
  BUSINESS_HOURS: "Horário de funcionamento",
  ADDRESS: "Endereço",
  CONTACT: "Falar com o profissional",
  MY_APPOINTMENTS: "Cancelar ou reagendar",
};

export interface FlowResult {
  reply: string;
  options?: string[];
  nextState: string;
  context: AssistantSessionContext;
}

function normalize(input: string): string {
  return input.trim().toLowerCase();
}

function isGlobalMenuCommand(input: string): boolean {
  const n = normalize(input);
  return ["menu", "voltar", "cancelar", "0"].includes(n);
}

function buildMenuOptions(config: AssistantConfig): { key: string; label: string }[] {
  return config.enabledOptions
    .filter((key) => OPTION_LABELS[key])
    .map((key) => ({ key, label: OPTION_LABELS[key] }));
}

function menuResult(config: AssistantConfig, context: AssistantSessionContext, prefixMessage?: string): FlowResult {
  const menuOptions = buildMenuOptions(config);
  const lines = menuOptions.map((o, i) => `${i + 1}. ${o.label}`);
  const reply = [prefixMessage, "O que você gostaria de fazer?", ...lines].filter(Boolean).join("\n");
  return {
    reply,
    options: menuOptions.map((o) => o.label),
    nextState: AssistantState.MENU,
    context,
  };
}

function parseMenuChoice(input: string, config: AssistantConfig): string | null {
  const menuOptions = buildMenuOptions(config);
  const n = normalize(input);
  const asNumber = Number(n);
  if (!Number.isNaN(asNumber) && asNumber >= 1 && asNumber <= menuOptions.length) {
    return menuOptions[asNumber - 1].key;
  }
  const found = menuOptions.find((o) => o.label.toLowerCase().includes(n) || n.includes(o.key.toLowerCase()));
  return found?.key ?? null;
}

/** Aceita "YYYY-MM-DD" ou "DD/MM" (assumindo o ano corrente, rolando para o próximo ano se já tiver passado). */
function parseDateInput(input: string, timezone: string): string | null {
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = /^(\d{1,2})\/(\d{1,2})(\/(\d{4}))?$/.exec(trimmed);
  if (!match) return null;

  const day = match[1].padStart(2, "0");
  const month = match[2].padStart(2, "0");
  const todayStr = todayInTimezone(timezone);
  const currentYear = Number(todayStr.slice(0, 4));
  const year = match[4] ? Number(match[4]) : currentYear;

  let candidate = `${year}-${month}-${day}`;
  if (!match[4] && candidate < todayStr) {
    candidate = `${currentYear + 1}-${month}-${day}`;
  }
  return candidate;
}

async function renderSlotsMessage(slots: AvailableSlot[]): Promise<string> {
  return slots.map((s, i) => `${i + 1}. ${s.startTime}`).join("\n");
}

/**
 * Motor determinístico do assistente virtual. Não utiliza IA generativa —
 * cada transição de estado é uma regra fixa e previsível.
 */
export const AssistantFlowService = {
  async process(params: {
    establishment: Establishment;
    config: AssistantConfig;
    currentState: string;
    context: AssistantSessionContext;
    input: string;
  }): Promise<FlowResult> {
    const { establishment, config, currentState, context, input } = params;
    const timezone = establishment.timezone;

    if (currentState !== AssistantState.START && isGlobalMenuCommand(input) && currentState !== AssistantState.MENU) {
      return menuResult(config, context);
    }

    switch (currentState) {
      case AssistantState.START: {
        return menuResult(config, context, config.welcomeMessage);
      }

      case AssistantState.MENU: {
        const choice = parseMenuChoice(input, config);
        if (!choice) {
          return { ...menuResult(config, context), reply: `${config.fallbackMessage}\n\n${menuResult(config, context).reply}` };
        }

        if (choice === "SERVICES") {
          const { items } = await ServicesRepository.list(establishment.id, {
            page: 1,
            limit: 50,
            active: true,
          } as any);
          const list = items.map((s) => `• ${s.name} (${s.durationMinutes}min)`).join("\n") || "Nenhum serviço cadastrado.";
          return { reply: `Nossos serviços:\n${list}`, nextState: AssistantState.MENU, context };
        }

        if (choice === "PRICES") {
          const { items } = await ServicesRepository.list(establishment.id, {
            page: 1,
            limit: 50,
            active: true,
          } as any);
          const list = items.map((s) => `• ${s.name}: R$ ${Number(s.price).toFixed(2)}`).join("\n") || "Nenhum serviço cadastrado.";
          return { reply: `Nossos preços:\n${list}`, nextState: AssistantState.MENU, context };
        }

        if (choice === "BUSINESS_HOURS") {
          const week = await BusinessHoursRepository.findWeek(establishment.id);
          const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
          const list = week
            .sort((a, b) => a.weekday - b.weekday)
            .map((d) => (d.isClosed ? `${dayNames[d.weekday]}: Fechado` : `${dayNames[d.weekday]}: ${d.startTime} - ${d.endTime}`))
            .join("\n");
          return { reply: `Horário de funcionamento:\n${list}`, nextState: AssistantState.MENU, context };
        }

        if (choice === "ADDRESS") {
          const address = [establishment.address, establishment.city, establishment.state, establishment.zipCode]
            .filter(Boolean)
            .join(", ");
          return {
            reply: address ? `Nosso endereço: ${address}` : "Endereço não cadastrado no momento.",
            nextState: AssistantState.MENU,
            context,
          };
        }

        if (choice === "CONTACT") {
          const contact = [establishment.phone, establishment.email].filter(Boolean).join(" | ");
          return {
            reply: contact ? `Você pode falar conosco por: ${contact}` : "Contato não cadastrado no momento.",
            nextState: AssistantState.MENU,
            context,
          };
        }

        if (choice === "MY_APPOINTMENTS") {
          return {
            reply: "Certo! Para localizar seu agendamento, informe seu telefone de cadastro.",
            nextState: AssistantState.MY_APPTS_ASK_PHONE,
            context: {},
          };
        }

        if (choice === "BOOKING") {
          const { items } = await ServicesRepository.list(establishment.id, {
            page: 1,
            limit: 50,
            active: true,
          } as any);
          if (items.length === 0) {
            return { reply: "No momento não há serviços disponíveis para agendamento.", nextState: AssistantState.MENU, context };
          }
          const list = items.map((s, i) => `${i + 1}. ${s.name} (${s.durationMinutes}min) - R$ ${Number(s.price).toFixed(2)}`).join("\n");
          return {
            reply: `Vamos agendar! Escolha o serviço:\n${list}`,
            nextState: AssistantState.BOOKING_SELECT_SERVICE,
            context: {},
          };
        }

        return menuResult(config, context);
      }

      case AssistantState.BOOKING_SELECT_SERVICE: {
        const { items } = await ServicesRepository.list(establishment.id, { page: 1, limit: 50, active: true } as any);
        const idx = Number(normalize(input)) - 1;
        const service = items[idx];
        if (!service) {
          return { reply: "Opção inválida. Digite o número do serviço desejado.", nextState: currentState, context };
        }
        return {
          reply: `Serviço escolhido: ${service.name}. Agora informe a data desejada (DD/MM ou YYYY-MM-DD).`,
          nextState: AssistantState.BOOKING_SELECT_DATE,
          context: { ...context, serviceId: service.id, serviceName: service.name },
        };
      }

      case AssistantState.BOOKING_SELECT_DATE: {
        const date = parseDateInput(input, timezone);
        if (!date) {
          return { reply: "Data inválida. Use o formato DD/MM (ex: 25/12).", nextState: currentState, context };
        }
        const { slots, closed } = await AvailabilityService.getAvailableSlots({
          establishmentId: establishment.id,
          serviceId: context.serviceId!,
          date,
        });
        if (closed || slots.length === 0) {
          return {
            reply: `${config.closedMessage}\nTente outra data (DD/MM) ou digite "menu" para voltar.`,
            nextState: currentState,
            context,
          };
        }
        return {
          reply: `Horários disponíveis em ${formatDayMonth(new Date(slots[0].startAt), timezone)}:\n${await renderSlotsMessage(slots)}`,
          nextState: AssistantState.BOOKING_SELECT_TIME,
          context: { ...context, date },
        };
      }

      case AssistantState.BOOKING_SELECT_TIME: {
        const { slots } = await AvailabilityService.getAvailableSlots({
          establishmentId: establishment.id,
          serviceId: context.serviceId!,
          date: context.date!,
        });
        const idx = Number(normalize(input)) - 1;
        const slot = slots[idx];
        if (!slot) {
          return { reply: "Opção inválida. Digite o número do horário desejado.", nextState: currentState, context };
        }
        return {
          reply: "Perfeito! Agora, qual o seu nome?",
          nextState: AssistantState.BOOKING_CUSTOMER_NAME,
          context: { ...context, selectedSlot: slot.startTime },
        };
      }

      case AssistantState.BOOKING_CUSTOMER_NAME: {
        if (input.trim().length < 2) {
          return { reply: "Nome muito curto. Qual o seu nome completo?", nextState: currentState, context };
        }
        return {
          reply: "Certo! E o seu telefone com DDD?",
          nextState: AssistantState.BOOKING_CUSTOMER_PHONE,
          context: { ...context, customerName: input.trim() },
        };
      }

      case AssistantState.BOOKING_CUSTOMER_PHONE: {
        const phone = input.trim();
        if (phone.length < 8) {
          return { reply: "Telefone inválido. Informe seu telefone com DDD.", nextState: currentState, context };
        }
        const summary = `Confirme seu agendamento:\nServiço: ${context.serviceName}\nData: ${context.date}\nHorário: ${context.selectedSlot}\nNome: ${context.customerName}\nTelefone: ${phone}\n\nDigite "sim" para confirmar ou "não" para cancelar.`;
        return {
          reply: summary,
          nextState: AssistantState.BOOKING_CONFIRM,
          context: { ...context, customerPhone: phone },
        };
      }

      case AssistantState.BOOKING_CONFIRM: {
        const n = normalize(input);
        if (["sim", "s", "yes", "confirmar"].includes(n)) {
          const appointment = await AppointmentsService.create(
            establishment.id,
            {
              serviceId: context.serviceId!,
              date: context.date!,
              startTime: context.selectedSlot!,
              customerName: context.customerName!,
              customerPhone: context.customerPhone!,
            } as any,
            AppointmentSource.ASSISTANT
          );
          return {
            reply: `${config.confirmationMessage}\nData: ${context.date} às ${context.selectedSlot}.`,
            nextState: AssistantState.MENU,
            context: { ...context, appointmentId: appointment.id },
          };
        }
        if (["não", "nao", "n", "no"].includes(n)) {
          return { reply: config.cancellationMessage, nextState: AssistantState.MENU, context: {} };
        }
        return { reply: 'Não entendi. Digite "sim" para confirmar ou "não" para cancelar.', nextState: currentState, context };
      }

      case AssistantState.MY_APPTS_ASK_PHONE: {
        const phone = input.trim();
        const customer = await CustomersRepository.findByPhone(establishment.id, phone);
        if (!customer) {
          return { reply: "Não encontramos cadastro com este telefone. Deseja tentar novamente ou digitar \"menu\".", nextState: currentState, context };
        }
        const appointments = await AppointmentsRepository.list(establishment.id, {
          page: 1,
          limit: 10,
          customerId: customer.id,
          status: AppointmentStatus.SCHEDULED,
        } as any);
        if (appointments.items.length === 0) {
          return { reply: "Você não possui agendamentos futuros no momento.", nextState: AssistantState.MENU, context: {} };
        }
        const list = appointments.items
          .map((a, i) => `${i + 1}. ${a.service?.name} em ${utcToLocalTime(a.startAt, timezone)} (${a.startAt.toISOString().slice(0, 10)})`)
          .join("\n");
        return {
          reply: `Encontramos estes agendamentos:\n${list}\n\nDigite o número do agendamento.`,
          nextState: AssistantState.MY_APPTS_LIST,
          context: { ...context, customerPhone: phone },
        };
      }

      case AssistantState.MY_APPTS_LIST: {
        const customer = await CustomersRepository.findByPhone(establishment.id, context.customerPhone!);
        const appointments = await AppointmentsRepository.list(establishment.id, {
          page: 1,
          limit: 10,
          customerId: customer!.id,
          status: AppointmentStatus.SCHEDULED,
        } as any);
        const idx = Number(normalize(input)) - 1;
        const appointment = appointments.items[idx];
        if (!appointment) {
          return { reply: "Opção inválida. Digite o número do agendamento.", nextState: currentState, context };
        }
        return {
          reply: 'Deseja "cancelar" ou "reagendar" este agendamento?',
          nextState: AssistantState.MY_APPTS_CHOOSE_ACTION,
          context: { ...context, appointmentId: appointment.id, serviceId: appointment.serviceId },
        };
      }

      case AssistantState.MY_APPTS_CHOOSE_ACTION: {
        const n = normalize(input);
        if (n.includes("cancel")) {
          await AppointmentsService.cancel(establishment.id, context.appointmentId!, "Cancelado via assistente");
          return { reply: config.cancellationMessage, nextState: AssistantState.MENU, context: {} };
        }
        if (n.includes("reagend")) {
          return {
            reply: `${config.reschedulingMessage}\nInforme a nova data (DD/MM).`,
            nextState: AssistantState.MY_APPTS_RESCHEDULE_DATE,
            context,
          };
        }
        return { reply: 'Não entendi. Digite "cancelar" ou "reagendar".', nextState: currentState, context };
      }

      case AssistantState.MY_APPTS_RESCHEDULE_DATE: {
        const date = parseDateInput(input, timezone);
        if (!date) {
          return { reply: "Data inválida. Use o formato DD/MM.", nextState: currentState, context };
        }
        const { slots, closed } = await AvailabilityService.getAvailableSlots({
          establishmentId: establishment.id,
          serviceId: context.serviceId!,
          date,
          excludeAppointmentId: context.appointmentId,
        });
        if (closed || slots.length === 0) {
          return { reply: `${config.closedMessage}\nTente outra data.`, nextState: currentState, context };
        }
        return {
          reply: `Horários disponíveis:\n${await renderSlotsMessage(slots)}`,
          nextState: AssistantState.MY_APPTS_RESCHEDULE_TIME,
          context: { ...context, date },
        };
      }

      case AssistantState.MY_APPTS_RESCHEDULE_TIME: {
        const { slots } = await AvailabilityService.getAvailableSlots({
          establishmentId: establishment.id,
          serviceId: context.serviceId!,
          date: context.date!,
          excludeAppointmentId: context.appointmentId,
        });
        const idx = Number(normalize(input)) - 1;
        const slot = slots[idx];
        if (!slot) {
          return { reply: "Opção inválida. Digite o número do horário.", nextState: currentState, context };
        }
        await AppointmentsService.reschedule(establishment.id, context.appointmentId!, {
          date: context.date!,
          startTime: slot.startTime,
        });
        return {
          reply: `${config.confirmationMessage}\nNovo horário: ${context.date} às ${slot.startTime}.`,
          nextState: AssistantState.MENU,
          context: {},
        };
      }

      default:
        return menuResult(config, {});
    }
  },
};

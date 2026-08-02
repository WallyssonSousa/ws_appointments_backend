import "reflect-metadata";
import { AppDataSource } from "../data-source";
import { User } from "../../entities/User";
import { Establishment } from "../../entities/Establishment";
import { Service } from "../../entities/Service";
import { Customer } from "../../entities/Customer";
import { BusinessHour } from "../../entities/BusinessHour";
import { Appointment } from "../../entities/Appointment";
import { FinanceRecord } from "../../entities/FinanceRecord";
import { AssistantConfig } from "../../entities/AssistantConfig";
import { AppointmentSource, AppointmentStatus, FinanceStatus, PaymentMethod, PlanType } from "../../entities/enums";
import { hashPassword } from "../../shared/security/password";
import { localToUtc, addMinutes } from "../../utils/date";
import { logger } from "../../shared/logger";

const TIMEZONE = "America/Sao_Paulo";

function todayPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

async function run() {
  await AppDataSource.initialize();
  logger.info("Conectado ao banco. Iniciando seed...");

  const userRepo = AppDataSource.getRepository(User);
  const establishmentRepo = AppDataSource.getRepository(Establishment);
  const serviceRepo = AppDataSource.getRepository(Service);
  const customerRepo = AppDataSource.getRepository(Customer);
  const businessHourRepo = AppDataSource.getRepository(BusinessHour);
  const appointmentRepo = AppDataSource.getRepository(Appointment);
  const financeRepo = AppDataSource.getRepository(FinanceRecord);
  const assistantConfigRepo = AppDataSource.getRepository(AssistantConfig);

  // ---------- Usuário demo ----------
  const demoEmail = "demo@agendaja.com.br";
  let user = await userRepo.findOne({ where: { email: demoEmail } });
  if (!user) {
    user = await userRepo.save(
      userRepo.create({
        name: "Wallysson (Demo)",
        email: demoEmail,
        passwordHash: await hashPassword("Demo@123"),
      })
    );
    logger.info(`Usuário demo criado: ${demoEmail} / senha: Demo@123`);
  } else {
    logger.info("Usuário demo já existia, reutilizando.");
  }

  // ---------- Estabelecimento demo ----------
  let establishment = await establishmentRepo.findOne({ where: { slug: "barbearia-demo" } });
  if (!establishment) {
    establishment = await establishmentRepo.save(
      establishmentRepo.create({
        ownerId: user.id,
        name: "Barbearia Demo",
        slug: "barbearia-demo",
        description: "Barbearia de demonstração do agenda_ws — cortes, barba e muito mais.",
        phone: "(11) 91234-5678",
        email: "contato@barbeariademo.com.br",
        address: "Rua das Tesouras, 123",
        city: "São Paulo",
        state: "SP",
        zipCode: "01000-000",
        timezone: TIMEZONE,
        primaryColor: "#111827",
        secondaryColor: "#F59E0B",
        plan: PlanType.ASSISTANT,
      })
    );
    logger.info(`Estabelecimento demo criado: /agendar/${establishment.slug}`);
  } else {
    logger.info("Estabelecimento demo já existia, reutilizando.");
  }

  // ---------- Horários de funcionamento ----------
  const existingHours = await businessHourRepo.find({ where: { establishmentId: establishment.id } });
  if (existingHours.length === 0) {
    const days = [
      { weekday: 0, isClosed: true, startTime: null, endTime: null, breakStart: null, breakEnd: null },
      { weekday: 1, isClosed: false, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
      { weekday: 2, isClosed: false, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
      { weekday: 3, isClosed: false, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
      { weekday: 4, isClosed: false, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
      { weekday: 5, isClosed: false, startTime: "09:00", endTime: "19:00", breakStart: "12:00", breakEnd: "13:00" },
      { weekday: 6, isClosed: false, startTime: "09:00", endTime: "13:00", breakStart: null, breakEnd: null },
    ];
    await businessHourRepo.save(days.map((d) => businessHourRepo.create({ establishmentId: establishment!.id, ...d })));
    logger.info("Horários de funcionamento criados");
  }

  // ---------- Serviços ----------
  let services = await serviceRepo.find({ where: { establishmentId: establishment.id } });
  if (services.length === 0) {
    services = await serviceRepo.save([
      serviceRepo.create({ establishmentId: establishment.id, name: "Corte masculino", description: "Corte tradicional na tesoura ou máquina", price: "35.00", durationMinutes: 30, active: true }),
      serviceRepo.create({ establishmentId: establishment.id, name: "Barba", description: "Barba feita na navalha com toalha quente", price: "25.00", durationMinutes: 30, active: true }),
      serviceRepo.create({ establishmentId: establishment.id, name: "Corte + Barba", description: "Combo completo", price: "55.00", durationMinutes: 60, active: true }),
    ]);
    logger.info("Serviços demo criados");
  }

  // ---------- Clientes ----------
  let customers = await customerRepo.find({ where: { establishmentId: establishment.id } });
  if (customers.length === 0) {
    customers = await customerRepo.save([
      customerRepo.create({ establishmentId: establishment.id, name: "João Silva", phone: "11999990001", email: "joao@example.com" }),
      customerRepo.create({ establishmentId: establishment.id, name: "Carlos Souza", phone: "11999990002", email: "carlos@example.com" }),
      customerRepo.create({ establishmentId: establishment.id, name: "Pedro Lima", phone: "11999990003", email: null }),
    ]);
    logger.info("Clientes demo criados");
  }

  // ---------- Configuração do assistente ----------
  const existingConfig = await assistantConfigRepo.findOne({ where: { establishmentId: establishment.id } });
  if (!existingConfig) {
    await assistantConfigRepo.save(
      assistantConfigRepo.create({
        establishmentId: establishment.id,
        welcomeMessage: `Olá! 👋 Bem-vindo à ${establishment.name}. Como podemos ajudar?`,
      })
    );
    logger.info("Configuração do assistente criada");
  }

  // ---------- Agendamentos + financeiro ----------
  const existingAppointments = await appointmentRepo.find({ where: { establishmentId: establishment.id } });
  if (existingAppointments.length === 0) {
    const corte = services[0];
    const barba = services[1];
    const comboCorteBarba = services[2];

    // Atendimento concluído no passado (com financeiro pago)
    const pastDate = todayPlusDays(-7);
    const pastStart = localToUtc(pastDate, "10:00", TIMEZONE);
    const pastAppointment = await appointmentRepo.save(
      appointmentRepo.create({
        establishmentId: establishment.id,
        customerId: customers[0].id,
        serviceId: corte.id,
        startAt: pastStart,
        endAt: addMinutes(pastStart, corte.durationMinutes),
        status: AppointmentStatus.COMPLETED,
        source: AppointmentSource.DASHBOARD,
      })
    );
    await financeRepo.save(
      financeRepo.create({
        establishmentId: establishment.id,
        appointmentId: pastAppointment.id,
        amount: corte.price,
        status: FinanceStatus.PAID,
        paymentMethod: PaymentMethod.PIX,
        paidAt: pastStart,
      })
    );

    // Outro atendimento concluído, serviço combo
    const pastDate2 = todayPlusDays(-3);
    const pastStart2 = localToUtc(pastDate2, "15:00", TIMEZONE);
    const pastAppointment2 = await appointmentRepo.save(
      appointmentRepo.create({
        establishmentId: establishment.id,
        customerId: customers[1].id,
        serviceId: comboCorteBarba.id,
        startAt: pastStart2,
        endAt: addMinutes(pastStart2, comboCorteBarba.durationMinutes),
        status: AppointmentStatus.COMPLETED,
        source: AppointmentSource.PUBLIC_BOOKING,
      })
    );
    await financeRepo.save(
      financeRepo.create({
        establishmentId: establishment.id,
        appointmentId: pastAppointment2.id,
        amount: comboCorteBarba.price,
        status: FinanceStatus.PAID,
        paymentMethod: PaymentMethod.CASH,
        paidAt: pastStart2,
      })
    );

    // Agendamento para hoje (confirmado)
    const todayStr = todayPlusDays(0);
    const todayStart = localToUtc(todayStr, "16:00", TIMEZONE);
    await appointmentRepo.save(
      appointmentRepo.create({
        establishmentId: establishment.id,
        customerId: customers[2].id,
        serviceId: barba.id,
        startAt: todayStart,
        endAt: addMinutes(todayStart, barba.durationMinutes),
        status: AppointmentStatus.CONFIRMED,
        source: AppointmentSource.DASHBOARD,
      })
    );

    // Agendamento futuro (agendado)
    const futureDate = todayPlusDays(2);
    const futureStart = localToUtc(futureDate, "11:00", TIMEZONE);
    await appointmentRepo.save(
      appointmentRepo.create({
        establishmentId: establishment.id,
        customerId: customers[0].id,
        serviceId: comboCorteBarba.id,
        startAt: futureStart,
        endAt: addMinutes(futureStart, comboCorteBarba.durationMinutes),
        status: AppointmentStatus.SCHEDULED,
        source: AppointmentSource.ASSISTANT,
      })
    );

    logger.info("Agendamentos e registros financeiros demo criados");
  }

  logger.info("Seed concluído com sucesso!");
  logger.info(`Login demo -> email: ${demoEmail} | senha: Demo@123`);
  logger.info(`Página pública demo -> /public/establishments/${establishment.slug}`);

  await AppDataSource.destroy();
  process.exit(0);
}

run().catch(async (err) => {
  logger.error("Erro ao executar seed", { error: err instanceof Error ? err.message : err });
  try {
    await AppDataSource.destroy();
  } catch {
    // ignore
  }
  process.exit(1);
});

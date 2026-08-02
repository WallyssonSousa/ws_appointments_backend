export enum PlanType {
  FREE = "free",
  ESSENTIAL = "essential",
  PROFESSIONAL = "professional",
  ASSISTANT = "assistant",
}

export enum AppointmentStatus {
  SCHEDULED = "scheduled",
  CONFIRMED = "confirmed",
  COMPLETED = "completed",
  CANCELLED = "cancelled",
  NO_SHOW = "no_show",
}

export enum AppointmentSource {
  DASHBOARD = "dashboard",
  PUBLIC_BOOKING = "public_booking",
  ASSISTANT = "assistant",
}

export enum FinanceStatus {
  PENDING = "pending",
  PAID = "paid",
  CANCELLED = "cancelled",
}

export enum PaymentMethod {
  CASH = "cash",
  PIX = "pix",
  DEBIT = "debit",
  CREDIT = "credit",
  OTHER = "other",
}

export enum ScheduleExceptionType {
  CLOSED_DAY = "closed_day",
  CLOSED_PERIOD = "closed_period",
  CUSTOM_HOURS = "custom_hours",
}

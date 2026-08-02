const successResponse = (dataSchema: Record<string, unknown> = { type: "object" }) => ({
  type: "object",
  properties: {
    success: { type: "boolean", example: true },
    data: dataSchema,
  },
});

const errorResponse = {
  type: "object",
  properties: {
    success: { type: "boolean", example: false },
    error: {
      type: "object",
      properties: {
        code: { type: "string", example: "VALIDATION_ERROR" },
        message: { type: "string", example: "Dados inválidos" },
      },
    },
  },
};

const bearerAuth = [{ bearerAuth: [] as string[] }];

const genericErrorResponses = {
  400: { description: "Requisição inválida", content: { "application/json": { schema: errorResponse } } },
  401: { description: "Não autenticado", content: { "application/json": { schema: errorResponse } } },
  403: { description: "Acesso não permitido / recurso fora do plano", content: { "application/json": { schema: errorResponse } } },
  404: { description: "Não encontrado", content: { "application/json": { schema: errorResponse } } },
  409: { description: "Conflito", content: { "application/json": { schema: errorResponse } } },
  422: { description: "Erro de validação", content: { "application/json": { schema: errorResponse } } },
};

export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "agenda_ws API",
    version: "1.0.0",
    description:
      "API do agenda_ws — SaaS de agenda e agendamento online para pequenos profissionais e estabelecimentos. " +
      "Todas as respostas seguem o padrão { success, data } ou { success: false, error: { code, message } }. " +
      "Rotas sob /api exigem autenticação via Bearer token (exceto /api/plans). Rotas sob /public não exigem autenticação " +
      "e são usadas pela página pública de agendamento e pelo assistente virtual.",
  },
  servers: [{ url: "/", description: "Servidor atual" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Error: errorResponse,
    },
  },
  tags: [
    { name: "Auth" },
    { name: "Establishments" },
    { name: "Plans" },
    { name: "Services" },
    { name: "Customers" },
    { name: "Business Hours" },
    { name: "Availability" },
    { name: "Appointments" },
    { name: "Financial" },
    { name: "Dashboard" },
    { name: "Assistant" },
    { name: "Public Booking" },
    { name: "Public Assistant" },
  ],
  paths: {
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Cria uma nova conta de usuário",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Conta criada", content: { "application/json": { schema: successResponse() } } },
          ...genericErrorResponses,
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Autentica um usuário e retorna access/refresh tokens",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: { email: { type: "string" }, password: { type: "string" } },
              },
            },
          },
        },
        responses: {
          200: { description: "Login efetuado", content: { "application/json": { schema: successResponse() } } },
          ...genericErrorResponses,
        },
      },
    },
    "/api/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Gera um novo par de tokens a partir de um refresh token válido",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", properties: { refreshToken: { type: "string" } } } } },
        },
        responses: { 200: { description: "Tokens renovados" }, ...genericErrorResponses },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Revoga um refresh token (encerra a sessão)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", properties: { refreshToken: { type: "string" } } } } },
        },
        responses: { 200: { description: "Sessão encerrada" } },
      },
    },
    "/api/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Solicita recuperação de senha",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object", properties: { email: { type: "string" } } } } },
        },
        responses: { 200: { description: "Instruções enviadas (se o e-mail existir)" } },
      },
    },
    "/api/auth/reset-password": {
      post: {
        tags: ["Auth"],
        summary: "Redefine a senha usando o token de recuperação",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", properties: { token: { type: "string" }, newPassword: { type: "string" } } },
            },
          },
        },
        responses: { 200: { description: "Senha redefinida" }, ...genericErrorResponses },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Retorna os dados do usuário autenticado",
        security: bearerAuth,
        responses: { 200: { description: "Usuário atual" }, ...genericErrorResponses },
      },
    },
    "/api/auth/change-password": {
      post: {
        tags: ["Auth"],
        summary: "Altera a senha do usuário autenticado",
        security: bearerAuth,
        responses: { 200: { description: "Senha alterada" }, ...genericErrorResponses },
      },
    },
    "/api/establishments": {
      post: {
        tags: ["Establishments"],
        summary: "Cria o estabelecimento do usuário autenticado",
        security: bearerAuth,
        responses: { 201: { description: "Criado" }, ...genericErrorResponses },
      },
    },
    "/api/establishments/me": {
      get: {
        tags: ["Establishments"],
        summary: "Retorna o estabelecimento do usuário autenticado",
        security: bearerAuth,
        responses: { 200: { description: "OK" }, ...genericErrorResponses },
      },
      patch: {
        tags: ["Establishments"],
        summary: "Atualiza dados do estabelecimento (nome, contato, personalização, etc.)",
        security: bearerAuth,
        responses: { 200: { description: "Atualizado" }, ...genericErrorResponses },
      },
    },
    "/api/establishments/me/plan": {
      patch: {
        tags: ["Establishments"],
        summary: "Altera o plano do estabelecimento",
        security: bearerAuth,
        responses: { 200: { description: "Plano alterado" }, ...genericErrorResponses },
      },
    },
    "/api/plans": {
      get: {
        tags: ["Plans"],
        summary: "Lista os planos disponíveis e seus recursos",
        responses: { 200: { description: "Lista de planos" } },
      },
    },
    "/api/services": {
      get: {
        tags: ["Services"],
        summary: "Lista os serviços do estabelecimento (paginado)",
        security: bearerAuth,
        parameters: [
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "active", in: "query", schema: { type: "string", enum: ["true", "false"] } },
        ],
        responses: { 200: { description: "Lista paginada" }, ...genericErrorResponses },
      },
      post: {
        tags: ["Services"],
        summary: "Cria um serviço",
        security: bearerAuth,
        responses: { 201: { description: "Criado" }, ...genericErrorResponses },
      },
    },
    "/api/services/{id}": {
      get: { tags: ["Services"], summary: "Busca um serviço", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
      patch: { tags: ["Services"], summary: "Atualiza um serviço", security: bearerAuth, responses: { 200: { description: "Atualizado" }, ...genericErrorResponses } },
      delete: { tags: ["Services"], summary: "Remove um serviço", security: bearerAuth, responses: { 200: { description: "Removido" }, ...genericErrorResponses } },
    },
    "/api/customers": {
      get: { tags: ["Customers"], summary: "Lista clientes (paginado)", security: bearerAuth, responses: { 200: { description: "Lista paginada" }, ...genericErrorResponses } },
      post: { tags: ["Customers"], summary: "Cria um cliente", security: bearerAuth, responses: { 201: { description: "Criado" }, ...genericErrorResponses } },
    },
    "/api/customers/{id}": {
      get: { tags: ["Customers"], summary: "Busca um cliente", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
      patch: { tags: ["Customers"], summary: "Atualiza um cliente", security: bearerAuth, responses: { 200: { description: "Atualizado" }, ...genericErrorResponses } },
      delete: { tags: ["Customers"], summary: "Remove um cliente", security: bearerAuth, responses: { 200: { description: "Removido" }, ...genericErrorResponses } },
    },
    "/api/customers/{id}/history": {
      get: {
        tags: ["Customers"],
        summary: "Histórico de atendimentos do cliente (último atendimento, total gasto, serviços utilizados)",
        security: bearerAuth,
        responses: { 200: { description: "Histórico" }, ...genericErrorResponses },
      },
    },
    "/api/business-hours": {
      get: { tags: ["Business Hours"], summary: "Retorna o horário de funcionamento semanal", security: bearerAuth, responses: { 200: { description: "OK" } } },
      put: { tags: ["Business Hours"], summary: "Atualiza o horário de funcionamento semanal", security: bearerAuth, responses: { 200: { description: "Atualizado" }, ...genericErrorResponses } },
    },
    "/api/business-hours/exceptions": {
      get: { tags: ["Business Hours"], summary: "Lista bloqueios/exceções de agenda", security: bearerAuth, responses: { 200: { description: "OK" } } },
      post: { tags: ["Business Hours"], summary: "Cria um bloqueio/exceção (dia fechado, período bloqueado ou horário customizado)", security: bearerAuth, responses: { 201: { description: "Criado" }, ...genericErrorResponses } },
    },
    "/api/business-hours/exceptions/{id}": {
      delete: { tags: ["Business Hours"], summary: "Remove um bloqueio/exceção", security: bearerAuth, responses: { 200: { description: "Removido" }, ...genericErrorResponses } },
    },
    "/api/availability": {
      get: {
        tags: ["Availability"],
        summary: "Calcula os horários disponíveis para um serviço em uma data (motor de disponibilidade)",
        security: bearerAuth,
        parameters: [
          { name: "serviceId", in: "query", required: true, schema: { type: "string", format: "uuid" } },
          { name: "date", in: "query", required: true, schema: { type: "string", example: "2026-08-10" } },
        ],
        responses: { 200: { description: "Lista de horários disponíveis" }, ...genericErrorResponses },
      },
    },
    "/api/appointments": {
      get: {
        tags: ["Appointments"],
        summary: "Lista agendamentos (filtros: from, to, status, customerId, serviceId)",
        security: bearerAuth,
        responses: { 200: { description: "Lista paginada" }, ...genericErrorResponses },
      },
      post: {
        tags: ["Appointments"],
        summary: "Cria um agendamento (revalida disponibilidade no servidor para evitar double-booking)",
        security: bearerAuth,
        responses: { 201: { description: "Criado" }, ...genericErrorResponses },
      },
    },
    "/api/appointments/{id}": {
      get: { tags: ["Appointments"], summary: "Busca um agendamento", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
    },
    "/api/appointments/{id}/reschedule": {
      patch: { tags: ["Appointments"], summary: "Reagenda (revalida disponibilidade)", security: bearerAuth, responses: { 200: { description: "Reagendado" }, ...genericErrorResponses } },
    },
    "/api/appointments/{id}/confirm": {
      post: { tags: ["Appointments"], summary: "Confirma um agendamento", security: bearerAuth, responses: { 200: { description: "Confirmado" }, ...genericErrorResponses } },
    },
    "/api/appointments/{id}/cancel": {
      post: { tags: ["Appointments"], summary: "Cancela um agendamento", security: bearerAuth, responses: { 200: { description: "Cancelado" }, ...genericErrorResponses } },
    },
    "/api/appointments/{id}/complete": {
      post: { tags: ["Appointments"], summary: "Marca como concluído (gera registro financeiro pendente)", security: bearerAuth, responses: { 200: { description: "Concluído" }, ...genericErrorResponses } },
    },
    "/api/appointments/{id}/no-show": {
      post: { tags: ["Appointments"], summary: "Marca como não comparecimento", security: bearerAuth, responses: { 200: { description: "Marcado" }, ...genericErrorResponses } },
    },
    "/api/financial/summary": {
      get: { tags: ["Financial"], summary: "Resumo financeiro do período (requer plano Profissional ou Assistente)", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
    },
    "/api/financial/records": {
      get: { tags: ["Financial"], summary: "Lista registros financeiros (paginado)", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
      post: { tags: ["Financial"], summary: "Cria um registro financeiro manual", security: bearerAuth, responses: { 201: { description: "Criado" }, ...genericErrorResponses } },
    },
    "/api/financial/records/{id}": {
      patch: { tags: ["Financial"], summary: "Atualiza um registro financeiro (ex: marcar como pago)", security: bearerAuth, responses: { 200: { description: "Atualizado" }, ...genericErrorResponses } },
    },
    "/api/dashboard/overview": {
      get: { tags: ["Dashboard"], summary: "Visão geral do dashboard (agenda de hoje, próximos, financeiro, etc.)", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
    },
    "/api/assistant/config": {
      get: { tags: ["Assistant"], summary: "Retorna a configuração do assistente virtual (requer plano Assistente)", security: bearerAuth, responses: { 200: { description: "OK" }, ...genericErrorResponses } },
      patch: { tags: ["Assistant"], summary: "Atualiza a configuração do assistente virtual", security: bearerAuth, responses: { 200: { description: "Atualizado" }, ...genericErrorResponses } },
    },
    "/public/establishments/{slug}": {
      get: { tags: ["Public Booking"], summary: "Perfil público do estabelecimento (campos variam conforme o plano)", responses: { 200: { description: "OK" }, ...genericErrorResponses } },
    },
    "/public/establishments/{slug}/services": {
      get: { tags: ["Public Booking"], summary: "Lista os serviços ativos do estabelecimento", responses: { 200: { description: "OK" } } },
    },
    "/public/establishments/{slug}/business-hours": {
      get: { tags: ["Public Booking"], summary: "Horário de funcionamento público", responses: { 200: { description: "OK" } } },
    },
    "/public/establishments/{slug}/availability": {
      get: {
        tags: ["Public Booking"],
        summary: "Horários disponíveis para agendamento (mesmo motor usado no dashboard)",
        parameters: [
          { name: "serviceId", in: "query", required: true, schema: { type: "string", format: "uuid" } },
          { name: "date", in: "query", required: true, schema: { type: "string" } },
        ],
        responses: { 200: { description: "OK" }, ...genericErrorResponses },
      },
    },
    "/public/establishments/{slug}/appointments": {
      post: {
        tags: ["Public Booking"],
        summary: "Cria um agendamento sem necessidade de conta (cliente final)",
        responses: { 201: { description: "Criado" }, ...genericErrorResponses },
      },
    },
    "/public/assistant/{slug}/start": {
      post: { tags: ["Public Assistant"], summary: "Inicia uma sessão do assistente virtual (widget web)", responses: { 201: { description: "Sessão iniciada" }, ...genericErrorResponses } },
    },
    "/public/assistant/{slug}/message": {
      post: { tags: ["Public Assistant"], summary: "Envia uma mensagem para o assistente virtual e recebe a próxima resposta do fluxo", responses: { 200: { description: "OK" }, ...genericErrorResponses } },
    },
  },
};

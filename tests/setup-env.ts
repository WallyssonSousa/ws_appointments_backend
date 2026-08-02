process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-access-secret-please-ignore";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-refresh-secret-please-ignore";
process.env.POSTGRES_DB = process.env.POSTGRES_DB ?? "agendaja_test";
process.env.POSTGRES_HOST = process.env.POSTGRES_HOST ?? "localhost";
process.env.POSTGRES_USER = process.env.POSTGRES_USER ?? "agendaja";
process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD ?? "agendaja123";

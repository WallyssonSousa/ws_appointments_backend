import "reflect-metadata";
import { createApp } from "./app";
import { AppDataSource } from "./database/data-source";
import { env } from "./config/env";
import { logger } from "./shared/logger";

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    logger.info("Conexão com o banco de dados estabelecida");

    const app = createApp();

    app.listen(env.PORT, () => {
      logger.info(`Servidor rodando em ${env.API_URL} (porta ${env.PORT})`);
      logger.info(`Documentação disponível em ${env.API_URL}/docs`);
    });
  } catch (err) {
    logger.error("Falha ao iniciar o servidor", { error: err instanceof Error ? err.message : err });
    process.exit(1);
  }
}

bootstrap();

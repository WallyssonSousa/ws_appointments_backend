import { AppError } from "../../shared/errors/AppError";
import { hashPassword, verifyPassword } from "../../shared/security/password";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  refreshExpiryDate,
  signAccessToken,
} from "../../shared/security/tokens";
import { logger } from "../../shared/logger";
import { isProduction } from "../../config/env";
import { AuthRepository } from "./auth.repository";
import { ChangePasswordInput, LoginInput, RegisterInput, ResetPasswordInput } from "./auth.schemas";

function toPublicUser(user: { id: string; name: string; email: string; createdAt: Date }) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

async function issueTokenPair(user: { id: string; name: string; email: string }) {
  const accessToken = signAccessToken({ sub: user.id, name: user.name, email: user.email });

  const refreshTokenRaw = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(refreshTokenRaw);
  const expiresAt = refreshExpiryDate();

  await AuthRepository.saveRefreshToken({ userId: user.id, tokenHash, expiresAt });

  return { accessToken, refreshToken: refreshTokenRaw };
}

export const AuthService = {
  async register(input: RegisterInput) {
    const existing = await AuthRepository.findUserByEmail(input.email);
    if (existing) {
      throw AppError.conflict("Já existe uma conta cadastrada com este e-mail");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await AuthRepository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    const tokens = await issueTokenPair(user);

    return { user: toPublicUser(user), ...tokens };
  },

  async login(input: LoginInput) {
    const user = await AuthRepository.findUserByEmail(input.email);
    if (!user) {
      throw AppError.unauthorized("E-mail ou senha inválidos");
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw AppError.unauthorized("E-mail ou senha inválidos");
    }

    const tokens = await issueTokenPair(user);
    return { user: toPublicUser(user), ...tokens };
  },

  async refresh(refreshTokenRaw: string) {
    const tokenHash = hashOpaqueToken(refreshTokenRaw);
    const stored = await AuthRepository.findRefreshTokenByHash(tokenHash);

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw AppError.unauthorized("Refresh token inválido ou expirado");
    }

    const user = await AuthRepository.findUserById(stored.userId);
    if (!user) {
      throw AppError.unauthorized("Usuário não encontrado");
    }

    // Rotação: revoga o token usado e emite um novo par
    await AuthRepository.revokeRefreshToken(stored.id);
    const tokens = await issueTokenPair(user);

    return { user: toPublicUser(user), ...tokens };
  },

  async logout(refreshTokenRaw: string) {
    const tokenHash = hashOpaqueToken(refreshTokenRaw);
    const stored = await AuthRepository.findRefreshTokenByHash(tokenHash);
    if (stored) {
      await AuthRepository.revokeRefreshToken(stored.id);
    }
  },

  async me(userId: string) {
    const user = await AuthRepository.findUserById(userId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }
    return toPublicUser(user);
  },

  async forgotPassword(email: string) {
    const user = await AuthRepository.findUserByEmail(email);

    // Nunca revelamos se o e-mail existe ou não (evita enumeração de usuários)
    if (!user) {
      return { message: "Se o e-mail existir, enviaremos instruções de recuperação." };
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashOpaqueToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1h

    await AuthRepository.createPasswordResetToken({ userId: user.id, tokenHash, expiresAt });

    // Não há serviço de e-mail integrado neste MVP. Em produção, aqui se
    // dispararia o envio do e-mail com o link de recuperação.
    logger.info("Password reset token generated", { userId: user.id });

    return {
      message: "Se o e-mail existir, enviaremos instruções de recuperação.",
      // Em ambiente de desenvolvimento, devolvemos o token para facilitar testes manuais/E2E.
      ...(isProduction ? {} : { devResetToken: rawToken }),
    };
  },

  async resetPassword(input: ResetPasswordInput) {
    const tokenHash = hashOpaqueToken(input.token);
    const stored = await AuthRepository.findPasswordResetTokenByHash(tokenHash);

    if (!stored || stored.used || stored.expiresAt < new Date()) {
      throw AppError.unauthorized("Token de recuperação inválido ou expirado");
    }

    const passwordHash = await hashPassword(input.newPassword);
    await AuthRepository.updateUserPassword(stored.userId, passwordHash);
    await AuthRepository.markPasswordResetTokenUsed(stored.id);
    await AuthRepository.revokeAllRefreshTokensForUser(stored.userId);

    return { message: "Senha redefinida com sucesso" };
  },

  async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await AuthRepository.findUserById(userId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    const valid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!valid) {
      throw AppError.unauthorized("Senha atual incorreta");
    }

    const passwordHash = await hashPassword(input.newPassword);
    await AuthRepository.updateUserPassword(userId, passwordHash);
    await AuthRepository.revokeAllRefreshTokensForUser(userId);

    return { message: "Senha alterada com sucesso" };
  },
};

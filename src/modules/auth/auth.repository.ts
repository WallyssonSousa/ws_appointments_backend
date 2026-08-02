import { LessThan } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { User } from "../../entities/User";
import { RefreshToken } from "../../entities/RefreshToken";
import { PasswordResetToken } from "../../entities/PasswordResetToken";

export const AuthRepository = {
  users: () => AppDataSource.getRepository(User),
  refreshTokens: () => AppDataSource.getRepository(RefreshToken),
  passwordResetTokens: () => AppDataSource.getRepository(PasswordResetToken),

  findUserByEmail(email: string) {
    return AuthRepository.users().findOne({ where: { email: email.toLowerCase() } });
  },

  findUserById(id: string) {
    return AuthRepository.users().findOne({ where: { id } });
  },

  async createUser(data: { name: string; email: string; passwordHash: string }) {
    const repo = AuthRepository.users();
    const user = repo.create({ ...data, email: data.email.toLowerCase() });
    return repo.save(user);
  },

  async saveRefreshToken(data: { userId: string; tokenHash: string; expiresAt: Date }) {
    const repo = AuthRepository.refreshTokens();
    const token = repo.create(data);
    return repo.save(token);
  },

  findRefreshTokenByHash(tokenHash: string) {
    return AuthRepository.refreshTokens().findOne({ where: { tokenHash } });
  },

  async revokeRefreshToken(id: string) {
    await AuthRepository.refreshTokens().update({ id }, { revoked: true });
  },

  async revokeAllRefreshTokensForUser(userId: string) {
    await AuthRepository.refreshTokens().update({ userId, revoked: false }, { revoked: true });
  },

  async purgeExpiredRefreshTokens() {
    await AuthRepository.refreshTokens().delete({ expiresAt: LessThan(new Date()) });
  },

  async createPasswordResetToken(data: { userId: string; tokenHash: string; expiresAt: Date }) {
    const repo = AuthRepository.passwordResetTokens();
    const token = repo.create(data);
    return repo.save(token);
  },

  findPasswordResetTokenByHash(tokenHash: string) {
    return AuthRepository.passwordResetTokens().findOne({ where: { tokenHash } });
  },

  async markPasswordResetTokenUsed(id: string) {
    await AuthRepository.passwordResetTokens().update({ id }, { used: true });
  },

  async updateUserPassword(userId: string, passwordHash: string) {
    await AuthRepository.users().update({ id: userId }, { passwordHash });
  },
};

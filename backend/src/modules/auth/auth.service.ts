import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { ApiError } from '../../utils/ApiError';
import crypto from 'node:crypto';
import type { AuthUser } from '../../middleware/auth';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

function signAccess(user: AuthUser) {
  return jwt.sign({ email: user.email, role: user.role }, env.jwtAccessSecret, {
    subject: user.id,
    expiresIn: env.jwtAccessExpires as jwt.SignOptions['expiresIn'],
  });
}

function hashRefreshToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseExpires(value: string): number {
  if (value.endsWith('d')) return Number(value.slice(0, -1)) * 86400;
  if (value.endsWith('m') && !value.endsWith('min')) return Number(value.slice(0, -1)) * 60;
  return 60 * 60 * 24 * 30;
}

async function issueTokenPair(userId: string): Promise<TokenPair> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) throw ApiError.unauthorized();

  const authUser: AuthUser = user;
  const accessToken = signAccess(authUser);
  const refreshToken = jwt.sign({ jti: crypto.randomUUID() }, env.jwtRefreshSecret, {
    subject: userId,
    expiresIn: env.jwtRefreshExpires as jwt.SignOptions['expiresIn'],
  });

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + parseExpires(env.jwtRefreshExpires) * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: parseExpires(env.jwtAccessExpires),
  };
}

export const authService = {
  async register(name: string, email: string, password: string) {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) throw ApiError.conflict('Ya existe una cuenta con ese email');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        preferences: {
          create: [
            { key: 'notifications', value: 'true' },
            { key: 'sound', value: 'true' },
            { key: 'vibration', value: 'true' },
          ],
        },
      },
      select: { id: true, name: true, email: true, role: true },
    });

    const tokens = await issueTokenPair(user.id);
    return { user, ...tokens };
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) throw ApiError.unauthorized('Credenciales inválidas');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw ApiError.unauthorized('Credenciales inválidas');

    const tokens = await issueTokenPair(user.id);
    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      ...tokens,
    };
  },

  async refresh(refreshToken: string) {
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(refreshToken, env.jwtRefreshSecret) as jwt.JwtPayload;
    } catch {
      throw ApiError.unauthorized('Token de refresco inválido');
    }

    const tokenHash = hashRefreshToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw ApiError.unauthorized('Token de refresco inválido o revocado');
    }

    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const tokens = await issueTokenPair(payload.sub as string);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub as string },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) throw ApiError.unauthorized();
    return { user, ...tokens };
  },

  async logout(refreshToken: string) {
    const tokenHash = hashRefreshToken(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
  },

  async getMe(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        profile: true,
      },
    });
  },

  async deleteAccount(userId: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw ApiError.notFound('Usuario no encontrado');
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw ApiError.unauthorized('Contraseña incorrecta');
    await prisma.user.delete({ where: { id: userId } });
  },
};

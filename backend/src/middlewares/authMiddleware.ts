import type { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Errors } from '../utils/AppError.js';
import type { AuthTokenPayload, UserRole } from '../models/types.js';
import { getRepository } from '../repositories/index.js';
import { recordAudit } from '../services/auditService.js';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

export function verifyJwtToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
  if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.role !== 'string') {
    throw Errors.unauthorized('Invalid authentication token.');
  }
  return {
    sub: decoded.sub,
    jti: typeof decoded.jti === 'string' ? decoded.jti : undefined,
    exp: typeof decoded.exp === 'number' ? decoded.exp : undefined,
    pseudonym: typeof decoded.pseudonym === 'string' ? decoded.pseudonym : '',
    role: decoded.role as UserRole,
    staffMfa: Boolean(decoded.staffMfa),
  };
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return next(Errors.unauthorized('Missing Bearer authentication token.'));
    }
    const token = header.slice(7).trim();
    const payload = verifyJwtToken(token);

    if (payload.jti && (await getRepository().isTokenRevoked(payload.jti))) {
      return next(Errors.unauthorized('Session has been signed out. Please sign in again.'));
    }

    // Sync live role/pseudonym for persisted user accounts when available
    if (!payload.staffMfa) {
      const user = await getRepository().findUserById(payload.sub);
      if (!user) {
        return next(Errors.unauthorized('Account no longer exists.'));
      }
      req.auth = {
        sub: user.id,
        jti: payload.jti,
        exp: payload.exp,
        pseudonym: user.pseudonym,
        role: user.role,
        staffMfa: false,
      };
    } else {
      req.auth = payload;
    }
    return next();
  } catch {
    return next(Errors.unauthorized('Invalid or expired authentication token.'));
  }
}

export function requireRoles(...allowedRoles: UserRole[]): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(Errors.unauthorized());
    }
    if (!allowedRoles.includes(req.auth.role)) {
      await recordAudit({
        actor: req.auth.pseudonym || req.auth.sub,
        role: req.auth.role,
        action: `Denied unauthorized access attempt to ${req.method} ${req.originalUrl}`,
        target: req.originalUrl,
        reason: 'RBAC least-privilege enforcement (NFR-SEC-01)',
      });
      return next(Errors.forbidden('Your role does not have permission to access this resource.'));
    }
    return next();
  };
}

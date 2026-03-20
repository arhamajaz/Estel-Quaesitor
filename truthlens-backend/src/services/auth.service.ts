import bcrypt from "bcrypt";
import jwt, { JwtPayload as JsonWebTokenPayload } from "jsonwebtoken";
import { Prisma, PrismaClient, User } from "@prisma/client";
import { env } from "../config/env";
import {
  AuthenticationError,
  ConflictError,
} from "../errors/authentication-error";

export interface AuthUserProfile {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface AuthTokenResponse {
  token: string;
  user: AuthUserProfile;
}

export interface RegisterInput {
  email: string;
  password: string;
  name?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface JwtUserPayload {
  sub: string;
  email: string;
  name: string | null;
}

interface InternalJwtPayload extends JsonWebTokenPayload {
  sub: string;
  email: string;
  name: string | null;
}

export interface AuthService {
  register(input: RegisterInput): Promise<AuthTokenResponse>;
  login(input: LoginInput): Promise<AuthTokenResponse>;
  getProfile(userId: string): Promise<AuthUserProfile>;
  verifyAccessToken(token: string): JwtUserPayload;
}

export class DefaultAuthService implements AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterInput): Promise<AuthTokenResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(
      input.password,
      env.BCRYPT_SALT_ROUNDS
    );

    let user: User;
    try {
      user = await this.prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: input.name?.trim() || null,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictError("Email is already registered");
      }
      throw error;
    }

    const token = this.signAccessToken(user);
    return {
      token,
      user: this.toProfile(user),
    };
  }

  async login(input: LoginInput): Promise<AuthTokenResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (!user) {
      throw new AuthenticationError("Invalid credentials");
    }

    const passwordOk = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordOk) {
      throw new AuthenticationError("Invalid credentials");
    }

    const token = this.signAccessToken(user);
    return {
      token,
      user: this.toProfile(user),
    };
  }

  async getProfile(userId: string): Promise<AuthUserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new AuthenticationError("User account not found");
    }
    return this.toProfile(user);
  }

  verifyAccessToken(token: string): JwtUserPayload {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as InternalJwtPayload;
      if (!decoded?.sub || !decoded?.email) {
        throw new AuthenticationError("Invalid authentication token");
      }
      return {
        sub: decoded.sub,
        email: decoded.email,
        name: decoded.name ?? null,
      };
    } catch {
      throw new AuthenticationError("Invalid or expired authentication token");
    }
  }

  private signAccessToken(user: User): string {
    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
    };
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });
  }

  private toProfile(user: User): AuthUserProfile {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.createdAt.toISOString(),
    };
  }
}

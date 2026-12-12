import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import type { User } from "../studio/types.js";
import { StoreService } from "../studio/store.js";
import { verifyToken } from "./auth.util.js";

export interface AuthRequest extends Request {
  user?: User;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly store: StoreService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith("Bearer ")
      ? header.slice(7)
      : undefined;

    if (!token) {
      throw new UnauthorizedException("Missing bearer token.");
    }

    const userId = await verifyToken(token);
    const user = userId ? this.store.users.get(userId) : undefined;

    if (!user) {
      throw new UnauthorizedException("Invalid or expired token.");
    }

    request.user = user;
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const request = ctx
      .switchToHttp()
      .getRequest<AuthRequest>();
    if (!request.user) {
      throw new UnauthorizedException();
    }
    return request.user;
  },
);

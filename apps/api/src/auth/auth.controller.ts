import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard, CurrentUser } from "./auth.guard.js";
import type { User } from "../studio/types.js";
import { AuthService } from "./auth.service.js";

@Controller("api/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  register(
    @Body()
    body: { name?: string; email?: string; password?: string },
  ) {
    return this.auth.register(body ?? {});
  }

  @Post("login")
  login(@Body() body: { email?: string; password?: string }) {
    return this.auth.login(body ?? {});
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: User) {
    return this.auth.me(user);
  }

  @Post("forgot-password")
  forgot(@Body() body: { email?: string }) {
    return this.auth.forgotPassword(body?.email);
  }

  @Post("reset-password")
  reset(
    @Body() body: { token?: string; password?: string },
  ) {
    return this.auth.resetPassword(body ?? {});
  }
}

import {
  Controller,
  Delete,
  Get,
  Query,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { AuthGuard, CurrentUser } from "../auth/auth.guard.js";
import type { User } from "../studio/types.js";
import { IntegrationsService } from "./integrations.service.js";

@Controller("api/integrations")
export class IntegrationsController {
  constructor(private readonly integrations: IntegrationsService) {}

  @Get("github/status")
  @UseGuards(AuthGuard)
  githubStatus(@CurrentUser() user: User) {
    return this.integrations.status(user);
  }

  @Get("github/connect")
  @UseGuards(AuthGuard)
  githubConnect(@CurrentUser() user: User) {
    return this.integrations.connect(user);
  }

  // Public: GitHub redirects here after authorization. `state` carries
  // the signed user identity, so no bearer token is required.
  @Get("github/callback")
  async githubCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Query("error") error: string | undefined,
    @Res() res: Response,
  ) {
    if (error || !code) {
      res.redirect("/app/integrations/github?error=denied");
      return;
    }
    const redirect = await this.integrations.handleCallback(code, state);
    res.redirect(redirect);
  }

  @Get("github/repos")
  @UseGuards(AuthGuard)
  githubRepos(@CurrentUser() user: User) {
    return this.integrations.listRepos(user);
  }

  @Delete("github")
  @UseGuards(AuthGuard)
  githubDisconnect(@CurrentUser() user: User) {
    return this.integrations.disconnect(user);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard, CurrentUser } from "../auth/auth.guard.js";
import type { User } from "./types.js";
import type { FaultRule } from "@timeshift/fault-injection";
import { StudioService } from "./studio.service.js";
import type { SimEventInput } from "./types.js";

@Controller("api")
@UseGuards(AuthGuard)
export class StudioController {
  constructor(private readonly studio: StudioService) {}

  // ---------- workspaces ----------

  @Get("workspaces")
  workspaces(@CurrentUser() user: User) {
    return this.studio.listWorkspaces(user);
  }

  @Post("workspaces")
  createWorkspace(
    @CurrentUser() user: User,
    @Body() body: { name?: string },
  ) {
    return this.studio.createWorkspace(user, body ?? {});
  }

  @Patch("workspaces/:id")
  updateWorkspace(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: { name?: string },
  ) {
    return this.studio.updateWorkspace(user, id, body ?? {});
  }

  @Delete("workspaces/:id")
  deleteWorkspace(
    @CurrentUser() user: User,
    @Param("id") id: string,
  ) {
    return this.studio.deleteWorkspace(user, id);
  }

  // ---------- projects ----------

  @Get("projects")
  projects(
    @CurrentUser() user: User,
    @Query("workspaceId") workspaceId?: string,
  ) {
    return this.studio.listProjects(user, workspaceId);
  }

  @Post("projects")
  createProject(
    @CurrentUser() user: User,
    @Body()
    body: {
      workspaceId?: string;
      name?: string;
      description?: string;
      language?: string;
      environment?: string;
      github?: {
        fullName: string;
        url: string;
        description?: string;
        language?: string;
        defaultBranch: string;
        visibility?: string;
      };
    },
  ) {
    return this.studio.createProject(user, body ?? {});
  }

  @Get("projects/:id")
  project(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.getProject(user, id);
  }

  @Patch("projects/:id")
  updateProject(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body()
    body: {
      name?: string;
      description?: string;
      language?: string;
      environment?: string;
      github?: {
        fullName: string;
        url: string;
        description?: string;
        language?: string;
        defaultBranch: string;
        visibility?: string;
      } | null;
    },
  ) {
    return this.studio.updateProject(user, id, body ?? {});
  }

  @Delete("projects/:id")
  deleteProject(
    @CurrentUser() user: User,
    @Param("id") id: string,
  ) {
    return this.studio.deleteProject(user, id);
  }

  // ---------- simulations ----------

  @Get("simulations")
  simulations(
    @CurrentUser() user: User,
    @Query("workspaceId") workspaceId?: string,
    @Query("projectId") projectId?: string,
  ) {
    return this.studio.listSimulations(user, {
      workspaceId,
      projectId,
    });
  }

  @Post("simulations")
  createSimulation(
    @CurrentUser() user: User,
    @Body()
    body: {
      workspaceId?: string;
      projectId?: string;
      name?: string;
      description?: string;
      startTime?: string;
      seed?: number | string;
      events?: SimEventInput[];
      faults?: FaultRule[];
      failEvents?: string[];
      scenario?: string;
    },
  ) {
    return this.studio.createSimulation(user, body ?? {});
  }

  @Post("simulations/demo/subscription")
  demo(
    @CurrentUser() user: User,
    @Body() body: { workspaceId?: string; seed?: number | string },
  ) {
    return this.studio.runSubscriptionDemo(user, body ?? {});
  }

  @Get("simulations/:id")
  simulation(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.getSimulation(user, id);
  }

  @Patch("simulations/:id")
  updateSimulation(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body()
    body: Parameters<StudioService["updateSimulation"]>[2],
  ) {
    return this.studio.updateSimulation(user, id, body ?? {});
  }

  @Post("simulations/:id/duplicate")
  duplicateSimulation(
    @CurrentUser() user: User,
    @Param("id") id: string,
  ) {
    return this.studio.duplicateSimulation(user, id);
  }

  @Delete("simulations/:id")
  deleteSimulation(
    @CurrentUser() user: User,
    @Param("id") id: string,
  ) {
    return this.studio.deleteSimulation(user, id);
  }

  // ---------- simulation events ----------

  @Post("simulations/:id/events")
  addEvent(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: SimEventInput,
  ) {
    return this.studio.addEvent(user, id, body);
  }

  @Patch("simulations/:id/events/:eventId")
  updateEvent(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Param("eventId") eventId: string,
    @Body() body: Partial<SimEventInput>,
  ) {
    return this.studio.updateEvent(user, id, eventId, body ?? {});
  }

  @Delete("simulations/:id/events/:eventId")
  removeEvent(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Param("eventId") eventId: string,
  ) {
    return this.studio.removeEvent(user, id, eventId);
  }

  // ---------- simulation faults ----------

  @Post("simulations/:id/faults")
  addFault(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: FaultRule,
  ) {
    return this.studio.addFault(user, id, body);
  }

  @Patch("simulations/:id/faults/:faultId")
  updateFault(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Param("faultId") faultId: string,
    @Body() body: Partial<FaultRule>,
  ) {
    return this.studio.updateFault(user, id, faultId, body ?? {});
  }

  @Delete("simulations/:id/faults/:faultId")
  removeFault(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Param("faultId") faultId: string,
  ) {
    return this.studio.removeFault(user, id, faultId);
  }

  // ---------- runs ----------

  @Post("simulations/:id/run")
  createRun(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: { advanceDays?: number; name?: string },
  ) {
    return this.studio.createRun(user, id, body ?? {});
  }

  @Get("runs")
  runs(
    @CurrentUser() user: User,
    @Query("simulationId") simulationId?: string,
    @Query("status") status?: string,
  ) {
    return this.studio.listRuns(user, { simulationId, status });
  }

  @Get("runs/:id")
  run(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.getRun(user, id);
  }

  @Get("runs/:id/events")
  runEvents(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.runEvents(user, id);
  }

  @Get("runs/:id/pending")
  runPending(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.runPending(user, id);
  }

  @Get("runs/:id/faults")
  runFaults(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.runFaults(user, id);
  }

  @Post("runs/:id/advance")
  advanceRun(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: { days?: number; milliseconds?: number },
  ) {
    return this.studio.advanceRun(user, id, body ?? {});
  }

  @Post("runs/:id/pause")
  pauseRun(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.pauseRun(user, id);
  }

  @Post("runs/:id/resume")
  resumeRun(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.resumeRun(user, id);
  }

  @Post("runs/:id/stop")
  stopRun(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.stopRun(user, id);
  }

  // ---------- traces ----------

  @Post("runs/:id/traces")
  exportTrace(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: { name?: string },
  ) {
    return this.studio.exportTrace(user, id, body?.name);
  }

  @Get("traces")
  traces(
    @CurrentUser() user: User,
    @Query("workspaceId") workspaceId?: string,
  ) {
    return this.studio.listTraces(user, workspaceId);
  }

  @Get("traces/:id")
  trace(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.getTrace(user, id);
  }

  @Delete("traces/:id")
  deleteTrace(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.deleteTrace(user, id);
  }

  @Post("traces/:id/replay")
  replayTrace(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.replayTrace(user, id);
  }

  @Post("traces/compare")
  compareTraces(
    @CurrentUser() user: User,
    @Body() body: { traceA?: string; traceB?: string },
  ) {
    return this.studio.compareTraces(user, body ?? {});
  }

  // ---------- api keys, usage, demo ----------

  @Get("workspaces/:id/api-keys")
  apiKeys(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.listApiKeys(user, id);
  }

  @Post("workspaces/:id/api-keys")
  createApiKey(
    @CurrentUser() user: User,
    @Param("id") id: string,
    @Body() body: { name?: string },
  ) {
    return this.studio.createApiKey(user, id, body?.name);
  }

  @Delete("api-keys/:keyId")
  revokeApiKey(
    @CurrentUser() user: User,
    @Param("keyId") keyId: string,
  ) {
    return this.studio.revokeApiKey(user, keyId);
  }

  @Get("workspaces/:id/usage")
  usage(@CurrentUser() user: User, @Param("id") id: string) {
    return this.studio.usage(user, id);
  }
}

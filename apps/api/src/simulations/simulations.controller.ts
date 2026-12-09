import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from "@nestjs/common";
import { SimulationsService } from "./simulations.service.js";
import type {
  AdvanceInput,
  CreateSimulationInput,
} from "./presets.js";

@Controller("api/simulations")
export class SimulationsController {
  constructor(private readonly simulations: SimulationsService) {}

  @Post()
  create(@Body() body: CreateSimulationInput) {
    return this.simulations.create(body ?? {});
  }

  @Post("demo/subscription")
  demo(@Body() body: { seed?: number }) {
    return this.simulations.runSubscriptionDemo(body?.seed);
  }

  @Get()
  list() {
    return this.simulations.list();
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.simulations.get(id);
  }

  @Post(":id/start")
  async start(@Param("id") id: string) {
    return this.simulations.start(id);
  }

  @Post(":id/advance")
  async advance(
    @Param("id") id: string,
    @Body() body: AdvanceInput,
  ) {
    return this.simulations.advance(id, body ?? {});
  }

  @Post(":id/pause")
  pause(@Param("id") id: string) {
    return this.simulations.pause(id);
  }

  @Post(":id/resume")
  async resume(@Param("id") id: string) {
    return this.simulations.resume(id);
  }

  @Post(":id/stop")
  stop(@Param("id") id: string) {
    return this.simulations.stop(id);
  }

  @Get(":id/events")
  events(@Param("id") id: string) {
    return this.simulations.events(id);
  }

  @Get(":id/pending")
  pending(@Param("id") id: string) {
    return this.simulations.pending(id);
  }

  @Get(":id/faults")
  faults(@Param("id") id: string) {
    return this.simulations.faults(id);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.simulations.remove(id);
  }
}

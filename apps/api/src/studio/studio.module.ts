import { Module } from "@nestjs/common";
import { StoreModule } from "./store.module.js";
import { AuthGuard } from "../auth/auth.guard.js";
import { StudioController } from "./studio.controller.js";
import { StudioService } from "./studio.service.js";

@Module({
  imports: [StoreModule],
  controllers: [StudioController],
  providers: [StudioService, AuthGuard],
  exports: [StudioService],
})
export class StudioModule {}

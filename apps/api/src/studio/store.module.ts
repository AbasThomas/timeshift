import { Global, Module } from "@nestjs/common";
import { StoreService } from "./store.js";

@Global()
@Module({
  providers: [StoreService],
  exports: [StoreService],
})
export class StoreModule {}

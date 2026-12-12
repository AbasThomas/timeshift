import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { StoreModule } from './studio/store.module.js';
import { StudioModule } from './studio/studio.module.js';

@Module({
  imports: [StoreModule, AuthModule, StudioModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { Public } from './common/auth/public.decorator.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // The health route: it needs no session (openspec change 261207-1137, AG6).
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}

import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { CurrentUser } from '../../src/common/auth/current-user.decorator.js';
import { Public } from '../../src/common/auth/public.decorator.js';
import { Roles } from '../../src/common/auth/roles.decorator.js';
import type { SessionUser } from '../../src/common/auth/session-user.js';
import { PageQueryDto } from '../../src/common/dto/page-query.dto.js';

// A test-only controller that checks the global pipe (openspec change 261207-1136, IV4)
// and the guards (openspec change 261207-1137, AG6), and the stop (openspec change 261208-1518).

class ProbeBodyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;
}

class ProbeQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string;
}

@Controller('probe')
export class ProbeController {
  @Public()
  @Post()
  create(@Body() dto: ProbeBodyDto): ProbeBodyDto {
    return dto;
  }

  @Public()
  @Get()
  list(@Query() query: ProbeQueryDto): ProbeQueryDto {
    return query;
  }

  // Answers after 200 ms, for the tests of the stop (openspec change 261208-1518, GS5).
  @Public()
  @Get('slow')
  async slow(): Promise<{ ok: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { ok: true };
  }

  @Get('private')
  private(): { ok: boolean } {
    return { ok: true };
  }

  @Get('me')
  me(@CurrentUser() user: SessionUser): { id: string } {
    return { id: user.id };
  }

  @Roles('admin')
  @Get('admin')
  admin(): { ok: boolean } {
    return { ok: true };
  }
}

import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../../src/common/dto/page-query.dto.js';

// A test-only controller that checks the global pipe (openspec change 261207-1136, IV4).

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
  @Post()
  create(@Body() dto: ProbeBodyDto): ProbeBodyDto {
    return dto;
  }

  @Get()
  list(@Query() query: ProbeQueryDto): ProbeQueryDto {
    return query;
  }
}

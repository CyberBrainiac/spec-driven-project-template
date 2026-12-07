# Design — 261207-1136 Back app: input validation and pagination

The rules are in [`docs/security.md`](../../../docs/security.md) §2, §3 and §9. This file gives the decisions (§1), the shapes of the code (§2) and the patterns for feature modules (§3).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                             | Reason                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IV1 | `AppModule` registers `{ provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }) }`. The pipe uses `class-validator` and `class-transformer`.                                                                                                                                                                              | A field that no DTO declares gives `400` (SEC-02.1). `transform` gives the handler a DTO instance with the right types. `APP_PIPE` runs in the `http` tests (SEC-00.5).    |
| IV2 | `PageQueryDto` in `apps/back/src/common/dto/page-query.dto.ts`: `take` is an integer from 1 to 100, default 20. `skip` is an integer from 0, default 0. A list DTO extends it.                                                                                                                                                                                                       | One class gives each list the same limit (SEC-09.2). `take` and `skip` are the names of Prisma, so the service passes them on with no mapping.                             |
| IV3 | The back app runs with `--disable-proto=delete`. The scripts `dev`, `start`, `start:dev`, `start:debug` and `start:prod` set `NODE_OPTIONS=--disable-proto=delete`. Both Vitest configs set `test.execArgv: ['--disable-proto=delete']`.                                                                                                                                             | Node then has no `__proto__` accessor, so a key `__proto__` in outside data is a plain field (SEC-03.15). `execArgv` also works when the IDE starts Vitest with no script. |
| IV4 | The `http` tests check the pipe with `ProbeController` in `apps/back/test/helpers/probe.controller.ts`. `createTestApp({ controllers })` adds controllers to the test module. The controller returns the DTO that it gets.                                                                                                                                                           | No product route has a DTO yet. A test controller checks the global pipe and is never in the build.                                                                        |
| IV5 | A DTO is in `apps/back/src/<name>/dto/<action>-<name>.dto.ts`, for example `create-contact.dto.ts`. Each field has a type decorator and a length or range decorator.                                                                                                                                                                                                                 | One place for each DTO. A length limit stops a huge text in a small body.                                                                                                  |
| IV6 | `openspec/project.md` §4 links the patterns of §3 of this file. A feature change follows them.                                                                                                                                                                                                                                                                                       | The patterns need a database, which comes later. A link keeps them in one place.                                                                                           |
| IV7 | `AppValidationPipe` in `apps/back/src/common/pipes/app-validation.pipe.ts` extends `ValidationPipe` with the options of IV1. Before the DTO check, it refuses a value with an own key `__proto__`, `constructor` or `prototype` at any depth with `BadRequestException([...])`, so the code is `VALIDATION_FAILED`. The helper `findPrototypeKey()` of `@repo/shared` finds the key. | `class-transformer` drops `__proto__` and `constructor` with no error, so `forbidNonWhitelisted` does not see them (SEC-03.12).                                            |

## 2. Shapes

### 2.1 Page query (IV2)

```ts
// apps/back/src/common/dto/page-query.dto.ts
export class PageQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  take: number = 20;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  skip: number = 0;
}
```

### 2.2 Probe controller (IV4)

```ts
// apps/back/test/helpers/probe.controller.ts
class ProbeBodyDto {
  @IsString() @MaxLength(100)
  name!: string;
}

class ProbeQueryDto extends PageQueryDto {
  @IsOptional() @IsString() @MaxLength(100)
  title?: string;
}

@Controller('probe')
export class ProbeController {
  @Post() create(@Body() dto: ProbeBodyDto) { return dto; }
  @Get() list(@Query() query: ProbeQueryDto) { return query; }
}
```

## 3. Patterns for feature modules

### 3.1 Body to Prisma (SEC-02.1 to SEC-02.4)

The handler gets a DTO and the user from the session (change `261207-1137`). The service copies the allowed fields one by one and returns only the needed fields.

```ts
// BAD: the client can send { "role": "admin" } or { "userId": "<other>" }
create(@Body() body: any) {
  return this.prisma.user.create({ data: body });
}

// GOOD
create(@Body() dto: CreateContactDto, @CurrentUser() user: SessionUser) {
  return this.prisma.contact.create({
    data: { name: dto.name, email: dto.email, userId: user.id },
    select: { id: true, name: true, email: true },
  });
}
```

### 3.2 Raw SQL (SEC-03.1, SEC-03.2)

```ts
// BAD: SQL injection
await prisma.$queryRawUnsafe(`SELECT * FROM "Vacancy" WHERE title = '${title}'`);

// GOOD: the value goes as a parameter
await prisma.$queryRaw`SELECT * FROM "Vacancy" WHERE title = ${title}`;

// GOOD: a column name comes from an allowlist
const SORT_FIELDS = ['createdAt', 'title', 'salary'] as const;
const sortBy = SORT_FIELDS.includes(input) ? input : 'createdAt';
```

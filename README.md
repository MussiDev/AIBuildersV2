# Finanzas Personales + Gastos Compartidos

Webapp que unifica **finanzas personales** (ingresos/egresos/saldo) con **gastos
compartidos** en grupos. Un gasto compartido genera automáticamente el egreso
personal del usuario por su parte, eliminando la doble carga.

> **Estado actual:** PMV1 — **US1 (Finanzas personales unificadas)** implementada
> y verificada. US2 (grupos/gastos), US3 (integración automática) y US4 (panel)
> están planificadas pero aún no implementadas. Ver
> [`specs/001-finanzas-gastos-compartidos/`](./specs/001-finanzas-gastos-compartidos/).

## Stack

- **Frontend:** Next.js (App Router) + Tailwind CSS + shadcn/ui
- **Backend:** NestJS (API REST)
- **Base de datos:** PostgreSQL + Prisma
- **Dominio compartido:** paquete TypeScript puro (dinero decimal + Zod)
- **Monorepo:** pnpm workspaces
- **Tests:** Vitest

## Requisitos previos

- **Node.js** ≥ 20 (probado con 24)
- **pnpm** ≥ 11
- **Docker** (para la base de datos local)

## Estructura del monorepo

```text
apps/
├── api/            # Backend NestJS (auth, categorías, movimientos, saldo)
└── web/            # Frontend Next.js (mobile-first, token-driven)
packages/
├── shared/         # Dominio puro: dinero decimal (RNF-11) + esquemas Zod
└── config/         # tsconfig/vitest base + ESLint (regla anti-float)
specs/              # Especificación, plan y tareas (Spec-Driven Development)
```

## Puesta en marcha

```bash
# 1. Instalar dependencias de todo el monorepo
pnpm install

# 2. Levantar PostgreSQL local (Docker). Usa el puerto 5433 para no chocar
#    con un Postgres que ya esté escuchando en 5432.
pnpm db:up

# 3. Configurar los secretos del backend (NO se commitean)
cp .env.example apps/api/.env
#    Editar apps/api/.env y setear JWT_SECRET y JWT_REFRESH_SECRET.
#    Podés generar cada uno con:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 4. Aplicar migraciones y generar el cliente Prisma
pnpm --filter @app/api prisma:migrate

# 5. Levantar backend + frontend en paralelo
pnpm dev
```

- Frontend: <http://localhost:3000>
- API: <http://localhost:3001/api/v1>

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm dev` | Levanta `web` (:3000) y `api` (:3001) en paralelo |
| `pnpm build` | Compila `shared`, luego `api` y `web` |
| `pnpm test` | Corre los tests de Vitest en todo el monorepo |
| `pnpm lint` | Corre ESLint en cada paquete |
| `pnpm db:up` / `pnpm db:down` | Arranca / detiene la base Postgres (Docker) |
| `pnpm --filter @app/api prisma:migrate` | Crea/aplica migraciones (dev) |
| `pnpm --filter @app/api prisma:seed` | Ejecuta el seed |

> Los tests de `api` requieren la base levantada (`pnpm db:up`) y las migraciones
> aplicadas, ya que corren contra un PostgreSQL real.

## Variables de entorno

Ver [`.env.example`](./.env.example). El backend lee su configuración desde
`apps/api/.env` (gitignored). Los secretos se referencian **solo por nombre**;
nunca se commitean valores reales (Constitución IV).

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Firma de tokens de acceso/refresh |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | Vida de los tokens (segundos) |
| `EMAIL_*` | Proveedor de email transaccional |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL de la API para el frontend |

## Reglas del proyecto (MUST)

- **Aritmética decimal exacta para dinero (RNF-11).** Prohibido `number`/`float`
  para montos; se usa `Decimal`. Hay una regla de ESLint que lo bloquea.
- **MVP mono-moneda.** Sin conversión ni multi-moneda; `currency_code` se
  persiste para el futuro.
- **Estilo de frontend.** Tailwind + shadcn/ui, tokens para todo (sin colores
  hardcodeados, sin `px`), primitivas de layout reusables. Ver [`AGENTS.md`](./AGENTS.md).

## Tests

```bash
pnpm db:up
pnpm --filter @app/api prisma:migrate
pnpm test
```

Cobertura actual: dominio de dinero (`packages/shared`) y contratos + integración
de la API (`apps/api`) contra PostgreSQL real.

# Implementation Plan: Finanzas Personales + Gastos Compartidos

**Branch**: `001-finanzas-gastos-compartidos` | **Date**: 2026-07-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-finanzas-gastos-compartidos/spec.md`

## Summary

MVP núcleo de una webapp que unifica finanzas personales (ingresos/egresos/saldo) con gastos compartidos en grupos, donde cada gasto compartido genera automáticamente el egreso personal del usuario por su parte (diferencial O3). El enfoque técnico: monorepo pnpm con un backend NestJS (API REST, dominio de dinero y control de acceso), un frontend Next.js (mobile-first) y un paquete compartido que aísla la aritmética decimal exacta y el algoritmo de reparto — la pieza de mayor riesgo (R1/R4) y la que exige mayor cobertura de tests (RNF-13). Persistencia en PostgreSQL vía Prisma usando el tipo `Decimal` (NUMERIC) para todo monto; nunca `float`.

## Technical Context

**Language/Version**: TypeScript 5.x sobre Node.js 20 LTS

**Primary Dependencies**: Next.js (frontend), NestJS (backend), Prisma ORM, `decimal.js` / `Prisma.Decimal` para aritmética decimal, Vitest (tests), Zod (validación de entrada compartida)

**Storage**: PostgreSQL (montos en columnas `NUMERIC(precisión, 2)`; nunca coma flotante)

**Testing**: Vitest (unit + integración) en todo el monorepo

**Target Platform**: Web responsive mobile-first (≥320px); navegadores en sus dos últimas versiones estables (Chrome, Firefox, Safari, Edge)

**Project Type**: Web application (monorepo pnpm: frontend + backend + paquetes compartidos)

**Performance Goals**: Carga de cada pantalla principal < 2 s con 10 Mbps (NFR-004); cálculo de balances de un grupo de 20 miembros y 1.000 gastos < 1 s (NFR-005)

**Constraints**: Aritmética decimal exacta obligatoria, sin floats (Const. + RNF-11); MVP mono-moneda sin conversión (grupo restringido a una moneda, FR-013); disponibilidad ≥ 99,5%; WCAG 2.1 AA en pantallas principales; secretos solo por variables de entorno

**Scale/Scope**: ≥ 10.000 usuarios registrados sin rediseño (RNF-12); 36 requisitos funcionales + 12 no funcionales; 4 historias de usuario priorizadas (P1–P3)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Estado | Cómo lo cumple el plan |
|-----------|--------|------------------------|
| **I. Test-First (NO NEGOCIABLE)** | ✅ PASS | Cada tarea de implementación se precede de tests Vitest (Rojo-Verde-Refactor). El algoritmo de reparto y el cálculo de balances (`packages/shared`) se desarrollan test-first con cobertura ≥ 70% (RNF-13). Los contratos de API se cubren con tests de integración. |
| **II. Capa de IA Aislada** | ✅ N/A | Este MVP **no invoca modelos de IA**. No hay superficie de IA que aislar; el principio se cumple por vacuidad. Si en el futuro se agrega IA, deberá vivir en un módulo dedicado (p. ej. `packages/ai`). Documentado explícitamente para no fabricar una capa innecesaria. |
| **III. Fidelidad a la Fuente de Verdad** | ✅ PASS | Balances (FR-019), partes (FR-016/018) y egresos personales derivados (FR-023) se **calculan** de la fuente, nunca se fabrican. El egreso derivado es de solo lectura y depende del gasto de origen (FR-006/024/025). No hay valores adivinados. |
| **IV. Sin Secretos Hardcodeados** | ✅ PASS | Credenciales de BD, secreto de firma de sesión/JWT, credenciales del proveedor de email y tokens se cargan por variables de entorno (`.env` no commiteado; `.env.example` solo con nombres). Los tokens de refresh y de reset se persisten **hasheados**, nunca en claro (NFR-013). |
| **Seguridad y alcance de datos (defensa en profundidad)** | ✅ PASS | Control de acceso Y filtrado resueltos en el backend para toda vía (NFR-003); la UI solo oculta. `passwordChangedAt` invalida tokens previos y el logout revoca el refresh (NFR-013). |
| **Restricción: decimal exacto** | ✅ PASS | Montos como `Prisma.Decimal` / `NUMERIC`; utilidades de dinero en `packages/shared/money`. Prohibido `number` para montos: se agrega regla de lint/revisión. |
| **Restricción: MVP mono-moneda** | ✅ PASS | `currency_code` persistido pero sin conversión; membresía de grupo restringida a moneda coincidente (FR-013). |
| **Restricción: alcance MVP** | ✅ PASS | Solo RF del MVP núcleo; features fuera de alcance no se implementan. |

**Resultado del gate**: PASS. No hay violaciones que justificar → sección Complexity Tracking vacía.

## Project Structure

### Documentation (this feature)

```text
specs/001-finanzas-gastos-compartidos/
├── plan.md              # Este archivo (/speckit-plan)
├── research.md          # Fase 0 (/speckit-plan)
├── data-model.md        # Fase 1 (/speckit-plan)
├── quickstart.md        # Fase 1 (/speckit-plan)
├── contracts/           # Fase 1 (/speckit-plan)
│   └── rest-api.md
├── checklists/
│   ├── requirements.md  # Calidad del spec (/speckit-specify)
│   └── review.md        # Calidad de requisitos por dominio (/speckit-checklist)
└── tasks.md             # Fase 2 (/speckit-tasks — NO lo crea /speckit-plan)
```

### Source Code (repository root)

```text
apps/
├── api/                          # Backend NestJS
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/             # registro, login, logout, recuperación; tokens
│   │   │   │                     # persistidos + passwordChangedAt (FR-001..003, NFR-013)
│   │   │   ├── users/           # cuenta, moneda por defecto y su cambio acotado (FR-004/004b)
│   │   │   ├── categories/      # CRUD categorías + predefinidas (FR-009..011)
│   │   │   ├── movements/       # movimientos personales, saldo (FR-005..008)
│   │   │   ├── groups/          # grupos, miembros, salir, eliminar (FR-012, 022, 022b)
│   │   │   ├── invitations/     # enlaces 24h, join con match de moneda (FR-013/014)
│   │   │   ├── expenses/        # gastos compartidos, splits, balances (FR-015..019, 021)
│   │   │   ├── settlements/     # pagos de saldo (FR-020)
│   │   │   ├── integration/     # generación/sync del egreso derivado (FR-023..025)
│   │   │   └── dashboard/       # panel unificado (FR-026)
│   │   ├── common/              # guards de acceso (FR-027/NFR-003), filtros de error (FR-032),
│   │   │                        # interceptor de request-id (NFR-010), pipes Zod
│   │   └── prisma/              # PrismaService, transacciones atómicas (NFR-008)
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts              # categorías predefinidas (FR-011)
│   └── test/                    # unit + integración (Vitest)
└── web/                          # Frontend Next.js (mobile-first, WCAG AA)
    ├── src/
    │   ├── app/                 # rutas (dashboard, movimientos, grupos, gastos)
    │   ├── features/            # vistas por dominio
    │   ├── components/          # UI (estados vacío/carga/error: FR-032b/c)
    │   └── lib/                 # cliente API, formato es-AR
    └── test/

packages/
├── shared/                       # dominio puro reutilizable y testeable sin infra
│   ├── src/
│   │   ├── money/               # aritmética decimal, reparto en partes iguales,
│   │   │                        # residuo al pagador (FR-016/018), balances (FR-019)
│   │   └── types/               # tipos/DTO compartidos, esquemas Zod
│   └── test/                    # cobertura ≥70% del cálculo (RNF-13)
└── config/                       # tsconfig, eslint (regla anti-float en montos), vitest base
```

**Structure Decision**: Monorepo pnpm con dos apps (`apps/api` NestJS, `apps/web` Next.js) y paquetes compartidos. La lógica de dinero (reparto, residuo, balances) vive en `packages/shared/money` como **dominio puro sin dependencias de infraestructura**, para (a) cumplir Test-First con cobertura alta sin levantar BD ni HTTP, y (b) contener el mayor riesgo del producto (R1/R4) en un límite único y mockeable. El backend expone una API REST consumida por el frontend; el control de acceso y las transacciones atómicas viven en `apps/api`.

## Complexity Tracking

> Sin violaciones de la constitución. Sección vacía intencionalmente.

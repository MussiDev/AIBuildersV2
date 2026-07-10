---
description: "Task list for Finanzas Personales + Gastos Compartidos (MVP núcleo)"
---

# Tasks: Finanzas Personales + Gastos Compartidos

**Input**: Design documents from `/specs/001-finanzas-gastos-compartidos/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/rest-api.md

**Tests**: OBLIGATORIOS. La constitución (Principio I — Test-First, NO NEGOCIABLE) exige tests que fallen antes de la implementación (Rojo-Verde-Refactor). Toda tarea de implementación asume que su test correspondiente ya está escrito y falla.

**Organization**: Tareas agrupadas por historia de usuario (US1–US4) para implementación y prueba independientes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede correr en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1–US4 según spec.md
- Rutas de archivo según la estructura de monorepo de plan.md

## Path Conventions

Monorepo pnpm: `apps/api` (NestJS), `apps/web` (Next.js), `packages/shared` (dominio + tipos), `packages/config`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del monorepo y tooling

- [ ] T001 Crear estructura de monorepo pnpm (workspaces: apps/api, apps/web, packages/shared, packages/config) con `pnpm-workspace.yaml` y `package.json` raíz
- [ ] T002 [P] Inicializar backend NestJS en `apps/api` con TypeScript
- [ ] T003 [P] Inicializar frontend Next.js (mobile-first) en `apps/web` con TypeScript
- [ ] T004 [P] Inicializar `packages/shared` con subcarpetas `src/money` y `src/types`
- [ ] T005 [P] Configurar tooling compartido en `packages/config`: tsconfig base, ESLint con regla que prohíbe `number`/`float` para montos (Const.), config base de Vitest
- [ ] T006 [P] Crear `.env.example` (solo nombres, sin valores): `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `EMAIL_*` (Const. IV)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura núcleo que DEBE existir antes de cualquier historia

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta completar esta fase

- [ ] T007 Configurar Prisma en `apps/api` (datasource PostgreSQL vía `DATABASE_URL`) y crear `PrismaService` en `apps/api/src/prisma/prisma.service.ts`
- [ ] T008 Definir el esquema Prisma completo (todas las entidades de data-model.md, montos `Decimal`, índices) en `apps/api/prisma/schema.prisma` y generar la migración inicial
- [ ] T009 [P] Escribir tests de las primitivas de dinero decimal (suma/resta/comparación/formato, sin float) en `packages/shared/test/money.primitives.spec.ts` (deben fallar)
- [ ] T010 [P] Implementar primitivas de dinero decimal en `packages/shared/src/money/decimal.ts` (basadas en Decimal, nunca `number`) — RNF-11
- [ ] T011 [P] Definir esquemas Zod base (monto > 0, ≤ 2 decimales, fecha requerida, campos obligatorios) en `packages/shared/src/types/validation.ts` — FR-028/029/030
- [ ] T012 Implementar filtro global de errores legibles (FR-032) e interceptor de `requestId` + logging de 5xx (NFR-010) en `apps/api/src/common/`
- [ ] T013 Implementar hashing Argon2id y estrategia JWT (access + refresh) con Passport en `apps/api/src/modules/auth/` — NFR-001
- [ ] T014 Implementar persistencia y revocación de tokens (`RefreshToken`, `PasswordResetToken` hasheados) e invalidación por `passwordChangedAt` en `apps/api/src/modules/auth/token.service.ts` — NFR-013
- [ ] T015 [P] Escribir tests de guards de acceso (propiedad, membresía, rol creador/autor; denegación por URL/API) en `apps/api/test/integration/access-control.spec.ts` (deben fallar) — FR-027/NFR-003
- [ ] T016 Implementar guards de acceso y filtrado backend (ownership, membership activa, rol) en `apps/api/src/common/guards/` — FR-027/NFR-003
- [ ] T017 [P] Implementar puerto de email `EmailPort` + implementación inyectable por config en `apps/api/src/modules/auth/email/` — R8/FR-003
- [ ] T017b Manejar y notificar el fallo de envío de email (recuperación de contraseña e invitaciones) sin bloquear el resto de la operación ni exponer detalle del proveedor, propagando un mensaje legible en `apps/api/src/modules/auth/email/` — FR-032d
- [ ] T018 Implementar endpoints de auth: register (con moneda por defecto y siembra de categorías predefinidas), login, logout, password forgot/reset en `apps/api/src/modules/auth/auth.controller.ts` — FR-001/002/003/004/011, NFR-013
- [ ] T019 [P] Configurar cliente API y manejo de sesión/token en el frontend en `apps/web/src/lib/api-client.ts`

**Checkpoint**: Base lista — un usuario puede registrarse, iniciar y cerrar sesión, y todo acceso queda autorizado y filtrado en el backend.

---

## Phase 3: User Story 1 - Finanzas personales unificadas (Priority: P1) 🎯 MVP

**Goal**: El usuario gestiona ingresos/egresos personales con categorías y ve su saldo; puede cambiar su moneda solo si aún no tiene datos.

**Independent Test**: Registrar cuenta, cargar un ingreso y un egreso, verificar que el saldo = ingresos − egresos; editar/eliminar; validar el bloqueo de eliminación de categoría en uso y el cambio de moneda condicional.

### Tests for User Story 1 ⚠️ (escribir primero, deben fallar)

- [ ] T020 [P] [US1] Test de contrato de `/categories` (CRUD, 409 categoría en uso) en `apps/api/test/contract/categories.spec.ts`
- [ ] T021 [P] [US1] Test de contrato de `/movements` y `/movements/balance` (crear/editar/eliminar, paginación 50, saldo) en `apps/api/test/contract/movements.spec.ts`
- [ ] T022 [P] [US1] Test de contrato de `/users/me/currency` (éxito sin datos; 409 con datos) en `apps/api/test/contract/user-currency.spec.ts` — FR-004b
- [ ] T023 [P] [US1] Test de integración V1 (register → ingreso → egreso → saldo correcto) en `apps/api/test/integration/personal-finances.spec.ts`

### Implementation for User Story 1

- [ ] T024 [P] [US1] Implementar módulo de categorías (crear/editar; eliminar solo sin movimientos, bloquear en uso; predefinidas) en `apps/api/src/modules/categories/` — FR-009/010/011
- [ ] T025 [P] [US1] Implementar módulo de movimientos personales manuales (crear/editar/eliminar, nota, paginación date DESC) en `apps/api/src/modules/movements/` — FR-005/006/007/031
- [ ] T026 [US1] Rechazar edición/eliminación directa de movimientos con `origin=DERIVED` (403) en el servicio de movimientos — FR-006
- [ ] T027 [US1] Implementar cálculo de saldo personal (Σ ingresos − Σ egresos) en `apps/api/src/modules/movements/balance.service.ts` — FR-008
- [ ] T028 [US1] Implementar cambio de moneda por defecto con guarda "sin movimientos ni membresías" en `apps/api/src/modules/users/users.service.ts` — FR-004b
- [ ] T029 [US1] Cablear validación Zod (monto > 0, ≤ 2 decimales, obligatorios) y mensajes legibles en movimientos y categorías — FR-028/029/030/032
- [ ] T030 [P] [US1] Frontend: pantallas de movimientos y categorías con estados vacío/carga/error y formato es-AR en `apps/web/src/features/movements/` — FR-032b/c
- [ ] T031 [P] [US1] Frontend: gestión de moneda por defecto (habilitada solo sin datos) en `apps/web/src/features/account/`

**Checkpoint**: US1 funcional e independiente — control de finanzas personales completo sin grupos.

---

## Phase 4: User Story 2 - Grupos y gastos compartidos en partes iguales (Priority: P2)

**Goal**: Crear grupos, invitar (24h, misma moneda), registrar gastos con reparto en partes iguales, calcular balances y registrar settlements.

**Independent Test**: Crear grupo, sumar un miembro de la misma moneda, registrar $10 entre 3 (3,34/3,33/3,33), verificar balances y un settlement que invierte la deuda.

### Tests for User Story 2 ⚠️ (escribir primero, deben fallar)

- [ ] T032 [P] [US2] Test del algoritmo de reparto en partes iguales con residuo al pagador ($10/3, suma exacta) en `packages/shared/test/split.spec.ts` — FR-016/018
- [ ] T033 [P] [US2] Test del cálculo de balance neto de grupo (convención de signo, Σ=0) en `packages/shared/test/balance.spec.ts` — FR-019
- [ ] T034 [P] [US2] Test de contrato de `/groups` y `/groups/:id/leave` (crear, borrar solo creador, salir con advertencia) en `apps/api/test/contract/groups.spec.ts` — FR-012/022/022b
- [ ] T035 [P] [US2] Test de contrato de invitaciones (24h, aceptar; 410 expirada; 409 moneda distinta) en `apps/api/test/contract/invitations.spec.ts` — FR-013/014
- [ ] T036 [P] [US2] Test de contrato de gastos y settlements (crear con splits, validar suma, versión/409, editar/borrar solo autor, settlement invierte) en `apps/api/test/contract/expenses.spec.ts` — FR-015/017/020/021, NFR-009
- [ ] T037 [P] [US2] Test de integración V2+V4 (reparto exacto, balances, settlement) en `apps/api/test/integration/group-expenses.spec.ts`

### Implementation for User Story 2

- [ ] T038 [P] [US2] Implementar algoritmo de reparto en partes iguales con residuo al pagador en `packages/shared/src/money/split.ts` — FR-016/018
- [ ] T039 [P] [US2] Implementar cálculo de balance neto de grupo en `packages/shared/src/money/balance.ts` — FR-019
- [ ] T040 [US2] Implementar módulo de grupos (crear con moneda del creador; borrar solo creador con cascada; salir con advertencia y preservación de historial) en `apps/api/src/modules/groups/` — FR-012/022/022b
- [ ] T041 [US2] Implementar módulo de invitaciones (token opaco, expiración 24h, aceptar con match de moneda) en `apps/api/src/modules/invitations/` — FR-013/014
- [ ] T042 [US2] Implementar módulo de gastos compartidos (crear con splits recalculados en backend, validar Σ=total, bloqueo optimista por versión, editar/borrar solo autor) en `apps/api/src/modules/expenses/` — FR-015/016/017/021, NFR-009
- [ ] T043 [US2] Implementar módulo de settlements (cualquier monto positivo, recalcula/invierte balance) en `apps/api/src/modules/settlements/` — FR-020
- [ ] T044 [US2] Exponer balances de grupo en `GET /groups/:id` usando el cálculo de `packages/shared` — FR-019
- [ ] T045 [P] [US2] Frontend: pantallas de grupos, invitación, formulario de gasto, balances y settlement en `apps/web/src/features/groups/`
- [ ] T045b [P] [US2] Frontend: diálogo de confirmación explícita antes de eliminar un movimiento, un gasto compartido o un grupo (grupo solo por su creador) en `apps/web/src/components/` — FR-033
- [ ] T045c [P] [US2] Frontend: ante fallo de red o de servidor al guardar, informar el error y conservar los datos ya ingresados en el formulario en `apps/web/src/lib/api-client.ts` y formularios asociados — FR-034

**Checkpoint**: US1 + US2 funcionan de forma independiente.

---

## Phase 5: User Story 3 - Integración automática personal ↔ compartido (Priority: P3)

**Goal**: Cada gasto compartido genera/actualiza/elimina el egreso personal del usuario por su parte, de forma atómica (el diferencial O3).

**Independent Test**: Registrar gasto de $1.000 dividido entre el usuario y otro → aparece egreso personal de $500; editar su parte a $300 → egreso $300; eliminar el gasto → egreso desaparece; todo atómico.

### Tests for User Story 3 ⚠️ (escribir primero, deben fallar)

- [ ] T046 [P] [US3] Test de integración V3 (crear/editar/eliminar gasto sincroniza egreso derivado; usuario pagador registra solo su parte) en `apps/api/test/integration/derived-movement.spec.ts` — FR-023/024/025 (US3 escenario 2)
- [ ] T047 [P] [US3] Test de atomicidad (fallo a mitad de operación no deja gasto y egreso inconsistentes) en `apps/api/test/integration/atomicity.spec.ts` — NFR-008

### Implementation for User Story 3

- [ ] T048 [US3] Implementar módulo de integración: al crear/editar/eliminar un gasto compartido, crear/actualizar/eliminar el `Movement` derivado (origin=DERIVED, currency del grupo) dentro de la misma transacción Prisma en `apps/api/src/modules/integration/` — FR-023/024/025, NFR-008
- [ ] T049 [US3] Envolver las operaciones de gastos (T042) en `$transaction` junto con la sincronización del egreso derivado — NFR-008
- [ ] T050 [P] [US3] Frontend: mostrar los movimientos derivados como solo lectura en la lista personal en `apps/web/src/features/movements/` — FR-006

**Checkpoint**: US1 + US2 + US3 — el diferencial del producto operativo.

---

## Phase 6: User Story 4 - Panel unificado y control de acceso (Priority: P3)

**Goal**: Panel con saldo personal + total adeudado/por cobrar de todos los grupos; acceso estrictamente restringido por usuario/membresía.

**Independent Test**: El panel muestra saldo y totales consistentes; un usuario ajeno recibe 404/403 al intentar ver movimientos o grupos que no le pertenecen.

### Tests for User Story 4 ⚠️ (escribir primero, deben fallar)

- [ ] T051 [P] [US4] Test de contrato de `/dashboard` (saldo personal + adeudado/por cobrar agregado) en `apps/api/test/contract/dashboard.spec.ts` — FR-026
- [ ] T052 [P] [US4] Test de integración V5 (denegación de acceso a datos ajenos por URL/API; roles) en `apps/api/test/integration/access-denial.spec.ts` — FR-027 (US4 escenarios 2-3, US2 escenario 9)

### Implementation for User Story 4

- [ ] T053 [US4] Implementar módulo de dashboard (agrega saldo personal y neto adeudado/por cobrar por grupos, según signo de FR-019) en `apps/api/src/modules/dashboard/` — FR-026
- [ ] T054 [US4] Verificación transversal: confirmar que todos los endpoints de grupo/personales aplican los guards de T016 (auditoría de rutas) — FR-027/NFR-003
- [ ] T055 [P] [US4] Frontend: pantalla de panel inicial con saldo y totales en `apps/web/src/features/dashboard/` — FR-026

**Checkpoint**: Las 4 historias funcionan de forma independiente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Calidad transversal y validación final

- [ ] T056 [P] Asegurar cobertura de tests ≥ 70% en `packages/shared/money` (reparto y balances) — RNF-13
- [ ] T057 [P] Validar rendimiento: pantallas < 2 s (NFR-004) y balances de 20 miembros/1.000 gastos < 1 s (NFR-005) con datos de prueba
- [ ] T058 [P] Pasar auditoría de accesibilidad WCAG 2.1 AA en pantallas principales (NFR-007) y responsive desde 320px (NFR-006) en `apps/web`
- [ ] T059 [P] Configurar respaldo diario con retención ≥ 7 días (NFR-011) y verificar logging de 5xx con retención ≥ 30 días (NFR-010)
- [ ] T060 Revisión de seguridad: sin secretos hardcodeados (Const. IV), tokens hasheados, invalidación por `passwordChangedAt` (NFR-013)
- [ ] T061 Ejecutar la guía de validación `quickstart.md` (escenarios V1–V6) de punta a punta
- [ ] T062 [P] Documentar variables de entorno y puesta en marcha en `README.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: depende de Setup — BLOQUEA todas las historias
- **User Stories (Phase 3–6)**: dependen de Foundational
  - US1 (P1) no depende de otras historias
  - US2 (P2) usa la base; independientemente testeable
  - US3 (P3) **depende funcionalmente de US1 y US2** (necesita movimientos y gastos para sincronizar el egreso derivado)
  - US4 (P3) usa datos de US1/US2 para agregar el panel; el control de acceso ya vive en Foundational
- **Polish (Phase 7)**: depende de las historias deseadas completas

### Within Each User Story

- Los tests se escriben y FALLAN antes de implementar (Const. Principio I)
- `packages/shared` (dominio puro) antes que los servicios que lo usan
- Modelos/servicios antes que endpoints; endpoints antes que frontend

### Parallel Opportunities

- Setup: T002–T006 en paralelo
- Foundational: T009/T010 (money), T011 (zod), T015/T017/T019 en paralelo donde no chocan
- Tests de cada historia marcados [P] corren en paralelo
- Con equipo: tras Foundational, US1 y US2 pueden avanzar en paralelo; US3 espera a ambas

---

## Parallel Example: User Story 2

```bash
# Tests primero (deben fallar):
Task: "Test del algoritmo de reparto en packages/shared/test/split.spec.ts"
Task: "Test del cálculo de balance en packages/shared/test/balance.spec.ts"
Task: "Test de contrato de invitaciones en apps/api/test/contract/invitations.spec.ts"

# Luego dominio puro en paralelo:
Task: "Implementar reparto en packages/shared/src/money/split.ts"
Task: "Implementar balance en packages/shared/src/money/balance.ts"
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1 (Setup) → 2 (Foundational) → 3 (US1)
2. **STOP y VALIDAR**: probar US1 (finanzas personales) de forma independiente
3. Deploy/demo si está listo

### Incremental Delivery

1. Setup + Foundational → base lista
2. + US1 → finanzas personales (MVP demostrable)
3. + US2 → grupos y gastos compartidos
4. + US3 → integración automática (el diferencial)
5. + US4 → panel unificado y control de acceso endurecido

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- Los tests NO son opcionales: la constitución (Test-First) los exige antes de la implementación
- Commit tras cada tarea o grupo lógico; no romper la independencia entre historias
- Ningún monto como `number`/`float` en ningún punto del trayecto (regla de lint + revisión)

# Phase 1 — Quickstart & Validation Guide

**Fecha**: 2026-07-10 | **Plan**: [plan.md](./plan.md) | **Contrato**: [contracts/rest-api.md](./contracts/rest-api.md)

Guía para levantar el entorno y **validar de punta a punta** que el MVP cumple sus escenarios clave. No incluye código de implementación; los detalles viven en el data model, el contrato y (luego) en `tasks.md`.

## Prerrequisitos
- Node.js 20 LTS y pnpm.
- PostgreSQL accesible (local o contenedor).
- Variables de entorno (nunca commiteadas; ver `.env.example`): `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, credenciales del proveedor de email (`EMAIL_*`).

## Puesta en marcha
```bash
pnpm install                      # instala todo el monorepo
pnpm --filter @app/api prisma migrate dev   # aplica migraciones
pnpm --filter @app/api prisma db seed       # siembra categorías predefinidas (FR-011)
pnpm dev                          # levanta apps/web + apps/api concurrente
pnpm test                         # Vitest en todo el monorepo
```

## Escenarios de validación (mapeados a Success Criteria y User Stories)

### V1 — Finanzas personales (US1, SC-001)
1. Registrar cuenta con email, contraseña y moneda por defecto → redirige al panel.
2. Crear un ingreso y un egreso válidos.
3. **Esperado**: aparecen en la lista; el saldo = ingresos − egresos (FR-008). Alta hasta primer movimiento < 2 min (SC-001).
4. Editar el egreso y eliminar el ingreso (con confirmación) → saldo se recalcula (FR-006/033).

### V2 — Grupo y reparto exacto (US2, SC-004)
1. Crear un grupo (toma la moneda del creador).
2. Invitar a un segundo usuario **de la misma moneda** y aceptar dentro de las 24 h.
3. Intentar aceptar una invitación de un usuario de **otra moneda** → rechazo `CURRENCY_MISMATCH` (FR-013).
4. Registrar un gasto de `$10` pagado por A, dividido en partes iguales entre A, B y C.
5. **Esperado**: A=`$3.34`, B=`$3.33`, C=`$3.33`; Σ = `$10.00` exacto (FR-018/AC-53, SC-004).

### V3 — Integración automática (US3, SC-005) — el diferencial
1. Como usuario, registrar/participar en un gasto de `$1.000` dividido entre vos y otro miembro.
2. **Esperado**: aparece automáticamente un egreso personal de `$500` (FR-023); si vos pagaste, igual es `$500`, no `$1.000` (AC-54).
3. Editar tu parte a `$300` → el egreso derivado pasa a `$300` (FR-024). Verificar que **no** se puede editar/eliminar directo desde movimientos (FR-006, responde 403).
4. Eliminar el gasto → el egreso derivado desaparece y el saldo se recalcula (FR-025). Todo atómico (NFR-008).

### V4 — Balances y settlement (US2, FR-019/020)
1. Con A pagó `$1.000` dividido entre A y B → B debe `$500` a A (balance: A `+500`, B `−500`).
2. Registrar pago de `$700` de B a A → balance se invierte: A debe `$200` a B (FR-020).

### V5 — Control de acceso (US4, SC-006)
1. Como usuario A, intentar `GET` un movimiento de B por id → 404.
2. Intentar `GET /groups/:id` de un grupo ajeno → 403 (FR-027/AC-47).
3. Un miembro no-autor intenta editar un gasto → 403; un no-creador intenta borrar el grupo → 403 (FR-021/022b).

### V6 — Concurrencia (NFR-009)
1. Dos clientes leen el mismo gasto (misma `version`).
2. El primero guarda (version→+1); el segundo guarda con la versión vieja → 409 conflicto, sin corromper balances.

## Criterios de aceptación de la guía
- `pnpm test` en verde con cobertura ≥ 70% en `packages/shared/money` (RNF-13).
- V1–V6 reproducibles manualmente o vía tests de integración.
- Ningún monto manipulado como `number` en el trayecto (revisión + regla de lint).

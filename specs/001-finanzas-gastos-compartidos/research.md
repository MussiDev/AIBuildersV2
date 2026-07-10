# Phase 0 — Research: Finanzas Personales + Gastos Compartidos

**Fecha**: 2026-07-10 | **Plan**: [plan.md](./plan.md)

El stack está fijado por AGENTS.md y la constitución (Next.js, NestJS, PostgreSQL/Prisma, pnpm, Vitest), por lo que no hay incógnitas de stack. Las decisiones abiertas son de diseño de dominio y patrones. Cada una se resuelve abajo con formato Decisión / Rationale / Alternativas.

---

## R1 — Aritmética decimal exacta para montos

- **Decisión**: Persistir montos como `NUMERIC(19,2)` en PostgreSQL (mapeado a `Decimal` en Prisma). En código, operar siempre con `Prisma.Decimal` (basado en `decimal.js`); nunca convertir a `number`. Las utilidades viven en `packages/shared/money`.
- **Rationale**: Cumple RNF-11 y la restricción no negociable de la constitución. `Decimal` evita errores binarios de coma flotante en repartos y balances (riesgo R1). Centralizar en `shared` permite testear el cálculo sin infraestructura y reusarlo en back y (formato) front.
- **Alternativas consideradas**: (a) enteros en centavos — funciona pero obliga a convertir en cada I/O y complica montos con distinta escala; (b) `number` de JS — **prohibido** por la constitución; (c) `bignumber.js` — equivalente, pero `decimal.js` ya es la base de `Prisma.Decimal`, evita una dependencia extra.

## R2 — Algoritmo de reparto en partes iguales con residuo

- **Decisión**: Método del **mayor resto asignado al pagador**: `base = floor(total / n, 2)` para cada miembro; el residuo `total - base*n` (en múltiplos de 0,01) se suma íntegro a la parte del **pagador**. La asignación ocurre ANTES de validar la suma (FR-018 → FR-017).
- **Rationale**: Determinístico y auditable (FR-051/AC-53: $10 entre 3 → pagador $3,34, resto $3,33). Garantiza `Σ partes = total` exacto. Cumple R1 y es trivialmente testeable.
- **Alternativas consideradas**: (a) distribuir el residuo entre los primeros N miembros — más "justo" pero no determinístico respecto del pagador y contradice FR-051; (b) redondeo bancario — no garantiza suma exacta.

## R3 — Cálculo de balances del grupo

- **Decisión**: Balance neto por miembro = `Σ(partes que otros le deben por gastos que pagó) − Σ(sus partes en gastos que pagaron otros) − Σ(settlements enviados) + Σ(settlements recibidos)`. Convención de signo: positivo = acreedor, negativo = deudor; la suma de todos los balances del grupo es 0 (FR-019).
- **Rationale**: Modelo de balance neto simple, suficiente para el MVP (RF-29). No requiere el algoritmo de minimización de transferencias (RF-30, diferido a Fase 2, riesgo R2). Cumple NFR-005 (<1 s para 20 miembros/1.000 gastos) con una agregación indexada por grupo.
- **Alternativas consideradas**: liquidación optimizada greedy — fuera de alcance MVP; se difiere.

## R4 — Autenticación y sesión

- **Decisión**: Credenciales email+contraseña con hashing **Argon2id** (NFR-001). Sesión vía **JWT de acceso corto + refresh token httpOnly** gestionada por NestJS (`@nestjs/jwt`, Passport). Secretos por variables de entorno.
- **Rationale**: Argon2id es el estándar recomendado actual y cumple RNF-04. JWT + refresh httpOnly encaja con un frontend Next.js y una API REST stateless, escalable a ≥10.000 usuarios (RNF-12). Logout invalida el refresh.
- **Alternativas consideradas**: (a) sesiones server-side con store — válido, pero agrega estado y un store extra; (b) bcrypt — aceptable por RNF-04, pero Argon2id es preferible; (c) solo JWT sin refresh — obliga a tokens largos, peor postura de seguridad.

## R5 — Enlace de invitación con expiración de 24 h

- **Decisión**: Token opaco aleatorio (≥128 bits) persistido con `expiresAt = createdAt + 24h` y estado (pendiente/usado/expirado). Validación en el join: token existe, no expirado (FR-014), y **moneda del usuario == moneda del grupo** (FR-013).
- **Rationale**: Cumple RF-49/RF-48. La expiración se calcula desde la generación (FR-014). El chequeo de moneda evita ledgers mixtos (decisión CHK038).
- **Alternativas consideradas**: JWT firmado con exp — evita persistencia pero no permite revocar ni marcar "usado"; se prefiere token persistido.

## R6 — Atomicidad gasto compartido ↔ egreso personal derivado

- **Decisión**: Toda operación que crea/edita/elimina un gasto compartido y su(s) egreso(s) personal(es) derivado(s) se ejecuta dentro de una **transacción Prisma (`$transaction`)**. El egreso derivado se marca con `origin = DERIVED` y `sharedExpenseId`.
- **Rationale**: Cumple NFR-008 y mitiga R4 (inconsistencia tras ediciones). O se aplican todos los cambios o ninguno.
- **Alternativas consideradas**: recalcular por eventos asíncronos — introduce ventanas de inconsistencia inaceptables en datos financieros; rechazado.

## R7 — Edición concurrente (bloqueo optimista)

- **Decisión**: Campo `version` (entero) en `SharedExpense`; cada update exige la versión leída y hace `UPDATE ... WHERE id = ? AND version = ?`, incrementándola. Si afecta 0 filas → conflicto (HTTP 409) con mensaje (NFR-009).
- **Rationale**: Cumple R6 sin bloqueos pesimistas ni contención. Simple y suficiente para el MVP.
- **Alternativas consideradas**: locking pesimista (`SELECT FOR UPDATE`) — peor rendimiento y riesgo de deadlocks; innecesario a esta escala.

## R8 — Servicio de email transaccional (abstracción)

- **Decisión**: Interfaz `EmailPort` en `apps/api` con una implementación por proveedor (SMTP/API) inyectada por configuración. Envía recuperación de contraseña (FR-003) e invitaciones (FR-013). El fallo se informa sin exponer detalle técnico ni bloquear el resto (FR-032d).
- **Rationale**: Aísla la dependencia externa (testeable con un doble), cumple Sin Secretos Hardcodeados (credenciales por env) y la dependencia declarada en el spec.
- **Alternativas consideradas**: acoplar un SDK concreto en los servicios — dificulta tests y cambio de proveedor; rechazado.

## R9 — Control de acceso (autorización por propiedad y membresía)

- **Decisión**: Guards de NestJS que verifican en el servidor: (a) el recurso personal pertenece al usuario autenticado; (b) el recurso de grupo pertenece a un grupo del que es miembro; (c) reglas de rol mínimas: solo el **creador** elimina el grupo (FR-022b), solo el **autor** edita/elimina un gasto (FR-021). Además, **todo filtrado y acotamiento de listas se hace en el backend**: las consultas se restringen por `userId`/membresía en la capa de servicio antes de responder; el frontend nunca recibe datos fuera de alcance ni decide el filtrado (NFR-003/FR-027).
- **Rationale**: Cumple RNF-06 y los ACs de acceso (AC-47/AC-50). La verificación y el filtrado server-side son la única barrera confiable; la UI solo oculta, no protege (defensa en profundidad).
- **Alternativas consideradas**: filtrar/paginar en el cliente sobre un dataset amplio — expone datos ajenos y es inseguro; rechazado.

## R10 — Paginación

- **Decisión**: Paginación por límite/offset con tope de 50 ítems por página (FR-031), orden por `date DESC` por defecto. Respuesta incluye total y página actual.
- **Rationale**: Cumple RF-44. Offset es suficiente para el MVP (≤ miles de ítems por usuario/grupo).
- **Alternativas consideradas**: cursor-based — mejor a gran escala, innecesario ahora; se puede migrar sin romper el contrato.

## R11 — Validación de entrada

- **Decisión**: Esquemas **Zod** compartidos en `packages/shared/types`, usados por el backend (pipe de validación) y el frontend (validación de formularios). Reglas: monto > 0 (FR-028), ≤ 2 decimales (FR-030), campos obligatorios (FR-029).
- **Rationale**: Una sola fuente de verdad de validación evita divergencias front/back y produce mensajes legibles (FR-032).
- **Alternativas consideradas**: `class-validator` en el back + validación separada en el front — duplica reglas y arriesga inconsistencias.

## R12 — Cambio de moneda por defecto sin conversión

- **Decisión**: Permitir `PATCH` de `defaultCurrency` **solo si la cuenta no tiene `Movement` ni `GroupMember`** (activos ni históricos). Con cualquier dato financiero, el cambio se rechaza (409) informando el motivo. Nunca se convierten montos existentes.
- **Rationale**: Corrige el problema de "quedar atrapado" tras un alta con moneda equivocada (caso común, antes del primer uso) sin violar la restricción de la constitución (MVP mono-moneda, sin conversión). La condición "sin datos" garantiza que no puedan coexistir montos en dos monedas.
- **Alternativas consideradas**: (a) inmutable siempre — mala UX, castiga un error trivial de alta; (b) permitir siempre con conversión — **prohibido** por la constitución; (c) permitir y reetiquetar montos existentes sin convertir — corrompe datos financieros (Fidelidad a la Fuente de Verdad); rechazado.

## R13 — Persistencia de tokens y `passwordChangedAt`

- **Decisión**: `User.passwordChangedAt` se actualiza en cada cambio/reset de contraseña; los guards rechazan tokens con `issuedAt < passwordChangedAt`. Los refresh tokens y los tokens de recuperación se persisten **hasheados** (`RefreshToken`, `PasswordResetToken`) con expiración y estado revocable; el reset es de un solo uso.
- **Rationale**: Cumple NFR-013 y RNF-04. Un JWT autocontenido no puede revocarse; persistir el refresh permite logout real (FR-002) e invalidación masiva ante cambio de contraseña. Hashear los tokens evita que una fuga de BD entregue sesiones válidas.
- **Alternativas consideradas**: (a) solo JWT sin store — no revocable, no cumple logout/invalidez; (b) guardar tokens en claro — riesgo innecesario ante fuga; (c) lista de revocación en memoria — se pierde en reinicios y no escala horizontalmente (RNF-12); rechazado.

---

**Estado**: todas las incógnitas resueltas. Sin `NEEDS CLARIFICATION` pendientes. Listo para Fase 1.

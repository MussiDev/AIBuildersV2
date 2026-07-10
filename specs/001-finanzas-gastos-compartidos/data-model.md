# Phase 1 — Data Model: Finanzas Personales + Gastos Compartidos

**Fecha**: 2026-07-10 | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

Modelo lógico orientado a PostgreSQL/Prisma. Todos los montos son `Decimal` (`NUMERIC(19,2)`); nunca coma flotante (RNF-11). `currency_code` es ISO 4217 (RNF-17). Convención: PK `id` (UUID), `createdAt`/`updatedAt` en todas las entidades salvo indicación.

---

## Entidades

### User (Usuario)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| email | string | único (FR-001), formato válido (FR-002) |
| passwordHash | string | Argon2id (NFR-001); nunca texto plano |
| passwordChangedAt | datetime | actualizado en cada cambio de contraseña; invalida tokens previos (NFR-013) |
| defaultCurrency | string(3) | ISO 4217; cambiable solo si no hay `Movement` ni `GroupMember` (FR-004b) |

- **Relaciones**: 1—N `Movement`, `Category`, `PasswordResetToken`, `RefreshToken`; N—M `Group` vía `GroupMember`.
- **Regla de cambio de moneda** (FR-004b): `UPDATE defaultCurrency` permitido solo si `count(Movement where userId)=0` **y** `count(GroupMember where userId)=0`; de lo contrario se rechaza. Nunca convierte montos existentes.

### PasswordResetToken (Token de recuperación de contraseña)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User |
| tokenHash | string | hash del valor opaco enviado por email (no se guarda en claro) |
| expiresAt | datetime | corto (p. ej. 1 h) |
| usedAt | datetime? | de un solo uso; no reutilizable (FR-003) |

### RefreshToken (Token de refresh / sesión)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User |
| tokenHash | string | hash del refresh token; nunca en claro |
| expiresAt | datetime | vida de sesión |
| revokedAt | datetime? | se setea al cerrar sesión (FR-002) o al cambiar contraseña (NFR-013) |

- **Validez** (NFR-013): un token es válido sii no revocado, no expirado, y su `issuedAt >= User.passwordChangedAt`.

### Category (Categoría)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User (propiedad) |
| name | string | requerido |
| isPredefined | boolean | true para las sembradas al alta (FR-011/FR-015) |

- **Regla de borrado**: no se elimina si tiene `Movement` asociado (FR-010/RF-14d).
- **Relaciones**: 1—N `Movement`.

### Movement (Movimiento personal)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| userId | UUID | FK → User |
| type | enum `INCOME`/`EXPENSE` | (FR-005) |
| amount | Decimal(19,2) | > 0 (FR-028), ≤ 2 decimales (FR-030) |
| currencyCode | string(3) | = `defaultCurrency` del usuario / moneda del grupo si derivado |
| date | date | requerido (FR-029) |
| categoryId | UUID | FK → Category, requerido (FR-029) |
| note | string? | opcional (FR-007) |
| origin | enum `MANUAL`/`DERIVED` | (FR-006) |
| sharedExpenseId | UUID? | FK → SharedExpense; no nulo sii `origin = DERIVED` |

- **Reglas de negocio**:
  - `origin = MANUAL`: editable/eliminable por el usuario (FR-006).
  - `origin = DERIVED`: **solo lectura** desde lo personal; se crea/actualiza/elimina solo vía su `SharedExpense` (FR-023/024/025). Único por (userId, sharedExpenseId).
- **Saldo personal** (FR-008/013): `Σ amount(INCOME) − Σ amount(EXPENSE)` del usuario.

### Group (Grupo)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| name | string | requerido (FR-012) |
| currencyCode | string(3) | fijada al crear = `defaultCurrency` del creador; inmutable (FR-012) |
| createdById | UUID | FK → User; único habilitado para eliminar (FR-022b) |

- **Relaciones**: 1—N `GroupMember`, `SharedExpense`, `Settlement`, `Invitation`.

### GroupMember (Miembro de grupo)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| groupId | UUID | FK → Group |
| userId | UUID | FK → User |
| status | enum `ACTIVE`/`LEFT` | (FR-022) |
| joinedAt | datetime | |

- **Reglas**:
  - Único (groupId, userId).
  - Alta solo si `User.defaultCurrency == Group.currencyCode` (FR-013).
  - `balance` (debe/le deben) es **derivado**, no columna: se calcula de `SharedExpenseSplit` + `Settlement` (FR-019, R3). Signo: + acreedor, − deudor; Σ del grupo = 0.
  - Salir → `status = LEFT`; se preservan sus splits históricos y egresos derivados (FR-022).

### Invitation (Invitación)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| groupId | UUID | FK → Group |
| token | string | opaco, aleatorio ≥128 bits, único |
| createdAt | datetime | |
| expiresAt | datetime | = createdAt + 24h (FR-014) |
| status | enum `PENDING`/`USED`/`EXPIRED` | |

- **Regla**: válida sii `status = PENDING` y `now < expiresAt` (FR-014/FR-048).

### SharedExpense (Gasto compartido)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| groupId | UUID | FK → Group |
| authorId | UUID | FK → GroupMember; único que edita/elimina (FR-021) |
| payerId | UUID | FK → GroupMember; puede diferir del autor (FR-015) |
| amount | Decimal(19,2) | > 0, ≤ 2 decimales (FR-028/030) |
| currencyCode | string(3) | = `Group.currencyCode` |
| date | date | requerido |
| categoryId | UUID | FK → Category (del autor) |
| version | int | bloqueo optimista (NFR-009/R7) |

- **Relaciones**: 1—N `SharedExpenseSplit`; 0—N `Movement` derivados.

### SharedExpenseSplit (Parte / split)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| sharedExpenseId | UUID | FK → SharedExpense |
| memberId | UUID | FK → GroupMember |
| amount | Decimal(19,2) | parte del miembro |

- **Reglas** (R2): partes iguales entre miembros seleccionados, pagador siempre incluido (FR-016/AC-55); residuo al pagador (FR-018); `Σ amount = SharedExpense.amount` exacto (FR-017), validado tras asignar residuo.

### Settlement (Pago de saldo)
| Campo | Tipo | Reglas |
|-------|------|--------|
| id | UUID | PK |
| groupId | UUID | FK → Group |
| fromMemberId | UUID | FK → GroupMember (paga) |
| toMemberId | UUID | FK → GroupMember (recibe) |
| amount | Decimal(19,2) | > 0, ≤ 2 decimales, moneda del grupo (FR-020) |
| date | date | |

- **Regla**: no exige coincidir con la deuda; ajusta el balance y puede invertirlo (FR-020).

---

## Diagrama de relaciones (textual)

```text
User 1─N Category 1─N Movement
User 1─N Movement (origin=DERIVED) N─1 SharedExpense
User N─M Group  (vía GroupMember, con restricción de moneda)
Group 1─N Invitation
Group 1─N SharedExpense 1─N SharedExpenseSplit N─1 GroupMember
Group 1─N Settlement (from/to → GroupMember)
```

## Índices y rendimiento (NFR-005)
- `Movement(userId, date DESC)` — listado paginado y saldo.
- `SharedExpense(groupId)`, `SharedExpenseSplit(sharedExpenseId)`, `SharedExpenseSplit(memberId)` — cálculo de balances.
- `Settlement(groupId)`; `Invitation(token)` único; `GroupMember(groupId, userId)` único.

## Invariantes transversales
1. Todo monto es `Decimal(19,2)`, jamás `float` (RNF-11).
2. `Σ SharedExpenseSplit.amount == SharedExpense.amount` (FR-017).
3. `Σ balances de GroupMember activos+históricos == 0` por grupo (FR-019).
4. `Movement.origin=DERIVED` ⇒ existe `sharedExpenseId` y no es editable directo (FR-006).
5. `GroupMember` ⇒ `User.defaultCurrency == Group.currencyCode` (FR-013).
6. Crear/editar/eliminar `SharedExpense` sincroniza sus `Movement` derivados en la misma transacción (NFR-008).
7. `User.defaultCurrency` solo cambia con cuenta sin `Movement` ni `GroupMember` (FR-004b); nunca hay conversión.
8. Un `RefreshToken` es válido solo si no revocado, no expirado y emitido después de `User.passwordChangedAt` (NFR-013).

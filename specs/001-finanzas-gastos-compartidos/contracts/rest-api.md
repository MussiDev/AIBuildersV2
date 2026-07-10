# Phase 1 — API Contract (REST): Finanzas Personales + Gastos Compartidos

**Fecha**: 2026-07-10 | **Plan**: [../plan.md](../plan.md) | **Data model**: [../data-model.md](../data-model.md)

Contrato de la API REST expuesta por `apps/api` (NestJS) y consumida por `apps/web`. Base URL: `/api/v1`. Autenticación por `Authorization: Bearer <accessToken>` salvo los endpoints de auth públicos. Todos los montos viajan como **string decimal** (p. ej. `"250.00"`) para no perder precisión; nunca como number JSON. Fechas en ISO 8601. Errores en formato uniforme.

## Formato de error (FR-032 / NFR-010)
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "El monto debe ser mayor a cero.", "requestId": "req_..." } }
```
Códigos HTTP: 400 validación, 401 no autenticado, 403 sin permiso (FR-027), 404 inexistente/oculto, 409 conflicto de versión (NFR-009), 410 invitación expirada (FR-014).

---

## Auth (`/auth`) — público
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| POST | `/auth/register` | `{ email, password, defaultCurrency }` | 201 `{ user, accessToken, refreshToken }` | FR-001/002/003/004 |
| POST | `/auth/login` | `{ email, password }` | 200 `{ accessToken, refreshToken }` / 401 | FR-002 (RF-04) |
| POST | `/auth/logout` | `{ refreshToken }` | 204 | FR-002 (RF-05) |
| POST | `/auth/password/forgot` | `{ email }` | 202 (siempre, no revela existencia) | FR-003 |
| POST | `/auth/password/reset` | `{ token, newPassword }` | 204 / 400 | FR-003 |

## Usuario (`/users`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| GET | `/users/me` | — | 200 `{ id, email, defaultCurrency, canChangeCurrency }` | FR-004 |
| PATCH | `/users/me/currency` | `{ defaultCurrency }` | 200 / 409 `CURRENCY_LOCKED` si hay movimientos o membresías | FR-004b |

## Categorías (`/categories`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| GET | `/categories` | — | 200 `Category[]` (incluye predefinidas) | FR-011 |
| POST | `/categories` | `{ name }` | 201 `Category` | FR-009 |
| PATCH | `/categories/:id` | `{ name }` | 200 `Category` | FR-009 |
| DELETE | `/categories/:id` | — | 204 / 409 `CATEGORY_IN_USE` | FR-010 |

## Movimientos personales (`/movements`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| GET | `/movements?page=&pageSize=50` | — | 200 `{ items: Movement[], total, page }` (date DESC) | FR-031 |
| POST | `/movements` | `{ type, amount, date, categoryId, note? }` | 201 `Movement` | FR-005/007/028/029/030 |
| PATCH | `/movements/:id` | campos editables | 200 / 403 si `origin=DERIVED` | FR-006 |
| DELETE | `/movements/:id` | — | 204 (confirmación en UI) / 403 si derivado | FR-006/033 |
| GET | `/movements/balance` | — | 200 `{ balance: "1234.56", currencyCode }` | FR-008 |

## Grupos (`/groups`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| GET | `/groups` | — | 200 `Group[]` (donde es miembro activo) | FR-027 |
| POST | `/groups` | `{ name }` | 201 `Group` (currency = defaultCurrency del creador) | FR-012 |
| GET | `/groups/:id` | — | 200 `{ group, members, balances }` / 403 | FR-019/027 |
| DELETE | `/groups/:id` | — | 204 (solo creador) / 403 | FR-022b |
| POST | `/groups/:id/leave` | `{ confirmed: bool }` | 200 `{ warning?, left: bool }` (advierte si balance≠0) | FR-022 |

## Invitaciones (`/groups/:id/invitations`, `/invitations`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| POST | `/groups/:id/invitations` | — | 201 `{ token, expiresAt }` | FR-013 |
| POST | `/invitations/:token/accept` | — | 200 `{ group }` / 410 expirada / 409 `CURRENCY_MISMATCH` | FR-013/014 |

## Gastos compartidos (`/groups/:id/expenses`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| GET | `/groups/:id/expenses?page=&pageSize=50` | — | 200 `{ items, total, page }` (date DESC) | FR-031 |
| POST | `/groups/:id/expenses` | `{ amount, payerId, date, categoryId, memberIds[] }` | 201 `{ expense, splits, version }` (genera egresos derivados en tx) | FR-015/016/017/018/023, NFR-008 |
| PATCH | `/groups/:id/expenses/:eid` | campos + `version` | 200 / 403 (solo autor) / 409 (versión) | FR-021/024, NFR-009 |
| DELETE | `/groups/:id/expenses/:eid` | — | 204 (solo autor, borra egresos derivados en tx) | FR-021/025/033 |

## Settlements (`/groups/:id/settlements`)
| Método | Ruta | Cuerpo | Respuesta | Reqs |
|--------|------|--------|-----------|------|
| POST | `/groups/:id/settlements` | `{ fromMemberId, toMemberId, amount, date }` | 201 `Settlement` (recalcula balance, puede invertir) | FR-020 |

## Dashboard (`/dashboard`)
| Método | Ruta | Respuesta | Reqs |
|--------|------|-----------|------|
| GET | `/dashboard` | 200 `{ personalBalance, totalOwed, totalToCollect, currencyCode }` | FR-026 |

---

## Contratos de validación (Zod compartido, `packages/shared/types`)
- `amount`: string decimal, `> 0`, máximo 2 decimales (FR-028/030).
- `date`: ISO date requerida (FR-029).
- `categoryId`, `payerId`, `memberIds`: requeridos donde apliquen (FR-029).
- `expense.memberIds` DEBE incluir `payerId` (FR-016/AC-55); el backend recalcula splits (nunca confía en montos del cliente para partes iguales).

## Notas de seguridad (FR-027 / NFR-003 / NFR-013)
- **Filtrado y alcance siempre en el backend**: cada listado se acota por `userId`/membresía en la capa de servicio antes de responder. El frontend nunca recibe datos fuera de alcance ni realiza el filtrado; ocultar controles en la UI no es control de acceso.
- Todo endpoint bajo `/groups/:id/**` valida membresía activa en un guard antes del handler.
- Recursos personales (`/movements`, `/categories`) se filtran por `userId` del token; un id ajeno responde 404 (no 403, para no revelar existencia).
- Reglas de rol: `DELETE /groups/:id` exige `createdById == userId`; `PATCH/DELETE .../expenses/:eid` exige `authorId == memberId del userId`.
- **Sesiones/tokens**: refresh y reset persistidos y hasheados; `logout` revoca el refresh; un cambio/reset de contraseña actualiza `passwordChangedAt` e invalida todo token previo (NFR-013). El acceso con token emitido antes de ese instante responde 401.

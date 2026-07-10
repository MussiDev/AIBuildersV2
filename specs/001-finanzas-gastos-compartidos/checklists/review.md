# Requirements Quality Checklist: Finanzas Personales + Gastos Compartidos

**Purpose**: Validar la calidad, claridad, completitud y consistencia de los REQUISITOS del spec (no la implementación) antes de `/speckit-plan`. Cubre los cuatro dominios: correctitud financiera, seguridad/acceso, UX/flujos e integridad de datos.
**Created**: 2026-07-10
**Feature**: [spec.md](../spec.md)

**Note**: Cada ítem es un "unit test for English": interroga si el requisito está bien escrito, no si el sistema funciona.

## Requirement Completeness

- [x] CHK001 ¿Están especificados los requisitos de hashing de contraseñas en el spec, o solo viven en el PRD (RNF-04)? [Gap] → Resuelto: NFR-001
- [x] CHK002 ¿El spec define un requisito de transporte seguro (HTTPS/TLS), o quedó implícito en el PRD (RNF-05)? [Gap] → Resuelto: NFR-002
- [x] CHK003 ¿Están definidos los requisitos de accesibilidad (WCAG 2.1 AA) para las pantallas principales, o se omitieron del spec (RNF-09)? [Gap] → Resuelto: NFR-007
- [x] CHK004 ¿El requisito responsive (usable desde 320px) está presente en el spec y no solo referenciado en un AC del PRD (RNF-08)? [Completeness] → Resuelto: NFR-006
- [x] CHK005 ¿Están definidos los requisitos de estado vacío (sin movimientos, sin grupos, sin gastos) para las listas y el panel? [Gap] → Resuelto: FR-032b
- [x] CHK006 ¿Están definidos los requisitos de estado de carga para operaciones asíncronas (guardar, recalcular balances)? [Gap] → Resuelto: FR-032c
- [x] CHK007 ¿Se especifica el criterio de ordenamiento de las listas paginadas, además del tope de 50 ítems? [Completeness, Spec §FR-031] → Resuelto: FR-031 (fecha desc)
- [x] CHK008 ¿Están documentados los requisitos de comportamiento ante fallo del servicio de email (link de recuperación e invitaciones no entregados)? [Gap, Exception Flow] → Resuelto: FR-032d
- [x] CHK009 ¿El spec define el contenido mínimo medible del panel inicial (saldo personal + total adeudado/por cobrar)? [Completeness, Spec §FR-026] → Resuelto: FR-026

## Requirement Clarity

- [x] CHK010 ¿La regla de asignación del centavo residual al pagador está definida de forma inequívoca para todos los casos de división no exacta (uno o varios centavos)? [Clarity, Spec §FR-018] → Resuelto: FR-018
- [x] CHK011 ¿El "balance neto" tiene una convención de signo explícita (quién debe a quién) reutilizada en todo el spec? [Clarity, Spec §FR-019] → Resuelto: FR-019
- [x] CHK012 ¿La expiración de la invitación (24 h) fija un punto de inicio explícito (momento de generación)? [Clarity, Spec §FR-014] → Resuelto: FR-014
- [x] CHK013 ¿"Mensaje de error legible" está definido con un criterio que lo distinga objetivamente de un código técnico? [Clarity/Measurability, Spec §FR-032] → Resuelto: FR-032
- [x] CHK014 ¿El monto de un settlement ("cualquier monto positivo") está acotado en decimales y moneda igual que los demás montos? [Clarity, Spec §FR-020] → Resuelto: FR-020
- [x] CHK015 ¿La condición que dispara la advertencia al salir de un grupo ("balance distinto de cero") es inequívoca? [Clarity, Spec §FR-022] → OK

## Requirement Consistency

- [x] CHK016 ¿El límite de dos decimales y la aritmética decimal exacta se aplican de forma consistente a movimientos personales Y gastos compartidos? [Consistency, Spec §FR-030/FR-035] → OK (FR-035 "todos los montos")
- [x] CHK017 ¿"Solo el creador puede eliminar el grupo" (FR-022b) es consistente con la premisa de "roles mínimos" declarada en Assumptions? [Consistency, Spec §FR-022b] → OK (Assumptions reconciliado)
- [x] CHK018 ¿Los requisitos de confirmación explícita son consistentes para las tres acciones destructivas (movimiento, gasto compartido, grupo)? [Consistency, Spec §FR-033] → OK
- [x] CHK019 ¿La persistencia de `currency_code` es consistente entre movimientos personales y gastos de grupo? [Consistency, Spec §FR-036] → Resuelto: FR-023 + FR-036
- [x] CHK020 ¿La regla de redondeo usada para la parte del usuario en el egreso personal es idéntica a la del reparto del gasto compartido? [Consistency, Spec §FR-018/FR-023] → Resuelto: FR-023

## Acceptance Criteria & Measurability

- [x] CHK021 ¿La validación "suma de partes = total" es objetivamente verificable, incluyendo el caso con centavo residual? [Measurability, Spec §FR-017/FR-018] → Resuelto: FR-018 (residuo antes de validar)
- [x] CHK022 ¿El objetivo de onboarding (<2 min hasta primer movimiento) define un inicio y un fin medibles? [Measurability, Spec §SC-001] → OK
- [x] CHK023 ¿El criterio de sincronía gasto↔egreso personal (SC-005) es verificable para los tres casos: crear, editar, eliminar? [Measurability, Spec §SC-005] → OK
- [x] CHK024 ¿El criterio de "0 accesos indebidos" (SC-006) es verificable contra todos los tipos de dato, no solo grupos? [Measurability, Spec §SC-006] → OK (FR-027 + NFR-003)
- [x] CHK025 ¿Cada Functional Requirement tiene al menos un escenario de aceptación o SC asociado y trazable? [Traceability] → Resuelto: se agregaron escenarios para FR-004b (US1 esc. 7/8), NFR-013 (US4 esc. 4) y FR-032b/c/d (Edge Cases). Los NFR de rendimiento/seguridad/respaldo se verifican vía SC medibles (SC-002..006) y criterios objetivos, no vía Given/When/Then (correcto para requisitos no funcionales).

## Scenario & Edge Case Coverage

- [x] CHK026 ¿Están cubiertos los requisitos para settlement que excede la deuda (balance invertido) más allá del ejemplo? [Coverage, Spec §FR-020] → Resuelto: FR-020 + US2 esc. 6b
- [x] CHK027 ¿Se especifica qué puede seguir viendo/haciendo un miembro tras salir de un grupo (acceso al historial preservado)? [Gap, Recovery Flow] → Resuelto: Edge Case "Acceso tras salir"
- [x] CHK028 ¿Están definidos los requisitos de resolución de edición concurrente sobre un mismo gasto (regla, no solo "detección de conflicto")? [Ambiguity, Spec Edge Cases] → Resuelto: NFR-009
- [x] CHK029 ¿Se cubre el intento de editar/eliminar un gasto por un no-autor (incluido el pagador) como escenario de excepción? [Coverage, Spec §FR-021] → OK (Edge Case)
- [x] CHK030 ¿Se cubre el intento de eliminar un grupo por un no-creador como escenario de excepción? [Coverage, Spec §FR-022b] → OK (Edge Case + US2 esc. 9)
- [x] CHK031 ¿Están cubiertos los requisitos de reintento/preservación de datos ante fallo de red en formularios con cálculos derivados? [Coverage, Spec §FR-034] → OK

## Non-Functional Requirements

- [x] CHK032 ¿Los objetivos de rendimiento (pantalla <2 s; balances de 20 miembros/1.000 gastos <1 s) están expresados como requisitos verificables en el spec? [Measurability, Spec §SC-002/SC-003] → Resuelto: NFR-004/NFR-005
- [x] CHK033 ¿Está especificado el requisito de atomicidad/transaccionalidad entre el gasto compartido y su egreso personal asociado (riesgo R4 del PRD)? [Gap, Non-Functional] → Resuelto: NFR-008
- [x] CHK034 ¿Están presentes en el spec los requisitos de observabilidad de errores 5xx y de respaldo de datos, o quedaron solo en el PRD (RNF-14/RNF-16)? [Gap] → Resuelto: NFR-010/NFR-011

## Dependencies & Assumptions

- [x] CHK035 ¿Está validada y documentada la asunción de disponibilidad del servicio de email transaccional del que dependen recuperación e invitaciones? [Assumption, Spec Assumptions] → Resuelto: Assumptions + FR-032d
- [x] CHK036 ¿Está documentado un esquema de IDs de requisitos que trace los FR del spec con los RF/AC del PRD? [Traceability] → Resuelto: Assumptions "Trazabilidad"

## Ambiguities & Conflicts

- [x] CHK037 ¿Existe conflicto entre "el usuario puede editar cualquier movimiento personal" (FR-006) y "el egreso autogenerado se controla desde el gasto compartido" (FR-024)? ¿Se especifica si el usuario puede editar directamente el egreso derivado? [Conflict, Spec §FR-006/FR-024] → Resuelto: FR-006 (egreso derivado de solo lectura) + Clarifications
- [x] CHK038 ¿Se define qué moneda usa el egreso personal autogenerado cuando la moneda del grupo difiere de la moneda por defecto del usuario? [Ambiguity/Gap, Spec §FR-023/FR-036] → Resuelto: no puede diferir — un grupo solo admite miembros de su misma moneda (FR-013 + US2 esc. 3b); moneda de grupo/gasto/egreso siempre coinciden, sin ledgers mixtos.

## Requisitos incorporados tras la revisión (Sesión 2026-07-10)

- [x] CHK039 ¿Está definida la regla de cambio de moneda por defecto sin ambigüedad, incluyendo la condición que lo habilita/bloquea y la ausencia de conversión? [Clarity/Completeness, Spec §FR-004b] → Resuelto: FR-004b + US1 esc. 7/8 + Clarifications
- [x] CHK040 ¿Están especificados los requisitos de invalidación de tokens ante cambio de contraseña y la persistencia de tokens de refresh/recuperación? [Completeness, Spec §NFR-013] → Resuelto: NFR-013 + entidades PasswordResetToken/RefreshToken + US4 esc. 4
- [x] CHK041 ¿Está explícito que el filtrado y el acotamiento de datos se resuelven en el backend y no en el frontend? [Clarity/Consistency, Spec §NFR-003] → Resuelto: NFR-003 reforzado + notas de seguridad del contrato
- [x] CHK042 ¿Es consistente la nueva regla de cambio de moneda (FR-004b) con la moneda fija del grupo y la membresía por moneda coincidente (FR-012/FR-013)? [Consistency] → OK: usuario sin datos puede cambiar; con membresías queda fijo, preservando la invariante de grupo mono-moneda

## Notes

- Marcá cada ítem con `[x]` cuando el requisito correspondiente esté bien escrito (o intencionalmente fuera de alcance y documentado como tal).
- Un ítem marcado `[Gap]` que NO se resuelve debería o bien agregarse al spec, o bien documentarse explícitamente como fuera de alcance del MVP.
- **Estado tras resolución (2026-07-10): 42/42 ítems resueltos.** CHK025 cerrado con escenarios de aceptación para FR-004b, NFR-013 y FR-032b/c/d; se agregaron CHK039–CHK042 para cubrir el cambio de moneda, la seguridad de tokens y el filtrado backend incorporados en la última revisión del spec.

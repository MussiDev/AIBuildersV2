# Feature Specification: Finanzas Personales + Gastos Compartidos

**Feature Branch**: `001-finanzas-gastos-compartidos`

**Created**: 2026-07-10

**Status**: Draft

**Input**: User description: "Generá el spec a partir del PRD.md"

## Clarifications

### Session 2026-07-10

- Q: ¿Eliminar un grupo es una capacidad del MVP, o solo existe "salir del grupo"? → A: Sí está en el MVP, pero solo el creador del grupo puede eliminarlo (distinción mínima de rol creador vs. miembro).
- Q: Al salir un miembro con saldo pendiente, ¿qué pasa con su historial de gastos compartidos y egresos personales asociados? → A: Se preserva todo intacto (gastos compartidos históricos y egresos personales); el miembro sale pero su rastro contable permanece para mantener consistentes los balances.
- Q: ¿El sistema permite registrar un pago de saldo (settlement) por un monto distinto a la deuda vigente? → A: Sí, permite cualquier monto positivo; el balance se recalcula y puede quedar parcial o invertido (un sobrepago genera deuda en sentido inverso).
- Q: ¿Qué miembro puede editar o eliminar un gasto compartido? → A: Solo quien registró el gasto (su autor); el pagador, si es otra persona, no puede editarlo ni eliminarlo por ese solo hecho.
- Q: ¿El usuario puede editar/eliminar directamente el egreso personal autogenerado por un gasto compartido (posible conflicto FR-006 vs FR-024)? → A: No. El egreso derivado es de solo lectura desde las finanzas personales; su monto solo cambia editando el gasto compartido de origen (FR-024) y solo se elimina al eliminar ese gasto (FR-025). La edición/eliminación directa aplica únicamente a movimientos personales cargados manualmente.
- Q: ¿En qué moneda se registra el egreso personal autogenerado cuando la moneda del grupo difiere de la moneda por defecto del usuario? → A: No puede diferir. En el MVP un grupo solo admite miembros cuya moneda por defecto coincide con la moneda del grupo; el sistema rechaza sumar a un miembro con otra moneda. Así, la moneda del grupo, la del gasto y la del egreso personal derivado son siempre la misma, sin conversión ni ledgers mixtos.
- Q: Dado el MVP mono-moneda, ¿cómo se corrige haber elegido una moneda equivocada al alta sin introducir conversión? → A: Se permite cambiar la moneda por defecto SOLO si la cuenta no tiene datos que generarían monedas mezcladas: sin movimientos y sin membresías de grupo (activas ni históricas). Con historial financiero, el cambio se bloquea e informa el motivo. No hay conversión en ningún caso.
- Q: ¿Qué registros de seguridad/auditoría lleva la cuenta más allá del hash de contraseña? → A: Se registra `passwordChangedAt`; todo token de acceso/refresh emitido antes de ese instante queda invalidado. Los tokens de recuperación de contraseña y de refresh de sesión se persisten como entidades propias con expiración y estado, no viven solo dentro del JWT.
- Q: ¿Dónde se aplican el filtrado y el alcance de datos por usuario y por grupo? → A: Siempre en el backend. El servidor filtra y autoriza toda lista y todo recurso por usuario/membresía; el frontend nunca recibe datos fuera del alcance del usuario ni decide el filtrado (defensa en profundidad, no seguridad por interfaz).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Finanzas personales unificadas (Priority: P1)

Una persona crea su cuenta, elige su moneda por defecto y empieza a registrar sus ingresos y egresos con monto, fecha y categoría. En todo momento ve su saldo personal (ingresos menos egresos) y un panel inicial que resume su situación. Puede editar y eliminar movimientos, adjuntarles notas y organizar todo con categorías (predefinidas y propias).

**Why this priority**: Es la base del producto y entrega valor por sí sola: sin gastos compartidos, un usuario ya obtiene un control de presupuesto personal funcional. Es la precondición sobre la que se apoya el diferencial (US3).

**Independent Test**: Se puede probar de punta a punta registrando una cuenta, cargando un ingreso y un egreso, y verificando que el saldo personal y el panel reflejan los montos correctos, sin necesidad de grupos.

**Acceptance Scenarios**:

1. **Given** un visitante en la pantalla de registro, **When** ingresa un email con formato válido, una contraseña y una moneda por defecto, y confirma, **Then** el sistema crea la cuenta y lo lleva al panel inicial con los montos en esa moneda.
2. **Given** un usuario autenticado, **When** registra un ingreso con monto, fecha y categoría válidos, **Then** el movimiento aparece en la lista y el saldo personal aumenta en ese monto.
3. **Given** un usuario autenticado, **When** registra un egreso con monto, fecha y categoría válidos, **Then** el movimiento aparece en la lista y el saldo personal disminuye en ese monto.
4. **Given** un movimiento personal existente de $500, **When** el usuario edita su monto a $800 y guarda, **Then** la lista muestra $800 y el saldo se recalcula con el nuevo monto.
5. **Given** un movimiento personal existente, **When** el usuario lo elimina y confirma la acción, **Then** el movimiento desaparece de la lista y el saldo se recalcula sin ese monto.
6. **Given** una categoría con al menos un movimiento asociado, **When** el usuario intenta eliminarla, **Then** el sistema rechaza la eliminación e informa que la categoría está en uso.
7. **Given** una cuenta recién creada sin movimientos ni membresías de grupo, **When** el usuario cambia su moneda por defecto, **Then** el sistema la actualiza sin convertir ningún dato.
8. **Given** una cuenta con al menos un movimiento o una membresía de grupo, **When** el usuario intenta cambiar su moneda por defecto, **Then** el sistema rechaza el cambio e informa que ya no es posible (hay datos financieros).

---

### User Story 2 - Grupos y gastos compartidos en partes iguales (Priority: P2)

Un organizador crea un grupo, invita a otras personas mediante un enlace, y registra gastos compartidos indicando monto, pagador, fecha y categoría. El gasto se divide en partes iguales entre los miembros seleccionados (siempre incluyendo al pagador). El sistema calcula el balance neto de cada miembro (cuánto debe o le deben) y permite registrar pagos de saldo entre dos miembros.

**Why this priority**: Es la segunda mitad del producto y habilita el caso de uso de convivientes y grupos de viaje. Depende de que exista una cuenta (US1) pero aporta valor de forma verificable por sí misma.

**Independent Test**: Se puede probar creando un grupo, sumando un segundo miembro por enlace, registrando un gasto pagado por A y dividido entre A y B, y verificando que el balance muestra que B le debe su parte a A.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado, **When** crea un grupo con un nombre, **Then** el grupo aparece en su lista de grupos y él figura como miembro.
2. **Given** un enlace de invitación válido, **When** otro usuario autenticado lo abre y acepta, **Then** queda agregado como miembro del grupo.
3. **Given** un enlace de invitación generado hace más de 24 horas, **When** un usuario intenta usarlo, **Then** el sistema lo rechaza e informa que la invitación expiró.
3b. **Given** un enlace válido de un grupo en una moneda distinta a la moneda por defecto del usuario, **When** el usuario intenta unirse, **Then** el sistema rechaza la incorporación e informa que el grupo opera en otra moneda.
4. **Given** un gasto compartido de $1.000 dividido en partes iguales entre 4 miembros, **When** se guarda, **Then** a cada miembro se le asigna una parte de $250 y el pagador queda incluido en la división.
5. **Given** un gasto de $10 dividido en partes iguales entre 3 miembros donde A es el pagador, **When** se guarda, **Then** A recibe una parte de $3,34, los otros dos $3,33 cada uno, y la suma es exactamente $10,00.
6. **Given** que B debe $500 a A, **When** se registra un pago de $500 de B a A, **Then** el balance entre A y B queda en $0.
6b. **Given** que B debe $500 a A, **When** B registra un pago de $700 a A, **Then** el balance se recalcula y ahora A le debe $200 a B (deuda invertida).
7. **Given** un miembro con saldo pendiente distinto de $0, **When** elige salir del grupo, **Then** el sistema muestra una advertencia del saldo pendiente y solo tras una confirmación explícita lo remueve.
8. **Given** el creador de un grupo, **When** elimina el grupo y confirma, **Then** el grupo, sus gastos compartidos y los egresos personales asociados de cada miembro se eliminan y los saldos se recalculan.
9. **Given** un miembro que no es el creador del grupo, **When** intenta eliminar el grupo, **Then** el sistema no ofrece o rechaza la acción (solo el creador puede eliminarlo).

---

### User Story 3 - Integración automática personal ↔ compartido (Priority: P3)

Cuando un usuario participa de un gasto compartido, el sistema genera automáticamente un egreso en sus finanzas personales por la parte que le corresponde, evitando la doble carga. Si el usuario editó su parte o se elimina el gasto compartido, el egreso personal asociado se actualiza o se elimina en consecuencia. Incluso cuando el propio usuario es el pagador, solo se registra su parte, nunca el total pagado.

**Why this priority**: Es el diferencial central del producto (O3): unifica ambos mundos. Se prioriza P3 porque, aunque es la propuesta de valor clave, requiere que US1 y US2 existan primero para poder ejercitarse.

**Independent Test**: Se puede probar registrando un gasto compartido de $1.000 dividido en partes iguales entre el usuario y otro miembro, y verificando que aparece automáticamente un egreso personal de $500 en las finanzas del usuario, que se actualiza al editar su parte y desaparece al eliminar el gasto.

**Acceptance Scenarios**:

1. **Given** un gasto compartido de $1.000 dividido en partes iguales entre el usuario y otro miembro, **When** se guarda, **Then** se crea automáticamente un egreso personal de $500 en las finanzas del usuario.
2. **Given** un gasto compartido de $1.000 pagado por el propio usuario y dividido entre él y otro miembro, **When** se guarda, **Then** se genera un egreso personal de $500 (su parte), no de $1.000.
3. **Given** un gasto compartido con egreso personal asociado de $500, **When** se edita la parte del usuario a $300, **Then** el egreso personal asociado se actualiza a $300.
4. **Given** un gasto compartido con su egreso personal asociado, **When** se elimina el gasto compartido, **Then** el egreso personal asociado también se elimina y el saldo personal se recalcula.

---

### User Story 4 - Panel unificado y control de acceso (Priority: P3)

El usuario abre un panel inicial que resume, en un solo lugar, su saldo personal y el total que adeuda o le deben en sus grupos. El acceso a cualquier dato (movimientos personales, categorías, grupos) está restringido: un usuario solo ve lo suyo y lo de los grupos donde es miembro.

**Why this priority**: Consolida la visión unificada (O1) y la garantía de privacidad (RNF-06). Aporta la capa de "vista de conjunto" una vez que existen datos personales y de grupo.

**Independent Test**: Se puede probar verificando que el panel muestra saldo personal y totales de grupo consistentes, y que un usuario ajeno recibe acceso denegado al intentar abrir por URL o API un movimiento o grupo que no le pertenece.

**Acceptance Scenarios**:

1. **Given** un usuario con movimientos personales y grupos, **When** abre el panel inicial, **Then** el sistema muestra su saldo personal y el total adeudado/por cobrar en grupos.
2. **Given** un usuario que no es miembro de un grupo, **When** intenta acceder a la URL de ese grupo, **Then** el sistema deniega el acceso.
3. **Given** un usuario A y un movimiento personal del usuario B, **When** A intenta acceder a ese movimiento por URL o API, **Then** el sistema deniega el acceso.
4. **Given** un usuario con sesión activa, **When** cambia o restablece su contraseña, **Then** los tokens de acceso y de refresh emitidos antes de ese instante quedan invalidados y debe volver a iniciar sesión.

---

### Edge Cases

- **Monto inválido**: un monto menor o igual a cero, o con más de dos decimales, debe rechazarse con un mensaje legible antes de guardar.
- **Campos obligatorios faltantes**: guardar un movimiento o gasto sin monto, fecha o categoría debe bloquearse indicando el campo faltante.
- **Partes que no cuadran**: si la suma de las partes de un gasto compartido no iguala el total, el guardado se rechaza e informa la diferencia.
- **Centavo residual**: en divisiones que no dan exacto (ej. $10 entre 3), el o los centavos sobrantes se asignan siempre al pagador, de forma determinística.
- **Invitación inválida o expirada**: un enlace vencido (>24 h) o inválido debe rechazarse informando al usuario.
- **Fallo de red o servidor al guardar**: el sistema informa el fallo y conserva los datos ya ingresados en el formulario.
- **Salida de grupo con deuda**: se permite salir con saldo pendiente, pero solo tras una advertencia y confirmación explícita; los gastos históricos y egresos personales del miembro que se va se conservan intactos.
- **Eliminación de categoría en uso**: se bloquea; solo pueden eliminarse categorías sin movimientos asociados.
- **Confirmación de borrado**: eliminar un movimiento, un gasto compartido o un grupo requiere confirmación explícita.
- **Borrado de grupo por no-creador**: un miembro que no creó el grupo no puede eliminarlo; la acción no está disponible o se rechaza.
- **Edición/borrado de gasto por no-autor**: un miembro que no registró el gasto compartido (incluido el pagador si no fue quien lo cargó) no puede editarlo ni eliminarlo; la acción no está disponible o se rechaza.
- **Estado vacío**: una lista sin datos (sin movimientos, sin grupos o sin gastos) muestra un estado vacío con mensaje y acción sugerida, no una pantalla en blanco ni un error.
- **Estado de carga**: durante una operación asíncrona (guardar, recalcular balances, cargar una lista) se muestra un indicador de carga distinguible de un error.
- **Fallo de envío de email**: si falla el envío del enlace de recuperación o de una invitación, el sistema informa el fallo sin exponer detalle técnico del proveedor ni bloquear el resto de la operación.
- **Listas largas**: las listas de movimientos y de gastos de grupo se paginan a un máximo de 50 ítems por página, ordenadas por fecha descendente.
- **Edición concurrente**: si dos miembros editan el mismo gasto de grupo, el segundo guardado sobre una versión desactualizada se rechaza con un mensaje de conflicto (control optimista por versión, NFR-009), sin corromper balances.
- **Egreso derivado de solo lectura**: el usuario no puede editar ni eliminar directamente el egreso personal generado por un gasto compartido; debe hacerlo desde el gasto de origen (FR-006, FR-024/025).
- **Acceso tras salir de un grupo**: un miembro que salió deja de acceder al grupo y a sus gastos hacia adelante, pero su rastro histórico permanece visible para los miembros restantes.
- **Unirse a un grupo de otra moneda**: si la moneda por defecto del usuario no coincide con la moneda del grupo, el sistema rechaza la incorporación e informa el motivo; nunca se crea un miembro ni un egreso personal en una moneda distinta a la del usuario.

## Requirements *(mandatory)*

> Alcance de este spec: **MVP núcleo** del PRD (RF-01..RF-15, RF-21..RF-25, RF-28..RF-29, RF-31..RF-38, RF-41..RF-51). Los requerimientos de **Fase 2** quedan fuera de alcance (ver Assumptions y §6 del PRD).

### Functional Requirements

**Cuenta y autenticación**

- **FR-001** (RF-01, RF-02, RF-03): El sistema DEBE permitir registrar una cuenta con email y contraseña, validando el formato del email e impidiendo el registro con un email ya existente.
- **FR-002** (RF-04, RF-05): El sistema DEBE permitir iniciar y cerrar sesión con email y contraseña.
- **FR-003** (RF-06): El sistema DEBE permitir recuperar la contraseña mediante un enlace enviado por email.
- **FR-004** (RF-07): El sistema DEBE permitir al usuario definir su moneda por defecto al crear la cuenta.
- **FR-004b**: El sistema DEBE permitir cambiar la moneda por defecto del usuario **únicamente cuando la cuenta no tenga movimientos ni membresías de grupo** (activas ni históricas). Si existe cualquier dato financiero que produciría monedas mezcladas, el cambio DEBE rechazarse informando el motivo. En ningún caso hay conversión de montos ya registrados.

**Finanzas personales**

- **FR-005** (RF-08, RF-09): El sistema DEBE permitir registrar movimientos de ingreso y de egreso con monto, fecha y categoría.
- **FR-006** (RF-10, RF-11): El sistema DEBE permitir editar y eliminar un movimiento personal **cargado manualmente**. Los movimientos derivados de un gasto compartido (ver FR-023) son de **solo lectura** desde las finanzas personales: no pueden editarse ni eliminarse directamente y solo cambian a través de su gasto de origen (FR-024/FR-025).
- **FR-007** (RF-12): El sistema DEBE permitir adjuntar una nota de texto opcional a cada movimiento.
- **FR-008** (RF-13): El sistema DEBE calcular y mostrar el saldo personal como la suma de ingresos menos la suma de egresos.
- **FR-009** (RF-14, RF-14b): El sistema DEBE permitir crear y editar categorías de movimientos.
- **FR-010** (RF-14c, RF-14d): El sistema DEBE permitir eliminar una categoría sin movimientos asociados e impedir la eliminación de una categoría en uso, informándolo.
- **FR-011** (RF-15): El sistema DEBE ofrecer un conjunto de categorías predefinidas al crear la cuenta.

**Grupos y gastos compartidos**

- **FR-012** (RF-21): El sistema DEBE permitir crear un grupo de gastos compartidos con un nombre, quedando el creador como miembro. La moneda del grupo se fija en su creación con la moneda por defecto del creador y no se modifica luego.
- **FR-013** (RF-22, RF-23): El sistema DEBE permitir invitar a otra persona mediante un enlace y permitir a un usuario unirse a un grupo con un enlace válido, **siempre que la moneda por defecto del usuario coincida con la moneda del grupo**. Si no coincide, el sistema DEBE rechazar la incorporación e informar el motivo (el grupo opera en otra moneda).
- **FR-014** (RF-49, RF-48): El sistema DEBE invalidar un enlace de invitación transcurridas 24 horas **contadas desde el momento de su generación**, y rechazar todo enlace inválido o expirado, informándolo.
- **FR-015** (RF-24): El sistema DEBE permitir registrar un gasto compartido indicando monto, pagador, fecha y categoría.
- **FR-016** (RF-25): El sistema DEBE permitir dividir un gasto compartido en partes iguales entre los miembros seleccionados, incluyendo siempre al pagador.
- **FR-017** (RF-28): El sistema DEBE validar que la suma de las partes de un gasto compartido sea igual al monto total.
- **FR-018** (RF-51): El sistema DEBE asignar de forma determinística el o los centavos residuales de una división en partes iguales al miembro que pagó. Esta asignación se aplica ANTES de la validación de FR-017, de modo que la suma de las partes (incluido el residuo del pagador) iguale exactamente el total.
- **FR-019** (RF-29): El sistema DEBE calcular el balance neto de cada miembro dentro del grupo con una **convención de signo explícita**: balance positivo = al miembro le deben (es acreedor); balance negativo = el miembro debe (es deudor). La suma de los balances de todos los miembros de un grupo DEBE ser cero.
- **FR-020** (RF-31): El sistema DEBE permitir registrar un pago de saldo (settlement) entre dos miembros del grupo por cualquier monto positivo (mayor a cero, con un máximo de dos decimales, en la moneda del grupo), sin exigir que coincida con la deuda vigente. El balance neto se recalcula en consecuencia y puede quedar parcial o invertido si el pago supera la deuda.
- **FR-021** (RF-32, RF-33): El sistema DEBE permitir editar y eliminar un gasto compartido existente **únicamente a quien lo registró** (su autor), recalculando los balances. El pagador, cuando es una persona distinta del autor, no queda habilitado a editarlo ni eliminarlo por ese solo hecho.
- **FR-022** (RF-34, RF-50): El sistema DEBE permitir salir de un grupo; si el balance del miembro es distinto de cero, DEBE mostrar una advertencia y requerir confirmación explícita antes de removerlo. Al salir, el sistema DEBE **preservar intactos** los gastos compartidos históricos en los que el miembro participó y los egresos personales asociados ya generados, para no alterar los balances del resto del grupo.
- **FR-022b**: El sistema DEBE permitir eliminar un grupo **únicamente al miembro que lo creó**. Al eliminarlo, DEBE borrar los gastos compartidos del grupo y los egresos personales asociados generados en cada miembro (recalculando sus saldos), previa confirmación explícita (ver FR-033).

**Integración personal ↔ compartido**

- **FR-023** (RF-35): El sistema DEBE generar automáticamente un movimiento personal de egreso por la parte que le corresponde al usuario en cada gasto compartido, registrando únicamente su parte incluso cuando el usuario es el pagador (nunca el total). El monto de este egreso DEBE ser exactamente la parte calculada para el usuario en el gasto (misma regla de redondeo y residuo de FR-018), y su `currency_code` DEBE ser el del gasto compartido de origen (moneda del grupo), sin conversión. Como la membresía exige moneda coincidente (FR-013), esta moneda siempre coincide con la del usuario.
- **FR-024** (RF-36): El sistema DEBE actualizar el movimiento personal asociado cuando se edita la parte del usuario en el gasto compartido.
- **FR-025** (RF-37): El sistema DEBE eliminar el movimiento personal asociado cuando se elimina el gasto compartido.

**Panel y control de acceso**

- **FR-026** (RF-38): El sistema DEBE mostrar un panel inicial con, al menos, dos indicadores: (a) el saldo personal (FR-008) y (b) el total neto adeudado y el total neto por cobrar del usuario agregando todos sus grupos (según la convención de signo de FR-019).
- **FR-027** (RNF-06): El sistema DEBE restringir el acceso de cada usuario a sus propios datos personales y a los datos de los grupos de los que es miembro, denegando el acceso en cualquier otro caso (por URL o API).

**Validaciones, errores y paginación (transversal)**

- **FR-028** (RF-41): El sistema DEBE rechazar el guardado de un movimiento o gasto cuyo monto sea menor o igual a cero.
- **FR-029** (RF-42): El sistema DEBE impedir el guardado si falta algún campo obligatorio (monto, fecha o categoría).
- **FR-030** (RF-43): El sistema DEBE rechazar montos con más de dos decimales en la entrada de datos.
- **FR-031** (RF-44): El sistema DEBE paginar las listas de movimientos personales y de gastos de grupo mostrando un máximo de 50 ítems por página, ordenados por fecha de forma descendente (más reciente primero) como orden por defecto.
- **FR-032** (RF-45): El sistema DEBE mostrar un mensaje de error legible cuando una operación es rechazada por validación. "Legible" significa: redactado en español para una persona no técnica, que indique qué salió mal y qué corregir, sin exponer códigos de error, stack traces ni identificadores internos.
- **FR-032b**: El sistema DEBE definir un estado vacío explícito (mensaje y acción sugerida) para las listas de movimientos personales, de grupos y de gastos de un grupo cuando no hay datos que mostrar.
- **FR-032c**: El sistema DEBE mostrar un estado de carga en las operaciones asíncronas (guardar un movimiento o gasto, recalcular balances, cargar listas) para que la espera sea perceptible y no confundible con un error.
- **FR-032d**: El sistema DEBE informar al usuario cuando falle el envío de un email (enlace de recuperación de contraseña o invitación a un grupo), sin bloquear el resto de la operación ni exponer detalles técnicos del proveedor.
- **FR-033** (RF-46): El sistema DEBE solicitar confirmación explícita antes de eliminar un movimiento, un gasto compartido o un grupo (este último solo por su creador, ver FR-022b).
- **FR-034** (RF-47): El sistema DEBE informar el fallo y conservar los datos ya ingresados cuando una operación no se completa por error de red o de servidor.

**Restricciones de dominio (no funcionales con impacto en comportamiento)**

- **FR-035** (RNF-11): Todos los montos DEBEN manejarse con aritmética decimal exacta, sin errores de redondeo por coma flotante.
- **FR-036** (RNF-17): Todo monto persistido DEBE almacenar un `currency_code` ISO 4217; cada grupo DEBE tener una moneda única definida en su creación y todos sus gastos DEBEN compartirla. No hay conversión ni multi-moneda en el MVP.

### Non-Functional Requirements

- **NFR-001** (RNF-04): Las contraseñas DEBEN almacenarse con un algoritmo de hashing fuerte y salado, resistente a fuerza bruta; NUNCA en texto plano ni con hashing reversible.
- **NFR-002** (RNF-05): Toda la comunicación entre cliente y servidor DEBE realizarse sobre un canal cifrado (HTTPS/TLS 1.2 o superior).
- **NFR-003** (RNF-06): El control de acceso Y el filtrado de datos de FR-027 DEBEN resolverse en el **backend** para toda vía de acceso (interfaz, URL directa y API). El servidor acota cada consulta y lista por usuario y por membresía antes de responder; el frontend NUNCA recibe datos fuera del alcance del usuario ni es responsable del filtrado. Ocultar controles en la interfaz no cuenta como control de acceso.
- **NFR-013** (RNF-04): El sistema DEBE registrar el instante del último cambio de contraseña (`passwordChangedAt`) e invalidar todo token de acceso y de refresh emitido con anterioridad a ese instante. Los tokens de recuperación de contraseña y de refresh de sesión DEBEN persistirse con expiración y estado, y poder revocarse (p. ej. al cerrar sesión o restablecer la contraseña); no DEBEN ser válidos indefinidamente ni depender solo del contenido del JWT.
- **NFR-014** (RNF-13): El dominio de dinero (`packages/shared/money`: reparto en partes iguales, residuo al pagador y cálculo de balances) DEBE tener una cobertura de tests ≥ 70%, por ser la pieza de mayor riesgo (R1/R4).
- **NFR-004** (RNF-01): Cada pantalla principal DEBE cargar su contenido en menos de 2 segundos con una conexión de 10 Mbps.
- **NFR-005** (RNF-02): El cálculo de balances de un grupo de hasta 20 miembros y 1.000 gastos DEBE completarse en menos de 1 segundo.
- **NFR-006** (RNF-08): La interfaz DEBE ser responsive y usable, sin scroll horizontal y con controles operables, desde 320 px de ancho (mobile-first).
- **NFR-007** (RNF-09): Las pantallas principales DEBEN cumplir WCAG 2.1 nivel AA (contraste, navegación por teclado y etiquetas accesibles).
- **NFR-008** (RNF-11, riesgo R4): La creación, edición y eliminación de un gasto compartido y de su egreso personal asociado DEBEN ser atómicas: o se aplican ambos cambios o ninguno, sin dejar el gasto y el egreso en estados inconsistentes.
- **NFR-009** (riesgo R6): La edición de un gasto compartido DEBE detectar la modificación concurrente por otro usuario mediante control optimista por versión; si se detecta conflicto, el sistema DEBE rechazar el guardado e informar al usuario, sin corromper los balances.
- **NFR-010** (RNF-16): El sistema DEBE registrar el 100% de las respuestas de error de servidor (5xx) con un identificador único de request y conservar esos registros al menos 30 días.
- **NFR-011** (RNF-14): Los datos DEBEN respaldarse automáticamente al menos una vez al día, con una retención mínima de 7 días.
- **NFR-012** (RNF-03): El servicio DEBE ofrecer una disponibilidad mensual ≥ 99,5%.

### Key Entities *(include if feature involves data)*

- **Usuario**: persona con cuenta. Atributos clave: email (único), credencial protegida (hash), moneda por defecto (cambiable solo sin datos financieros, FR-004b), y `passwordChangedAt` para invalidar tokens previos (NFR-013). Es dueño de sus movimientos y categorías; puede ser miembro de varios grupos.
- **Token de recuperación de contraseña**: registro asociado a un usuario para el flujo de restablecimiento (FR-003). Atributos: valor opaco, expiración y estado (pendiente/usado/expirado). De un solo uso.
- **Token de refresh / sesión**: registro que respalda la sesión del usuario y permite renovar el acceso (FR-002). Atributos: valor, expiración, estado (activo/revocado). Se revoca al cerrar sesión o al cambiar la contraseña (NFR-013).
- **Movimiento personal**: ingreso o egreso del usuario. Atributos: tipo (ingreso/egreso), monto (decimal exacto), `currency_code`, fecha, categoría, nota opcional, y origen (**manual** o **derivado** de un gasto compartido). Los movimientos manuales son editables/eliminables por el usuario; los derivados son de solo lectura y su ciclo de vida depende del gasto compartido de origen (FR-023/024/025).
- **Categoría**: etiqueta de clasificación de movimientos, propia del usuario. Puede ser predefinida o creada por el usuario. No puede eliminarse si tiene movimientos asociados.
- **Grupo**: espacio de gastos compartidos con un nombre y una moneda única (fijada en la creación con la moneda del creador). Todos sus miembros comparten esa moneda. Tiene miembros y gastos compartidos, y registra a su **creador** (único habilitado para eliminar el grupo).
- **Miembro de grupo**: relación entre un usuario y un grupo; tiene un balance neto (debe / le deben). Un miembro puede ser el creador del grupo.
- **Invitación**: enlace para unirse a un grupo, con vigencia de 24 horas desde su generación.
- **Gasto compartido**: gasto registrado en un grupo. Atributos: monto total (decimal exacto), `currency_code` del grupo, **autor** (miembro que lo registró, único habilitado para editarlo/eliminarlo), pagador, fecha, categoría, y la división en partes por miembro (partes iguales en el MVP). El autor y el pagador pueden ser miembros distintos.
- **Parte (split)**: monto que le corresponde a un miembro dentro de un gasto compartido. La suma de las partes iguala el total; el residuo se asigna al pagador.
- **Pago de saldo (settlement)**: transferencia registrada entre dos miembros que reduce la deuda entre ellos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario nuevo puede registrar su primer movimiento (personal o compartido) en menos de 2 minutos desde el alta.
- **SC-002**: Cada pantalla principal muestra su contenido en menos de 2 segundos con una conexión de 10 Mbps.
- **SC-003**: El cálculo de balances de un grupo de hasta 20 miembros y 1.000 gastos se completa en menos de 1 segundo.
- **SC-004**: En toda división de un gasto compartido, la suma de las partes asignadas es exactamente igual al monto total, sin diferencias por redondeo (verificable con montos no divisibles, ej. $10 entre 3).
- **SC-005**: Todo gasto compartido en el que participa un usuario produce exactamente un egreso personal por su parte; editar o eliminar el gasto mantiene el egreso personal sincronizado en el 100% de los casos.
- **SC-006**: Ningún usuario puede acceder a datos personales de otro usuario ni a grupos donde no es miembro (0 accesos indebidos en pruebas de control de acceso).
- **SC-007**: ≥ 60% de los usuarios activos registran al menos un movimiento por semana y ≥ 40% crean o se unen a al menos un grupo (métricas post-lanzamiento).

## Assumptions

- **Alcance MVP**: este spec cubre el MVP núcleo del PRD. Quedan fuera de esta entrega los requerimientos de Fase 2: filtros de movimientos (RF-16/17), presupuestos (RF-18/19/20), divisiones por monto exacto y por porcentaje (RF-26/27), liquidación optimizada de deudas (RF-30) y reportes/export CSV (RF-39/40).
- **Fuera de alcance del producto** (§6 del PRD): multi-moneda con conversión, integración bancaria/open banking, apps nativas, pasarelas de pago, gastos recurrentes automáticos, modo offline, adjuntar imágenes de comprobantes e internacionalización a otros idiomas.
- **Mono-moneda**: el MVP opera con una sola moneda por usuario y una moneda única por grupo. Un grupo solo admite miembros cuya moneda por defecto coincide con la del grupo (FR-013), por lo que nunca hay ledgers ni balances con monedas mezcladas. El modelo persiste `currency_code` por monto y por grupo para habilitar multi-moneda a futuro sin migración destructiva, pero no hay conversión ahora.
- **Cambio de moneda acotado**: la moneda por defecto del usuario puede cambiarse solo mientras la cuenta no tenga datos financieros (FR-004b); una vez que hay movimientos o membresías, queda fija (cambiarla exigiría conversión, fuera de alcance). La moneda de cada grupo es fija desde su creación.
- **Roles mínimos**: no hay roles granulares tipo admin. La única distinción es que el **creador** del grupo puede eliminarlo (FR-022b); en todo lo demás, todos los miembros tienen las mismas capacidades.
- **Idioma**: la interfaz del MVP está en español (es-AR).
- **Dependencias externas**: se asume disponible un servicio de email transaccional (recuperación de contraseña e invitaciones), hosting con HTTPS y respaldos automáticos, y un motor de datos con soporte de decimales exactos y transacciones.
- **Formato de montos**: se asume el formato regional es-AR para la presentación de montos; los ejemplos usan "$" de forma genérica sin implicar una moneda específica.
- **Trazabilidad de requisitos**: cada FR/NFR de este spec referencia entre paréntesis el RF/RNF de origen del PRD (o el riesgo R# cuando aplica), estableciendo el esquema de IDs que conecta spec ↔ PRD ↔ criterios de aceptación.
- **Egreso derivado inmutable desde lo personal**: los movimientos personales generados por un gasto compartido son de solo lectura; se decide así para preservar la Fidelidad a la Fuente de Verdad (el gasto compartido es la única fuente de ese egreso). Es una decisión de diseño ante la ausencia de un requisito explícito en el PRD.

<!--
Reporte de Impacto de Sincronización
====================================
Cambio de versión: PLANTILLA (sin ratificar) → 1.0.0
Motivo: Primera ratificación concreta de la constitución desde una plantilla sin
        completar (adopción inicial → línea base MAJOR 1.0.0).

Principios modificados:
  [PRINCIPLE_1_NAME] → I. Test-First (NO NEGOCIABLE)
  [PRINCIPLE_2_NAME] → II. Capa de IA Aislada
  [PRINCIPLE_3_NAME] → III. Fidelidad a la Fuente de Verdad
  [PRINCIPLE_4_NAME] → IV. Sin Secretos Hardcodeados
  [PRINCIPLE_5_NAME] → (eliminado; el proyecto definió 4 principios)

Secciones agregadas:
  - Restricciones Adicionales (no negociables del proyecto: dinero decimal exacto, alcance MVP)
  - Flujo de Desarrollo

Secciones eliminadas:
  - Quinto principio placeholder (el proyecto se acota a 4 principios)

Plantillas que requieren actualización:
  ✅ .specify/templates/plan-template.md    (el gate Constitution Check es genérico; sin cambios)
  ✅ .specify/templates/spec-template.md     (sin contenido acoplado a la constitución; sin cambios)
  ✅ .specify/templates/tasks-template.md    (sin contenido acoplado a la constitución; sin cambios)
  ✅ .specify/templates/checklist-template.md (sin contenido acoplado a la constitución; sin cambios)

TODOs pendientes: ninguno
-->

# Constitución de Finanzas Personales + Gastos Compartidos

## Principios Fundamentales

### I. Test-First (NO NEGOCIABLE)
Los tests DEBEN escribirse antes que la implementación que cubren. El ciclo es estrictamente
Rojo-Verde-Refactor: escribir un test que falla (Rojo), escribir el código mínimo para que
pase (Verde), y luego refactorizar manteniendo los tests en verde. No puede commitearse
lógica de producción sin un test previo que haya fallado primero por la razón correcta.

Fundamento: El enfoque test-first obliga a especificar el comportamiento antes de que el
código exista, evita diseños no testeables y garantiza que todo comportamiento tenga
cobertura de regresión. Escribir el test después solo confirma lo que el código ya hace, no
lo que debería hacer.

### II. Capa de IA Aislada
Toda la lógica que llama a modelos de IA DEBE vivir en un módulo dedicado y aislado. NUNCA
DEBE mezclarse con lógica de negocio, servicios de dominio, controladores ni código de
persistencia. El código de negocio depende de una abstracción (una interfaz/puerto) expuesta
por el módulo de IA, no de ningún SDK de modelo directamente.

Fundamento: Aislar las llamadas al modelo mantiene el dominio testeable sin modelos en vivo,
permite intercambiar proveedores o prompts sin tocar las reglas de negocio, y contiene el
no-determinismo en un único límite mockeable.

### III. Fidelidad a la Fuente de Verdad
El sistema NUNCA DEBE fabricar datos que no estén presentes en su fuente de verdad. Cuando
un valor falta, es ambiguo o no puede derivarse con confianza, el sistema DEBE derivar a
revisión humana en lugar de adivinar. La salida generada por IA que no pueda fundamentarse
en la fuente de verdad no es elegible para convertirse en dato autoritativo.

Fundamento: En una aplicación financiera, las cifras inventadas son peores que las ausentes.
Los montos incorrectos corrompen silenciosamente los saldos y los repartos de gastos
compartidos. Derivar la incertidumbre a una persona mantiene el libro contable confiable.

### IV. Sin Secretos Hardcodeados
Los secretos (API keys, credenciales de base de datos, tokens, claves de firma) NUNCA DEBEN
estar hardcodeados en el código fuente, tests, fixtures ni configuración commiteada. DEBEN
proveerse vía variables de entorno o un gestor de secretos dedicado, y cargarse en tiempo de
ejecución. Los archivos commiteados DEBEN referenciar los secretos solo por nombre, nunca por
valor.

Fundamento: Los secretos hardcodeados se filtran de forma permanente a través del historial
de versiones y no pueden rotarse sin un cambio de código. Externalizarlos habilita la
rotación, la configuración por entorno y la colaboración abierta segura.

## Restricciones Adicionales

Estas reglas a nivel de proyecto son vinculantes y complementan los Principios Fundamentales:

- **Aritmética decimal exacta para dinero (RNF-11).** Los montos monetarios DEBEN usar
  aritmética decimal exacta. Los tipos de punto flotante (`number`, `float`, `Double`) están
  prohibidos para montos.
- **MVP mono-moneda.** Sin conversión ni lógica multi-moneda en el MVP. El modelo de datos
  PUEDE reservar un campo `currency_code` para el futuro, pero no se implementa conversión ahora.
- **Disciplina de alcance del MVP.** Las features fuera de alcance NO DEBEN implementarse:
  integración bancaria/open-banking, apps nativas, pasarelas de pago, gastos recurrentes
  automáticos, modo offline, adjuntar imágenes e internacionalización.

## Flujo de Desarrollo

- Todo cambio sigue el ciclo Test-First definido en el Principio I.
- Las revisiones DEBEN verificar el cumplimiento de todos los Principios Fundamentales y
  Restricciones Adicionales antes del merge; una violación es un hallazgo bloqueante de revisión.
- Cualquier desviación de un principio DEBE justificarse explícitamente en el Complexity
  Tracking del cambio (ver plantilla de plan) documentando la alternativa más simple rechazada.
- El stack de referencia es: Next.js (frontend), NestJS (backend), PostgreSQL + Prisma,
  pnpm workspaces, Vitest para tests.

## Gobernanza

Esta constitución prevalece sobre cualquier otra práctica de desarrollo. Cuando una práctica
entre en conflicto con este documento, este documento gana.

Las enmiendas DEBEN proponerse como un cambio documentado, revisarse y aprobarse antes de
entrar en vigor. Cada enmienda actualiza la versión según versionado semántico:
- **MAJOR**: cambios de gobernanza incompatibles hacia atrás, o eliminación/redefinición de un
  principio.
- **MINOR**: un nuevo principio o sección, o guía materialmente expandida.
- **PATCH**: aclaraciones y correcciones de redacción sin cambio semántico.

El cumplimiento se revisa en cada pull request. Los revisores DEBEN confirmar que el cambio
honra cada principio o que existe una justificación aprobada y documentada.

**Versión**: 1.0.0 | **Ratificada**: 2026-07-10 | **Última Enmienda**: 2026-07-10

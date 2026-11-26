# Prompts para el flujo SDD de Paso a Paso

Prompts listos para copiar en cada etapa. Reemplaza lo que está entre `<...>`.
El flujo y sus reglas están en `AGENTS.md`; las plantillas, en `docs/`.

## 1. Especificación

```text
Quiero que me ayudes a escribir la especificación de una funcionalidad para Paso a Paso: <describe la funcionalidad en una o dos frases>.

Usa la carpeta docs/features/<nombre-en-kebab-case>/ y copia docs/SPEC_TEMPLATE.md como SPEC.md.

Primero, revisa el proyecto para entender cómo funciona hoy lo que vamos a tocar y qué convenciones sigue. Revisa también docs/MOBILE_GUIDELINES.md (incluida la sección de particularidades de Paso a Paso), docs/PLATAFORMA.md y docs/DECISIONES-PUBLICACION-ANDROID.md, e incorpora los puntos pertinentes.

Después, prepara un borrador con la información que podamos comprobar, para completarlo y corregirlo juntos. La especificación debe definir:

- Objetivo y comportamiento esperado.
- Qué está incluido y qué queda fuera del alcance.
- Flujos, reglas de negocio y casos de error.
- Criterios de aceptación concretos y cómo validar cada uno.
- Restricciones técnicas y decisiones pendientes.

No asumas decisiones que no estén definidas: pregúntame antes de incorporarlas. Puedes proponer opciones y recomendar una, pero espera mi confirmación antes de reflejarla como decisión tomada. Todo lo que no esté resuelto o no pueda deducirse con certeza debe quedar marcado como PENDIENTE.

Hazme pocas preguntas por vez y actualiza la especificación con mis respuestas. Presta especial atención a:

- <punto 1, por ejemplo: qué pasa si el usuario revoca el servicio de accesibilidad>
- <punto 2, por ejemplo: diferencias entre el plan gratis y Paso Plus>
- Si cambia algún permiso, disclosure o declaración de Google Play.
- Qué criterios necesitan un teléfono Android físico para comprobarse.

No implementes nada hasta que revisemos y aprobemos explícitamente la especificación.
```

## 2. Plan técnico

```text
La especificación de docs/features/<nombre>/SPEC.md está aprobada. Copia docs/PLAN_TEMPLATE.md como PLAN.md en la misma carpeta y complétalo.

Inspecciona el código que participa (dominio, application, stores, hooks, pantallas y, si aplica, los módulos nativos de android/app/src/main/java/com/saludapp). Respeta la arquitectura por capas de AGENTS.md, reutiliza lo existente y justifica cualquier dependencia o permiso nuevo.

Indica si hacen falta subagentes y para qué. Consulta conmigo las decisiones que no puedas resolver con el código, de a pocas preguntas. No implementes nada hasta que apruebe el plan.
```

## 3. Tareas

```text
El plan de docs/features/<nombre>/PLAN.md está aprobado. Deriva TASKS.md en la misma carpeta con el formato definido en AGENTS.md: tareas pequeñas y ordenadas, cada una con ID, objetivo, alcance, dependencias, los CA que resuelve y cómo se valida. Separa las comprobaciones automáticas de las que requieren un dispositivo físico. No implementes todavía.
```

## 4. Implementación

```text
Te autorizo a implementar las tareas de docs/features/<nombre>/TASKS.md <todas / de la T-01 a la T-0X>. Marca cada tarea a medida que avances y registra la evidencia. Antes de terminar, ejecuta npm test, npm run typecheck y npm run lint, y ./gradlew assembleDebug desde android/ si tocaste código nativo. Si aparece un hueco o una contradicción en la spec, detente y consúltame antes de seguir con esa parte.
```

## 5. Validación

```text
Revisa cada criterio de aceptación de docs/features/<nombre>/SPEC.md contra lo implementado y registra en TASKS.md el resultado y la evidencia de cada uno. Distingue lo que se comprobó, lo que falló y lo que queda pendiente de probar en un teléfono Android físico, con los pasos exactos para hacerlo.
```

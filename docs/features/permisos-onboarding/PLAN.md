# PLAN: Revisión de permisos de la configuración inicial

**SPEC de referencia:** [docs/features/permisos-onboarding/SPEC.md](SPEC.md)
**Versión de la spec revisada:** estado Aprobada, 2026-12-09 (sin commit todavía; base del repositorio `2fb58aa`)
**Estado:** Aprobado <!-- Borrador | En revisión | Aprobado -->

<!-- PARA LA PERSONA
Copia esta plantilla como PLAN.md junto a la SPEC.md aprobada.
Este documento define la solución técnica. Una vez revisado, el agente puede
derivar TASKS.md con tareas, dependencias y comprobaciones.
-->

<!-- PARA EL AGENTE
- Lee la SPEC.md aprobada, las instrucciones del proyecto y MOBILE_GUIDELINES.md.
  Si falta un documento necesario o la spec no está aprobada, indícalo antes de avanzar.
- Inspecciona el repositorio. Referencia rutas verificadas y distingue las nuevas propuestas.
- Propón una solución proporcional al alcance y coherente con el proyecto.
  Reutiliza lo existente y justifica nuevas dependencias o cambios de arquitectura.
- Distingue hechos, decisiones confirmadas y propuestas. Consulta las decisiones
  no resueltas; haz pocas preguntas por vez y actualiza el plan con las respuestas.
- Referencia los requisitos y criterios por su ID, sin copiar toda la spec.
- Si una decisión cambia el comportamiento o alcance, vuelve a la spec y solicita
  confirmación. No resuelvas una duda de producto mediante una suposición técnica.
- Conserva estos comentarios. No implementes durante la planificación.
- Solicita aprobación antes de marcar el plan como Aprobado. La autorización
  para implementar debe ser explícita; no se deduce del estado de los documentos.
-->

> Convención: **Hecho** = comprobado en el repositorio. **Propuesta** =
> decisión técnica del agente, sin confirmar. Las rutas marcadas *(nueva)* son
> propuestas.

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| Manifiesto | `android/app/src/main/AndroidManifest.xml` | Declara `PACKAGE_USAGE_STATS`. Se elimina (RF-01). |
| `ForegroundApp` | `android/.../blocking/ForegroundApp.kt` | Única lectura de Usage Stats (último `ACTIVITY_RESUMED`). Se elimina. |
| `AppBlocker.enforceForeground` | `android/.../blocking/AppBlocker.kt:75-78` | Usa `ForegroundWatch.lastUserPackage() ?: ForegroundApp.current()`. Queda solo con el último paquete visto por Accesibilidad. |
| `ForegroundWatch` | `android/.../blocking/ForegroundWatch.kt` | Guarda el último paquete visto por Accesibilidad. Solo cambia su comentario. |
| `AccessibilityHintOverlay` | `android/.../blocking/AccessibilityHintOverlay.kt` | Aviso de Samsung. Usa `ForegroundApp` en `watch` y en `onHostResumed`; tope `MAX_VISIBLE_MS` de 2 min. Pasa a 30 s sin Usage Stats (RF-09). |
| `PasoAppBlockModule` | `android/.../blocking/PasoAppBlockModule.kt` | `getPermissionStatus` devuelve `usageStats`; `openUsageAccessSettings` y `hasUsageAccess`. Se quitan. |
| `PasoActivityModule.requestPermissions` | `android/.../activity/PasoActivityModule.kt:66-119` | Pide `ACTIVITY_RECOGNITION` y, en Android 13+, `POST_NOTIFICATIONS`. Resuelve `true/false` según Actividad física. Se amplía para distinguir el rechazo definitivo (RF-05). |
| Contratos nativos | `src/infrastructure/native/modules.ts`, `src/infrastructure/activity/types.ts` | `PermissionStatus.usageStats`, `openUsageAccessSettings`, `requestPermissions(): Promise<boolean>`. Se actualizan. |
| Reglas de permisos | `src/domain/setupGate.ts` | `permissionChecklist`, `areRuntimePermissionsGranted` (overlay + uso + movimiento), `areBlockingPermissionsGranted` (accesibilidad + overlay + uso). Se quita uso y se añade la lista de lo que falta (RF-04). |
| `missingBlockingPermissions`, `enableSystem` | `src/application/runtime.ts:156-185` | Nombra los permisos que faltan y pide Actividad física al activar. Se quita uso. |
| `BlockingPermissionsModal` | `src/components/BlockingPermissionsModal.tsx` | Aviso «Faltan permisos». Se quita uso y el texto que lo nombra. |
| Paso 5 | `src/screens/setup/SetupPermissionsScreen.tsx` | Tres filas, explicación previa en `AppModal`, «Continuar» desactivado. Cambia a dos filas, introducción, lista de lo que falta y rechazo definitivo. |
| Ajustes → Permisos | `src/screens/PermissionsScreen.tsx` | Cinco filas (incluye uso y alarmas) y `missingPermissionCount`. Sin uso; mismo trato del rechazo (RF-07). |
| `PermissionRow`, `AppModal`, `Muted` | `src/components/PermissionRow.tsx`, `src/components/ui.tsx` | Se reutilizan sin cambios. |
| `SetupFrame` | `src/screens/setup/SetupFrame.tsx` | Solo admite título; la introducción va en el contenido. |
| `usePermissionStatus` | `src/hooks/usePermissionStatus.ts` | Ya refresca el estado al volver a primer plano (`AppState`). Cubre el regreso de Ajustes en Ajustes → Permisos. |
| `useSetupGate` | `src/hooks/useSetupGate.ts` | También refresca con `AppState` durante la configuración. |
| Textos | `src/i18n/locales/es.ts` | `setup.permsTitle`, `permissions.*Short`, `disclosure.*Body`, `runtime.perm*`, `privacy.usage*`, textos de privacidad y términos que nombran «acceso de uso». |
| Política pública | `web/privacidad.html` | Índice `#uso`, sección `#uso` y menciones en «Tu control» y términos. Se quitan (RF-08). |
| Documentación | `docs/DECISIONES-PUBLICACION-ANDROID.md`, `docs/PLATAFORMA.md` | §2.3, §4.3, §4.11, §4.12 y las listas de permisos; `PLATAFORMA.md:13-15`. **Hecho:** `DECISIONES-PUBLICACION-ANDROID.md` tiene cambios sin commit de la persona (§5.6); se editan otras secciones y se conservan. |
| Tests | `src/domain/__tests__/setupGate.test.ts`, `src/domain/__tests__/pauseFlow.test.ts`, `src/screens/__tests__/screens.test.tsx`, `src/screens/__tests__/statusCopy.test.ts` | Usan `usageStats` o «Acceso de uso». Se actualizan. |

**Convenciones y patrón de referencia:** capas de `AGENTS.md`: reglas de qué
falta en `domain`, textos con `t()`, lógica de presentación en un archivo
hermano testeable (como `*Copy.ts`), nativo solo vía `modules.ts`. El patrón de
explicación previa con `AppModal` del paso 5 se reutiliza para el aviso de
rechazo definitivo.

**Hecho:** el estado de permisos no se persiste (`onboardingStore` solo guarda
el progreso), así que quitar `usageStats` no requiere migración.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**1. Quitar Acceso de uso (RF-01, RF-08, RF-09).** Se borra el permiso del
manifiesto, `ForegroundApp.kt`, `hasUsageAccess`, `openUsageAccessSettings` y la
clave `usageStats` del estado. `enforceForeground` usa solo el último paquete de
Accesibilidad; si aún no hay ninguno, no hace nada hasta el próximo cambio de
app (comportamiento aceptado en la spec). En `AccessibilityHintOverlay`, `watch`
deja de consultar el primer plano y solo aplica el tope, que baja a 30 s;
`onHostResumed` cierra el aviso al volver a Paso a Paso. El aviso ya se cierra al
conectar el servicio (`AppMonitorService.onServiceConnected`). En JS, las reglas
pasan a: configuración = overlay + movimiento; bloqueo = accesibilidad + overlay.

**2. Rechazo definitivo de Actividad física (RF-05, RF-07).** Propuesta:
`requestPermissions` resuelve un estado en vez de un booleano:
`'granted' | 'denied' | 'blocked'`. Nativo devuelve `blocked` cuando Actividad
física queda denegada y `shouldShowRequestPermissionRationale` es falso, que es
lo que Android hace tras el segundo rechazo o si el diálogo ya no se muestra.
Un hook nuevo, `useMotionPermission` *(nueva, `src/hooks/`)*, encapsula el flujo
para los dos puntos de entrada: muestra la explicación previa, pide el permiso
y, si el resultado es `blocked`, muestra el aviso de rechazo definitivo con
«Abrir ajustes», que llama a `Linking.openSettings()` de React Native (abre la
ficha de la app; no hace falta código nativo). Al volver, el refresco por
`AppState` actualiza la fila.

**3. Textos y lo que falta (RF-02, RF-03, RF-04, RF-06).** El paso 5 muestra una
introducción bajo el título y, mientras «Continuar» esté desactivado, «Activa
los permisos para poder avanzar» (ajuste posterior: ya no se nombran los
permisos que faltan; ver `TASKS.md`). El añadido de notificaciones solo se
muestra en Android 13 o superior: una función de presentación recibe el nivel de
API y devuelve el texto de la explicación (testeable sin dispositivo).

```
Paso 5 / Ajustes → Permisos
  └─ useMotionPermission ── nativeActivity.requestPermissions() ──► 'granted' | 'denied' | 'blocked'
        │                                                              │
        └─ AppModal (explicación previa)              'blocked' ──► AppModal (rechazo) ─► Linking.openSettings()
  └─ areRuntimePermissionsGranted(status) = false ──► «Activa los permisos para poder avanzar»
```

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

| Módulo | Existe / nuevo | Responsabilidad y cambios | Dependencias afectadas |
| --- | --- | --- | --- |
| No aplica | — | El proyecto no está modularizado; se trabaja por capas (abajo). | — |

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `AndroidManifest.xml` | Modificar | Quitar `PACKAGE_USAGE_STATS`. | RF-01 |
| `blocking/ForegroundApp.kt` | Eliminar | Sin Usage Stats. | RF-01 |
| `blocking/AppBlocker.kt`, `ForegroundWatch.kt` | Modificar | `enforceForeground` sin respaldo; comentarios. | RF-01 |
| `blocking/AccessibilityHintOverlay.kt` | Modificar | Sin consulta de primer plano; tope 30 s. | RF-09 |
| `blocking/PasoAppBlockModule.kt` | Modificar | Quitar `usageStats`, `hasUsageAccess`, `openUsageAccessSettings`. | RF-01 |
| `activity/PasoActivityModule.kt` | Modificar | `requestPermissions` resuelve `granted/denied/blocked`. | RF-05 |
| `src/infrastructure/native/modules.ts`, `activity/types.ts` | Modificar | Tipos del contrato nativo. | RF-01, RF-05 |
| `src/domain/setupGate.ts` | Modificar | Reglas sin Acceso de uso. | RF-01 |
| `src/application/runtime.ts` | Modificar | `missingBlockingPermissions` sin uso; adaptar al nuevo resultado de `requestPermissions`. | RF-01 |
| `src/components/BlockingPermissionsModal.tsx` | Modificar | Sin uso; un solo texto para lo que falta. | RF-01 |
| `src/hooks/useMotionPermission.ts` *(nueva)* | Crear | Explicación previa, petición y rechazo definitivo. | RF-05, RF-06, RF-07 |
| `src/screens/setup/permissionsCopy.ts` *(nueva)* | Crear | Texto de la explicación de Actividad física según API y lista de lo que falta. | RF-04, RF-06 |
| `src/screens/setup/SetupPermissionsScreen.tsx` | Modificar | Dos filas, introducción, lo que falta, hook nuevo. | RF-02 a RF-06 |
| `src/screens/PermissionsScreen.tsx` | Modificar | Sin uso; hook nuevo; textos compartidos. | RF-01, RF-03, RF-07 |
| `src/i18n/locales/es.ts` | Modificar | Textos confirmados en la spec; quitar los de uso; privacidad y términos. | RF-01 a RF-08 |
| `web/privacidad.html` | Modificar | Quitar sección e índice `#uso` y menciones; fecha de actualización. | RF-08 |
| `docs/DECISIONES-PUBLICACION-ANDROID.md`, `docs/PLATAFORMA.md` | Modificar | Tabla de permisos, §2.3, §4.3, §4.12; Activity frente a overlay en `PLATAFORMA.md`. | RF-08 |
| Tests de dominio, pantallas y textos | Modificar / crear | Ver «Estrategia de validación». | Todos |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `PermissionStatus` y
  `SetupPermissionStatus` pierden `usageStats`. `requestPermissions` pasa de
  `Promise<boolean>` a `Promise<MotionPermissionResult>` con
  `'granted' | 'denied' | 'blocked'`.
- **Identificadores, relaciones y restricciones:** no aplica; no hay entidades.
- **Origen de los datos mostrados y transformaciones:** el estado de permisos
  sale de `getPermissionStatus`; `areRuntimePermissionsGranted` decide si se
  muestra el aviso de que faltan permisos.
- **Persistencia, consultas y actualizaciones:** no aplica; no se guarda nada
  nuevo. El resultado `blocked` vive solo en el estado del hook.
- **Convivencia entre datos locales y remotos:** no aplica; no hay red.
- **Compatibilidad y migraciones de datos existentes:** no hace falta. El estado
  de permisos no se persiste y el progreso de la configuración no cambia de forma.
- **Contratos con el código nativo:** se quitan `openUsageAccessSettings` y la
  clave `usageStats`; cambia el tipo de resultado de `requestPermissions`. La
  política sincronizada a nativo no cambia.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de MOBILE_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** el hook guarda qué aviso
  está abierto (explicación previa o rechazo). La navegación del paso 5 no
  cambia.
- **Conservación y restauración del estado:** el estado de permisos se relee
  al volver a primer plano, como hoy. Si el proceso muere, el paso se retoma con
  el estado real.
- **Ejecución, concurrencia y cancelación de operaciones:** una sola petición a
  la vez (nativo ya guarda una única promesa pendiente). «Más tarde» cierra el
  aviso sin pedir nada.
- **Errores, reintentos y prevención de duplicados:** si `getPermissionStatus`
  falla, se trata como no concedido (comportamiento actual). Si
  `Linking.openSettings()` falla, se cierra el aviso y la fila sigue con
  «Activar». Sin actividad disponible, nativo resuelve `denied` (hoy `false`).
- **Otras consideraciones mobile aplicables y su solución:** los textos nuevos
  usan `Muted` y el modal existente, que ya respetan el tamaño de texto
  dinámico; las filas conservan sus etiquetas accesibles.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin dependencias nuevas. `Linking.openSettings()` es parte de React Native.
- Se quita un permiso del manifiesto; no se añade ninguno.
- Sin cambio de versión de la app: el aumento de `versionCode` y `versionName`
  se hace al preparar la publicación, fuera de este plan.

**Impacto en Google Play (permisos del manifiesto, disclosures, política de privacidad, Data safety y declaraciones):**
se retira `PACKAGE_USAGE_STATS` del manifiesto y de la política de privacidad
(web y app). No hay declaración de Play Console específica de este permiso que
retirar. Data safety no cambia (el paquete en primer plano se sigue usando vía
Accesibilidad). La declaración de Accesibilidad no cambia. Pendiente para la
publicación, fuera del código: volver a grabar el vídeo de demostración si
muestra Acceso de uso, y publicar la web actualizada antes de subir la versión.

## Subagentes

<!-- Indica si hacen falta subagentes y, si es así, la responsabilidad acotada
de cada uno (por ejemplo, revisar código Kotlin o explorar el repositorio).
No supongas que la delegación es necesaria ni que está disponible. -->

No se necesitan. El cambio es acotado y secuencial.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Manual + revisión del manifiesto fusionado tras `assembleDebug` | Teléfono físico | Captura de Ajustes → Acceso de uso sin Paso a Paso; salida del manifiesto sin el permiso |
| CA-02 | Unitario: `setupGate.test.ts` (reglas sin uso). Manual: bloqueo real | Jest; Samsung y otro fabricante | Tests en verde; nota de la prueba con el candado visible |
| CA-03 | UI: `screens.test.tsx` (Ajustes → Permisos sin «Acceso de uso»); unitario de `missingBlockingPermissions` | Jest | Tests en verde |
| CA-04 | UI nuevo: paso 5 muestra «Activar permisos» y la introducción | Jest | Test en verde |
| CA-05 | UI nuevo: textos de las filas y de la explicación de la superposición | Jest | Test en verde |
| CA-06 | UI: el aviso aparece con permisos pendientes y desaparece con todos | Jest | Tests en verde |
| CA-07 | UI nuevo con `requestPermissions` simulado devolviendo `blocked`: aparece el aviso y «Abrir ajustes» llama a `Linking.openSettings`. Manual: rechazo real dos veces | Jest; teléfono físico | Tests en verde; nota de la prueba |
| CA-08 | Unitario de `permissionsCopy` con API 33 y 32. Manual: rechazar notificaciones y continuar | Jest; Android 13+ físico | Tests en verde; nota de la prueba |
| CA-09 | UI: mismo test de CA-05 y CA-07 sobre `PermissionsScreen` | Jest | Tests en verde |
| CA-10 | Búsqueda de «Acceso de uso», «usage» y `PACKAGE_USAGE_STATS` en `src/`, `web/`, `docs/` y `android/` | Repositorio | Salida de la búsqueda sin resultados relevantes |
| CA-11 | Manual con cronómetro | Samsung físico | Nota con el tiempo medido |

**Comprobaciones de regresión:** `pauseFlow.test.ts` (permisos de bloqueo sin
uso), `statusCopy.test.ts` (contador de permisos), el resto de
`screens.test.tsx`. En dispositivo: el bloqueo al abrir una app elegida, el
rebloqueo al expirar una sesión con la app en pantalla y el inicio del horario
con la app abierta.

**Comandos verificados para compilar y ejecutar tests:** `npm test`,
`npm run typecheck`, `npm run lint`; desde `android/`: `./gradlew assembleDebug`
y `./gradlew :app:lintDebug`.

**Pruebas en dispositivo, emulador o simulador:** CA-01, CA-02, CA-07, CA-08 y
CA-11, más las regresiones de bloqueo, necesitan un teléfono físico. El emulador
no sirve: casi nunca expone el sensor de pasos y el comportamiento de
Accesibilidad y la superposición cambia por fabricante.

**Limitaciones del entorno:** si no hay teléfono conectado durante la
implementación, esos criterios quedan como pendientes en `TASKS.md`, con los
pasos exactos para comprobarlos.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. **Rama nueva** desde `master`, sin mezclar los cambios sin commit de
   `perf/android-baseline`. Comprobación: árbol limpio.
2. **Quitar Acceso de uso en JS** (dominio, aplicación, componentes, pantallas,
   textos y tests). Comprobación: `npm test`, `typecheck`, `lint`.
3. **Quitar Acceso de uso en nativo** y acortar el aviso de Samsung.
   Comprobación: `assembleDebug` y `lintDebug`.
4. **Rechazo definitivo:** contrato nativo, hook y uso en los dos puntos de
   entrada. Comprobación: tests de CA-07 y CA-09, `assembleDebug`.
5. **Textos y lo que falta** en el paso 5 y Ajustes → Permisos. Comprobación:
   tests de CA-04 a CA-06 y CA-08.
6. **Privacidad y documentación** (web, app, `docs/`). Comprobación: búsqueda de
   CA-10.
7. **Pruebas en dispositivo** y registro de evidencias en `TASKS.md`.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:**
  - *El aviso de rechazo aparece justo después del segundo «No permitir».*
    Android no distingue entre «acabas de rechazarlo por segunda vez» y «ya no
    se muestra el diálogo». Se acepta: el aviso tiene «Más tarde» y explica qué
    hacer. Se revisa en la prueba de CA-07.
  - *`shouldShowRequestPermissionRationale` difiere por fabricante.* Se prueba
    en Samsung y en otro fabricante; si falla, el usuario sigue pudiendo usar
    «Abrir ajustes» la siguiente vez que toque «Activar».
  - *Rebloqueo tras reiniciarse el proceso.* Sin Usage Stats, una sesión que
    expira antes del primer evento de Accesibilidad no rebloquea al instante.
    Aceptado en la spec; se comprueba que el siguiente cambio de app sí bloquea.
  - *Cambios sin commit de la persona en `DECISIONES-PUBLICACION-ANDROID.md`.*
    Se trabaja en otra rama; antes de editar ese archivo se confirma que su
    cambio de §5.6 ya está en `master` o se conserva tal cual.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

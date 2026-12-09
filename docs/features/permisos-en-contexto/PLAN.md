# PLAN: Permisos en contexto y términos del agente fuera de la configuración

**SPEC de referencia:** [docs/features/permisos-en-contexto/SPEC.md](SPEC.md)
**Versión de la spec revisada:** estado Aprobada, 2026-12-09 (sin commit todavía; base `5fe0450` en `feat/permisos-onboarding`)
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
> decisión técnica del agente. Las rutas marcadas *(nueva)* son propuestas.

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| `nextSetupStep`, `hydrateOnboarding`, `SETUP_STEP_*` | `src/domain/setupGate.ts` | Decide el paso de configuración. Hoy, tras «pasos por minuto», devuelve `permissions`, `accessibility` o `loading` y vuelve a `permissions` si falta un permiso. Pasa a terminar tras el paso 4 (RF-01, RF-09, RF-10). |
| `useSetupGate`, `SetupFlow` | `src/hooks/useSetupGate.ts`, `src/navigation/RootNavigator.tsx` | Muestran el paso pendiente. Dejan de mostrar los pasos 5 y 6. |
| `SetupPermissionsScreen`, `SetupAccessibilityScreen` | `src/screens/setup/` | Pasos 5 y 6. Se eliminan. |
| `permissionsCopy.ts` | `src/screens/setup/permissionsCopy.ts` | `motionExplanation`, usado también por Permisos. Se mueve a `src/screens/`. |
| `enableSystem` | `src/application/runtime.ts:170` | Hoy comprueba Accesibilidad y superposición, abre «Faltan permisos» y pide Actividad física sin explicación previa. Pasa a devolver si faltan permisos (RF-05). |
| `bootstrap` | `src/application/runtime.ts:124` | **Hecho:** pide Actividad física al abrir «Hoy» (`nativeActivity.requestPermissions()`), sin explicación. Contradice RF-01; se quita. |
| `usePermissionPromptStore`, `BlockingPermissionsModal` | `src/stores/permissionPromptStore.ts`, `src/components/BlockingPermissionsModal.tsx` | Aviso «Faltan permisos». Queda sin uso: se eliminan. |
| `HomeScreen`, `useHome` | `src/screens/HomeScreen.tsx`, `src/hooks/useHome.ts` | «Activar» llama a `enableSystem(true)`. **Hecho:** con el bloqueo encendido y permisos de bloqueo pendientes ya muestra «Faltan…» y un «Activar» que abre Permisos (base de RF-09). Se añaden el aviso sin Actividad física (RF-08) y el modal de términos (RF-03). |
| `SettingsScreen` | `src/screens/SettingsScreen.tsx:54` | El interruptor llama a `enableSystem(true)`. Pasa a abrir Permisos si faltan (RF-05). |
| `PermissionsScreen`, `useMotionPermission`, `AccessibilityDisclosureModal` | `src/screens/PermissionsScreen.tsx`, `src/hooks/`, `src/components/AccessibilityDisclosure.tsx` | Ya cumplen RF-07. Permisos recibe la lógica del encendido automático (RF-06). |
| `decidePauseRoute`, `requestPause` | `src/domain/pauseFlow.ts`, `src/application/pauseFlow.ts` | Con consentimiento `declined` devuelve `confirm`. Pasa a `consent` siempre que no esté `accepted` (RF-04). |
| `PauseConsentScreen` | `src/screens/PauseConsentScreen.tsx` | Contenido de los términos (título, qué se envía, a quién, qué se guarda, casilla, aceptar y rechazar). Su contenido se reutiliza en el modal de «Hoy» (RF-03). |
| `useAgentConsentStore` | `src/stores/agentConsentStore.ts` | `unknown` / `accepted` / `declined`, persistido. Sin cambios de forma. |
| `useOnboardingStore`, `storageKeys` | `src/stores/onboardingStore.ts`, `src/infrastructure/persistence.ts` | Progreso de la configuración. Se añaden dos datos persistidos (ver «Datos y contratos»). |
| Textos | `src/i18n/locales/es.ts` | `disclosure.a11yCheck` (RF-12); textos del aviso sin pasos; `setup.*` de los pasos 5 y 6 sin uso. |
| Documentación | `docs/DECISIONES-PUBLICACION-ANDROID.md` | §4.12, §4.13 (orden de la configuración) y la lista del vídeo de Play (§5.x). |
| Tests | `src/domain/__tests__/setupGate.test.ts`, `src/domain/__tests__/pauseFlow.test.ts`, `src/application/__tests__/runtime.test.ts`, `src/screens/__tests__/screens.test.tsx` | Cubren los pasos, la ruta de pausa, `missingBlockingPermissions` y las pantallas. Se actualizan. |

**Convenciones y patrón de referencia:** capas de `AGENTS.md`; reglas en
`domain`, persistencia con `loadJson`/`persistJson` y claves en `storageKeys`,
pantallas sin acceso directo a nativo. Las pantallas de la configuración que se
quitan no tienen datos propios que migrar.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**1. Configuración de 4 pasos (RF-01, RF-02, RF-09, RF-10).** `nextSetupStep`
devuelve `null` tras «pasos por minuto»; desaparecen `permissions`,
`accessibility` y `loading`, y el estado de permisos deja de influir en la
configuración. Así, quien está a medio configurar en la versión anterior pasa a
«Hoy» (RF-10) y revocar un permiso ya no devuelve a la configuración (RF-09),
porque «Hoy» ya muestra lo que falta. `bootstrap` deja de pedir Actividad
física; solo intenta empezar el conteo, que ya tolera la falta de permiso. Sin
cambios en iOS, donde la configuración ya terminaba tras el paso 4.

**2. «Activar» y encendido automático (RF-05, RF-06).** Una regla nueva en
`setupGate.ts`, `areActivationPermissionsGranted` = Accesibilidad + superposición
+ Actividad física. `enableSystem(true)` comprueba esa regla: si falta algo,
guarda la **intención de activar** (persistida) y devuelve `needs_permissions`;
«Hoy» y Ajustes navegan entonces a Permisos. Una función nueva de aplicación,
`resumePendingActivation(status)`, enciende el bloqueo y borra la intención
cuando la hay y los tres permisos están concedidos. Se llama cada vez que se
relee el estado de permisos al volver a primer plano (el hook de la raíz ya lo
hace), así funciona aunque el proceso haya muerto en Ajustes. La intención se
borra también al salir de Permisos con «atrás» (la pantalla se desmonta), y no
al ir a Ajustes del sistema (la pantalla sigue montada). Por eso conceder
permisos desde Ajustes → Permisos sin haber tocado «Activar» no enciende nada
(CA-12).

**3. Términos del asistente (RF-03, RF-04).** El contenido de
`PauseConsentScreen` se extrae a un componente compartido; un modal nuevo en
«Hoy» lo usa con «Aceptar» (tras la casilla) y «Ahora no». Se muestra si un
dato persistido nuevo, «términos ofrecidos en Hoy», está pendiente; aceptar o
cerrar lo marca como hecho. Al cargar ese dato por primera vez tras actualizar,
se marca como hecho si la configuración anterior ya estaba terminada
(`permissionsConfirmed`) o si el consentimiento ya no es `unknown` (CA-11).
`decidePauseRoute` devuelve `consent` mientras el consentimiento no sea
`accepted`; el rechazo en `PauseConsentScreen` sigue guardando `declined` y
pausando tras confirmar.

**4. «Hoy» sin Actividad física (RF-08).** Con el estado de permisos que «Hoy»
ya lee, si falta Actividad física se muestra un aviso pulsable que abre
Permisos en lugar de la línea de pasos.

**5. Casilla de Accesibilidad (RF-12)** y **documentación (RF-11)**: cambio de
texto y actualización de `DECISIONES-PUBLICACION-ANDROID.md`.

```
Hoy / Ajustes ── «Activar» ──► enableSystem(true)
                                 ├─ tres permisos ─► bloqueo encendido
                                 └─ falta alguno ─► intención = sí ─► Permisos
Permisos (Ajustes del sistema) ── vuelve a primer plano ──► relee permisos
                                 └─ resumePendingActivation ─► tres permisos + intención ─► encender, intención = no
Permisos ── «atrás» ──► intención = no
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
| `src/domain/setupGate.ts` | Modificar | `nextSetupStep` termina tras el paso 4; `SETUP_STEP_TOTAL` = 4; `areActivationPermissionsGranted` nueva; tipos de pasos sin `permissions`, `accessibility`, `loading`. | RF-01, RF-05, RF-09, RF-10 |
| `src/domain/pauseFlow.ts` | Modificar | `consent` mientras no sea `accepted`. | RF-04 |
| `src/application/runtime.ts` | Modificar | `enableSystem` devuelve `needs_permissions` y guarda la intención; `resumePendingActivation` nueva; `bootstrap` sin pedir permisos. | RF-01, RF-05, RF-06 |
| `src/stores/onboardingStore.ts` (o un store propio) | Modificar | Intención de activar y «términos ofrecidos en Hoy», persistidos con claves nuevas en `storageKeys`. | RF-03, RF-06, RF-10 |
| `src/hooks/useSetupGate.ts`, `src/navigation/RootNavigator.tsx` | Modificar | Sin pasos 5 y 6 ni pantalla de carga; llamar a `resumePendingActivation` al releer permisos. | RF-01, RF-06 |
| `src/screens/setup/SetupPermissionsScreen.tsx`, `SetupAccessibilityScreen.tsx` | Eliminar | Pasos 5 y 6. | RF-01 |
| `src/screens/setup/permissionsCopy.ts` → `src/screens/permissionsCopy.ts` | Mover | Solo la usa Permisos. | RF-07 |
| `src/stores/permissionPromptStore.ts`, `src/components/BlockingPermissionsModal.tsx` | Eliminar | Sin uso. | RF-05 |
| `src/components/AgentConsentContent.tsx` *(nueva)* | Crear | Contenido de los términos, compartido por la pantalla de pausa y el modal. | RF-03 |
| `src/components/AgentTermsModal.tsx` *(nueva)* | Crear | Modal de «Hoy» con «Aceptar» y «Ahora no». | RF-03 |
| `src/screens/PauseConsentScreen.tsx` | Modificar | Usa el contenido compartido. | RF-03, RF-04 |
| `src/screens/HomeScreen.tsx` | Modificar | Modal de términos; navegar a Permisos tras `needs_permissions`; aviso sin Actividad física. | RF-03, RF-05, RF-08 |
| `src/screens/SettingsScreen.tsx` | Modificar | Navegar a Permisos tras `needs_permissions`. | RF-05 |
| `src/screens/PermissionsScreen.tsx` | Modificar | Borrar la intención al salir con «atrás». | RF-06 |
| `src/i18n/locales/es.ts` | Modificar | Casilla de Accesibilidad, aviso sin pasos, textos del modal; quitar los de los pasos 5 y 6. | RF-03, RF-08, RF-12 |
| `docs/DECISIONES-PUBLICACION-ANDROID.md` | Modificar | Flujo nuevo y dónde está la explicación de Accesibilidad. | RF-11 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `enableSystem(true)` devuelve
  `'enabled' | 'needs_permissions'` (hoy devuelve el estado de permisos o
  `null`). `SetupStep` pierde `permissions`, `accessibility` y `loading`.
- **Identificadores, relaciones y restricciones:** no aplica.
- **Origen de los datos mostrados y transformaciones:** el estado de permisos
  sale de `getPermissionStatus`, como hoy.
- **Persistencia, consultas y actualizaciones:** dos claves nuevas en
  `storageKeys`: intención de activar (booleano) y «términos ofrecidos en Hoy»
  (`pending` / `done`).
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** el progreso guardado no
  cambia de forma; `runtimePermissionsConfirmed` y `permissionsConfirmed` se
  siguen leyendo, solo para decidir si mostrar el modal a quien ya había
  terminado. Si la clave de los términos no existe, se calcula a partir del
  progreso y del consentimiento (CA-11). Un consentimiento `declined` guardado
  pasa a pedir los términos en cada pausa, como manda RF-04.
- **Contratos con el código nativo:** sin cambios. No se toca Kotlin.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de MOBILE_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** «Hoy» y Ajustes navegan a
  Permisos según el resultado de `enableSystem`. El modal de términos depende
  del dato persistido, no del estado de la pantalla.
- **Conservación y restauración del estado:** la intención de activar y los
  términos ofrecidos sobreviven a la muerte del proceso.
- **Ejecución, concurrencia y cancelación de operaciones:** `«Activar»` ignora
  toques mientras `enableSystem` está en curso. `resumePendingActivation` borra
  la intención antes de encender, para no encender dos veces si hay dos
  relecturas seguidas.
- **Errores, reintentos y prevención de duplicados:** si no se puede leer el
  estado de permisos, `enableSystem` devuelve `needs_permissions` y se abre
  Permisos. Si encender falla, la intención ya no está y el usuario puede
  volver a tocar «Activar».
- **Otras consideraciones mobile aplicables y su solución:** el modal de
  términos es desplazable y usa los componentes existentes, que respetan el
  tamaño de texto dinámico.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin dependencias nuevas ni cambios de permisos o de código nativo.

**Impacto en Google Play (permisos del manifiesto, disclosures, política de privacidad, Data safety y declaraciones):**
sin cambios de permisos, Data safety ni política de privacidad. La explicación
de Accesibilidad no cambia de contenido salvo la casilla (RF-12), pero ya no
está en la configuración sino en Permisos, tras «Activar». Hay que actualizar
el flujo en `DECISIONES-PUBLICACION-ANDROID.md` y, al publicar, volver a grabar
el vídeo de la declaración de Accesibilidad (acción de la persona).

## Subagentes

<!-- Indica si hacen falta subagentes y, si es así, la responsabilidad acotada
de cada uno (por ejemplo, revisar código Kotlin o explorar el repositorio).
No supongas que la delegación es necesaria ni que está disponible. -->

No se necesitan.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Unitario: `nextSetupStep` termina tras el paso 4. Manual: instalación limpia | Jest; teléfono | Tests; nota y captura |
| CA-02 | UI: modal visible con dato pendiente, oculto tras aceptar o cerrar | Jest | Tests |
| CA-03 | Unitario: `decidePauseRoute` con `declined` → `consent`. UI: rechazar y volver a pedir | Jest | Tests |
| CA-04 | Unitario: `enableSystem` con permisos pendientes → `needs_permissions` e intención guardada. UI: «Hoy» y Ajustes navegan a Permisos | Jest | Tests |
| CA-05 | Unitario: `resumePendingActivation` enciende y borra la intención. Manual: conceder y volver | Jest; teléfono | Tests; nota |
| CA-06 | Test existente de la explicación de Accesibilidad en Permisos; manual | Jest; teléfono | Tests; captura |
| CA-07 | UI: aviso con Actividad física pendiente y navegación | Jest | Tests |
| CA-08 | Unitario: `nextSetupStep` no depende de permisos. Manual: revocar la superposición | Jest; teléfono | Tests; nota |
| CA-09 | Unitario: progreso antiguo con `conversionConfirmed` → `null`. Manual opcional con la versión anterior | Jest | Tests |
| CA-10 | Revisión del documento | — | Diff |
| CA-11 | Unitario: cálculo inicial de «términos ofrecidos» con progreso antiguo terminado | Jest | Tests |
| CA-12 | Unitario: sin intención, `resumePendingActivation` no enciende | Jest | Tests |
| CA-13 | UI: texto de la casilla | Jest | Test |

**Comprobaciones de regresión:** pausa con términos aceptados (chat), pausa
con permisos de bloqueo pendientes (inmediata), rechazo definitivo de
Actividad física, bloqueo real en el teléfono tras encender desde «Activar».

**Comandos verificados para compilar y ejecutar tests:** `npm test`,
`npm run typecheck`, `npm run lint`. No se toca `android/`, así que no hace
falta `assembleDebug` salvo para la prueba en el teléfono.

**Pruebas en dispositivo, emulador o simulador:** CA-01, CA-05, CA-06 y CA-08,
y la regresión del bloqueo, en el moto g200 conectado (Android 12). El emulador
no sirve para Accesibilidad ni para el sensor de pasos.

**Limitaciones del entorno:** CA-09 en dispositivo necesita instalar la versión
anterior y quedarse en el paso 5; queda cubierto por tests si no se hace.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. **Dominio:** pasos de configuración, regla de activación y ruta de pausa,
   con sus tests. Comprobación: Jest de dominio.
2. **Activación:** `enableSystem`, intención persistida,
   `resumePendingActivation`, `bootstrap` sin permisos; «Hoy», Ajustes y
   Permisos. Quitar el aviso «Faltan permisos». Comprobación: tests de
   aplicación y pantallas.
3. **Configuración:** quitar los pasos 5 y 6 y la pantalla de carga; mover
   `permissionsCopy`. Comprobación: tests de pantallas.
4. **Términos del asistente:** componente compartido, modal en «Hoy» y dato
   persistido. Comprobación: tests de pantallas.
5. **Aviso sin Actividad física y casilla de Accesibilidad.** Comprobación:
   tests.
6. **Documentación** de publicación. Comprobación: revisión.
7. **Teléfono:** criterios manuales y regresiones; evidencias en `TASKS.md`.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:**
  - *Encender dos veces o en el momento equivocado.* La intención se borra
    antes de encender y al salir de Permisos; tests unitarios de los dos casos.
  - *Usuarios con `declined` guardado.* Pasarán a ver los términos en cada
    pausa; es lo que pide RF-04.
  - *Conteo de pasos sin permiso.* Los pasos dados antes de conceder Actividad
    física no se cuentan; el aviso de RF-08 lo hace visible.
  - *Revisión de Play.* El revisor tendrá que tocar «Activar» para llegar a la
    explicación de Accesibilidad; se describe en la documentación y en el vídeo.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

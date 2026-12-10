# PLAN: Analítica de uso

**SPEC de referencia:** `docs/features/analitica-uso/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-09, con los cambios de P-01 a P-03 (sin commit todavía)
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

> Convención: **Hecho** = comprobado en el repositorio o en la documentación
> oficial. **Propuesta** = decisión técnica del agente, sin confirmar.
> **PENDIENTE** = decisión abierta (ver "Riesgos y decisiones pendientes", `P-xx`).

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| Navegación | `src/navigation/RootNavigator.tsx` | `NavigationContainer` con pila y pestañas. La configuración (`SetupFlow`) está **fuera** del navegador: sus pasos no son rutas. Aquí se registran las vistas de pantalla (RF-01) y los pasos de la configuración (RF-02). |
| Pasos de la configuración | `src/domain/setupGate.ts`, `src/hooks/useSetupGate.ts` | `nextSetupStep()` devuelve `welcome → apps → schedule → conversion → null`. Los cambios de paso marcan los hitos de configuración. |
| Encender y apagar el bloqueo | `src/application/runtime.ts` (`enableSystem`, `resumePendingActivation`, `bootstrap`) | Hito «activó el bloqueo» cuando `enableSystem(true)` devuelve `applied` y antes estaba apagado. `bootstrap` sincroniza el interruptor de analítica. |
| Lectura de permisos | `src/hooks/usePermissionStatus.ts`, `nativeAppBlock.getPermissionStatus()` | `PermissionStatus` tiene `activityRecognition`, `overlay`, `accessibility`, `notifications`, `exactAlarms` (`src/infrastructure/activity/types.ts`). **No hay permiso de batería** (ver P-03). |
| Canje de minutos en la app | `src/application/spendMinutes.ts` (`spendMinutes`, `spendEmergency`), llamados desde `UseMinutesSheet` (Hoy) y `EmergencySheet` (Ajustes) | Hito «canjeó minutos». |
| Canje en la pantalla de bloqueo | `src/lock/LockOverlay.tsx` → `startUnlock` | Es el lugar donde más se canjea. Corre en `LockActivity` (`android/.../blocking/LockActivity.kt`), una `ReactActivity` del **mismo proceso** que la app (P-01). |
| Créditos por pasos | `src/application/runtime.ts` (`refreshActivity`) → `syncActivity` (`creditedMs`) | Hito «ganó sus primeros minutos» la primera vez que `creditedMs > 0`. |
| Pausa | `src/application/pauseFlow.ts` (`requestPause`, `applyPauseExit`, `startShortPause`), `src/application/pauseChat.ts` (`choosePauseChatAlternative`) | Hitos «tocó Pausar» y resultado. `PauseExit` = `urgent`, `pause_anyway`, `agent_unavailable`, `consent_declined`; más `short_pause_5/10` y `alternative_minutes/walk`. |
| Compras | `src/application/billing.ts` (`purchasePlan`), `src/domain/plans.ts` (`PLUS_PRODUCT_IDS`) | Hitos de compra: inicio, compra, cancelación o error. |
| Persistencia | `src/infrastructure/persistence.ts` (`storageKeys`, `loadJson`, `persistJson`) | Nueva clave para el estado de la analítica. |
| Id del asistente | `src/infrastructure/installationId.ts` | No se reutiliza para analítica (RF-05). |
| Ajustes y privacidad | `src/screens/SettingsScreen.tsx`, `src/screens/AgentPrivacyScreen.tsx` (patrón `SwitchRow`), `src/screens/PrivacyScreen.tsx` (`SECTIONS`) | No existe una pantalla «Ajustes → Privacidad»: hay «Privacidad del asistente» y «Legal». Ubicación del interruptor en P-02. |
| Textos | `src/i18n/locales/es.ts` | Claves nuevas para el interruptor y la sección de analítica de la política in-app. |
| Manifiesto y Gradle | `android/app/src/main/AndroidManifest.xml`, `android/app/build.gradle` (`versionCode 11`, `versionName "2.0"`), `android/build.gradle`, `android/gradle.properties` (`newArchEnabled=true`) | Metadatos de Firebase, quitar `AD_ID`, plugin de Google Services. |
| Mocks de tests | `jest.setup.js` | Mock de `@react-native-firebase/analytics`. |
| Política y decisiones | `web/privacidad.html`, `docs/DECISIONES-PUBLICACION-ANDROID.md` (§3.2, §5.4), `AGENTS.md` (línea 36) | Hoy dicen que no hay analítica de terceros (RF-08). |

**Convenciones y patrón de referencia:** las capas de `AGENTS.md`. Los wrappers
nativos tipados viven en `src/infrastructure/native/` y son el único lugar que
toca módulos nativos; la analítica sigue ese patrón en
`src/infrastructure/analytics/`. Los stores siguen el patrón de
`onboardingStore`/`settingsStore` (`loadJson` + `persistJson`). El interruptor
copia el patrón de `AgentPrivacyScreen` (`SwitchRow`).

**Hechos verificados en la documentación oficial:**

- React Native Firebase v26 o posterior exige la nueva arquitectura; el
  proyecto ya la tiene activa. La versión exacta se fija al instalar.
- El SDK agrega `com.google.android.gms.permission.AD_ID` por defecto, y la
  recogida del identificador de publicidad se apaga con
  `google_analytics_adid_collection_enabled=false`.
- Las vistas de pantalla automáticas se apagan con
  `google_analytics_automatic_screen_reporting_enabled=false`; `screen_view`
  manual sigue funcionando.
- El SDK incluye la Play Install Referrer API y atribuye `first_open` a los
  parámetros `utm_*` del enlace de Play sin código extra (RF-09).
- `setAnalyticsCollectionEnabled` se conserva entre arranques, y
  `resetAnalyticsData` borra los datos del dispositivo y genera un id de
  instancia nuevo (D-09).
- Google Analytics permite conservar los datos por usuario 2 o 14 meses; los
  informes agregados no se ven afectados (D-07).
- **No documentado:** si una `Activity` como `LockActivity` puede quedar fuera
  de `session_start` y `user_engagement`. Por eso la etapa 1 es una prueba
  (P-01).

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**Enfoque (Propuesta):** un catálogo cerrado de eventos en `domain`, una sola
función de aplicación `track()` que decide si se envía, se guarda para después
o se descarta, y un wrapper de Firebase en `infrastructure`. Las pantallas y
los casos de uso solo llaman a `track()` con un hito tipado; nunca pasan texto
libre a Firebase.

```
Pantallas / casos de uso ──track(hito)──▶ application/analytics.ts
                                            │ ¿Android? ¿interruptor encendido?
                                            │ ¿pantalla de bloqueo en primer plano?
                                            ├─ sí, app normal ─▶ infrastructure/analytics ─▶ Firebase (cola SQLite propia)
                                            ├─ en bloqueo ─▶ cola pendiente del store (P-01)
                                            └─ apagado / iOS ─▶ descartar
domain/analyticsEvents.ts: catálogo, parámetros enumerados, diferencia de permisos
stores/analyticsStore.ts: interruptor, primeros minutos, últimos permisos, cola pendiente
```

Por qué así:

- **RF-04 por diseño:** los parámetros solo admiten valores enumerados (paso,
  permiso, resultado, plan, origen). No hay ningún parámetro de texto libre,
  así que un nombre de paquete o un mensaje no pueden llegar a Firebase aunque
  alguien lo intente. Nunca se llama a `setUserId` ni a propiedades de usuario
  con identificadores.
- **RF-05:** Firebase usa su propio id de instancia; el id del asistente no se
  toca.
- **RF-07:** `track()` es síncrona y no lanza errores. Los fallos de Firebase
  se capturan en el wrapper; en desarrollo se escriben en la consola. La
  analítica no puede bloquear un caso de uso.
- **RF-10:** mientras `LockActivity` está en primer plano, la recogida de
  Firebase se apaga y los hitos de ese momento van a la cola pendiente. Al
  volver a la app normal, se reactiva según el interruptor y la cola se envía.
  Así los hitos se registran con la hora en que la persona vuelve a la app, no
  con la del bloqueo. La etapa 1 comprueba que esto evita sesiones y tiempo de
  uso (P-01).

**Recorrido por requisito:**

- **RF-01:** `onReady` y `onStateChange` del `NavigationContainer` registran
  `screen_view` con un nombre fijo por ruta (sin parámetros de ruta). Los pasos
  de la configuración, que no son rutas, se registran desde un efecto sobre
  `gate.step`. Las vistas automáticas quedan apagadas para no registrar
  `LockActivity`.
- **RF-02:** un efecto en `RootNavigator` compara el paso anterior con el
  nuevo: `setup_start` al salir de `welcome`, `setup_step_complete{step}` en
  cada avance y `setup_complete` al llegar a `null`. Al hidratar una
  instalación que ya había terminado no hay transición y no se envía nada. El
  resto de hitos se llama desde `enableSystem`, `spendMinutes`/`spendEmergency`,
  `refreshActivity`, `requestPause`, `applyPauseExit`/`startShortPause`/
  `choosePauseChatAlternative`, `PaywallScreen` y `purchasePlan`. Permisos:
  `permission_result{permission, result}` al volver de pedirlo en Permisos, y
  `permission_revoked{permission}` al comparar los permisos guardados con los
  actuales cuando la app vuelve al frente.
- **RF-03:** lo cubren los eventos automáticos de Firebase (`first_open`,
  `session_start`, `user_engagement`) y los informes de retención y cohortes.
- **RF-06 y D-09:** al apagar, `setAnalyticsCollectionEnabled(false)` y luego
  `resetAnalyticsData()`, que vacía la cola local y deja un id nuevo para
  cuando se vuelva a encender. Al encender, `setAnalyticsCollectionEnabled(true)`.
  El store es la fuente de verdad: `bootstrap` vuelve a aplicar su valor a
  Firebase en cada arranque.
- **RF-09:** lo resuelve el SDK. No se agrega ninguna librería.
- **D-05:** el wrapper es un no-op fuera de Android, y React Native Firebase se
  excluye del autolinking de iOS para no exigir `GoogleService-Info.plist`.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

| Módulo | Existe / nuevo | Responsabilidad y cambios | Dependencias afectadas |
| --- | --- | --- | --- |
| No aplica | — | El proyecto no está modularizado; se usan las capas de `AGENTS.md`. | — |

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `src/domain/analyticsEvents.ts` | Crear | Catálogo tipado de hitos y parámetros enumerados, nombre de pantalla por ruta, diferencia entre permisos guardados y actuales. Puro, sin I/O. | RF-01, RF-02, RF-04 |
| `src/infrastructure/analytics/firebaseAnalytics.ts` | Crear | Único lugar que importa `@react-native-firebase/analytics`: `logEvent`, `logScreenView`, `setCollectionEnabled`, `reset`. No-op fuera de Android. | RF-05, RF-07, D-05 |
| `src/stores/analyticsStore.ts` | Crear | Interruptor (`enabled`, por defecto `true`), primeros minutos registrados, últimos permisos vistos y cola pendiente con tope. | RF-06, RF-10 |
| `src/application/analytics.ts` | Crear | `track()`, `trackScreen()`, `setAnalyticsEnabled()`, `syncAnalyticsCollection()`, `suspendForLock()`/`resumeAfterLock()`. | RF-01–RF-07, RF-10 |
| `src/infrastructure/persistence.ts` | Modificar | Clave `analytics: 'paso.analytics'`. | RF-06 |
| `src/navigation/RootNavigator.tsx` | Modificar | Registro de pantallas y de pasos de la configuración. | RF-01, RF-02 |
| `src/application/runtime.ts` | Modificar | `bootstrap` aplica el interruptor; `enableSystem` registra «activó el bloqueo»; `refreshActivity` registra los primeros minutos; diferencia de permisos al volver al frente. | RF-02, RF-06 |
| `src/application/spendMinutes.ts`, `pauseFlow.ts`, `pauseChat.ts`, `billing.ts` | Modificar | Una llamada a `track()` por hito. | RF-02 |
| `src/screens/PermissionsScreen.tsx`, `src/hooks/useMotionPermission.ts` | Modificar | Resultado de cada pedido de permiso. | RF-02 |
| `src/screens/PaywallScreen.tsx` | Modificar | «Vio el paywall»; el origen sale de la pantalla anterior del `screen_view`. | RF-02 |
| `src/lock/LockOverlay.tsx` | Modificar | Avisa al montar y desmontar para suspender la analítica; el canje se encola como `minutes_redeemed{origin: lock}` (P-01). | RF-10 |
| `LockActivity.kt` | Modificar | Apaga la recogida de Firebase en `onCreate`, antes de `onResume` (P-01). | RF-10 |
| `src/screens/UsageDataScreen.tsx` (nueva ruta `UsageData` en `RootStackParamList`) y fila en `SettingsScreen.tsx` | Crear y modificar (P-02) | `SwitchRow` con explicación breve, mismo patrón que `AgentPrivacyScreen`. | RF-06 |
| `src/screens/PrivacyScreen.tsx`, `src/i18n/locales/es.ts` | Modificar | Sección `analytics` en la política in-app y textos del interruptor. | RF-06, RF-08 |
| `AndroidManifest.xml` | Modificar | Metadatos: pantallas automáticas apagadas, id de publicidad apagado, señales de anuncios apagadas; `AD_ID` con `tools:node="remove"`. | RF-04, RF-10, CA-09 |
| `android/build.gradle`, `android/app/build.gradle` | Modificar | Plugin `com.google.gms.google-services`; versión de la release. | — |
| `android/app/google-services.json` | Crear (lo descarga la persona) | Configuración del proyecto de Firebase. | — |
| `react-native.config.js` | Modificar | Excluir React Native Firebase de iOS. | D-05 |
| `jest.setup.js` | Modificar | Mock del módulo de analítica. | Tests |
| `web/privacidad.html`, `docs/DECISIONES-PUBLICACION-ANDROID.md`, `AGENTS.md` | Modificar | Analítica con Google Analytics para Firebase, tabla de Data safety, interruptor. | RF-08 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** catálogo cerrado (Propuesta de
  nombres, `snake_case` y ≤ 40 caracteres, como exige Firebase):
  `setup_start`, `setup_step_complete{step: apps|schedule|conversion}`,
  `setup_complete`, `permission_result{permission: activity|accessibility|overlay|notifications|exact_alarms, result: granted|denied}`,
  `permission_revoked{permission}`, `block_enabled`,
  `minutes_redeemed{origin: home|emergency|lock}`, `first_minutes_earned`,
  `pause_requested{origin: home|settings}`,
  `pause_outcome{outcome: urgent|pause_anyway|agent_unavailable|consent_declined|short_pause_5|short_pause_10|alternative_minutes|alternative_walk}`,
  `paywall_view`, `plus_purchase_start{plan: yearly|monthly|lifetime}` (los ids de `CATALOG_PLANS`),
  `plus_purchase_complete{plan}`, `plus_purchase_fail{reason: cancelled|error}`.
  Ningún parámetro lleva cantidades ni texto libre.
- **Identificadores, relaciones y restricciones:** solo el id de instancia de
  Firebase. Sin `setUserId`, sin propiedades de usuario con ids. El plan
  (gratis o Plus) va como propiedad de usuario `plan: free|plus`.
- **Origen de los datos mostrados y transformaciones:** no se muestra nada en
  la app. El nombre de pantalla se traduce de la ruta con una tabla fija.
- **Persistencia, consultas y actualizaciones:** `paso.analytics` guarda
  `{ enabled, firstMinutesLogged, lastPermissions, pending }`. `pending` es
  una lista de hitos sin hora, con tope de 50; si se llena, se descartan los
  más viejos.
- **Convivencia entre datos locales y remotos:** Firebase guarda su propia
  cola en SQLite y la sube cuando hay red (D-08). La cola del store solo
  existe para los hitos de la pantalla de bloqueo.
- **Compatibilidad y migraciones de datos existentes:** sin clave guardada,
  `loadJson` devuelve el valor por defecto (`enabled: true`, cola vacía). No
  cambia ninguna clave existente. Hay que cubrirlo con un test.
- **Contratos con el código nativo:** `AnalyticsGate` (Kotlin) usa la API de
  Firebase directamente: `LockActivity` apaga la recogida antes de
  `super.onCreate` y `MainActivity` la vuelve a encender en `onResume` si el
  interruptor lo permite. **Cambiado en la implementación (T-11,
  2026-12-10):** se agregan dos métodos a `PasoAppBlockModule`, tipados como
  opcionales en `modules.ts`. `setAnalyticsEnabled(enabled)` guarda el
  interruptor en SharedPreferences para `AnalyticsGate`, e
  `isMainActivityInFront()` le dice a JS si al frente está la app normal o la
  pantalla de bloqueo. El plan original no alcanzaba: `LockActivity` puede
  quedar viva en segundo plano y solo el lado nativo sabe qué Activity está al
  frente.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de MOBILE_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** el único estado visible es
  el interruptor, leído del store. El registro de pantallas usa una referencia
  a la ruta anterior y no registra la misma ruta dos veces seguidas (CA-01).
- **Conservación y restauración del estado:** el interruptor y la cola
  persisten en MMKV. Al recrear la pantalla, `onStateChange` no se dispara y no
  hay duplicados.
- **Ejecución, concurrencia y cancelación de operaciones:** `track()` no
  espera nada. Las llamadas a Firebase son asíncronas y no se esperan desde
  los casos de uso.
- **Errores, reintentos y prevención de duplicados:** Firebase reintenta solo.
  Los hitos de «una sola vez» (`first_minutes_earned`, `setup_complete`) se
  marcan en el store antes de enviarse. `block_enabled` solo si antes estaba
  apagado.
- **Otras consideraciones mobile aplicables y su solución:** cambio de hora:
  Firebase usa la hora del dispositivo, que puede correr la retención un día,
  como acepta la SPEC. Batería y datos: Firebase agrupa los envíos.
  Privacidad: ningún `console.log` con datos de eventos en release.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- `@react-native-firebase/app` y `@react-native-firebase/analytics`, misma
  versión mayor (v26 o posterior, por la nueva arquitectura). Se justifica por
  D-01. La versión exacta se confirma con `npm view` al instalar.
- Plugin de Gradle `com.google.gms.google-services`.
- `android/app/google-services.json`: lo genera la persona en la consola de
  Firebase con el paquete `com.saludapp`. Firebase indica que no es un secreto;
  Propuesta: versionarlo.
- Tareas de la persona en consolas (no las puede hacer el agente): crear el
  proyecto de Firebase y vincular Google Analytics; en la propiedad, poner la
  conservación en 14 meses (D-07), apagar el uso compartido de datos con Google
  y las señales de Google; completar Data safety en Play Console.

**Impacto en Google Play (permisos del manifiesto, disclosures, política de privacidad, Data safety y declaraciones):**
el único permiso nuevo es `BIND_GET_INSTALL_REFERRER_SERVICE` (normal, para RF-09, aceptado el 2026-12-09); se quitan `AD_ID` y `ACCESS_ADSERVICES_*`, que agrega el SDK (CA-09). Data safety:
agregar «Actividad en la app → Interacciones» e «IDs del dispositivo u otros»,
recogidos y no compartidos, para analítica, y revisar «Información y
rendimiento de la app» contra la guía de Google Analytics para Data safety.
Política web e in-app: nueva sección de analítica con Google Analytics para
Firebase, qué se mide, qué nunca se mide, conservación de 14 meses y cómo
apagarla. Accesibilidad y salud: sin cambios si se cumplen RF-04 y RF-10.

## Subagentes

<!-- Indica si hacen falta subagentes y, si es así, la responsabilidad acotada
de cada uno (por ejemplo, revisar código Kotlin o explorar el repositorio).
No supongas que la delegación es necesaria ni que está disponible. -->

No se necesitan. El cambio es acotado y las piezas dependen unas de otras.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Test nuevo de `trackScreen` sin duplicados + DebugView | Jest; teléfono con `adb shell setprop debug.firebase.analytics.app com.saludapp` | Test en verde; captura de DebugView con Inicio → Ajustes |
| CA-02 | Test nuevo de transiciones de `gate.step` + DebugView | Jest; instalación limpia | Test en verde; lista de eventos en DebugView |
| CA-03 | Manual en la consola de Firebase | Instalación de prueba usada el día 0 y el día 3 | Captura del informe de retención o cohortes |
| CA-04 | Test nuevo que recorre el catálogo y rechaza parámetros no enumerados + revisión de DebugView con recorrido completo | Jest; teléfono real | Test en verde; parámetros vistos en DebugView |
| CA-05 | Test nuevo: el wrapper nunca recibe `installationId` ni llama a `setUserId` | Jest | Test en verde |
| CA-06 | Test nuevo del store (persistencia y valor por defecto) + manual | Jest; teléfono: apagar, reiniciar, actualizar encima | Test en verde; DebugView sin eventos |
| CA-07 | Tests existentes de casos de uso con el wrapper fallando + manual en modo avión | Jest; teléfono | Tests en verde; eventos en DebugView al reconectar |
| CA-08 | Revisión manual de documentos contra lo visto en CA-04 | Documentos y DebugView | Lista de comprobación en `TASKS.md` |
| CA-09 | Revisar el manifiesto combinado de release | `./gradlew :app:processReleaseMainManifest` y el manifiesto en `build/intermediates` | Fragmento sin `AD_ID` |
| CA-10 | Manual: instalar desde un enlace de Play de prueba con `utm_*` y desde la ficha sin `utm` | Pista de prueba interna de Play | Captura de «origen del primer usuario» en Firebase |
| CA-11 | Test nuevo: apagar llama a `reset`; encender no envía lo de antes + manual | Jest; teléfono | Test en verde; id de instancia distinto en DebugView |
| CA-12 | Manual (etapa 1 y validación final) | Teléfono real con una app limitada y la app cerrada | DebugView sin `session_start`, `user_engagement` ni `screen_view` por los bloqueos |
| CA-13 | Test nuevo: en modo suspendido `track()` encola y `resumeAfterLock()` envía sin duplicar + manual | Jest; teléfono real | Test en verde; DebugView con `minutes_redeemed{origin: lock}` solo tras abrir la app |

**Comprobaciones de regresión:** toda la suite de Jest (casos de uso de
bloqueo, canje, pausa y compras siguen iguales con el mock de analítica);
bloqueo y canje desde la pantalla de bloqueo en un teléfono real, con la
analítica encendida y apagada.

**Comandos verificados para compilar y ejecutar tests:** los de `AGENTS.md`:
`npm test`, `npm run typecheck`, `npm run lint` y, desde `android/`,
`./gradlew assembleDebug`. Todavía no se corrieron con estos cambios.

**Pruebas en dispositivo, emulador o simulador:** CA-01, CA-02, CA-06, CA-07,
CA-10, CA-11 y CA-12 necesitan un Android real con Google Play. El bloqueo no
se reproduce bien en el emulador, y CA-10 requiere instalar desde Play.

**Limitaciones del entorno:** el agente no puede crear el proyecto de
Firebase, cambiar la configuración de la propiedad, completar Data safety ni
ver la consola de Firebase. Esas comprobaciones quedan para la persona y se
registran como pendientes en `TASKS.md`.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. **Prueba de la pantalla de bloqueo (P-01).** Requiere `google-services.json`.
   Instalar React Native Firebase, configurar el manifiesto y apagar la
   recogida en `LockActivity`. En un teléfono real con DebugView, comprobar que
   los bloqueos no generan sesiones ni tiempo de uso. Si no se logra, se vuelve
   a la SPEC antes de seguir.
2. **Núcleo:** catálogo en `domain`, store, wrapper y `track()`, con tests.
   Comprobación: `npm test`, `typecheck`, `lint`.
3. **Pantallas y hitos:** `RootNavigator` y los casos de uso de RF-02.
   Comprobación: tests y DebugView.
4. **Interruptor y textos:** pantalla o fila (P-02), política in-app.
   Comprobación: tests y prueba manual de CA-06 y CA-11.
5. **Documentos y Play:** `privacidad.html`, `DECISIONES`, `AGENTS.md`, subida
   de versión y lista de tareas de consola para la persona. Comprobación:
   CA-08 y CA-09, `./gradlew assembleDebug`.
6. **Validación en el teléfono** de todos los criterios manuales.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:**
  - Que Firebase cuente sesiones de `LockActivity` aunque se apague la
    recogida. Medida: la etapa 1 lo prueba antes de escribir el resto.
  - Que apagar y encender la recogida muy seguido descarte eventos de la app
    normal. Medida: se prueba en la etapa 1 y los hitos del bloqueo van a la
    cola propia.
  - Que la persona olvide quitar el uso compartido de datos o poner los 14
    meses en la consola. Medida: lista de comprobación en `TASKS.md`, bloqueante
    para publicar.
- **Decisiones resueltas (2026-12-09), reflejadas en la SPEC:**
  - ~~**P-01 · Hitos en la pantalla de bloqueo:**~~ se guardan en la cola del
    store y se registran al volver a abrir la app, sin hora real ni app
    (RF-10, CA-13). Que la recogida se pueda apagar en `LockActivity` sin
    perder eventos de la app sigue siendo lo que prueba la etapa 1.
  - ~~**P-02 · Interruptor:**~~ fila nueva «Datos de uso» en Ajustes, junto a
    «Privacidad del asistente», que abre `UsageDataScreen` con el interruptor.
  - ~~**P-03 · Batería:**~~ se quitó de RF-02; los permisos medidos son los de
    `PermissionStatus` salvo `healthConnect` y `motion` (iOS).
- **Decisiones pendientes:** ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

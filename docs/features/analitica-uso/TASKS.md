# TASKS: Analítica de uso

**SPEC:** [SPEC.md](SPEC.md) (Aprobada) · **PLAN:** [PLAN.md](PLAN.md) (Aprobado)

Derivadas del plan aprobado el 2026-12-09. Implementación autorizada el
2026-12-09 («Sí, empieza»), en la rama `feat/analitica-uso`, empezando por
T-03 y T-04 mientras se prepara T-00. Marca `[x]` solo con la validación hecha y su evidencia en
**Result**. Las tareas marcadas **(acción tuya)** las hace la persona en una
consola, o necesitan su confirmación explícita, porque crean recursos o
publican algo.

Comprobaciones de cierre de cada tarea de código: `npm test`,
`npm run typecheck` y `npm run lint`. Si toca `android/`, también
`./gradlew assembleDebug` desde `android/`.

## Etapa 0 · Preparación

- [x] **T-00 · (acción tuya):** crear el proyecto de Firebase y descargar `google-services.json`.
  - Scope: consola de Firebase. App Android con paquete `com.saludapp`, Google Analytics vinculado. Guardar el archivo en `android/app/google-services.json`.
  - Depends on: —.
  - Validation: el archivo existe y su `package_name` es `com.saludapp`.
  - Result: 2026-12-09. El archivo está en `android/app/` y su único cliente tiene `package_name` `com.saludapp` (leído con `node`, sin mostrar claves). Que Google Analytics esté vinculado no se ve en el archivo: se confirmará en T-02 cuando lleguen eventos a DebugView.

## Etapa 1 · Prueba de la pantalla de bloqueo

- [x] **T-01 · CA-09:** instalar React Native Firebase y configurar Android.
  - Scope: `package.json` (`@react-native-firebase/app` y `/analytics`, misma versión ≥ 26, confirmada con `npm view`), `android/build.gradle` y `android/app/build.gradle` (plugin `com.google.gms.google-services`), `AndroidManifest.xml` (pantallas automáticas apagadas, id de publicidad apagado, señales de anuncios apagadas, `AD_ID` con `tools:node="remove"`), `react-native.config.js` (sin iOS), mock en `jest.setup.js`.
  - Depends on: T-00.
  - Validation: `./gradlew assembleDebug`; el manifiesto combinado no tiene `AD_ID`; `npm test` sigue en verde.
  - Result: 2026-12-09. `@react-native-firebase/app` y `/analytics` 27.2.0 (última en npm). El lockfile solo **agrega** 117 paquetes; ninguna versión existente cambió (comparado contra `HEAD`). Plugin `com.google.gms:google-services:4.5.0` (el que pide React Native Firebase 27). **Ajuste respecto del plan:** las banderas de analítica van en `firebase.json` (raíz), porque React Native Firebase ya declara esos metadatos en su manifiesto y repetirlos en el de la app rompe la combinación. Manifiesto: `AD_ID`, `ACCESS_ADSERVICES_AD_ID` y `ACCESS_ADSERVICES_ATTRIBUTION` (Privacy Sandbox, de `play-services-measurement-api`) con `tools:node="remove"`. `react-native.config.js` excluye Firebase de iOS. Mock en `jest.setup.js`, con `/* eslint-env jest */`, que también resuelve los 6 errores de lint que ya tenía el archivo.
    - `./gradlew assembleDebug`: BUILD SUCCESSFUL (10 min 22 s, primera descarga del SDK). Después de quitar los permisos de anuncios, `./gradlew :app:processDebugMainManifest` vuelve a combinar sin errores.
    - Manifiesto combinado de debug: 0 apariciones de `AD_ID` y `ADSERVICES`; `google_analytics_adid_collection_enabled`, `_ssaid_`, `_automatic_screen_reporting_` y `default_allow_ad_storage`, `_ad_user_data` y `_ad_personalization_signals` en `false`.
    - Permiso nuevo que queda: `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE` (de `play-services-measurement`), necesario para RF-09. **Decidido (2026-12-09):** se acepta como única excepción y la SPEC (restricciones y CA-09) se ajustó. `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE` y `ACCESS_LOCAL_NETWORK` ya venían de notifee y React Native, según el informe del combinador de manifiestos.
    - `npm test`: 39 suites, 287 tests en verde. `npm run typecheck`: sin errores. `npm run lint`: 0 errores, 3 avisos previos en `App.tsx`, `ui.tsx` y `RootNavigator.tsx`.
- [x] **T-02 · CA-12:** apagar la recogida mientras se muestra `LockActivity` y probarlo.
  - Scope: `LockActivity.kt` (apagar la recogida en `onCreate`) y una reactivación provisional al volver a la app normal.
  - Depends on: T-01.
  - Validation: teléfono real con DebugView (`adb shell setprop debug.firebase.analytics.app com.saludapp`). Abrir varias veces una app limitada con Paso a Paso cerrada: no aparecen `session_start`, `user_engagement` ni `screen_view` por los bloqueos. Abrir la app normal: los eventos siguen llegando. **Si falla, se detiene el trabajo y se vuelve a la SPEC.**
  - Result: 2026-12-09, **superada**. moto g200 5G, Android 12, build de debug instalada encima de la que había (sin perder datos). En lugar de DebugView se leyó el registro de Firebase con `adb logcat FA:V FA-SVC:V` (`setprop log.tag.FA VERBOSE`).
    - Código: `android/.../analytics/AnalyticsGate.kt` (`suspend`/`resume` con `setAnalyticsCollectionEnabled`). `LockActivity.onCreate` llama a `suspend` **antes** de `super.onCreate`, y `MainActivity.onResume` llama a `resume` antes de `super.onResume`. La reactivación es provisional (no respeta el interruptor todavía; lo resuelve T-11).
    - **Ajuste de build:** para usar `FirebaseAnalytics` desde el módulo `app` se agregó `firebase-analytics` (BoM 35.2.0). Google Play Services 24 trae metadatos de Kotlin 2.4 y el proyecto usa Kotlin 2.2, así que `android/app/build.gradle` agrega `-Xskip-metadata-version-check` al compilador de Kotlin del módulo `app`. Sin ese ajuste, `installDebug` fallaba con «Module was compiled with an incompatible version of Kotlin».
    - App normal: `session_start` y `user_engagement` se registran y se suben (respuesta 204). Google Analytics está vinculado.
    - Recorrido de la persona (2 o 3 bloqueos y un canje): los bloqueos con el **candado superpuesto** (`LockOverlayWindow`, una ventana y no una Activity) no generan ninguna línea de Firebase. `LockActivity` apareció una vez, al canjear: `Setting app measurement enabled (FE): false` quedó **antes** de `onActivityCreated` y no hubo eventos, pero estuvo visible solo 387 ms, menos que el umbral de 1 s de Firebase, así que eso solo no alcanzaba.
    - Experimento para cerrarlo (build temporal con `suspend` en `MainActivity`, ya revertida): 7,9 s de pantalla con la recogida apagada dan «Recording user engagement, ms: 7924» y «**Event not sent since app measurement is disabled**». Con la recogida apagada no sale ningún evento, cualquiera sea el tiempo de pantalla.
    - Build final reinstalada: al volver a la app, «Setting app measurement enabled (FE): true» y `user_engagement` de 4,9 s registrado.
    - `npm test` 287 en verde, `typecheck` sin errores, `lint` 0 errores (3 avisos previos).
    - Queda en el teléfono `debug.firebase.analytics.app=com.saludapp` (modo debug de Firebase) hasta reiniciarlo o hasta `adb shell setprop debug.firebase.analytics.app .none.`; sirve para las próximas pruebas.

## Etapa 2 · Núcleo

- [x] **T-03 · RF-01, RF-02, RF-04:** catálogo de eventos en `domain`.
  - Scope: `src/domain/analyticsEvents.ts` (hitos tipados con parámetros enumerados, nombre de pantalla por ruta, diferencia de permisos) y su test en `src/domain/__tests__/`.
  - Depends on: —.
  - Validation: test nuevo que recorre el catálogo y rechaza parámetros que no estén enumerados; test de la diferencia de permisos.
  - Result: 2026-12-09. `src/domain/analyticsEvents.ts`: catálogo `ANALYTICS_EVENTS` con tipos derivados, `toAnalyticsPayload` (quita campos ajenos y descarta valores no enumerados), `screenNameForRoute`, `setupScreenName`, `setupTransitionMilestones`, `toPermissionSnapshot`, `revokedPermissionMilestones` y `enqueueMilestone`. Los planes usan los ids de `CATALOG_PLANS` (`yearly`, no `annual`); el PLAN se alineó. `npx jest src/domain/__tests__/analyticsEvents.test.ts`: 22 tests en verde, incluido que un `packageName` agregado al hito no sale en el payload.
- [x] **T-04 · RF-06, RF-10, CA-06:** store de analítica.
  - Scope: `storageKeys.analytics` en `persistence.ts`; `src/stores/analyticsStore.ts` (interruptor por defecto encendido, primeros minutos, últimos permisos, cola pendiente con tope de 50).
  - Depends on: T-03.
  - Validation: tests del valor por defecto sin clave guardada (instalaciones existentes), de la persistencia y del tope de la cola.
  - Result: 2026-12-09. Clave `storageKeys.analytics` (`paso.analytics`) y `src/stores/analyticsStore.ts` con `loadPersistedAnalytics` tolerante a datos ausentes, corruptos o inválidos. `npx jest src/stores/__tests__/analyticsStore.test.ts`: 9 tests en verde. Cierre: `npm test` 39 suites y 287 tests en verde; `npm run typecheck` sin errores; `npx eslint` de los archivos nuevos y modificados sin problemas. `npm run lint` completo da 6 errores y 3 avisos **previos** en `jest.setup.js`, `App.tsx`, `src/components/ui.tsx` y `RootNavigator.tsx`, archivos que esta tarea no tocó.
- [x] **T-05 · RF-05, RF-07, D-05:** wrapper de Firebase.
  - Scope: `src/infrastructure/analytics/firebaseAnalytics.ts`, el único que importa el SDK. No-op fuera de Android; captura todos los errores.
  - Depends on: T-01.
  - Validation: tests de no-op en iOS y de que un error del SDK no se propaga; no expone `setUserId`.
  - Result: 2026-12-09. `src/infrastructure/analytics/firebaseAnalytics.ts`: `createFirebaseSink(os)` devuelve un `AnalyticsSink` (`logEvent`, `logScreenView`, `setCollectionEnabled`, `reset`, `setPlan`). Fuera de Android, o si el módulo no carga, es un no-op. Cada llamada pasa por `safely()`, que captura errores síncronos y promesas rechazadas (en desarrollo, `console.warn`). Usa la API modular de React Native Firebase 27 (`getAnalytics`, `logEvent`, etc.). `npx jest src/infrastructure/__tests__/firebaseAnalytics.test.ts`: 4 tests en verde (envío en Android, no-op en iOS, errores síncronos y asíncronos que no se propagan, sin forma de enviar `setUserId`).
- [x] **T-06 · RF-06, RF-07, RF-10, CA-11, CA-13:** casos de uso de analítica.
  - Scope: `src/application/analytics.ts` (`track`, `trackScreen`, `setAnalyticsEnabled`, `syncAnalyticsCollection`, `suspendForLock`, `resumeAfterLock`); `bootstrap` en `runtime.ts` llama a `syncAnalyticsCollection`.
  - Depends on: T-04, T-05.
  - Validation: tests: apagada no envía nada; apagar llama a `reset`; en modo suspendido encola y al reanudar envía sin duplicar; un error del wrapper no corta el caso de uso.
  - Result: 2026-12-09. `src/application/analytics.ts`: `track`, `trackScreen`, `trackPlan`, `setAnalyticsEnabled` (apagar vacía la cola, apaga la recogida y llama a `reset`, que deja un id nuevo), `syncAnalyticsCollection`, `suspendForLock` y `resumeAfterLock` (envía la cola una sola vez; si se apagó mientras tanto, la descarta). `bootstrap` llama a `syncAnalyticsCollection()` antes del corte por `started`, así se aplica cada vez que Inicio arranca. Eso también corrige, hasta T-11, que `AnalyticsGate.resume` ignore el interruptor. `npx jest src/application/__tests__/analytics.test.ts`: 11 tests en verde. Que un error del servicio no corte el caso de uso lo cubre el test del wrapper (T-05), porque `track` no hace nada que pueda fallar antes de llegar al wrapper. Cierre: `npm test` 41 suites y 302 tests en verde; `typecheck` sin errores; `lint` 0 errores (3 avisos previos).

## Etapa 3 · Pantallas e hitos

- [x] **T-07 · RF-01, RF-02, CA-01, CA-02:** pantallas y pasos de la configuración.
  - Scope: `RootNavigator.tsx` (`onReady`/`onStateChange`, efecto sobre `gate.step`).
  - Depends on: T-06.
  - Validation: tests de sin duplicados y de transiciones (instalación nueva y ya configurada); DebugView con Inicio → Ajustes y con una configuración completa.
  - Result: 2026-12-10. `createScreenTracker()` y `trackSetupStep()` en `src/application/analytics.ts`. `RootNavigator` usa `useNavigationContainerRef` con `onReady`/`onStateChange`, más un efecto sobre el paso de la configuración (los pasos no son rutas). Tests nuevos en `analytics.test.ts`: rutas sin duplicados y desconocidas omitidas; configuración nueva con 4 pantallas y 5 hitos en orden; instalación ya configurada sin nada. **Teléfono (logcat):** Ajustes → Hoy → Ajustes desde Hoy registra exactamente `screen_view` `home`, `settings`, `home`, `settings`, uno por cambio, con `ga_previous_screen` (CA-01). La configuración completa en el teléfono (CA-02) **pasa a T-17**, porque necesita una instalación limpia y borraría los datos del teléfono de prueba.
- [x] **T-08 · RF-02:** hitos de uso y pausa.
  - Scope: `enableSystem` (`block_enabled`), `spendMinutes`/`spendEmergency` (`minutes_redeemed`), `refreshActivity` (`first_minutes_earned`), `requestPause`, `applyPauseExit`, `startShortPause`, `choosePauseChatAlternative`.
  - Depends on: T-06.
  - Validation: tests de cada caso de uso con el mock (un evento, sin duplicados; `block_enabled` solo si estaba apagado).
  - Result: 2026-12-10. `enableSystem` registra `block_enabled` solo al pasar de apagado a encendido. `spendMinutes` y `spendEmergency` registran `minutes_redeemed` (`home`/`emergency`) solo si se concedió tiempo. `refreshActivity` llama a `trackFirstMinutes`, que registra una vez por instalación. `applyPauseExit`, `startShortPause` y `choosePauseChatAlternative` registran `pause_outcome`. `pause_requested{origin}` se registra en el hook `usePauseRequest`, que es el que conoce el origen (así `requestPause` no cambia de firma). Tests nuevos: `analyticsMilestones.test.ts` (6, con los casos de uso reales y la app de ejemplo `com.instagram.android`, que no aparece en lo enviado) y `trackFirstMinutes` en `analytics.test.ts`. `pause_requested` no tiene test unitario porque es una línea en un hook con navegación; queda para el recorrido de T-17, igual que los demás hitos en el teléfono, porque pausar o canjear cambia el estado real del bloqueo de la persona. Cierre: `npm test` 42 suites y 312 tests en verde; `typecheck` sin errores; `lint` 0 errores (3 avisos previos).
- [x] **T-09 · RF-02:** hitos de permisos.
  - Scope: `PermissionsScreen.tsx`, `useMotionPermission.ts` (`permission_result`) y la diferencia de permisos al volver al frente (`permission_revoked`).
  - Depends on: T-06.
  - Validation: tests de la diferencia y del resultado de cada pedido.
  - Result: 2026-12-10. **Cambio de diseño:** `revokedPermissionMilestones` pasó a ser `permissionMilestones(previous, next, requested)`, que da concedido, rechazado y revocado. Sin lectura anterior solo cuentan los permisos recién pedidos, así una actualización no registra como nuevos los que ya había. `observePermissions` se llama en cada lectura (`useSetupGate` al volver a la app y `usePermissionStatus`), y es idempotente. `markPermissionsRequested` se llama antes de abrir accesibilidad, superposición y alarmas en `PermissionsScreen`, y en `useMotionPermission` (actividad y notificaciones, que pide el mismo diálogo en Android 13+). Tests: 6 de `permissionMilestones` en `domain` y 3 de `observePermissions` en `analyticsForeground.test.ts`. **Teléfono (logcat):** la reinstalación de la build apagó el servicio de accesibilidad (`enabled_accessibility_services` = `null`) y al abrir la app se registró `permission_revoked{accessibility}`. La persona lo volvió a activar desde Permisos y al volver se registró `permission_result{accessibility, granted}`.
- [x] **T-10 · RF-02:** hitos de Paso Plus.
  - Scope: `PaywallScreen.tsx` (`paywall_view`), `billing.ts` (`plus_purchase_start`, `_complete`, `_fail` con `cancelled` o `error`), propiedad de usuario `plan`.
  - Depends on: T-06.
  - Validation: tests de compra completada, cancelada y fallida.
  - Result: 2026-12-10. `PaywallScreen` registra `paywall_view` al montarse; el origen sale de `ga_previous_screen` del `screen_view`. `purchasePlan` registra `plus_purchase_start{plan}`, después `plus_purchase_complete{plan}` solo si `refreshBilling` ya da Plus (una compra pendiente no cuenta), o `plus_purchase_fail{reason: cancelled|error}`. `refreshBilling` marca la propiedad de usuario `plan` (`free`/`plus`). Tests: `billingAnalytics.test.ts` (4: hecha, cancelada, error y pendiente). En el teléfono no se hizo una compra real; queda para T-17 con una cuenta de prueba de Play.
- [x] **T-11 · RF-10, CA-12, CA-13:** pantalla de bloqueo definitiva.
  - Scope: `LockOverlay.tsx` (`suspendForLock`/`resumeAfterLock`, canje encolado con `origin: lock`) y reemplazo de la reactivación provisional de T-02.
  - Depends on: T-02, T-06.
  - Validation: test de encolado; teléfono real: canje en el bloqueo, que aparece en DebugView solo al abrir la app.
  - Result: 2026-12-10. **Cambio respecto del PLAN:** dos `@ReactMethod` nuevos en `PasoAppBlockModule`, tipados como opcionales en `modules.ts`: `setAnalyticsEnabled(enabled)` guarda el interruptor en SharedPreferences (`paso_analytics`) y lo aplica si la app normal está al frente; `isMainActivityInFront()` responde si al frente está `MainActivity`. Hacían falta porque `LockActivity` puede quedar viva en segundo plano y solo el lado nativo sabe qué Activity está al frente. `AnalyticsGate.resume` ahora respeta el interruptor (se va la reactivación provisional de T-02). En JS: `LockOverlay` llama a `suspendForLock()` al montarse y encola `minutes_redeemed{origin: lock}` tras un canje con tiempo; `RootNavigator` llama a `onAppForeground()` al montar y en cada `AppState` `active`; `syncAnalyticsCollection` y `setAnalyticsEnabled` también avisan al lado nativo. Tests: 5 en `analyticsForeground.test.ts` (bloqueo al frente encola, app normal envía, fallo nativo asume la app, interruptor que llega al nativo al cambiar y al arrancar). `./gradlew installDebug`: BUILD SUCCESSFUL. **Teléfono (logcat, CA-12 y CA-13):** la persona canjeó desde la pantalla de bloqueo: a las 11:25:15 `Setting app measurement enabled (FE): false` antes de `onActivityCreated`, sin ningún evento; a las 11:25:24, al abrir Paso a Paso, `Setting app measurement enabled (FE): true` y `minutes_redeemed{origin: lock}`, sin app ni cantidad. Que con el interruptor apagado la app normal no reactive la recogida se prueba en el teléfono en T-12, cuando exista el interruptor.
  - Cierre de T-09 a T-11: `npm test` 44 suites y 327 tests en verde; `typecheck` sin errores; `lint` 0 errores (3 avisos previos).

## Etapa 4 · Interruptor y textos

- [x] **T-12 · RF-06, CA-06, CA-11:** pantalla «Datos de uso».
  - Scope: `src/screens/UsageDataScreen.tsx`, ruta `UsageData`, fila en `SettingsScreen.tsx`, textos en `es.ts`.
  - Depends on: T-06.
  - Validation: test de la pantalla (el interruptor cambia el store); teléfono real: apagar, cerrar, reabrir y actualizar encima sin que vuelvan eventos; al encender, id nuevo en DebugView.
  - Result: 2026-12-10. `src/screens/UsageDataScreen.tsx` (ruta `UsageData`, título «Datos de uso») con un `SwitchRow` que llama a `setAnalyticsEnabled`, más «Qué se mide», «Qué nunca se mide» y el enlace a la política. Fila «Datos de uso» en Ajustes, después de «Privacidad del asistente». Textos en `es.ts` (`settings.usageData`, `usageData.*`), ajustados a las reglas de `i18n.test.ts`: ≤ 140 caracteres y sin «canje». Tests en `screens.test.tsx`: la lista de Ajustes incluye la fila, la pantalla muestra sus secciones y apagar el interruptor cambia el store y el texto. **Teléfono (logcat, CA-06 y CA-11):** al apagar, `Setting app measurement enabled (FE): false` y `Resetting analytics data (FE)`; el `user_engagement` siguiente quedó en «Event not sent since app measurement is disabled». Al salir y reabrir la app, `MainActivity` aplicó el interruptor guardado: «enabled (FE): false», y cambiar de pestaña no registró ninguna vista. Esto cierra la prueba de `AnalyticsGate` que había quedado pendiente en T-11. Al volver a encender: «enabled (FE): true» y `screen_view` `usage_data` → `settings` → `home`. El interruptor quedó encendido. Captura de la pantalla revisada (`usage-data.png`, en el scratchpad de la sesión). La actualización encima de una versión con el interruptor apagado (parte de CA-06) queda para T-17.
- [x] **T-13 · RF-08:** política in-app.
  - Scope: sección `analytics` en `PrivacyScreen.tsx` y `es.ts`: Google Analytics para Firebase, qué se mide, qué nunca, 14 meses, cómo apagarla.
  - Depends on: T-12.
  - Validation: test de que la sección existe; lectura en el teléfono.
  - Result: 2026-12-10. `PrivacyScreen` agrega la sección `analytics` («Datos de uso») después de la del asistente. Nombra a Google Analytics para Firebase como encargado, dice qué se envía, qué nunca se envía, que la pantalla de bloqueo no genera datos (los canjes de ahí se registran al volver a la app, sin la hora real), que no se guarda la IP, la conservación de 14 meses y cómo apagarla. Se corrigieron `privacy.data`, `privacy.share` (antes decía «analítica de terceros»), `privacy.retention` y la fecha (10 de diciembre de 2026). Test: la política muestra «Datos de uso», «Google Analytics para Firebase» y «14 meses». Cierre de T-12 y T-13: `npm test` 44 suites y 330 tests en verde; `typecheck` sin errores; `lint` 0 errores (3 avisos previos). La revisión cruzada con `web/privacidad.html` es T-14.

## Etapa 5 · Documentos y Play

- [x] **T-14 · RF-08, CA-08:** documentos del proyecto.
  - Scope: `web/privacidad.html` (sección de analítica y tabla de Data safety), `docs/DECISIONES-PUBLICACION-ANDROID.md` (§3.2 y §5.4), `AGENTS.md` (línea 36).
  - Depends on: T-13.
  - Validation: revisión contra los eventos vistos en DebugView en T-07 a T-11.
  - Result: 2026-12-10. **`web/privacidad.html`:** fecha de la política al 10 de diciembre de 2026 (los términos no cambian); «Datos de uso» en el índice y sección nueva `#analitica` con qué se envía, qué agrega Firebase, qué nunca se envía (sin `AD_ID`), la pantalla de bloqueo, 14 meses y cómo apagarla; «Datos que trata la app», «Compartir y vender datos» (ya no dice «analítica de terceros»; el permiso de Internet también cubre los datos de uso) y «Conservación» corregidos; dos filas nuevas en la tabla de Data safety (actividad en la app e identificadores de Firebase, recogidos y no compartidos, para analítica). Revisada en el navegador con el servidor `web` de `.claude/launch.json`: la sección y la tabla se ven bien. **`DECISIONES-PUBLICACION-ANDROID.md`:** §3.2 describe la analítica y los ajustes de la propiedad; la tabla de §5.4 se alineó con la web, y de paso se corrigieron las filas de pasos y apps, que estaban desactualizadas desde el asistente (decían que los pasos no salen del teléfono). **`AGENTS.md`:** la línea de red ya no dice «no backend, no third-party analytics»; nombra Billing, el asistente y la analítica con sus límites. Fila nueva en la tabla de arquitectura para la analítica. **Revisión contra lo visto en el teléfono (T-07 a T-13):** `screen_view`, `permission_result`, `permission_revoked`, `first_minutes_earned`, `minutes_redeemed`, la propiedad `plan` y los eventos automáticos (`session_start`, `user_engagement`) están todos declarados, y nada de lo que la política dice que no se envía apareció en los registros. No cambian, porque siguen siendo ciertas, las frases sobre el **sitio web** sin cookies ni analítica (`README.md:87`, `DECISIONES` §5.5).
- [x] **T-15 · CA-09:** subir la versión.
  - Scope: `versionCode` y `versionName` en `android/app/build.gradle` y `version` en `package.json`.
  - Depends on: T-14.
  - Validation: `./gradlew :app:processReleaseMainManifest`; el manifiesto combinado de release no tiene `AD_ID` ni `ACCESS_ADSERVICES_*`, y el único permiso nuevo es `BIND_GET_INSTALL_REFERRER_SERVICE`.
  - Result: 2026-12-10. `versionCode` 11 → 12 y `versionName` "2.0" → "2.1" en `android/app/build.gradle`; `version` 2.1.0 en `package.json` y `package-lock.json` (`npm version 2.1.0 --no-git-tag-version`). `./gradlew :app:processReleaseMainManifest`: sin errores. Manifiesto combinado de release: `versionCode="12"`, `versionName="2.1"`, 0 apariciones de `AD_ID` y `ACCESS_ADSERVICES_*`. El informe del combinador confirma que el único permiso nuevo es `BIND_GET_INSTALL_REFERRER_SERVICE` (de `play-services-measurement`); `ACCESS_NETWORK_STATE`, `WAKE_LOCK` y `FOREGROUND_SERVICE` también los trae `androidx.work:work-runtime:2.8.0`, que ya era dependencia de notifee (CA-09). El archivo de mapeo de R8 (`store/mapping-2.1.txt`) se guarda cuando se haga `bundleRelease` para publicar, que necesita `keystore.properties`. `npm test` 44 suites y 330 tests en verde; `typecheck` sin errores; `lint` 0 errores (3 avisos previos).
- [x] **T-16 · (acción tuya) · RF-08, D-07:** configuración de consolas. **Bloquea la publicación.**
  - Scope: propiedad de Google Analytics: conservación en 14 meses, uso compartido de datos apagado, señales de Google apagadas. Play Console: Data safety actualizado con lo que define T-14.
  - Depends on: T-14.
  - Validation: capturas de cada ajuste.
  - Result: 2026-12-10 (hecho por el agente en el Chrome de la persona, a pedido suyo).
    - Google Analytics, propiedad `568853830` (cuenta «Default Account for Firebase» `191439499`): conservación de **eventos 2 → 14 meses** y de usuario en 14 meses, guardado («Los valores de conservación de datos se han actualizado correctamente»); «Borrar cuando haya actividad nueva del usuario» quedó activado, como estaba. **Señales de Google: ya estaban apagadas** (la sección ofrece «Activar»). Personalización de anuncios de la propiedad: **307 → 0 de 307 regiones**. Recogida de User-ID y de datos proporcionados por usuarios: sin usar.
    - **Decidido y aplicado (2026-12-10):** en la cuenta «Default Account for Firebase» (afecta a sus seis propiedades) se apagaron «Productos y servicios de Google», «Contribuciones al modelo y estadísticas empresariales» y «Recomendaciones para tu empresa»; «Asistencia técnica» quedó activada («Configuración de la cuenta guardada»). «Recogida de datos granulares de ubicación y dispositivo» **queda activada** para conservar marca y modelo, útiles por las diferencias entre fabricantes; la política dentro de la app, `privacidad.html` y la SPEC ahora dicen «marca, modelo, versión de Android e idioma» y «ciudad y región aproximadas». `npx jest src/i18n src/screens/__tests__/screens.test.tsx`: 55 tests en verde.
    - Play Console, Seguridad de los datos: estaba en «la app no recopila ni comparte datos» (correcto para la 2.0, porque la build de release no tiene servidor del asistente). Se cargó: recopila, cifrado en tránsito, sin cuentas, sin método de borrado; ubicación aproximada, historial de compras, interacciones en la app y dispositivo u otros IDs, todos recopilados, no compartidos, no efímeros, opcionales y para Estadísticas. La guía oficial de Google Analytics para Firebase llevó a sumar ubicación aproximada (de la IP enmascarada) e historial de compras (evento automático de compras in-app); la tabla de `privacidad.html` y la de `DECISIONES` §5.4 se corrigieron. **Guardado como «1 cambio que aún no se envió a revisión»; se envía junto con la versión 2.1.**
    - Web: está en Cloudflare Workers (`snowy-heart-e624.lucas-e-93.workers.dev`), publicada a mano desde el panel. La versión en vivo es la de `b48423c` (1 de diciembre). El resto de archivos coincide con el repositorio. La persona la subió desde «New deployment» (la herramienta del agente perdía la subcarpeta `fonts/` y `wrangler` no tiene sesión). Comprobado con `curl` el 2026-12-10: `/privacidad` muestra «Última actualización: 10 de diciembre de 2026», la sección `#analitica`, «ciudad y región» (2 veces) y ninguna mención de «país aproximado»; `/`, `landing.css` y `fonts/Archivo-Regular.woff2` responden 200.
    - **Queda para la publicación de la 2.1:** enviar a revisión el cambio de Seguridad de los datos desde «Descripción general de la publicación».

## Etapa 6 · Validación final

- [ ] **T-17 · CA-01 a CA-13:** recorrido completo en un teléfono real.
  - Scope: todos los criterios manuales; CA-03 a los 3 días de uso; CA-10 con una instalación desde un enlace de prueba de Play con `utm_*` (pista interna).
  - Depends on: T-01 a T-16.
  - Validation: evidencias de la tabla del PLAN, anotadas aquí.
  - Result:

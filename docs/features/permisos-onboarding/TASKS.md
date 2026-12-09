# TASKS: Revisión de permisos de la configuración inicial

**SPEC:** [SPEC.md](SPEC.md) (Aprobada) · **PLAN:** [PLAN.md](PLAN.md) (Aprobado)

Derivadas del plan aprobado. Implementación autorizada el 2026-12-09 («Commit y empieza»). Marca
`[x]` solo con la validación hecha y su evidencia en **Result**. Las tareas
marcadas **(acción tuya)** necesitan a la persona: un teléfono físico, publicar
algo o una decisión sobre su trabajo sin commit.

Comprobaciones de cierre de cada tarea de código: `npm test`,
`npm run typecheck` y `npm run lint`. Si toca `android/`, también
`./gradlew assembleDebug` y `./gradlew :app:lintDebug` desde `android/`.

## Ajustes respecto del plan, hechos al implementar

- **Vocabulario:** la regla de `i18n.test.ts` prohíbe «candado»; las filas de la
  superposición dicen «pantalla de bloqueo» (confirmado con la persona).
- **Textos del paso 5 (tras la prueba en el teléfono):** título «Activar
  permisos», introducción «Son necesarios para el uso de la app» y aviso «Activa
  los permisos para poder avanzar», pedidos por la persona. El aviso ya no
  nombra los permisos, así que se quitaron `missingRuntimePermissions`
  (`setupGate.ts`) y `missingPermissionsNotice` (`permissionsCopy.ts`) con sus
  tests. La spec se actualizó (RF-02, RF-04, CA-04, CA-06).
- **Paso 6 (Accesibilidad), pedido por la persona:** introducción y «Para qué
  se usa» nuevas, frase de tratamiento local, casilla y aviso nuevos; se quitan
  tres secciones (`AccessibilityDisclosure.tsx`, `es.ts`). El mismo texto se usa
  en el modal de Ajustes → Permisos. Test «la explicación de accesibilidad dice
  qué hace, que es local y pide aceptar» en `screens.test.tsx`.
- **Explicación de la superposición:** «Muestra la pantalla de bloqueo sobre
  las apps que bloqueaste. En Ajustes, busca Paso a Paso y activa el
  interruptor.», por la observación (1) de T-10 (pedido por la persona).

## Preparación

- [x] **T-01 · —:** Crear la rama de trabajo desde `master`.
  - Scope: git. Rama propuesta `feat/permisos-onboarding`. Los cambios sin
    commit de `perf/android-baseline` (`android/app/build.gradle`,
    `docs/DECISIONES-PUBLICACION-ANDROID.md`, `store/ficha-play-es.md`) no se
    mueven ni se tocan. Los documentos de esta carpeta pasan a la rama nueva.
  - Depends on: — . Antes, la persona decide qué hacer con esos cambios sin
    commit **(acción tuya)**.
  - Validation: `git status` en la rama nueva muestra solo
    `docs/features/permisos-onboarding/`.
  - Result: Hecho. Los cambios pendientes se guardaron en `perf/android-baseline`
    (`d030dcf` ficha de Play y §5.6, `dfa051f` LeakCanary; sin push). Rama
    `feat/permisos-onboarding` creada desde `origin/master` (`6e309c2`), porque el
    `master` local estaba desactualizado. `git status`: solo `.claude/` y esta
    carpeta sin seguimiento.

## Quitar Acceso de uso

- [x] **T-02 · CA-02, CA-03, CA-06:** Reglas de permisos sin Acceso de uso y
  lista de lo que falta.
  - Scope: `src/domain/setupGate.ts` (quitar `usageStats`; configuración =
    overlay + movimiento; bloqueo = accesibilidad + overlay; nueva
    `missingRuntimePermissions`), `src/domain/__tests__/setupGate.test.ts`,
    `src/domain/__tests__/pauseFlow.test.ts`.
  - Depends on: T-01.
  - Validation: `npx jest src/domain/__tests__/setupGate.test.ts src/domain/__tests__/pauseFlow.test.ts`,
    con casos nuevos: sin uso ya no falta nada; `missingRuntimePermissions`
    devuelve Actividad física y luego superposición.
  - Result: Hecho. `setupGate.ts` sin `usageStats`; `missingRuntimePermissions` nueva.
    Tests nuevos en `setupGate.test.ts` («el bloqueo solo necesita accesibilidad
    y superposición», «lista los permisos que faltan en el orden de la
    pantalla»). `npx jest` de los dos archivos: 16 tests en verde.

- [x] **T-03 · CA-03:** Aplicación, componentes y Ajustes → Permisos sin Acceso
  de uso.
  - Scope: `src/infrastructure/activity/types.ts`,
    `src/infrastructure/native/modules.ts` (quitar `usageStats` y
    `openUsageAccessSettings`), `src/application/runtime.ts`
    (`missingBlockingPermissions`), `src/components/BlockingPermissionsModal.tsx`,
    `src/screens/PermissionsScreen.tsx` (fila y `missingPermissionCount`),
    `src/screens/setup/SetupPermissionsScreen.tsx` (fila y explicación), textos
    de uso en `src/i18n/locales/es.ts` (`permissions.usage*`,
    `disclosure.usageBody`, `runtime.permBody`, `runtime.permBodyOverlayUsage`),
    `src/screens/__tests__/screens.test.tsx`,
    `src/screens/__tests__/statusCopy.test.ts`.
  - Depends on: T-02.
  - Validation: tests de pantallas actualizados: Ajustes → Permisos no muestra
    «Acceso de uso»; el aviso «Faltan permisos» solo nombra Accesibilidad y
    superposición. Comprobaciones de cierre.
  - Result: Hecho. Además, test nuevo `missingBlockingPermissions` en
    `src/application/__tests__/runtime.test.ts` y «Permisos ya no pide Acceso de
    uso» en `screens.test.tsx`. `runtime.permBodyOverlayUsage` pasa a
    `runtime.permBodyOverlay`. `npm test`, `typecheck` en verde; `lint` con los
    mismos 9 problemas previos (en `App.tsx`, `jest.setup.js`, `ui.tsx`,
    `RootNavigator.tsx`, archivos no tocados).

- [x] **T-04 · CA-01, CA-02, CA-11:** Nativo sin Usage Stats y aviso de Samsung
  de 30 s.
  - Scope: `AndroidManifest.xml` (quitar `PACKAGE_USAGE_STATS`), borrar
    `blocking/ForegroundApp.kt`, `blocking/AppBlocker.kt`
    (`enforceForeground` solo con `ForegroundWatch.lastUserPackage()`),
    comentario de `blocking/ForegroundWatch.kt`,
    `blocking/AccessibilityHintOverlay.kt` (sin consulta de primer plano,
    `MAX_VISIBLE_MS` = 30 s, cerrar en `onHostResumed`),
    `blocking/PasoAppBlockModule.kt` (quitar `usageStats`, `hasUsageAccess`,
    `openUsageAccessSettings`).
  - Depends on: T-03 (el contrato JS ya no usa esos métodos).
  - Validation: `assembleDebug` y `lintDebug`; el manifiesto fusionado en
    `android/app/build/intermediates/` no contiene `PACKAGE_USAGE_STATS`.
    La parte en teléfono queda en T-10.
  - Result: Hecho (compilación). `assembleDebug` correcto; el manifiesto fusionado
    (`merged_manifest/debug/.../AndroidManifest.xml`) no contiene
    `PACKAGE_USAGE_STATS`. `lintDebug` falla por 1 error previo en
    `LockActivity.kt:31` (`GestureBackNavigation`, `onBackPressed`), archivo no
    tocado; ningún aviso nuevo en los archivos cambiados. Comportamiento en
    teléfono: pendiente en T-10.

## Rechazo definitivo de Actividad física

- [x] **T-05 · CA-07:** Contrato nativo que distingue el rechazo definitivo.
  - Scope: `activity/PasoActivityModule.kt` (`requestPermissions` resuelve
    `granted`, `denied` o `blocked` usando
    `shouldShowRequestPermissionRationale` tras un rechazo; sin actividad,
    `denied`), tipo `MotionPermissionResult` en
    `src/infrastructure/native/modules.ts`, adaptar los llamadores de
    `src/application/runtime.ts`.
  - Depends on: T-04.
  - Validation: `assembleDebug`, `lintDebug` y comprobaciones de cierre.
  - Result: Hecho (compilación). `requestPermissions` resuelve `granted`, `denied` o
    `blocked`; mismo `assembleDebug` y `lintDebug` que T-04. Comportamiento real
    del rechazo definitivo: pendiente en T-10.

- [x] **T-06 · CA-07, CA-08, CA-09:** Hook `useMotionPermission` y su uso en
  las dos pantallas.
  - Scope: `src/hooks/useMotionPermission.ts` *(nueva)*: explicación previa,
    petición, aviso de rechazo con «Abrir ajustes» → `Linking.openSettings()`;
    uso en `src/screens/setup/SetupPermissionsScreen.tsx` y
    `src/screens/PermissionsScreen.tsx`; textos `permissions.blockedTitle`,
    `permissions.blockedBody` (o equivalentes) en `es.ts`.
  - Depends on: T-05.
  - Validation: tests nuevos en `screens.test.tsx` con `requestPermissions`
    simulado devolviendo `blocked`, en el paso 5 y en Ajustes → Permisos:
    aparece el aviso y «Abrir ajustes» llama a `Linking.openSettings`. Con
    `granted`, no aparece. Comprobaciones de cierre.
  - Result: Hecho (JS). `useMotionPermission` en los dos puntos de entrada; Ajustes →
    Permisos también muestra ahora la explicación previa. `requestMotionPermission`
    en `modules.ts` normaliza el booleano de iOS. Tests nuevos en
    `screens.test.tsx`: rechazo definitivo en el paso 5 y en Ajustes → Permisos
    (aviso + `Linking.openSettings`), y concedido sin aviso. En verde.

## Textos

- [x] **T-07 · CA-04, CA-05, CA-06, CA-08, CA-09:** Textos confirmados y aviso
  de lo que falta.
  - Scope: `src/i18n/locales/es.ts` (título e introducción del paso 5, líneas de
    las cinco filas, explicaciones de Actividad física y superposición, añadido
    de notificaciones, «Para continuar, activa: {permisos}»; quitar «No se usa
    para publicidad»), `src/screens/setup/permissionsCopy.ts` *(nueva)*:
    explicación según nivel de API y lista de lo que falta;
    `SetupPermissionsScreen.tsx` (introducción y lista bajo las filas).
  - Depends on: T-02, T-06.
  - Validation: test unitario de `permissionsCopy` con API 33 (incluye
    notificaciones) y API 32 (no las incluye); tests de pantalla: título,
    introducción, líneas de las filas y texto de lo que falta. Los textos
    coinciden con la tabla de la spec. Comprobaciones de cierre.
  - Result: Hecho. Tests: `src/screens/__tests__/permissionsCopy.test.ts` (API 33 y
    32, lista de lo que falta) y en `screens.test.tsx` («el paso de permisos dice
    cuántos hay, qué pierdes y qué falta», «con un permiso concedido solo nombra
    el que falta»). Desviación confirmada con la persona: la regla de vocabulario
    (`i18n.test.ts`) prohíbe «candado»; la superposición dice «pantalla de
    bloqueo» y la spec se actualizó. `npm test`: 248 tests en verde.

## Privacidad y documentación

- [x] **T-08 · CA-10:** Política de privacidad y términos sin Acceso de uso.
  - Scope: `src/i18n/locales/es.ts` (`privacy.usageTitle`, `privacy.usage`,
    párrafos de privacidad y términos que nombran «acceso de uso»; fecha de
    actualización), `web/privacidad.html` (índice `#uso`, sección `#uso`,
    menciones en «Tu control» y términos, fecha).
  - Depends on: T-03.
  - Validation: la búsqueda de «acceso de uso» y `PACKAGE_USAGE_STATS` en
    `src/` y `web/` no da resultados; el texto de la web coincide con las
    pantallas de la app.
  - Result: Hecho. Sección «Acceso de uso» quitada de la app (`PrivacyScreen`) y de
    la web (índice y `#uso`); menciones quitadas de «Conservación», «Cómo se
    hace» y «Cambiar la configuración»; fecha 9 de diciembre de 2026 en
    privacidad y términos (app y web). Búsqueda de «acceso de uso»,
    `usageStats` y `PACKAGE_USAGE_STATS` en `src/` y `web/`: solo quedan los
    tests que comprueban su ausencia.

- [x] **T-09 · CA-10:** Documentación de plataforma y de publicación.
  - Scope: `docs/DECISIONES-PUBLICACION-ANDROID.md` (§2.3, §4.3, tabla §4.11,
    §4.12 y listas de pasos del flujo; conservar el §5.6 de la persona),
    `docs/PLATAFORMA.md` (líneas 13-15: superposición como mecanismo principal
    y sin Acceso de uso).
  - Depends on: T-01 (decisión sobre los cambios sin commit), T-04.
  - Validation: búsqueda de «Usage Stats», «acceso de uso» y
    `PACKAGE_USAGE_STATS` en `docs/` (fuera de esta carpeta) sin resultados;
    la tabla de permisos coincide con el manifiesto.
  - Result: Hecho. §2.3 reescrito (eliminación y coste aceptado), §4.3, tabla §4.11
    («Eliminar»), §4.12 (incluye notificaciones y rechazo definitivo), flujos de
    §4.13 y §5.x, riesgos; `PLATAFORMA.md` describe la superposición como
    mecanismo principal. Las menciones que quedan en `docs/` registran la
    eliminación (§2.3, §4.3, §4.11 y `PLATAFORMA.md`); es intencional. El §5.6
    de la persona está en `perf/android-baseline` y no se tocó aquí.

## Validación en dispositivo

- [ ] **T-10 · CA-01, CA-02, CA-07, CA-08, CA-11 (acción tuya):** Pruebas en
  teléfono físico.
  - Scope: build de depuración instalada en un Samsung y en otro fabricante
    (uno con Android 13 o superior).
  - Depends on: T-02 a T-07.
  - Validation:
    1. CA-01: Ajustes → Acceso de uso no lista Paso a Paso.
    2. CA-02: instalación limpia, conceder los tres permisos, terminar, abrir
       una app elegida sin minutos → candado. Regresiones: canjear minutos,
       dejar la app abierta hasta que expire la sesión → vuelve el candado;
       inicio del horario con la app abierta → candado.
    3. CA-07: rechazar Actividad física dos veces, tocar «Activar» → aviso y
       ficha de la app; concederlo y volver → fila activada.
    4. CA-08 (Android 13+): la explicación menciona notificaciones; rechazarlas
       y aceptar Actividad física → «Continuar» disponible.
    5. CA-11 (Samsung): paso 6, «Aceptar y abrir ajustes», cambiar a otra app y
       cronometrar → el aviso desaparece en 30 s o menos.
  - Result: Parcial (2026-12-09, moto g200 5G, Android 12 / API 31, build de
    depuración instalada encima de la anterior, sin perder datos). Capturas en
    `evidencias/`.
    - CA-01 ✔: la lista del sistema Ajustes → Acceso de uso, recorrida entera,
      no incluye Paso a Paso; `dumpsys package` sin `PACKAGE_USAGE_STATS`;
      `appops get com.saludapp GET_USAGE_STATS`: sin operaciones
      (`ca01-acceso-de-uso.png`).
    - CA-04, CA-05, CA-06 ✔ en el teléfono, con los textos finales: «Activar
      permisos», «Son necesarios para el uso de la app», líneas nuevas y
      «Activa los permisos para poder avanzar»; al conceder los dos permisos
      desaparece el aviso y se habilita «Continuar» (`ca04-ca06-paso5.png`).
    - CA-02 ✔ (bloqueo básico): superposición y Accesibilidad concedidas por la
      interfaz (paso 6 con su casilla); la configuración termina sin pedir
      Acceso de uso; abrir XRecorder sin minutos muestra «XRecorder está
      bloqueada» como `APPLICATION_OVERLAY` (`ca02-pantalla-de-bloqueo.png`).
      **Pendiente:** rebloqueo al expirar una sesión y al empezar el horario
      (hacen falta minutos ganados caminando) y la prueba en Samsung.
    - CA-07 ✔: con Actividad física ya rechazada una vez, «Activar» → «Cuenta
      tus pasos para ganar minutos.» → «Don't allow» → Android la marca
      `USER_FIXED` y la app muestra «Actividad física está desactivada»
      (`ca07-rechazo-definitivo.png`). «Abrir ajustes» abre
      `InstalledAppDetails` de Paso a Paso; tras permitirlo allí y volver a la
      app, sigue a Inicio. Como se preveía, el aviso aparece justo tras el
      segundo rechazo.
    - CA-08: solo la parte negativa ✔ (en API 31 la explicación no menciona
      notificaciones). **Pendiente:** Android 13+.
    - CA-11: **pendiente**, necesita un Samsung.
    - Observaciones: (1) en Android 11+ «Abrir ajustes» de la superposición
      lleva a la lista general de apps, no al interruptor de Paso a Paso; el
      texto «En Ajustes, activa el interruptor y vuelve.» no dice que hay que
      buscar la app. (2) Volver atrás desde la ficha de la app en Ajustes lleva
      al inicio del teléfono, no a Paso a Paso (se abre en otra tarea); el
      estado se actualiza al reabrir la app. (3) Forzar el cierre de la app
      con adb desactivó el servicio de Accesibilidad (comportamiento de
      Android). (4) Entre las 13:45 y las 14:11 Actividad física apareció
      revocada sin una acción explícita de la prueba; no se averiguó la causa.
    - Estado en que quedó el teléfono: build nueva, configuración terminada,
      superposición y Actividad física concedidas, Accesibilidad desactivada
      (como estaba antes de la prueba) y bloqueo en pausa.

## Cierre

- [ ] **T-11 · Todos:** Revisión final de criterios y registro de evidencias.
  - Scope: este archivo; búsqueda global de CA-10 en `src/`, `web/`, `docs/` y
    `android/`.
  - Depends on: T-01 a T-10.
  - Validation: cada criterio CA-01 a CA-11 tiene evidencia en **Result** o
    figura como pendiente con su motivo.
  - Result:

**Fuera de estas tareas (para la publicación, acción tuya):** volver a grabar
el vídeo de demostración de Play si muestra Acceso de uso, publicar la web
actualizada antes de subir la versión y subir `versionCode` y `versionName`.

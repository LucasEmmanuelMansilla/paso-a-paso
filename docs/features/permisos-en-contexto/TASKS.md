# TASKS: Permisos en contexto y términos del agente fuera de la configuración

**SPEC:** [SPEC.md](SPEC.md) (Aprobada) · **PLAN:** [PLAN.md](PLAN.md) (Aprobado)

Derivadas del plan aprobado. Implementación autorizada el 2026-12-09 («Sí, empieza»). Marca
`[x]` solo con la validación hecha y su evidencia en **Result**. Las tareas
marcadas **(acción tuya)** necesitan a la persona.

Comprobaciones de cierre de cada tarea de código: `npm test`,
`npm run typecheck` y `npm run lint` (hoy con 9 problemas previos en archivos
no tocados: `App.tsx`, `jest.setup.js`, `ui.tsx`, `RootNavigator.tsx`). Esta
funcionalidad no toca `android/`.

Rama: `feat/permisos-onboarding`, sobre el commit `5fe0450`.

## Ajustes respecto del plan, hechos al implementar

- **Regla de activación:** `areRequiredPermissionsGranted` ya comprobaba
  Accesibilidad + superposición + Actividad física; se reutiliza en lugar de
  crear `areActivationPermissionsGranted`. `areRuntimePermissionsGranted`
  quedó sin uso y se eliminó.
- **Ruta `confirm` de la pausa:** con RF-04 ya no se alcanza; se quitó de
  `PauseRoute`, de `usePauseRequest` y las hojas de confirmación de «Hoy» y
  Ajustes. La confirmación tras rechazar sigue en `PauseConsentScreen`.
- **Estado de permisos de la configuración:** `useSetupGate` ya no lo guarda
  en `onboardingStore`; solo relee los permisos para `resumePendingActivation`.
  Se quitaron del store `permissions`, `permissionsKnown`, `setPermissions` y
  las acciones de los pasos 5 y 6.
- **Explicación de la superposición en Permisos:** Ajustes → Permisos abría
  Ajustes del sistema sin explicación previa (la tenía el paso 5). Se añadió el
  mismo modal, como pide RF-07.
- **Intención de activar:** store propio `src/stores/activationStore.ts`
  (clave `paso.pendingActivation`); la marca de términos ofrecidos va en
  `agentConsentStore` (clave `paso.agentTermsOffer`).
- **Permisos vuelve a «Hoy»** al encenderse el bloqueo si se llegó desde
  «Activar» (parámetro de ruta `activate`).
- **Textos de los términos del asistente, más cortos (pedido por la persona,
  tras la implementación):** título «Asistente para pausar» (sirve en «Hoy» y
  antes de pausar), dos secciones en lugar de tres, casilla «Acepto enviar
  estos datos». Siguen diciendo qué se envía, a quién, qué se guarda, para qué
  y cómo borrarlo. Segunda ronda: introducción neutra («Al pedir pausar, hablas
  brevemente con un asistente…»), sin «Nunca qué app tienes abierta», sin
  nombrar Supabase y sin la frase de lo que no se guarda. La política de
  privacidad y los términos completos no cambian. Afecta también a la pantalla previa a la conversación.
  Captura: `evidencias/terminos-del-asistente-cortos.png`.
- **Términos al enviar, no en «Hoy» (pedido por la persona tras la
  implementación, spec actualizada):** se quitan el modal de «Hoy», la marca
  `paso.agentTermsOffer`, `initialAgentTermsOffer`, la ruta `consent` y la
  pantalla `PauseConsentScreen`. «Pausar» abre siempre el chat; al tocar
  «Enviar» sin términos aceptados aparece `AgentTermsModal` («Antes de enviar
  tu mensaje», «Para responderte, enviamos…», «Aceptar y enviar» / «No
  acepto»), sin mención a las 3 respuestas. El mensaje queda retenido y se
  envía al aceptar; «No acepto» guarda el rechazo y pausa tras confirmar.
  Tests en `pauseScreens.test.tsx` («Términos de los datos al enviar»: nada se
  envía antes de aceptar, se envía al aceptar, rechazo y segunda vez).

## Dominio

- [x] **T-01 · CA-01, CA-08, CA-09:** La configuración termina tras «pasos por
  minuto» y no depende de los permisos.
  - Scope: `src/domain/setupGate.ts` (`nextSetupStep`, `SetupStep` sin
    `permissions`, `accessibility` ni `loading`, `SETUP_STEP_TOTAL` = 4),
    `src/domain/__tests__/setupGate.test.ts`.
  - Depends on: —.
  - Validation: tests nuevos: tras `conversionConfirmed` devuelve `null` con o
    sin permisos; progreso antiguo a medio configurar (paso 5 o 6) devuelve
    `null`.
  - Result: Hecho. Tests «la configuración son 4 pasos…», «tras los pasos por minuto termina, sin pedir permisos», «quien estaba en el paso de permisos o de accesibilidad de la versión anterior termina» en `setupGate.test.ts`.

- [x] **T-02 · CA-04, CA-05, CA-12:** Regla de permisos para encender el
  bloqueo.
  - Scope: `areActivationPermissionsGranted` (Accesibilidad + superposición +
    Actividad física) en `src/domain/setupGate.ts` y su test.
  - Depends on: —.
  - Validation: test con cada permiso pendiente y con los tres.
  - Result: Hecho con la regla existente (ver ajustes). Test «encender el bloqueo pide accesibilidad, superposición y actividad física».

- [x] **T-03 · CA-03:** Los términos se piden en cada pausa mientras no estén
  aceptados.
  - Scope: `src/domain/pauseFlow.ts` (`decidePauseRoute`: `consent` si no es
    `accepted`), `src/domain/__tests__/pauseFlow.test.ts` (el caso
    «si rechazó el envío pausa tras confirmar» pasa a pedir los términos).
  - Depends on: —.
  - Validation: `npx jest src/domain/__tests__/pauseFlow.test.ts`.
  - Result: Hecho. Test «si rechazó el envío vuelve a pedir los términos en cada pausa» (`pauseFlow.test.ts`) y «con el rechazo recordado vuelve a pedir los términos» (`pauseChat.test.ts`).

## Activación

- [x] **T-04 · CA-04, CA-05, CA-12:** `enableSystem` con intención de activar y
  encendido al volver.
  - Scope: `src/application/runtime.ts` (`enableSystem` devuelve `enabled` o
    `needs_permissions` y guarda la intención; `resumePendingActivation`
    nueva; `bootstrap` y `enableSystem` sin `requestPermissions`), clave nueva
    en `src/infrastructure/persistence.ts`, estado en
    `src/stores/onboardingStore.ts`, `src/application/__tests__/runtime.test.ts`.
  - Depends on: T-02.
  - Validation: tests: con permisos pendientes devuelve `needs_permissions`, no
    enciende y guarda la intención; `resumePendingActivation` enciende y borra
    la intención con los tres permisos; sin intención no enciende; con un
    permiso pendiente no enciende.
  - Result: Hecho. `src/application/__tests__/activation.test.ts`: 8 tests (encender con los tres; sin cada uno, `needs_permissions` e intención; encender al volver; sin intención no enciende; con un permiso pendiente mantiene la intención; apagar la olvida).

- [x] **T-05 · CA-04, CA-05, CA-08:** «Hoy», Ajustes y Permisos usan la
  activación nueva; se quita «Faltan permisos».
  - Scope: `src/screens/HomeScreen.tsx` y `src/screens/SettingsScreen.tsx`
    (navegar a Permisos tras `needs_permissions`; ignorar toques repetidos),
    `src/screens/PermissionsScreen.tsx` (borrar la intención al salir con
    «atrás»), `src/hooks/useSetupGate.ts` o `RootNavigator.tsx` (llamar a
    `resumePendingActivation` al releer permisos); eliminar
    `src/stores/permissionPromptStore.ts` y
    `src/components/BlockingPermissionsModal.tsx` y su uso;
    `src/screens/__tests__/screens.test.tsx`.
  - Depends on: T-04.
  - Validation: tests de pantalla: «Activar» en «Hoy» y en Ajustes navega a
    Permisos con permisos pendientes. Comprobaciones de cierre.
  - Result: Hecho. Tests de pantalla: «Activar con permisos pendientes abre Permisos», «Activar con los tres permisos no abre Permisos», «encender el bloqueo con permisos pendientes abre Permisos» (Ajustes), «salir de Permisos olvida la intención de activar», «desde Activar, al encenderse el bloqueo Permisos vuelve atrás». `BlockingPermissionsModal` y `permissionPromptStore` eliminados.

## Configuración

- [x] **T-06 · CA-01, CA-09:** Quitar los pasos 5 y 6 y la pantalla de carga.
  - Scope: `src/navigation/RootNavigator.tsx` (`SetupFlow`), eliminar
    `src/screens/setup/SetupPermissionsScreen.tsx` y
    `SetupAccessibilityScreen.tsx`, mover `src/screens/setup/permissionsCopy.ts`
    a `src/screens/` (y su test), quitar del store las acciones que solo usaban
    esos pasos, textos `setup.*` sin uso en `es.ts`, tests de pantallas de esos
    pasos.
  - Depends on: T-01, T-05.
  - Validation: test de pantallas de la configuración sin los pasos 5 y 6;
    comprobaciones de cierre.
  - Result: Hecho. Pasos 5 y 6 y pantalla de carga eliminados; `permissionsCopy.ts` movido a `src/screens/`; textos `setup.*` sin uso quitados.

## Términos del asistente

- [x] **T-07 · CA-02, CA-03, CA-11:** Modal de términos en «Hoy».
  - Scope: `src/components/AgentConsentContent.tsx` *(nueva)* con el contenido
    de `PauseConsentScreen`; `src/components/AgentTermsModal.tsx` *(nueva)* con
    «Aceptar» (tras la casilla) y «Ahora no»; `PauseConsentScreen` usa el
    contenido compartido; dato persistido «términos ofrecidos en Hoy» con su
    valor inicial calculado (`done` si la configuración anterior estaba
    terminada o el consentimiento no es `unknown`); `HomeScreen` muestra el
    modal; textos en `es.ts`.
  - Depends on: T-03, T-06.
  - Validation: tests: el modal aparece con el dato pendiente; aceptar guarda
    `accepted` y no vuelve a aparecer; cerrar no cambia el consentimiento y no
    vuelve a aparecer; progreso antiguo terminado no lo muestra; pedir pausar
    sin aceptar abre los términos.
  - Result: Hecho. `AgentConsentContent` y `AgentTermsModal`; `initialAgentTermsOffer` en `domain/pauseFlow.ts`. Tests: «la primera vez muestra los términos del asistente y se pueden dejar para después», «aceptar los términos en Hoy los guarda y no vuelven a aparecer», y 3 de `initialAgentTermsOffer` (`pauseFlow.test.ts`).

## «Hoy» y textos

- [x] **T-08 · CA-07:** Aviso en «Hoy» sin Actividad física.
  - Scope: `src/screens/HomeScreen.tsx` (aviso pulsable en lugar de la línea de
    pasos que abre Permisos), texto en `es.ts`.
  - Depends on: T-05.
  - Validation: test de pantalla con Actividad física pendiente: aviso visible
    y navegación a Permisos; con el permiso concedido, la línea de pasos.
  - Result: Hecho. «Activa Actividad física para contar tus pasos» abre Permisos. Tests «sin Actividad física invita a activarla…» y «con Actividad física muestra los pasos».

- [x] **T-09 · CA-06, CA-13:** Casilla de Accesibilidad.
  - Scope: `disclosure.a11yCheck` = «He leído esta explicación y acepto el uso
    del servicio de accesibilidad.», tests que la nombran.
  - Depends on: T-06.
  - Validation: test de la explicación de Accesibilidad en Permisos (casilla
    y botón desactivado hasta marcarla).
  - Result: Hecho. Test «Activar Accesibilidad muestra su explicación con la casilla antes de Ajustes» (Permisos) comprueba el texto nuevo.

## Documentación

- [x] **T-10 · CA-10:** Flujo nuevo en la documentación de publicación.
  - Scope: `docs/DECISIONES-PUBLICACION-ANDROID.md` (§4.12, §4.13, lista del
    vídeo de Play); nota en `docs/features/permisos-onboarding/SPEC.md` de qué
    quedó reemplazado; nota en `docs/features/agent/SPEC.md` sobre RF-12.
  - Depends on: T-06, T-07.
  - Validation: revisión; búsqueda de «paso 6» y «pantalla exclusiva» para que
    no queden descripciones antiguas.
  - Result: Hecho. `DECISIONES-PUBLICACION-ANDROID.md` §4.12, §4.14, §6 y lista del vídeo; notas en `permisos-onboarding/SPEC.md` y `agent/SPEC.md`. Sin restos de «paso 6» ni «pantalla exclusiva».

## Validación en dispositivo

- [x] **T-11 · CA-01, CA-05, CA-06, CA-08:** Pruebas en el moto g200.
  - Scope: build de depuración con Metro; datos de la app borrados para la
    instalación limpia **(acción tuya: confirmar antes de borrar los datos de
    la app en el teléfono)**.
  - Depends on: T-01 a T-09.
  - Validation:
    1. CA-01: pasos 1 a 4 → «Hoy» con el bloqueo apagado, sin diálogos de
       permisos.
    2. CA-02: aparece el modal de términos; cerrarlo; reabrir → no aparece.
    3. CA-04/CA-05: «Activar» → Permisos; conceder Actividad física,
       superposición y Accesibilidad (explicación y casilla) → al volver,
       bloqueo activo.
    4. Regresión: abrir una app bloqueada sin minutos → pantalla de bloqueo.
    5. CA-08: revocar la superposición → la app sigue en «Hoy» e indica lo que
       falta.
  - Result: Hecho (2026-12-09, moto g200 5G, Android 12, build de depuración con
    Metro; datos de la app borrados con `pm clear` con permiso de la persona y
    superposición devuelta a su valor por defecto). Capturas en `evidencias/`.
    - CA-01 ✔: pasos 1 a 4 (XRecorder, todos los días) → «Hoy» con «Bloqueo en
      pausa», sin diálogos del sistema (actividad en pantalla: `MainActivity`).
    - CA-02 ✔: aparece el modal de términos; «Ahora no»; tras forzar el cierre
      y reabrir, no vuelve a aparecer.
    - CA-07 ✔ (visual): «Activa Actividad física para contar tus pasos» en lugar
      de los pasos; tras concederla, «Faltan 100 pasos para 1 minuto».
    - CA-04 ✔: «Activar» abre Permisos y el bloqueo sigue apagado.
    - Actividad física (explicación → «Allow») y superposición (explicación con
      «busca Paso a Paso» → interruptor) concedidas; al volver, Permisos sin
      encender porque faltaba Accesibilidad.
    - CA-06 ✔ y CA-13 ✔: «Aceptar y abrir ajustes» desactivado hasta marcar la
      casilla «He leído esta explicación y acepto…».
    - CA-05 ✔: tras activar el servicio y volver, «Hoy» muestra «Bloqueo activo»
      sin otro toque.
    - Regresión ✔: abrir XRecorder sin minutos → «XRecorder está bloqueada»
      (`APPLICATION_OVERLAY`).
    - CA-08 ✔: con la superposición revocada, la app sigue en «Hoy»: «El bloqueo
      no funciona» / «Falta activar Mostrar sobre otras apps».
    - CA-03 ✔ (parcial en el teléfono): sin términos aceptados, «Pausar» abre
      «Antes de pausar»; el rechazo y la segunda pausa están cubiertos por
      tests.
    - Observación: forzar el cierre con adb desactivó de nuevo el servicio de
      Accesibilidad (comportamiento de Android ya visto); se reactivó desde el
      aviso de «Hoy», que lleva a Permisos sin volver solo (no venía de
      «Activar»).
    - Repetido tras el cambio a «términos al enviar» (2026-12-09, 21:52):
      CA-02 ✔ «Pausar» abre el chat sin términos aceptados; CA-03 ✔ y CA-11 ✔
      al tocar «Enviar» aparecen los términos sin mención a las 3 respuestas
      (`ca03-ca11-terminos-al-enviar.png`); «atrás» vuelve al chat con el
      mensaje escrito; «No acepto» → «¿Pausar el bloqueo?» → «Pausar el
      bloqueo» → «Bloqueo en pausa»; «Activar» con los tres permisos lo
      enciende al instante. No se aceptaron los términos, así que no se envió
      nada al servidor. Las capturas del modal en «Hoy» se quitaron.
    - Estado final del teléfono: Paso a Paso configurado, los tres permisos
      concedidos, bloqueo activo hasta medianoche para XRecorder, términos del
      asistente sin aceptar (rechazados en la última prueba).

## Cierre

- [x] **T-12 · Todos:** Revisión final de criterios y evidencias.
  - Scope: este archivo.
  - Depends on: T-01 a T-11.
  - Validation: cada criterio CA-01 a CA-13 tiene evidencia o figura como
    pendiente con su motivo.
  - Result: Hecho. CA-01 a CA-13 con evidencia: tests (262 en verde, `typecheck`
    sin errores, `lint` con los 9 problemas previos) y teléfono (CA-01 a CA-08 y
    CA-13). CA-09 y CA-11 (actualizar desde la versión anterior) quedan
    cubiertos solo por tests: no se instaló la versión anterior en el teléfono.
    CA-10 por revisión del documento. Pendiente fuera del código: volver a
    grabar el vídeo de Accesibilidad para Play Console.

**Fuera de estas tareas (para la publicación, acción tuya):** volver a grabar
el vídeo de la declaración de Accesibilidad en Play Console.

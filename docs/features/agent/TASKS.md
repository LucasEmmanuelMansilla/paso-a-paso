# TASKS: Conversación antes de pausar el bloqueo

**SPEC:** [SPEC.md](SPEC.md) (Aprobada) · **PLAN:** [PLAN.md](PLAN.md) (Aprobado)

Derivadas del plan aprobado. Implementación autorizada el 2026-11-26 ("Sí,
empieza"). Marca `[x]` solo con la validación hecha y su evidencia en
**Result**. Las tareas marcadas **(acción tuya)** las haces tú o necesitan tu
confirmación explícita, porque crean cuentas, recursos, costos o publican
algo.

Comprobaciones de cierre de cada tarea de código: `npm test`,
`npm run typecheck` y `npm run lint`. Si toca `android/`, también
`./gradlew assembleDebug` desde `android/`. Si toca el servidor
(`paso-a-paso-server`), también su jest, `tsc` y `eslint`.

## Ajustes respecto del plan, hechos al implementar

- **Servidor existente.** El servidor es el repositorio existente
  `paso-a-paso-server` (NestJS y Supabase), adaptado a la spec. Ya no es un
  `server/` dentro de este repositorio. Cambios que hubo que hacerle:
  - el agente se usa sin login;
  - 3 respuestas, en lugar de 5;
  - la urgencia la detecta el modelo;
  - pausa corta de 5 o 10 minutos, en lugar de 5 a 180;
  - se guardan los mensajes, con denuncia y borrado;
  - Opus 5.5 en lugar de Haiku 4.5;
  - trato de "tú" en lugar de "vos";
  - se quitaron los módulos de cuentas, actividad y chat libre.

  PLAN.md ya refleja esto. La base pasa de "Postgres del Marketplace de
  Vercel" a Supabase.
- **Turno con solo el mensaje nuevo.** La app envía solo el mensaje nuevo y el
  servidor reconstruye el historial con lo guardado.
- **URL del servicio.** En desarrollo, la app llama a
  `http://localhost:3000/pause-chat/*`. En release usa
  `PAUSE_AGENT_PRODUCTION_URL`, que está vacía hasta T-12. Mientras esté
  vacía, la app muestra "asistente no disponible" y deja pausar tras
  confirmar.
- **Id de instalación.** Lo genera `PasoClock.randomId()` en Kotlin, con
  `java.util.UUID`.
- **"Usar mis minutos".** Registra la alternativa y lleva a Inicio, donde se
  usan los minutos como hoy.
- **Filas de Ajustes.** "Historial de pausas" y "Privacidad del asistente".
- **Textos de privacidad.** Nombran a Supabase como lugar donde se guardan las
  conversaciones. El host del servidor se agrega cuando se elija (T-20).

## 1. Domain

- [x] **T-01 · CA-01, CA-04, CA-09, CA-18, CA-19, CA-23:** Reglas del pedido de pausa.
  - Scope: `src/domain/pauseFlow.ts` (nueva) y los tipos en `models.ts`.
  - Depends on: —
  - Validation: `src/domain/__tests__/pauseFlow.test.ts`.
  - Result: 9 tests en verde, que cubren las rutas `none`, `immediate`, `consent`, `confirm` y `chat`; que el plan no influye; y que "pausar igual" y el cierre del campo dependen de 3 respuestas. Sin estado de permisos no se salta el chat.

- [x] **T-02 · CA-15, CA-20:** Pausa corta en domain.
  - Scope: `src/domain/shortPause.ts` (nueva).
  - Depends on: —
  - Validation: `shortPause.test.ts` con `MutableClock`.
  - Result: 6 tests en verde. Comprueban:
    - la pausa termina por el reloj monotónico;
    - cambiar la hora no la altera;
    - un reinicio la termina;
    - solo acepta 5 o 10 minutos.

- [x] **T-03 · CA-21, CA-24:** Historial de pausas.
  - Scope: `src/domain/pauseHistory.ts` (nueva).
  - Depends on: T-01.
  - Validation: `pauseHistory.test.ts`.
  - Result: 3 tests en verde. Descarta lo de más de 90 días, ordena de la más nueva a la más vieja e ignora datos corruptos.

- [x] **T-04 · CA-15:** Estado de pausa corta en Inicio.
  - Scope: `blockStatus.ts`, `blockStatusCopy.ts` y las cadenas `home.shortPause*`.
  - Depends on: T-02.
  - Validation: amplía `blockStatus.test.ts`.
  - Result: 3 tests nuevos en verde. Comprueban:
    - `short_pause` aparece aunque el horario esté desactivado;
    - al terminar la pausa corta vuelve a "bloqueando";
    - con el sistema pausado manda la pausa hasta Activar.

## 2. Persistencia y estado local

- [x] **T-05 · CA-13, CA-19, CA-21:** Claves, stores e id de instalación.
  - Scope:
    - claves `paso.pause`, `paso.agentConsent` y `paso.installationId`;
    - `pauseStore`, `agentConsentStore` y `pauseChatStore`;
    - `installationId.ts`;
    - `PasoClock.randomId()` en Kotlin.
  - Depends on: T-01, T-02, T-03.
  - Validation: `src/stores/__tests__/pauseStores.test.ts`.
  - Result: 8 tests en verde. Comprueban:
    - valores por defecto y JSON corrupto;
    - el rechazo recordado;
    - el id es estable;
    - sin módulo nativo falla en lugar de inventar un id.

- [x] **T-06 · CA-15, CA-20:** Pausa corta en la política nativa.
  - Scope: `src/application/runtime.ts`, con `currentShortPause` y `pushNativePolicy`.
  - Depends on: T-02, T-05.
  - Validation: `src/application/__tests__/runtime.test.ts`.
  - Result: 3 tests en verde. Comprueban:
    - sin pausa, la política lleva 0;
    - con pausa vigente, lleva el fin monotónico;
    - una pausa de antes de un reinicio se borra.

## 3. Android nativo

- [x] **T-07 · CA-15, CA-20:** Pausa corta segura en nativo.
  - Scope:
    - `PolicyStore.kt`: `isPaused` con una cota de 10 min;
    - `PasoAlarms.kt` y `ScheduleReceiver.kt`: alarma `SHORT_PAUSE_END`;
    - `BootReceiver.kt`: `setPause(0)`.
  - Depends on: T-06.
  - Validation: `./gradlew assembleDebug` y `:app:lintDebug`; prueba manual en T-22.
  - Result:
    - `assembleDebug` compiló bien (2026-11-26).
    - `lintDebug` falla por un error que ya estaba: `LockActivity.kt:31` con `GestureBackNavigation` (`onBackPressed`). Ese archivo no se tocó (último cambio en `ba4d4cd`).
    - La prueba en dispositivo queda pendiente en T-22.
    - No se usó el subagente revisor de Kotlin.

## 4. Servicio (repo `paso-a-paso-server`)

El servidor de esta funcionalidad es el repositorio existente
`LucasEmmanuelMansilla/paso-a-paso-server` (NestJS y Supabase), adaptado a la
spec en la rama local `feat/pause-chat-spec` de `D:\paso-a-paso-server`. No
hay commit ni push. El `server/` que se había creado en este repositorio se
borró.

- [x] **T-08 · —:** Base del servicio.
  - Scope:
    - se reutiliza el proyecto NestJS existente, con su SDK de Anthropic 0.125.0, `@supabase/supabase-js`, su jest y su lint;
    - módulo nuevo `src/pause-chat`, registrado en `app.module.ts`;
    - se quitaron `src/agent` (agente de intervención con cuentas), `src/auth`, `src/activity` y `src/streaming`; `SupabaseService` usa solo la service role;
    - `.env.example` actualizado.
  - Depends on: —
  - Validation: `npx jest`, `npx tsc --noEmit -p tsconfig.json` y `npx nest build` en el servidor.
  - Result: jest con 3 suites y 29 tests en verde; `tsc`, `eslint` de todo `src/` y `nest build` con código 0. Prueba de humo del build sin credenciales:
    - el servidor arranca;
    - `/pause-chat/turn` con un cuerpo inválido da 400;
    - `/auth/login`, `/activity`, `/streamingResponse` y `/agent/intervention` dan 404.

- [ ] **T-09 · CA-02, CA-03, CA-12, CA-22:** Ruta de turno.
  - Scope: `src/pause-chat/` en el servidor:
    - `contract.ts`: validación estricta;
    - `prompt.ts`: retoma el tono del agente anterior, en "tú";
    - `agent.ts`: `claude-opus-5-5`, salida estructurada, `fallbacks: "default"` y effort `low`;
    - `pause-chat.service.ts`, `pause-chat.controller.ts` y `supabase-store.ts`.
  - Depends on: T-08.
  - Validation: `pause-chat.service.spec.ts`, `agent.spec.ts` y `pause-chat.controller.spec.ts` (HTTP con supertest).
  - Result: parcial.
    - **Hecho.** Tests en verde con el almacén en memoria. Comprueban:
      - se rechazan las claves extra, más de 500 caracteres y el 4.º mensaje;
      - lo guardado no tiene el contexto;
      - un `refusal`, un JSON inválido o un error de la API dan 503, y un error inesperado da 500;
      - funcionan los límites por instalación;
      - el turno no exige sesión;
      - el prompt usa "tú" y las tres categorías de urgencia.
    - **Pendiente.** `supabase-store.ts` y las funciones SQL no se probaron contra Supabase real; requiere T-12.

- [ ] **T-10 · CA-13, CA-16:** Resultado, denuncia y borrado.
  - Scope: `outcome`, `report` y `deleteConversations`, más la migración `supabase/migrations/20261126120000_create_pause_chat.sql` (tablas con RLS sin políticas y funciones solo para `service_role`).
  - Depends on: T-09.
  - Validation: tests del servicio y del controlador.
  - Result: parcial.
    - **Hecho.** Tests en verde con el almacén en memoria. Comprueban:
      - se guarda el resultado y un resultado desconocido da 400;
      - la denuncia marca solo respuestas propias;
      - el borrado elimina solo esa instalación;
      - `DELETE` con cuerpo funciona por HTTP.
    - **Pendiente.** Aplicar la migración y probarla en Supabase; requiere T-12.

- [ ] **T-11 · CA-02, CA-03, CA-14 (acción tuya: costo):** Set de evaluación de urgencias.
  - Scope: casos y un script en el servidor que mide aciertos contra el modelo real.
  - Depends on: T-09, T-12.
  - Validation: ejecutarlo con tu OK, porque gasta dinero.
  - Result: no empezado.

- [ ] **T-12 · — (acción tuya):** Configurar, aplicar la migración y desplegar.
  - Scope:
    - en Supabase: aplicar `20261126120000_create_pause_chat.sql` con `supabase db push` o el SQL Editor;
    - variables `ANTHROPIC_API_KEY`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`;
    - elegir el host de NestJS;
    - confirmar con Anthropic la retención de datos (ZDR);
    - poner la URL pública en `PAUSE_AGENT_PRODUCTION_URL` (`src/infrastructure/agent/pauseAgentApi.ts`);
    - opcional: borrar a mano las tablas viejas `user_activity` e `intervention_logs`, si existen en Supabase.
  - Depends on: T-10.
  - Validation: un turno real responde y se ve guardado en Supabase.
  - Result: en curso (2026-11-26).
    - Las tablas `pause_chat_*` existen en Supabase y la clave tiene rol `service_role`.
    - Las funciones no aparecen en PostgREST (`PGRST202`), y cada turno daba 500.
    - Agregué `notify pgrst, 'reload schema'` a la migración y el mensaje del error al log del servidor.
    - **Pendiente:** aplicar de nuevo la parte de funciones de la migración.

    Para probar en local, ver "Cómo probarlo ahora", al final.

## 5. Cliente y flujo

- [x] **T-13 · CA-06, CA-10, CA-12, CA-14:** Cliente HTTP del agente.
  - Scope: `src/infrastructure/agent/pauseAgentApi.ts` y `src/hooks/pauseContext.ts`.
  - Depends on: T-05, T-09.
  - Validation: `src/infrastructure/__tests__/pauseAgentApi.test.ts` y `src/hooks/__tests__/pauseContext.test.ts`.
  - Result: 6 tests en verde. Comprueban:
    - pasados 15 s, el error es `timeout`;
    - se distinguen `offline`, `server` y `closed`;
    - una respuesta mal formada da error;
    - el borrado solo confirma con la respuesta del servidor;
    - el contexto tiene exactamente las 5 claves, los minutos coinciden con Inicio y van solo las apps bloqueadas.

- [x] **T-14 · CA-02, CA-05, CA-07, CA-11, CA-15, CA-23:** Flujo de pausa.
  - Scope: `src/application/pauseFlow.ts` y `src/application/pauseChat.ts`.
  - Depends on: T-01, T-03, T-06, T-13.
  - Validation: `src/application/__tests__/pauseChat.test.ts`, con un `fetch` simulado.
  - Result: 13 tests en verde. Comprueban:
    - con urgencia se pausa, queda en el historial y se envía el resultado;
    - sin aceptación no hay ninguna llamada;
    - rechazar y confirmar pausa;
    - "pausar igual" funciona solo tras 3 respuestas y no hay 4.º envío;
    - sin red, o con 503, aparece el aviso y la confirmación;
    - cerrar con una urgencia en camino no pausa;
    - la pausa corta deja el sistema activo;
    - la denuncia se envía.

- [x] **T-15 · CA-04, CA-06, CA-07:** View models.
  - Scope: `src/hooks/usePauseRequest.ts` y `src/hooks/usePauseChat.ts`.
  - Depends on: T-14.
  - Validation: tests de pantalla en T-17 y T-18, que usan estos hooks.
  - Result: cubierto por `pauseScreens.test.tsx` y `screens.test.tsx` (ver abajo).

## 6. Interfaz

- [x] **T-16 · CA-10, CA-11, CA-19:** Consentimiento y confirmación.
  - Scope: `PauseConsentScreen`, `ConfirmPauseSheet`, las rutas en `RootNavigator` y las cadenas `agentConsent`.
  - Depends on: T-15.
  - Validation: `src/screens/__tests__/pauseScreens.test.tsx`.
  - Result: en verde. Sin la casilla no se puede aceptar; aceptar reemplaza la pantalla por el chat; "No acepto" recuerda el rechazo y pausa tras confirmar.

- [x] **T-17 · CA-01–CA-07, CA-16:** Pantalla del chat.
  - Scope: `PauseChatScreen`.
  - Depends on: T-15, T-16.
  - Validation: `pauseScreens.test.tsx`.
  - Result: 7 tests en verde. Comprueban:
    - abre con la pregunta y no deja enviar vacío;
    - "pausar igual" aparece solo tras la 3.ª respuesta y cierra el campo;
    - una urgencia pausa;
    - sin conexión, una confirmación pausa;
    - la pausa corta ofrece 10 min y deja el bloqueo activo;
    - cerrar no pausa;
    - la denuncia confirma el envío.
  - La región viva para el lector de pantalla está en el código; queda por verificarla con TalkBack en T-22.

- [x] **T-18 · CA-01, CA-08, CA-17, CA-18, CA-23:** Inicio y Ajustes.
  - Scope: `HomeScreen`, `SettingsScreen` y `useHome`.
  - Depends on: T-04, T-16, T-17.
  - Validation: `screens.test.tsx`.
  - Result: 7 tests nuevos en verde. Comprueban:
    - Pausar abre el chat sin pausar;
    - la primera vez lleva a la aceptación;
    - el rechazo recordado pide confirmar;
    - la pausa corta muestra "Pausa corta" y Activar la termina;
    - el interruptor no se apaga y abre el chat, también durante una pausa corta;
    - sin permisos no abre el chat.

    La lista esperada de Ajustes se amplió con las dos filas nuevas. Los tests existentes de apps, horario y emergencia siguen en verde (CA-17).

- [x] **T-19 · CA-13, CA-19, CA-21, CA-24:** Historial y privacidad del asistente.
  - Scope: `PauseHistoryScreen`, `pauseHistoryCopy.ts` y `AgentPrivacyScreen`.
  - Depends on: T-14, T-18.
  - Validation: `pauseScreens.test.tsx`.
  - Result: 5 tests en verde. Comprueban:
    - el historial muestra fecha, hora y resultado, sin mensajes, y avisa cuando está vacío;
    - borrar confirma "Borramos 2 conversaciones." y sin red muestra el error;
    - retirar la aceptación deja el estado `declined`.

## 7. Textos y Play

- [ ] **T-20 · Impacto en Play:** Textos legales y ficha.
  - Scope:
    - `es.ts`: `privacy`, con la nueva sección `agent`; `terms.control`; `settings.legalBody`;
    - `PrivacyScreen`;
    - `web/privacidad.html`, con la sección "Asistente antes de pausar" y la tabla de Data safety;
    - `store/ficha-play-es.md:43`.
  - Depends on: T-12, porque la retención confirmada puede cambiar el texto.
  - Validation: revisión de contenido por ti.
  - Result: textos redactados y tests de i18n en verde.
    - Tienen fecha de actualización 26 de noviembre de 2026, que hay que ajustar al publicar.
    - **Pendiente:** tu revisión. También la justificación legal de la retención sin plazo (D-16) y confirmar que Anthropic y Vercel cuentan como proveedores de servicio.

- [ ] **T-21 · Impacto en Play (acción tuya):** Declaraciones en Play Console.
  - Scope:
    - Data safety: mensajes, fitness, actividad de la app, identificador, cifrado y borrado;
    - revisión de la declaración de apps de salud;
    - vídeo de revisión con la aceptación y el rechazo.
  - Depends on: T-20.
  - Validation: captura o nota de lo enviado.
  - Result: no empezado.

## 8. Validación final

- [ ] **T-22 · CA-01, 02, 03, 05, 06, 07, 10, 13, 14, 15, 18, 20, 21, 23:** Pruebas en Android físico.
  - Scope: las filas manuales de la spec, en al menos un Samsung:
    - modo avión;
    - forzar cierre;
    - reinicio a los 2 min de una pausa de 10;
    - adelantar la hora;
    - revocar accesibilidad;
    - TalkBack en el chat.
  - Depends on: T-07, T-12, T-19.
  - Validation: una nota por criterio con fecha, dispositivo y resultado.
  - Result: no empezado. Necesita un teléfono físico y el servicio desplegado.

- [ ] **T-23 · Todos:** Cierre y regresión.
  - Scope:
    - en la app: `npm test`, `npm run typecheck`, `npm run lint` y `./gradlew assembleDebug`;
    - en el servidor: `npx jest`, `tsc`, `eslint` de `src/pause-chat` y `nest build`.
  - Depends on: T-01–T-22.
  - Validation: salida de los comandos y lista de CA con su evidencia.
  - Result: parcial. Los resultados de la última corrida están en "Comprobaciones", al final. **Pendiente:** T-11, T-12, T-21 y T-22.

## Cómo probarlo ahora

1. Servidor (en `D:\paso-a-paso-server`, rama `feat/pause-chat-spec`):
   - copia `.env.example` a `.env` y completa `ANTHROPIC_API_KEY`,
     `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`;
   - aplica `supabase/migrations/20261126120000_create_pause_chat.sql` en tu
     proyecto de Supabase;
   - `npm run start:dev`, que escucha en el puerto 3000.
2. App en modo debug (`npm start` y `npm run android`) con el teléfono o el
   emulador conectado: `adb reverse tcp:3000 tcp:3000`.
3. En la app, toca Pausar en Inicio: primero aparece la pantalla de
   aceptación y después el chat. Sin el servidor corriendo, la app muestra
   "asistente no disponible" y deja pausar tras confirmar.

## Comprobaciones

Última corrida (2026-11-26):

- **App (`D:\paso-a-paso`):**
  - `npx jest`: 33 suites y 229 tests en verde.
  - `npx tsc --noEmit`: código 0.
  - `npx eslint .`: 6 errores y 3 avisos, todos de antes, en `jest.setup.js`, `App.tsx`, `ui.tsx` y `MainTabs`. Los archivos nuevos no tienen avisos.
  - `./gradlew assembleDebug`: OK en la corrida anterior. Desde entonces no hubo cambios en `android/`.
- **Servidor (`D:\paso-a-paso-server`, rama `feat/pause-chat-spec`):**
  - `npx jest`: 3 suites y 29 tests en verde.
  - `npx tsc --noEmit -p tsconfig.json`: código 0.
  - `npx eslint "src/**/*.ts"`: sin errores, tras corregir de paso el formato y una promesa sin `void` en `main.ts`.
  - `npx nest build`: código 0.
  - La prueba de humo del build sin credenciales dio 400 con un cuerpo inválido y 500 con un turno válido sin Supabase.
  - Se quitaron `auth`, `activity` y `streaming`; sus rutas ahora dan 404.
- **Sin ejecutar:** la migración en Supabase, una llamada real a Claude y las pruebas en un teléfono (T-11, T-12 y T-22).

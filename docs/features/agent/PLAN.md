# PLAN: Conversación antes de pausar el bloqueo

**SPEC de referencia:** [docs/features/agent/SPEC.md](SPEC.md)
**Versión de la spec revisada:** estado Aprobada, 2026-11-26, más D-21, D-22, CA-23 y CA-24 añadidos durante el plan (sin commit todavía; `docs/features/` está sin seguimiento en git)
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

> Convención de este borrador: **Hecho** = comprobado en el repositorio o en
> la documentación oficial. **Propuesta** = sugerencia del agente, sin
> confirmar. **PENDIENTE (P-xx)** = decisión abierta; ver "Riesgos y
> decisiones pendientes". Las rutas marcadas *(nueva)* son propuestas.

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| `enableSystem(enabled)` | `src/application/runtime.ts` | Cambia `systemEnabled`, empuja la política nativa y resincroniza alarmas. Se reutiliza tal cual para aplicar la pausa indefinida (RF-15) y para Activar (RF-07). Deja de llamarse directamente desde Inicio y Ajustes al pausar. |
| `pushNativePolicy()` | `src/application/runtime.ts` | Construye `NativeLockPolicy` y la sincroniza. Hoy pasa `schedule.pauseUntilElapsedMs ?? 0` como pausa global; pasará la pausa corta. |
| `areBlockingPermissionsGranted`, `missingBlockingPermissions` | `src/domain/setupGate.ts`, `src/application/runtime.ts` | Deciden si faltan permisos de bloqueo. Se reutilizan para D-15 (sin chat si el sistema ya no puede bloquear). |
| `evaluateSchedule`, `blockStatus` | `src/domain/schedule.ts`, `src/domain/blockStatus.ts` | Estado del bloqueo para Inicio. `blockStatus` gana un caso de pausa corta. |
| `buildNativeLockPolicy`, `NativeLockPolicy.pauseUntilElapsedMs` | `src/domain/lockPolicy.ts`, `src/domain/models.ts` | El campo de pausa global ya existe en el contrato con nativo; se reutiliza para la pausa corta. |
| `NativePolicy.shouldBlock`, `PolicyStore.setPause` | `android/.../blocking/PolicyStore.kt` | Nativo ya no bloquea si `pauseUntilElapsedMs > elapsedRealtime`. Se añade una cota de seguridad (ver "Hechos que condicionan el plan"). |
| `PasoAlarms`, `ScheduleReceiver` | `android/.../schedule/PasoAlarms.kt`, `ScheduleReceiver.kt` | Alarmas con `ELAPSED_REALTIME_WAKEUP` y `AppBlocker.enforceForeground` al terminar una sesión (`SESSION_END`). Patrón a copiar para el fin de la pausa corta. |
| `BootReceiver` | `android/.../boot/BootReceiver.kt` | Al encender: `PasoAlarms.sync` y conteo de pasos. Se añade el fin de la pausa corta (D-18). |
| `persistence.ts` (`loadJson`, `persistJson`, `storageKeys`) | `src/infrastructure/persistence.ts` | Persistencia MMKV. `loadJson` devuelve el valor por defecto si falta la clave o el JSON está corrupto. Nuevas claves para consentimiento, historial y pausa corta. |
| Stores Zustand | `src/stores/*Store.ts` | Patrón de un store por tema. Se añaden stores nuevos sin tocar los existentes. |
| `HomeScreen`, `useHome` | `src/screens/HomeScreen.tsx`, `src/hooks/useHome.ts` | Botón Pausar/Activar (`toggleSystem`). Pausar pasa a pedir la pausa por el flujo nuevo; Activar sigue igual. |
| `SettingsScreen` (`SwitchRow` "Bloqueo activado") | `src/screens/SettingsScreen.tsx` | Apagar el interruptor pasa por el flujo nuevo; el interruptor es controlado, así que sigue encendido mientras dura el chat. Se añaden filas de Privacidad del asistente e Historial de pausas. |
| `AccessibilityDisclosure`, `SetupAccessibilityScreen` | `src/components/AccessibilityDisclosure.tsx`, `src/screens/setup/` | Patrón visual de disclosure con aceptación. Referencia para la pantalla de consentimiento (RF-11), que es aparte. |
| `LegalDocument`, `PrivacyScreen`, `TermsScreen` | `src/components/LegalDocument.tsx`, `src/screens/*` | Textos legales in-app; se actualizan las secciones de privacidad y "Tu control". |
| Navegación | `src/navigation/RootNavigator.tsx` | Stack nativo sobre tabs. Se registran las pantallas nuevas. |
| i18n | `src/i18n/locales/es.ts` | Todas las cadenas nuevas (`pauseChat`, `agentConsent`, `pauseHistory`, cambios en `privacy`, `terms`, `home`, `settings`). |
| Web pública | `web/privacidad.html`, `vercel.json`, `wrangler.toml` | La política pública. La web estática se publica en Vercel y en Cloudflare Pages (`web/` como raíz). |
| Ficha de Play | `store/ficha-play-es.md` (línea 43) | Dice que los datos "no se envían a un servidor"; hay que corregirlo. |
| Mocks de Jest | `jest.setup.js` | Mocks de MMKV, notifee y nativos. Se añade el mock de red del agente. |

**Convenciones y patrón de referencia:** capas de `AGENTS.md` (domain puro con
`Clock`; application orquesta; screens solo vía hooks y stores). Patrón de
referencia para la pausa corta: sesiones de desbloqueo (`unlockSession.ts`,
`SESSION_END`). Patrón para pantallas de texto puro: archivos hermanos
testeables (`*Copy.ts`). Tests en español con `MutableClock` y el almacén en
memoria.

### Hechos que condicionan el plan

Comprobados en el código; afectan a RF-13 y CA-15/CA-20:

1. **La pausa global nativa no es segura ante un reinicio.** `shouldBlock`
   compara `pauseUntilElapsedMs` con `elapsedRealtime`. Al reiniciar,
   `elapsedRealtime` vuelve a cero, así que un valor guardado antes del
   reinicio queda "en el futuro" y la pausa se alargaría durante días.
   `BootReceiver` no la borra. Viola D-18 si se reutiliza sin cambios.
2. **No hay alarma de fin de pausa.** Si la pausa termina con una app
   bloqueada en primer plano, nada reaplica el candado hasta el siguiente
   cambio de ventana. Las sesiones sí lo hacen (`SESSION_END`).
3. **En JS la pausa se ignora con el horario desactivado.**
   `evaluateSchedule` devuelve `always_on` antes de mirar
   `pauseUntilElapsedMs`, así que Inicio mostraría "bloqueando" durante una
   pausa corta. Además, hoy ningún código JS asigna
   `schedule.pauseUntilElapsedMs`: el campo existe pero no se usa.
4. **`android:allowBackup="false"`**: el identificador de instalación (ver
   "Datos y contratos") no se restaura en otro teléfono; al desinstalar se
   pierde, como dice RF-08.
5. **`loadJson` no fusiona valores por defecto**: devuelve lo guardado tal
   cual. Las claves nuevas no rompen datos existentes, pero un cambio de forma
   futuro necesitará migración explícita.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**Enfoque (Propuesta).** Las reglas que no dependen del modelo (cuándo abrir el
chat, el contador de 3 respuestas, las cuatro salidas, la pausa corta y su
fin) viven en `domain` y se prueban con `MutableClock`. El modelo solo decide
dos cosas por turno: el texto de la respuesta y si detectó urgencia. Así se
mantiene la regla de `DECISIONES-PUBLICACION-ANDROID.md` §3.1: el servicio de
accesibilidad sigue aplicando una política determinista, y el agente nunca
habla con nativo.

```
Inicio (Pausar) ─┐                         ┌─> enableSystem(false)  (salidas 1–4, RF-15)
Ajustes (switch) ┴─> requestPause(origin) ─┤
                     │ decidePauseRoute    ├─> confirmación (rechazo recordado / sin red)
                     │ (domain)            ├─> pantalla de consentimiento (RF-11)
                     │                     └─> PauseChatScreen
                     │                             │ usePauseChat → pauseChatStore
                     │                             │ pauseAgentApi (fetch, timeout)
                     │                             ▼
                     │                   paso-a-paso-server  
                     │                     ├─ valida, limita, guarda mensajes
                     │                     └─ Claude (salida estructurada:
                     │                        reply, urgent, suggestion)
                     └─> startShortPause(5|10) → pauseStore → pushNativePolicy
                                                   → PolicyStore + alarma de fin
```

**Recorrido de un turno.**

1. La persona envía texto. `usePauseChat` bloquea el envío mientras espera
   (sin duplicados) y añade el mensaje al store en memoria.
2. `pauseAgentApi` hace `POST` al servicio con: id de instalación, id de
   conversación, origen, contexto de RF-10 y el historial de la conversación.
   Timeout fijo (P-07).
3. El servicio valida la forma y los límites, llama al modelo con salida
   estructurada y guarda **solo** el mensaje de la persona, la respuesta y el
   id de respuesta (D-20). El contexto no se escribe en ningún almacenamiento.
4. Respuesta `{ messageId, reply, urgent, suggestion }`.
   - `urgent: true` → la app aplica la salida 1 al instante
     (`enableSystem(false)`), registra el historial y avisa al servicio del
     resultado.
   - Si no, se muestra la respuesta; `suggestion` habilita el botón de la
     alternativa (usar minutos → `UseMinutesSheet` existente; pausa corta →
     elegir 5 o 10).
5. El contador de respuestas de la persona lo lleva la app (domain). Al llegar
   a 3 sin urgencia aparece "pausar igual" (RF-04).
6. Error, sin red o timeout → aviso de asistente no disponible y confirmación
   (salida 3, RF-05).

**Servicio propio (Confirmado, ajustado durante la implementación).** El
servicio vive en el repositorio existente `paso-a-paso-server` (NestJS 11,
Supabase), en el módulo `src/pause-chat`, y no dentro de este repositorio. Ese
servidor ya tenía un agente de intervención que exigía cuentas; por decisión
de la persona, el servidor se adaptó a esta spec y no al revés. Usa el SDK
oficial `@anthropic-ai/sdk` y lee la clave del proveedor y la de Supabase de
variables de entorno; la app no lleva ningún secreto.

- **Rutas:** `POST /pause-chat/turn`, `POST /pause-chat/outcome`,
  `POST /pause-chat/report` y `DELETE /pause-chat/conversations`. No usan el
  `AuthGuard` del servidor: la instalación se identifica con su id aleatorio.
- **Base de datos (cambia P-02):** Supabase Postgres, la del servidor
  existente, en lugar de una base del Marketplace de Vercel. La migración
  `supabase/migrations/20261126120000_create_pause_chat.sql` crea tres tablas
  con RLS sin políticas (solo la service role accede) y tres funciones SQL:
  guardar un turno en una transacción, marcar una denuncia y sumar el
  contador de límites.
- **Alojamiento:** PENDIENTE de elegir al desplegar (T-12). NestJS corre como
  servidor Node (`npm run start:prod`); Vercel lo admite, igual que cualquier
  host de Node. El agente de intervención anterior (`src/agent`) se quitó, en
  la rama `feat/pause-chat-spec`.
- **Módulos anteriores quitados:** `auth` (cuentas), `activity` (subía pasos y
  minutos a Supabase) y `streaming` (chat libre) se quitaron del servidor a
  pedido de la persona. Contradecían "sin cuentas" y la política de
  privacidad. Ahora el servidor solo expone `/pause-chat`, y `SupabaseService`
  usa solo la service role.

- **Modelo (Confirmado, P-01):** Claude Opus 5.5 (`claude-opus-5-5`) con el
  SDK oficial. Notas técnicas comprobadas en la referencia del SDK:
  - el razonamiento no se puede desactivar; la profundidad se controla con
    `output_config.effort`. Propuesta: `low`, adecuado para chat y menor
    latencia, a medir con el set de evaluación;
  - salida estructurada con `output_config.format`;
  - el campo `stop_reason: "refusal"` se trata como error (RF-05). Además,
    por defecto se activa el respaldo del servidor
    (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`). Así,
    si el modelo rechaza un mensaje por sus filtros de seguridad, la misma
    llamada se reintenta con otro modelo en lugar de dejar a la persona sin
    respuesta. Se puede quitar si prefieres que un rechazo vaya directo al
    aviso de no disponible;
  - `max_tokens` bajo, porque las respuestas son cortas, y prompt de sistema
    fijo con caché.
- **Protección (Confirmado, P-03):** solo límites. Se aplican:
  - límite por `installationId` y por IP;
  - tope de 3 mensajes de la persona por conversación;
  - longitud máxima por mensaje.

  No hay Play Integrity por ahora; se añade si aparece abuso.

**Pausa corta (Propuesta).** Estado nuevo `shortPause` en un store persistido,
con inicio en reloj de pared y en reloj monotónico y duración. `domain` calcula
el fin:
- si `elapsedMs` actual es menor que el de inicio, hubo un reinicio y la pausa
  terminó (D-18), a diferencia de las sesiones, que caen al reloj de pared;
- el fin se envía a nativo como `NativeLockPolicy.pauseUntilElapsedMs`;
- nativo añade una alarma `SHORT_PAUSE_END` que llama a
  `AppBlocker.enforceForeground` (hecho 2);
- `BootReceiver` borra la pausa global con `PolicyStore.setPause(0)`, y
  `shouldBlock` ignora una pausa cuyo fin queda más de 10 minutos por delante
  (hecho 1, defensa si el broadcast de arranque llega tarde);
- `blockStatus` devuelve un caso nuevo de pausa corta antes de evaluar el
  horario (hecho 3). Inicio muestra "Pausa corta" y "El bloqueo vuelve a las
  {hora}", con Activar para terminarla antes (RF-07).

**Confirmado (P-05):** durante una pausa corta, Inicio muestra Activar y no
Pausar. Apagar el interruptor de Ajustes abre el chat, igual que con el
sistema activo, y `decidePauseRoute` trata la pausa corta como sistema
activo. Si el chat termina en una salida que pausa, se borra la pausa corta y
se aplica `enableSystem(false)`. Si propone otra pausa corta, la nueva
reemplaza a la anterior y no se suman.

El campo `schedule.pauseUntilElapsedMs` y `pauseUntilWallMs` se dejan como
están: no se usan hoy y quitarlos es un cambio no pedido.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

| Módulo | Existe / nuevo | Responsabilidad y cambios | Dependencias afectadas |
| --- | --- | --- | --- |
| App React Native (`src/`) | Existente | Pantallas, flujo de pausa, estado local, cliente HTTP del agente. | Pasa a depender, solo en `infrastructure`, del servicio propio por HTTP. |
| Android nativo (`android/`) | Existente | Pausa corta reiniciable, alarma de fin, borrado al arrancar. | Ninguna nueva. |
| Servicio del agente (repo `paso-a-paso-server`, `src/pause-chat`) | Existente, adaptado | API de turnos, resultado, denuncia y borrado; llamada al modelo; almacenamiento de mensajes. | `@anthropic-ai/sdk`, una base de datos (P-02). La app no importa nada de `server/`. |

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `src/domain/pauseFlow.ts` *(nueva)* | Crear | `decidePauseRoute` (inmediato por permisos, confirmación por rechazo, consentimiento, chat); `canPauseAnyway(userTurns)`; tipos de salida y de resultado. | RF-01, RF-04, RF-12, D-15 |
| `src/domain/shortPause.ts` *(nueva)* | Crear | Crear pausa de 5 o 10 min, restante, fin por reinicio, fin en `elapsedMs`. | RF-13 |
| `src/domain/pauseHistory.ts` *(nueva)* | Crear | Entradas `{ atWallMs, outcome }`, alta y orden. | RF-16 |
| `src/domain/blockStatus.ts` | Modificar | Caso `short_pause` con hora de fin. | RF-13 |
| `src/domain/models.ts`, `defaults.ts` | Modificar | Tipos nuevos; sin cambios en `UserSettings`. | RF-13, RF-16 |
| `src/application/pauseFlow.ts` *(nueva)* | Crear | `requestPause(origin)`, `applyPauseOutcome`, `startShortPause`, `endShortPause`, envío del resultado al servicio. | RF-01, RF-05, RF-12, RF-13, RF-15 |
| `src/application/runtime.ts` | Modificar | `pushNativePolicy` pasa el fin de la pausa corta; `bootstrap` limpia una pausa corta vencida. | RF-13 |
| `src/infrastructure/agent/pauseAgentApi.ts` *(nueva)* | Crear | Cliente HTTP con timeout y errores tipados (`offline`, `timeout`, `server`). Única pieza que conoce la URL del servicio. | RF-05, RF-08, RF-10, RF-14 |
| `src/infrastructure/installationId.ts` *(nueva)* | Crear | Id aleatorio por instalación, persistido. | RF-08 |
| `src/infrastructure/persistence.ts` | Modificar | Claves `pause`, `agentConsent`, `installationId`. | RF-12, RF-13, RF-16 |
| `src/stores/pauseStore.ts` *(nueva)* | Crear | Pausa corta e historial, persistidos. | RF-13, RF-16 |
| `src/stores/agentConsentStore.ts` *(nueva)* | Crear | `unknown` / `accepted` / `declined`, persistido. | RF-11, RF-12 |
| `src/stores/pauseChatStore.ts` *(nueva)* | Crear | Conversación en curso, en memoria (sobrevive a recrear la pantalla, no al cierre del proceso). | Tabla mobile de la spec |
| `src/hooks/usePauseChat.ts`, `usePauseRequest.ts` *(nuevas)* | Crear | View models del chat y del pedido de pausa. | RF-01–RF-06 |
| `src/screens/PauseChatScreen.tsx` *(nueva)* | Crear | Chat: burbujas, envío, indicador de espera, denuncia, alternativas, "pausar igual", aviso de no disponible. | RF-02–RF-06, RF-14 |
| `src/screens/PauseConsentScreen.tsx` *(nueva)* | Crear | Consentimiento con casilla, botón y enlace a privacidad. | RF-11, RF-12 |
| `src/screens/PauseHistoryScreen.tsx` *(nueva)*, `pauseHistoryCopy.ts` *(nueva)* | Crear | Lista con fecha, hora y resultado. | RF-16 |
| `src/screens/AgentPrivacyScreen.tsx` *(nueva)* | Crear | Aceptar o retirar el envío; borrar conversaciones con confirmación. | RF-08, RF-12 |
| `src/components/ConfirmPauseSheet.tsx` *(nueva)* | Crear | Confirmación única (sin red, sin aceptar, rechazo recordado). | RF-05, RF-12 |
| `src/screens/HomeScreen.tsx`, `blockStatusCopy.ts` | Modificar | Pausar → `requestPause('home')`; copia de pausa corta. | RF-01, RF-13 |
| `src/screens/SettingsScreen.tsx` | Modificar | Apagar → `requestPause('settings')`; filas nuevas. | RF-01, RF-12, RF-16 |
| `src/navigation/RootNavigator.tsx` | Modificar | Registrar las cuatro pantallas nuevas (chat y consentimiento como modales). | RF-01, RF-11 |
| `src/i18n/locales/es.ts` | Modificar | Cadenas nuevas y textos legales. | Todos |
| `src/screens/PrivacyScreen.tsx`, `TermsScreen.tsx`, `web/privacidad.html` | Modificar | Política y términos ("Tu control"). | Impacto en Play |
| `store/ficha-play-es.md` | Modificar | Corregir la frase de la línea 43. | Impacto en Play |
| `android/.../blocking/PolicyStore.kt` | Modificar | Cota de 10 min en `shouldBlock`. | RF-13 |
| `android/.../schedule/PasoAlarms.kt`, `ScheduleReceiver.kt` | Modificar | Alarma `SHORT_PAUSE_END`. | RF-13 |
| `android/.../boot/BootReceiver.kt` | Modificar | `PolicyStore.setPause(0)` antes de `PasoAlarms.sync`. | RF-13, D-18 |
| `paso-a-paso-server/src/pause-chat` | Crear (y quitar `src/agent`) | Ver "Datos y contratos". | RF-03, RF-08, RF-10, RF-14 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida (Propuesta):**
  - `POST /pause-chat/turn`. Entrada:
    - `installationId`, `conversationId` (UUID que crea la app);
    - `origin`: `home` o `settings`;
    - `context`: `balanceMinutes`, `stepsToday`, `stepsForNextMinutes`, `blockedApps` (nombres visibles) y `schedule` (resumen legible);
    - `text`: solo el mensaje nuevo de la persona. **Ajuste durante la implementación:** en lugar de que la app mande el historial, el servidor lo reconstruye con lo que guardó. Así la app no puede inventar respuestas del agente ni saltarse el tope de 3 mensajes, y sale del teléfono menos de lo previsto. En `paso-a-paso-server` las rutas son `/pause-chat/...`, sin el prefijo `/v1`.

    Salida: `{ messageId, reply, urgent, suggestion }`, donde `suggestion` es `use_minutes`, `walk`, `short_pause` o `null`.
  - `POST /pause-chat/outcome`: `{ installationId, conversationId, outcome }`. Valores de `outcome`: `urgent`, `pause_anyway`, `alternative_minutes`, `alternative_walk`, `short_pause_5`, `short_pause_10`. "Agente no disponible" no llega al servidor. Una conversación sin resultado guardado cuenta como abandono.
  - `POST /pause-chat/report`: `{ installationId, messageId }` → `204`.
  - `DELETE /pause-chat/conversations` con `installationId` en el cuerpo → `{ deleted }`.
  - La salida del modelo usa **salida estructurada** (`output_config.format` con esquema JSON) con `reply`, `urgent` y `suggestion`. El servicio valida el JSON; si no valida o hay `refusal`, responde error y la app aplica RF-05.
- **Identificadores, relaciones y restricciones:**
  - `installationId` es aleatorio, de 128 bits, y se genera en el teléfono. No es el Android ID ni el id de publicidad. Sirve de credencial para borrar.
  - Una conversación pertenece a una instalación; un mensaje pertenece a una conversación.
  - **Confirmado (P-04):** tras la tercera respuesta de la persona, el agente
    responde una última vez y el campo de texto se cierra. Quedan "pausar
    igual", la alternativa propuesta o cerrar. El servidor rechaza un cuarto
    mensaje de la persona en la misma conversación.
  - **Confirmado (P-07):** máximo 500 caracteres por mensaje. La app no deja
    enviar más y el servidor lo rechaza. La espera máxima de la respuesta es
    de 15 s; pasado ese tiempo se aplica RF-05.
- **Origen de los datos mostrados y transformaciones:** el contexto sale de los stores existentes (créditos, actividad, apps, horario) en el momento de enviar. Así los minutos que menciona el agente coinciden con Inicio (CA-14). El texto de la respuesta se muestra tal cual, sin Markdown.
- **Persistencia, consultas y actualizaciones:**
  - **Confirmado (P-06):** el historial guarda los últimos 90 días. Las entradas más viejas se descartan al cargar y al añadir una nueva, con el reloj de pared, porque es un dato de visualización y no una regla de bloqueo.
  - En el teléfono (MMKV): `paso.pause` guarda `{ shortPause, history }`, `paso.agentConsent` guarda el estado del consentimiento y `paso.installationId` guarda el id. La conversación en curso no se persiste.
  - En el servidor: tabla de conversaciones `{ id, installationId, createdAt, outcome }` y tabla de mensajes `{ id, conversationId, role, text, createdAt, reported }`. No se guarda ni se registra en logs el contexto (CA-22). Los logs del alojamiento no deben incluir cuerpos de petición.
- **Convivencia entre datos locales y remotos:**
  - El historial de pausas es solo local (RF-16) y no se sincroniza.
  - Borrar en el servidor no toca el historial local.
  - Retirar el consentimiento no borra nada en el servidor (RF-12).
- **Compatibilidad y migraciones de datos existentes:**
  - Las claves son nuevas, así que no hay migración.
  - Si falta una clave, se usa el valor por defecto: consentimiento `unknown`, historial vacío y sin pausa corta.
  - Un JSON corrupto cae al valor por defecto (comportamiento existente de `loadJson`), con un test.
  - `NativeLockPolicy` no cambia de forma; solo de origen del valor.
- **Contratos con el código nativo:**
  - Sin métodos nuevos en los módulos.
  - `pauseUntilElapsedMs` pasa a significar "fin de la pausa corta".
  - Nativo añade la cota de 10 min, la alarma `SHORT_PAUSE_END` y el borrado al arrancar.
  - Si falta la política o está corrupta, nativo no bloquea; ese comportamiento existente no cambia.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de MOBILE_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:**
  - `requestPause(origin)` devuelve una ruta: `immediate`, `confirm`, `consent` o `chat`. El hook navega o muestra la hoja según la ruta.
  - El chat y el consentimiento se abren como modales del stack.
  - Volver atrás desde el chat no aplica ninguna salida (RF-06).
  - El interruptor de Ajustes sigue ligado a `systemEnabled`, así que no se apaga hasta que se aplica una salida (CA-01).
- **Conservación y restauración del estado:**
  - `pauseChatStore` vive fuera de los componentes: rotar la pantalla o pasar a segundo plano no pierde la conversación.
  - Si el proceso muere, se pierde la conversación y el contador vuelve a cero (tabla mobile de la spec).
  - La pausa corta y el historial son persistentes.
- **Ejecución, concurrencia y cancelación de operaciones:**
  - Solo hay un turno en vuelo a la vez.
  - Cerrar el chat aborta la petición (`AbortController`) y descarta la respuesta tardía.
  - Si llega `urgent: true` después de que la persona cerró el chat, no se pausa (RF-06).
- **Errores, reintentos y prevención de duplicados:**
  - No hay reintento automático de turnos, para no duplicar mensajes ni costos. El error lleva a la salida 3 (RF-05), con la opción de seguir intentando enviar.
  - El envío del resultado, la denuncia y el borrado sí se reintentan en segundo plano una vez; si fallan, se informa sin bloquear.
  - El borrado solo muestra éxito cuando el servidor lo confirma (CA-13). Sin red muestra error.
- **Otras consideraciones mobile aplicables y su solución:**
  - Accesibilidad:
    - `accessibilityLiveRegion` en el último mensaje del agente;
    - etiquetas en "pausar igual", 5/10 minutos, denuncia y confirmación;
    - área táctil mínima;
    - el estado nunca depende solo del color.
  - Teclado: se reutiliza `KeyboardScrollView`.
  - Texto grande: las burbujas ajustan su altura.
  - iOS: `requestPause` en iOS no tiene nada que pausar (no hay bloqueo), así que el flujo no se monta.
  - Plus: el flujo no consulta el entitlement (RF-09).

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- **App:** ninguna dependencia nueva.
  - Las peticiones usan `fetch` de React Native.
  - El id de instalación usa `crypto.getRandomValues` si Hermes en RN 0.87 lo expone. No lo encontré en `node_modules/react-native/Libraries`, así que hay que verificarlo al implementar. Si no existe, se añade un método `randomId()` al módulo nativo existente `PasoClock`, con `java.util.UUID`; no hace falta una librería.
  - La URL base del servicio va en una constante de `infrastructure/agent`; no es un secreto.
- **Servicio (`paso-a-paso-server`):** sin dependencias nuevas; usa las que ya tenía: `@anthropic-ai/sdk` 0.125.0, `@supabase/supabase-js` y NestJS. Variables: `ANTHROPIC_API_KEY`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Nunca van en el repositorio.
- **Modelo:** Claude Opus 5.5 (P-01, ver "Solución propuesta").
- **Protección contra abuso:** solo límites (P-03).
- **Retención del proveedor (a verificar):** para declarar pasos, apps y horario como efímeros, hay que confirmar con Anthropic la retención de datos de la API. Por ejemplo, si la cuenta puede tener retención cero (ZDR) para Opus 5.5 y bajo qué acuerdo. Si no se consigue, se declaran como recogidos.

**Impacto en Google Play (permisos del manifiesto, disclosures, política de privacidad, Data safety y declaraciones):**

- **Manifiesto:** sin cambios. `INTERNET` ya está declarado, y `allowBackup="false"` ya está.
- **Accesibilidad:** sin cambios. El agente no lee ni recibe datos del servicio.
- **Contenido generado por IA:** verificado en la ayuda de Play Console (política "AI-Generated Content"). Las apps que generan contenido con IA deben permitir denunciarlo sin salir de la app, y usar esas denuncias para moderar. RF-14 lo cubre. Además se pide un filtro de salida: el esquema estructurado limita la forma de la respuesta, y el system prompt limita el tema. Es una propuesta; hay que documentar cómo se revisan las denuncias.
- **Data safety:** verificado en la ayuda de Play Console.
  - El **procesamiento efímero** exige que el dato viva solo en memoria y solo para atender esa petición. Aun así, el dato se declara en el formulario, aunque no se muestre en la ficha.
  - Pasos, apps y horario pueden ir como efímeros solo si **ni el servicio ni el proveedor del modelo** los retienen. Depende de la retención que ofrezca Anthropic para la cuenta (ver "Retención del proveedor").
  - Un **proveedor de servicios** que procesa por cuenta del desarrollador no cuenta como "compartido". El proveedor del modelo y el alojamiento encajan si sus términos lo garantizan; hay que verificar sus términos.
  - Hay que declarar:
    - "Mensajes de la app" como recogidos y almacenados, para funcionalidad, analítica y desarrollo;
    - fitness (pasos) y actividad de la app (apps bloqueadas, horario) como recogidos y procesados de forma efímera, si la retención del proveedor lo permite;
    - "Identificadores de dispositivo u otros" por el id de instalación;
    - cifrado en tránsito y posibilidad de pedir el borrado.
- **Datos de salud:** la política de Health Connect pide consentimiento explícito antes de compartir datos de salud con terceros. Paso no usa Health Connect, sino el sensor con `ACTIVITY_RECOGNITION`. No encontré una regla específica para ese permiso. Antes de publicar, hay que revisar la declaración de apps de salud en Play Console; ese paso es manual y queda como tarea de publicación. La pantalla de consentimiento (RF-11) nombra los pasos de forma explícita.
- **Textos:** se reescriben la política de privacidad web e in-app y los términos, y se corrige la ficha (`store/ficha-play-es.md:43`). Hay que añadir la pantalla de consentimiento y el rechazo al vídeo de revisión. La justificación de la retención sin plazo (D-16) queda como riesgo legal, en "Riesgos".

Fuentes: [AI-Generated Content](https://support.google.com/googleplay/android-developer/answer/13985936?hl=en),
[Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en),
[Health permissions](https://support.google.com/googleplay/android-developer/answer/12991134?hl=en).

## Subagentes

<!-- Indica si hacen falta subagentes y, si es así, la responsabilidad acotada
de cada uno (por ejemplo, revisar código Kotlin o explorar el repositorio).
No supongas que la delegación es necesaria ni que está disponible. -->

No se necesitan para implementar: el cambio es secuencial y comparte archivos
(stores, `runtime.ts`, `es.ts`). Propuesta opcional, si están disponibles al
implementar:

- un revisor de Kotlin, solo para los cambios de `PolicyStore`, `PasoAlarms`,
  `ScheduleReceiver` y `BootReceiver`;
- un revisor de seguridad, solo para `paso-a-paso-server/src/pause-chat`: validación de entrada,
  secretos, logs sin contexto y borrado por id.

Ninguno escribe código; sus hallazgos se aplican en esta sesión.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

Tests propuestos (nuevos salvo indicación): `src/domain/__tests__/pauseFlow.test.ts`,
`shortPause.test.ts`, `pauseHistory.test.ts`, `blockStatus.test.ts` (existente, ampliado),
`src/application/__tests__/pauseFlow.test.ts`, `src/screens/__tests__/PauseChatScreen.test.tsx`,
`paso-a-paso-server/src/pause-chat/*.spec.ts` (jest del servidor).

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Unit `decidePauseRoute` → `chat`; test de pantalla: Pausar y switch no cambian `systemEnabled`. Manual: app bloqueada con el chat abierto. | Jest; Android físico | Tests en verde; nota de prueba manual |
| CA-02 | Unit de aplicación: `urgent: true` → `systemEnabled=false` + historial. Prueba manual con el modelo real: 3 motivos urgentes. | Jest con API simulada; servicio real | Tests; transcripción de las 3 pruebas |
| CA-03 | Prueba manual con el modelo real: motivos no urgentes (aburrimiento, redes, pago, trámite). Recomendado: un set de evaluación pequeño en `server/` con casos urgentes y no urgentes. | Servicio real | Resultado del set; Inicio en "bloqueando" |
| CA-04 | Unit `canPauseAnyway(0..3)`; test de pantalla del botón. | Jest | Tests |
| CA-05 | Unit de aplicación + manual con espera > 1 h. | Jest; dispositivo | Tests; nota manual |
| CA-06 | Unit de `pauseAgentApi`: offline, 5xx y timeout → error tipado; test de pantalla del aviso. Manual en modo avión. | Jest; dispositivo | Tests; nota manual |
| CA-07 | Test: cerrar el chat con petición en vuelo no pausa. Manual: forzar cierre y reiniciar. | Jest; Android físico | Tests; nota manual |
| CA-08 | Regresión: Activar sigue llamando a `enableSystem(true)` sin chat. | Jest | Test |
| CA-09 | Unit: `decidePauseRoute` no recibe el plan; test con Plus activo y sin él. | Jest | Test |
| CA-10 | Test: con consentimiento `unknown` no se llama a la API. Manual: observar el tráfico (proxy o logs del servicio) antes de aceptar. | Jest; dispositivo + servicio | Test; logs sin peticiones |
| CA-11 | Test: rechazar → sin llamadas → confirmación → pausa. | Jest | Test |
| CA-12 | Unit del constructor de contexto: claves exactas. Test del servicio: el cuerpo aceptado no admite claves extra. | Jest; tests del servidor | Tests |
| CA-13 | Test de integración del servicio contra una base de prueba: borrar elimina todo lo de esa instalación y una conversación nueva se guarda. Manual con la app. | Base de datos de prueba | Tests; nota manual |
| CA-14 | Unit: el contexto usa el saldo del store de créditos. Manual: con saldo y sin saldo. | Jest; servicio real | Test; transcripción |
| CA-15 | Unit con `MutableClock`: fin por tiempo monotónico; adelantar el reloj de pared no lo alarga. Manual: app abierta, app cerrada y hora adelantada. | Jest; **Android físico** | Tests; nota manual |
| CA-16 | Test del servicio: la denuncia marca el mensaje. Test de pantalla del aviso. | Jest; tests del servidor | Tests |
| CA-17 | Regresión: los tests existentes de apps, horario y emergencia siguen en verde; no llaman a `requestPause`. | Jest | Tests |
| CA-18 | Unit `decidePauseRoute` con permisos faltantes → `immediate`. Manual: revocar accesibilidad. | Jest; Android físico | Test; nota manual |
| CA-19 | Unit: `declined` → `confirm`; tras aceptar en Ajustes → `chat`. | Jest | Test |
| CA-20 | Unit: `elapsedMs` < inicio → pausa terminada. Manual: reiniciar a los 2 min de una pausa de 10. | Jest; **Android físico** | Test; nota manual |
| CA-21 | Unit de historial y copia; test de persistencia con el almacén en memoria; manual en modo avión. | Jest; dispositivo | Tests; nota manual |
| CA-22 | Test del servicio: tras un turno, las tablas no contienen las claves del contexto. Revisión de la configuración de logs. | Tests de `server/` | Tests; nota de configuración |
| CA-23 | Unit `decidePauseRoute` con pausa corta en curso → `chat`; test de pantalla de Ajustes. | Jest | Tests |
| CA-24 | Unit de `pauseHistory` con `MutableClock`: entrada de hace 91 días descartada, la de ayer se conserva. | Jest | Test |

**Comprobaciones de regresión:**
- Tests existentes de `runtime`, `lockPolicy`, `schedule`, `blockStatus`, `startUnlock` y `spendMinutes`.
- Revisión manual de que una sesión de desbloqueo sigue terminando con `SESSION_END`.

**Comandos verificados para compilar y ejecutar tests:**
- Raíz: `npm test`, `npm run typecheck`, `npm run lint`.
- Desde `android/`: `./gradlew assembleDebug`.
- En `paso-a-paso-server`: `npx jest`, `npx tsc --noEmit -p tsconfig.json`, `npx eslint "src/pause-chat/**/*.ts"` y `npx nest build`.

**Pruebas en dispositivo, emulador o simulador:** CA-01, CA-07, CA-15, CA-18 y
CA-20 necesitan un **Android físico** (accesibilidad, alarmas y reinicio). Hay
que probar al menos un Samsung, por la variación de accesibilidad.

**Limitaciones del entorno:** desde aquí no se puede reiniciar un teléfono,
revocar accesibilidad ni medir alarmas reales. Las pruebas con el modelo real
(CA-02, CA-03, CA-14) necesitan el servicio desplegado y una clave del
proveedor. Quedan como pendientes en `TASKS.md` hasta que se ejecuten.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. **Domain:** `pauseFlow`, `shortPause`, `pauseHistory` y el caso nuevo de `blockStatus`. Comprobación: tests de domain en verde.
2. **Persistencia y stores:** claves, `pauseStore`, `agentConsentStore`, `pauseChatStore` e `installationId`. Comprobación: tests de carga por defecto y con JSON corrupto.
3. **Pausa corta en nativo:** cota, alarma y borrado al arrancar, más el cambio en `pushNativePolicy`. Comprobación: `assembleDebug` y prueba manual de CA-15 y CA-20.
4. **Servicio en `paso-a-paso-server`:** contrato, validación, límites, modelo y almacenamiento en Supabase. Comprobación: tests del servicio y despliegue de prueba. Aprovisionar la base y configurar la clave son acciones tuyas o con tu confirmación explícita.
5. **Cliente y flujo:** `pauseAgentApi`, `application/pauseFlow` y los hooks. Comprobación: tests de aplicación con la API simulada.
6. **UI:** consentimiento, chat, confirmación, Inicio, Ajustes, historial y privacidad del asistente. Comprobación: tests de pantalla, lint y typecheck.
7. **Textos legales y de Play:** `es.ts`, `web/privacidad.html` y `store/ficha-play-es.md`. Comprobación: revisión de contenido por la persona.
8. **Validación en dispositivo:** las filas manuales de la tabla. Se registran en `TASKS.md`.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:**
  - *Pausa global reutilizada sin protección ante reinicio* (hecho 1). Se mitiga con el borrado al arrancar, la cota de 10 min y el test de CA-20.
  - *Endpoint público sin cuentas.* Cualquiera puede llamarlo y generar costo. Medidas confirmadas (P-03): límites por instalación y por IP, tope de 3 mensajes por conversación y longitud máxima. Riesgo aceptado: sin Play Integrity, un script puede rotar ids de instalación. Se vigila el gasto en el servicio y se añade Integrity si hace falta.
  - *Urgencias mal clasificadas por el modelo.* Las salidas fijas (D-04) acotan el daño. Se propone un set de evaluación con casos de las tres categorías y contraejemplos (trámite, pago), que se ejecuta antes de cada cambio de prompt o modelo.
  - *Retención sin plazo (D-16)* frente a la minimización de datos, sobre todo si el mensaje menciona la salud. El plan no la cambia; la redacción de la política tiene que justificarla. Es una revisión legal pendiente de la persona y no bloquea el código.
  - *Ephemeral en Data safety depende del proveedor.* Si el proveedor retiene las entradas, pasos, apps y horario deben declararse como "recogidos" sin la etiqueta de efímero.
  - *Tablas viejas en Supabase.* `user_activity` e `intervention_logs` pueden tener datos de las versiones con cuentas. El código ya no las usa; si existen en el proyecto de Supabase, conviene borrarlas a mano.
  - *Costo del modelo en plan gratis.* Queda acotado por el tope de 3 mensajes; el gasto se mide en el servicio.
- **Decisiones pendientes:**
  - Resueltas:
    - **P-01:** Claude Opus 5.5.
    - **P-02:** primero Vercel Functions y Postgres del Marketplace; al implementar se reemplazó por el servidor existente `paso-a-paso-server` (NestJS y Supabase), con el host por elegir.
    - **P-03:** solo límites.
    - **P-04:** el campo se cierra tras la tercera respuesta.
    - **P-05:** apagar el interruptor durante una pausa corta abre el chat. Anotado en la spec como D-21.
    - **P-06:** el historial guarda los últimos 90 días. Anotado en la spec como D-22.
    - **P-07:** 15 s de espera y 500 caracteres por mensaje.
  - Abiertas: ninguna de diseño técnico.
  - Quedan dos verificaciones externas, que no bloquean el plan:
    - la retención de datos que ofrece Anthropic para la cuenta (Data safety);
    - la revisión manual de la declaración de salud en Play Console antes de publicar.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

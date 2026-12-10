# Decisiones de publicación en Google Play — Paso a Paso

Este archivo explica **por qué** se tomó cada cambio respecto a la auditoría técnica y a las políticas vigentes de Google Play (User Data, AccessibilityService API, permisos sensibles, Health apps, Foreground Services y Data safety). No sustituye el formulario de Play Console, pero contiene el texto que debe coincidir con el comportamiento real de la app.

Fecha de las decisiones: 28 de agosto de 2026.

---

## 1. Criterio general

No se reescribió la arquitectura. La auditoría lo desaconsejaba y el modelo de producto es defendible en Play:

> El usuario elige qué apps limitar. Paso a Paso detecta si una de esas apps pasa a primer plano y, si no hay sesión vigente, muestra su propio candado. Los pasos generan créditos. Los créditos compran tiempo. Nada de eso requiere leer el contenido de otras apps.

Play no aprueba “que funcione”. Aprueba que el uso de APIs sensibles sea **el mínimo necesario**, esté **explicado dentro de la app**, coincida con **Data safety / declaraciones** y no engañe al usuario.

Por eso las decisiones se agrupan en cuatro frentes:

1. Reducir superficie (permisos, flags, polling, pantallas duplicadas).
2. Hacer robusto lo que el producto promete (pasos, overlay, política).
3. Dejar una sola autoridad por tipo de estado (sensor, diario, créditos, política).
4. Documentar y pedir consentimiento de forma que un revisor de Play pueda grabar el flujo.

---

## 2. Lo que se mantiene y por qué

### 2.1. Lista explícita `blockedPackages`

`NativePolicy.shouldBlock()` solo bloquea paquetes que el usuario añadió. Play mira si una app de “monitoreo” actúa de forma indiscriminada. Una lista opt-in es la justificación más clara de que el usuario controla el alcance.

### 2.2. `canRetrieveWindowContent="false"`

Es la prueba técnica de que Accessibility no se usa para leer UI de terceros. Debe permanecer, y ahora está alineado con:

- la descripción del servicio en `strings.xml`;
- el disclosure a pantalla completa;
- la política de privacidad in-app;
- `isAccessibilityTool="false"`.

### 2.3. Accessibility como único detector de primer plano

Play pide usar la API de menor alcance cuando baste. Usage Stats no sustituye a Accessibility: tiene latencia y no entrega el evento en el momento del cambio de ventana. Accessibility sí. Por eso **no** se eliminó Accessibility.

`PACKAGE_USAGE_STATS` se **eliminó** el 2026-12-09 (`docs/features/permisos-onboarding/`). En la práctica solo se consultaba antes del primer evento de Accessibility tras arrancar el proceso, y para cerrar el aviso de ayuda de Samsung; no cubría eventos de ventana perdidos, que era su justificación. Pedirlo como obligatorio no se sostenía ante el principio de menor alcance y añadía fricción a la configuración. Coste aceptado: si una sesión expira justo después de reiniciarse el proceso, antes de cualquier cambio de app, el rebloqueo espera al siguiente cambio de ventana.

### 2.4. `SYSTEM_ALERT_WINDOW`

Se conservó. El candado tiene que cubrirse sobre la app bloqueada. `LockActivity` no es fiable como único mecanismo: el sistema puede no dejar lanzar una Activity desde segundo plano. El overlay es el medio proporcional al propósito declarado: **mostrar el candado de Paso a Paso**, no anuncios.

### 2.5. `ACTIVITY_RECOGNITION`

El producto es “pasos → créditos → tiempo”. Ese permiso coincide con la política de apps de salud/fitness. El conteo es diario (se reinicia a medianoche) y no depende de que el bloqueo esté activo. El aviso de seguimiento es una notificación normal, deslizable; ocultarla no detiene el conteo.

### 2.6. `SystemClock.elapsedRealtime()` para sesiones

Un usuario puede cambiar fecha y hora. Las sesiones de desbloqueo no pueden depender del reloj civil. Se mantiene. Las pausas temporales también pueden anclarse a `elapsedRealtime` (`pauseUntilElapsedMs`).

### 2.7. `CreditLedger` como autoridad económica

La UI no calcula saldo por su cuenta. `startUnlock` consume primero y solo entonces crea o extiende sesión. Nunca se concede más tiempo del crédito gastado.

### 2.8. Fallback seguro si el JSON de política está corrupto

`systemEnabled = false` y `lockModeActive = false`. Ante un estado ilegible, no se bloquea el teléfono. Play y el usuario salen ganando: un fallo interno no se convierte en un bloqueo inesperado.

---

## 3. Políticas de Google Play que condicionaron el trabajo

### 3.1. AccessibilityService API (Help Center: uso del API y permisos sensibles)

Reglas aplicadas:

- **No** marcar `isAccessibilityTool="true"`. Play enumera explícitamente las apps de monitoreo, automatización y bienestar como **no** elegibles. Mentir en ese flag es motivo de rechazo o suspensión.
- Disclosure **dentro de la app**, en el flujo normal, **antes** de abrir Ajustes de accesibilidad.
- Consentimiento afirmativo (casilla + botón), no un texto escondido en la política de privacidad.
- El disclosure de Accessibility **no se mezcla** con overlay ni actividad física.
- El uso debe ser una regla determinista (“si X, entonces Y”), no un agente que decide solo. `GLOBAL_ACTION_HOME` se mantiene porque es exactamente eso: app seleccionada + sin sesión → volver al inicio. Play permite automatización basada en reglas estáticas definidas por el usuario.
- Hay que completar la declaración en Play Console y subir un vídeo del disclosure.

### 3.2. User Data / Data safety

Todo dato obtenido con permisos restringidos es personal/sensible. La app:

- no vende datos;
- no comparte con terceros los datos de permisos restringidos (pasos, apps, paquete en primer plano);
- los guarda en el dispositivo, salvo lo que se envía al asistente si la persona lo acepta (ver `docs/features/agent`);
- explica cada permiso en contexto.

Desde la analítica de uso (`docs/features/analitica-uso`), la app envía a Google Analytics para Firebase pantallas e hitos de un catálogo cerrado, sin nombres de paquetes, sin pasos ni minutos, sin identificador de publicidad (`AD_ID` y `ACCESS_ADSERVICES_*` se quitan del manifiesto) y nunca desde la pantalla de bloqueo. Google actúa como proveedor de servicios: en la propiedad de Analytics hay que apagar el uso compartido de datos con Google y las señales de Google, y poner la conservación en 14 meses. La persona puede apagarla en Ajustes → Datos de uso.

Hay que publicar una URL de política de privacidad (HTML público, no PDF). El texto in-app de `PrivacyScreen` es la fuente de esa URL.

### 3.3. Health apps

`ACTIVITY_RECOGNITION` entra en el formulario de apps de salud. Hay que declarar la función de actividad física / recompensas de bienestar, no “la app no tiene funciones de salud”.

### 3.4. Foreground services

Ya no hay un FGS de salud. El sensor se registra en el proceso de la app / AccessibilityService. En Play Console **no** declarar un foreground service `health` si el manifiesto ya no lo incluye.

### 3.5. Permisos no usados

Play pregunta por cada permiso del manifiesto. `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` no se pedía en la UI (el método nativo abría la pantalla genérica de batería, que **no** requiere ese permiso). Se eliminó para no tener que justificar un privilegio que el producto no usa.

---

## 4. Decisiones técnicas (auditoría → cambio)

### 4.1. Overlay dinámico — prioridad alta

**Problema:** `LockOverlayWindow.show()` copiaba `stepsToday` y `stepsForNextUnlock` y no los volvía a pintar.

**Decisión:** el overlay guarda referencias a los `TextView` y `updateProgress()` recalcula el texto desde `StepStore` (pasos en vivo) y `PolicyStore.display` (cuántos faltan según el último snapshot de JS). El recálculo es:

```
pasos mostrados  = max(pasos nativos de hoy, snapshot JS)
faltan           = max(0, faltaban_en_snapshot − (nativos − snapshot))
```

**Por qué:** el candado es una representación del estado, no una foto. Si el usuario camina con el overlay visible, tiene que ver progreso. Si no, el producto parece roto y el revisor no puede completar el flujo “camina → ves los pasos subir”.

Se limita a ~700 ms para no redibujar cada evento de `TYPE_STEP_DETECTOR`.

### 4.2. Overlay principal, `LockActivity` solo como fallback — prioridad alta

**Problema:** se llamaba a overlay **y** a `LockActivity`. Además, `LockActivity.onCreate()` quitaba el overlay. Dos UIs, comportamiento distinto según OEM.

**Decisión:**

1. Si hay permiso de superposición y `addView` funciona → solo overlay.
2. Si no → `LockActivity` (UI React Native).
3. `LockActivity` ya no destruye el overlay al crearse.

**Por qué:** menos componentes en el camino crítico de bloqueo, menos carreras, y una historia única para Play: “el candado es una ventana de Paso a Paso, no una inyección en la app de terceros”.

No se eliminó `LockActivity` del todo. En dispositivos sin overlay concedido, o si `addView` falla, el usuario seguiría viendo la app bloqueada sin explicación. El fallback existe por esa razón concreta, no “por si acaso”.

### 4.3. Unificar detección de primer plano — prioridad alta

**Problema:** Accessibility hacía polling de Usage Stats cada 900 ms **y** `StepCounterService` volvía a consultar Usage Stats cada 1.200 ms.

**Decisión:**

- **Primario:** `TYPE_WINDOW_STATE_CHANGED` en `AppMonitorService`. Ahí se marca el instante en `ForegroundWatch`.
- **Reaplicar sin cambio de ventana:** cada 5 s, `AppMonitorService` reaplica la política al último paquete visto por Accessibility (sesión expirada, inicio del horario). Desde el 2026-12-09 ya no hay respaldo de Usage Stats (ver §2.3).
- `StepTracker` **ya no vigila** el primer plano. Solo cuenta pasos y, si el overlay está visible, pide un refresco.

**Por qué:** el polling duplicado gastaba CPU/batería, multiplicaba `consider()` y podía disparar dos bloqueos a la vez. Play y Android miran el abuso de APIs sensibles y el consumo en segundo plano.

También se quitó `typeWindowsChanged` y flags de Accessibility que sugerían inspección de vistas (`flagReportViewIds`, `flagRetrieveInteractiveWindows`, `flagIncludeNotImportantViews`). El servicio ahora pide solo `typeWindowStateChanged` + `flagDefault`. Menos capacidad = declaración más creíble.

Se añadieron `canPerformGestures="false"`, `canTakeScreenshot="false"` y `canRequestFilterKeyEvents="false"` para dejar por escrito que no se pulsan UIs ajenas ni se capturan pantallas.

### 4.4. `FLAG_KEEP_SCREEN_ON`

**Decisión:** se eliminó.

**Por qué:** el candado no necesita forzar la pantalla encendida. Eso parece un overlay agresivo, gasta batería y no está justificado en la ficha.

### 4.5. Conteo `TYPE_STEP_COUNTER` vs `TYPE_STEP_DETECTOR` — crítico

**Problema:** se trataban como el mismo sensor. Un cambio de fuente o un reset del contador hardware podía inflar el diario.

**Decisión:** `StepStore` distingue `counter` y `detector` y **ancla de nuevo** (no acredita delta) cuando:

- es la primera muestra;
- el contador baja (reset del sensor);
- cambió el tipo de sensor;
- `elapsedRealtime` retrocede (reinicio del dispositivo);
- cambia el día civil (el acumulado de hoy parte de cero).

Tope nativo de 80.000 pasos/día, alineado con la validación JS.

**Por qué:** el producto vende tiempo a cambio de pasos. Un salto de 50.000 → 12 tras un reboot no puede convertirse en créditos. La validación JS ya rechazaba resets; el nativo tiene que hacer lo mismo porque el overlay lee `stepsToday` local.

`TYPE_STEP_COUNTER` sigue siendo preferido: es acumulativo y sobrevive mejor a que el proceso muera. `TYPE_STEP_DETECTOR` es el respaldo en hardware sin contador.

### 4.6. Una fuente de verdad por capa — crítico

| Dato | Autoridad | No es autoridad |
| --- | --- | --- |
| Contador crudo del sensor | `StepStore.sensorCounter` | UI, ledger |
| Pasos de hoy validados | `DailyActivity` (JS, vía `syncActivity`) | `StepStore.stepsToday` |
| Créditos | `CreditLedger` | pantallas que “estiman” minutos |
| Política de bloqueo | `PolicyStore` con mutaciones atómicas | JSON tocado desde varios sitios |

`AndroidActivityProvider` envía **`sensorCounter`**, no `stepsToday` nativo, a `syncActivity`. El nativo `stepsToday` solo alimenta el overlay cuando JS no está visible.

**Por qué:** dos diarios de pasos divergen. El overlay puede mostrar un número en vivo ligeramente distinto del diario validado (el nativo no aplica el filtro de ritmos imposibles). Eso es aceptable: el overlay es feedback inmediato; los créditos salen solo de la capa validada.

### 4.7. Actividad manual

**Decisión:** se confirma como regla de producto, no como bug.

`shouldCreditRecordingMethod('manual') === false`

El diario puede sumar pasos; el ledger no. El usuario no puede teclear 10.000 pasos y comprarse Instagram.

**Por qué:** Play (salud) y el propio diseño anti-trampa. Si algún día se conecta Health Connect, hay que seguir ignorando `recordingMethod === manual`.

### 4.8. Sesión ya vigente

**Decisión:** **extender**. Si Instagram ya tiene 3 minutos y el usuario compra 5, quedan 8, no se tiran los 3 ni se bloquea el botón.

**Por qué:** había que elegir una sola regla. Impedir la compra es peor UX. Reemplazar desperdicia crédito ya pagado. Extender es coherente con “el ledger es dinero y el tiempo se suma”.

### 4.9. Carreras en `PolicyStore`

**Decisión:** un `synchronized` alrededor de lecturas/escrituras y métodos `setLockMode`, `setBlockedPackages`, `setSession`, `removeSession`, `setPause`. JS sigue pudiendo sustituir el JSON completo (`saveJson`), que es su snapshot de autoridad, pero ya no se pisa un `lockModeActive` nativo a mitad de un `put`.

**Por qué:** el receptor de alarma escribe `lockModeActive` mientras la UI escribe sesiones. Un JSON único sin lock pierde actualizaciones.

### 4.10. Pausas y reloj

`evaluateSchedule` consulta primero `pauseUntilElapsedMs` y después `pauseUntilWallMs`. Las pausas de “N minutos” deben usar elapsed. El horario civil (“a las 08:00”) sigue usando reloj de pared, porque es la hora del día que el usuario configuró.

### 4.11. Permisos del manifiesto

| Permiso | Decisión | Motivo |
| --- | --- | --- |
| `ACTIVITY_RECOGNITION` | Mantener | Núcleo: pasos → créditos |
| `FOREGROUND_SERVICE` / `_HEALTH` | **Eliminar** | El conteo ya no usa un FGS |
| `POST_NOTIFICATIONS` | Mantener | Avisos de horario de bloqueo |
| `SYSTEM_ALERT_WINDOW` | Mantener | Candado sobre la app elegida |
| `PACKAGE_USAGE_STATS` | **Eliminar** (2026-12-09) | No cubría eventos perdidos; ver §2.3 |
| `RECEIVE_BOOT_COMPLETED` | Mantener | Rearrancar el contador si el sistema estaba activo |
| `SCHEDULE_EXACT_ALARM` | Mantener | Activar el modo bloqueo a la hora configurada; si se deniega, el código ya cae a alarma inexacta |
| `INTERNET` | Mantener | Runtime de React Native; **no** se usa para enviar pasos ni listas de apps |
| `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` | **Eliminar** | No había flujo de producto que lo pidiera |

`SCHEDULE_EXACT_ALARM` no se exige para activar el bloqueo. Es opcional: sin él el horario puede retrasarse. Se explica en Ajustes.

`QUERY_ALL_PACKAGES` **no** se añade. El listado usa `MAIN`/`LAUNCHER` y un conjunto finito de paquetes conocidos.

### 4.12. Disclosures in-app

Play exige un disclosure de Accessibility **separado** de cualquier otro dato sensible, en el uso normal de la app, con consentimiento afirmativo, **antes** de abrir Ajustes.

Desde el 2026-12-09 (`docs/features/permisos-en-contexto/`) los permisos ya no se piden en la configuración inicial, sino **en contexto**: al tocar «Activar» en «Hoy» (o el interruptor de Ajustes) con permisos pendientes, se abre la pantalla de Permisos. En ella, «Activar» en Accesibilidad muestra la explicación **a pantalla completa y sola** (texto completo, casilla «He leído esta explicación y acepto el uso del servicio de accesibilidad.», «Aceptar y abrir ajustes») antes de abrir Ajustes; «Ahora no» la cierra sin abrir nada y se puede reabrir. La casilla se refiere a la explicación, no a unos términos: Play no acepta que aceptar unos términos valga como consentimiento para un permiso sensible. Eso cubre el vídeo de Play del flujo de rechazo.

El mismo modal se usa si el permiso se revocó después.

Overlay y movimiento se piden en la misma pantalla de Permisos, cada uno con una explicación **antes** del diálogo del sistema o de Ajustes. No se dispara `ACTIVITY_RECOGNITION` al entrar en la pantalla. En Android 13+ la explicación de movimiento avisa de que también se piden notificaciones (opcionales). Si Android ya no muestra el diálogo de movimiento (rechazo definitivo), la app lo explica y abre la ficha de la app en Ajustes.

### 4.13. Política de privacidad in-app

Play pide política de privacidad en la ficha **y** texto o enlace dentro de la app. Se añadió `PrivacyScreen` con el mismo contenido que debe publicarse en una URL HTTPS.

### 4.14. Orden del onboarding

El flujo anterior (horario → apps → todos los permisos juntos) no era el más defendible:

- Play pide pedir permisos **en contexto**. Sin lista de apps, Accessibility parece vigilancia genérica.
- El disclosure de Accessibility **no puede ir mezclado** con otros de datos sensibles.
- Los diálogos runtime no deben saltar solos al abrir una pantalla.

Orden actual (desde el 2026-12-09):

1. **Propósito** — qué hace la app y que los datos se quedan en el teléfono.
2. **Apps** — el usuario fija el alcance de lo que se observará.
3. **Horario** — cuándo se aplica el bloqueo a esa lista.
4. **Pasos** — el usuario decide cuántos pasos valen 1 minuto y cuál es su objetivo diario. No hay un umbral impuesto.

Al terminar se abre «Hoy» con el bloqueo apagado. Los términos de uso de los datos del asistente de pausa no se muestran aquí: aparecen en el chat al tocar «Enviar» por primera vez, antes de enviar nada; si no se aceptan, la pausa se hace tras confirmar. Los permisos se piden al activar el bloqueo (§4.12); al volver con Accesibilidad, superposición y Actividad física concedidas, el bloqueo se enciende solo.

Pedir el horario antes que las apps no viola una cláusula concreta, pero debilita el relato de “solo miramos lo que tú elegiste”. Por eso se invirtió.

---

## 5. Qué hay que hacer todavía en Play Console (manual)

El código no puede enviar el formulario. Al crear la ficha, usar **exactamente** este comportamiento:

### 5.1. Declaración de Accessibility (no es herramienta de accesibilidad)

- ¿Por qué usáis el API? **App functionality**.
- ¿Recogéis o compartís datos personales con Accessibility? **No** (solo se usa el package name en el dispositivo para aplicar la lista del usuario; no se envía).
- Vídeo obligatorio: abrir la app → pantalla de propósito → elegir apps → horario → **elegir cuántos pasos valen un minuto y el objetivo diario** → «Hoy» → «Activar» → Permisos: Actividad física y superposición (cada explicación) → «Activar» en Accesibilidad → **pantalla completa de Accessibility** (scroll lento de todo el texto) → casilla → «Aceptar y abrir ajustes» → activar el servicio en Ajustes → volver → bloqueo activo. Incluir «Ahora no» en Accessibility y reabrir la explicación. Hay que volver a grabarlo: el vídeo anterior mostraba la explicación en la configuración inicial.

Texto corto para “feature que requiere Accessibility”:

> Detectar el paquete de la aplicación en primer plano, compararlo con las apps que el usuario eligió limitar y, si corresponde, volver al inicio y mostrar la pantalla de bloqueo de Paso a Paso. El servicio no lee el contenido de otras apps (`canRetrieveWindowContent=false`) y no es una herramienta de accesibilidad (`isAccessibilityTool=false`).

### 5.2. Health apps

Declarar función de **actividad física / fitness / recompensas de bienestar**. No marcar “la app no ofrece funciones de salud”.

Permiso: `ACTIVITY_RECOGNITION` — contar pasos para generar créditos de tiempo de desbloqueo, en beneficio directo del usuario.

### 5.3. Foreground service

No se declara un FGS. El conteo de pasos no usa un servicio en primer plano. El aviso de seguimiento es una notificación normal, no anclada.

### 5.4. Data safety (resumen)

| Tipo | Recogido | Compartido | Uso | Cifrado en tránsito | Usuarios pueden borrar |
| --- | --- | --- | --- | --- | --- |
| Fitness (pasos) | Sí, en el dispositivo; se envían al asistente si se acepta, sin guardarse | No | Funcionalidad de la app | Sí (HTTPS) | Sí, borrando datos/desinstalando |
| Mensajes en la app (chat con el asistente) | Sí, si se acepta el asistente; se guardan en el servidor | No | Funcionalidad, analítica propia y desarrollo | Sí | Sí, desde Ajustes → Privacidad del asistente |
| Apps instaladas / actividad de apps (paquete en primer plano y lista elegida) | Sí, en el dispositivo; la lista se envía al asistente si se acepta. El paquete en primer plano nunca sale | No | Funcionalidad | Sí | Sí |
| Actividad en la app: interacciones (pantallas, funciones) | Sí, a Google Analytics para Firebase como proveedor de servicios, salvo que se apague | No | Analítica | Sí | Sí, apagándola (borra los datos locales y reinicia el id); en el servidor se borran a los 14 meses |
| Identificadores del dispositivo u otros (id aleatorio de instalación del asistente; id de instalación de Firebase) | Sí; nunca el identificador de publicidad | No | Funcionalidad (asistente) y analítica | Sí | Sí |
| Información financiera: historial de compras (plan de Paso Plus y precio, del evento automático de Firebase) | Sí, a Google Analytics para Firebase, salvo que se apague | No | Analítica | Sí | Sí, apagándola; en el servidor se borran a los 14 meses |
| Ubicación aproximada (Firebase la deriva de la IP enmascarada; no guarda la IP) | Sí, salvo que se apague | No | Analítica | Sí | Sí, apagándola; en el servidor se borran a los 14 meses |

No hay cuenta ni publicidad. La única analítica de terceros es Google Analytics para Firebase, como se describe en §3.2 y en `web/privacidad.html` (sección «Datos de uso»).

**Declaración en Play Console (cargada el 2026-12-10, pendiente de enviar a revisión con la versión 2.1):** recopila datos, cifrados en tránsito; no permite crear cuentas ni usar cuentas externas; no ofrece un método para pedir el borrado. Tipos declarados, todos **recopilados, no compartidos, no efímeros, opcionales (Ajustes → Datos de uso) y para Estadísticas**: ubicación aproximada, historial de compras, interacciones en la app y dispositivo u otros IDs. No se declaran los datos del asistente porque la build de release no tiene servidor (`PAUSE_AGENT_PRODUCTION_URL` vacío) y no envía nada; cuando se configure, hay que agregar mensajes en la app, información de actividad física y apps instaladas.

### 5.5. Política de privacidad (URL)

El HTML público de privacidad y términos está en `web/privacidad.html` (sitio estático, sin cookies ni analítica). La landing de producto vive en `web/index.html`. Sube la carpeta `web/` a cualquier hosting HTTPS (Vercel, Cloudflare Pages, Netlify, GitHub Pages) y pega `https://TU-DOMINIO/privacidad` (o `/privacidad.html`) en:

- Play Console → Política de privacidad;
- Data safety.

El texto coincide con la pantalla `Privacidad` de la app.

### 5.6. Ficha de Play Store

El texto vigente de la ficha está en `store/ficha-play-es.md`. Nombre en Play: **Paso a Paso - Limita tu Scroll** (el nombre en el teléfono sigue siendo «Paso a Paso»). La ficha habla solo de bloquear apps, recuperar el tiempo perdido y caminar para desbloquear. El uso del servicio de accesibilidad y de los permisos se explica dentro de la app (disclosure a pantalla completa), en la declaración de Play Console y en la política de privacidad, no en la descripción.

Categoría recomendada: **Productividad** o **Salud y bienestar**, siendo honestos de que hay un componente de actividad física.

---

## 6. Flujo de extremo a extremo que debe poder demostrarse

1. Instalación y apertura.
2. Propósito de la app.
3. El usuario elige las apps a limitar.
4. El usuario elige el horario.
5. El usuario elige cuántos pasos valen 1 minuto y su objetivo diario.
6. «Hoy» con el bloqueo apagado.
7. «Activar» → pantalla de Permisos: Actividad física y superposición, cada uno con su texto y consentimiento.
8. «Activar» en Accesibilidad → explicación exclusiva a pantalla completa, casilla, activación en el sistema. Si rechaza, el bloqueo sigue apagado y puede repetir la explicación.
9. Al volver con los tres permisos, el bloqueo se enciende solo.
10. Abrir una app de la lista → HOME → candado de Paso a Paso con el nombre de esa app.
11. Caminar → los pasos del candado se actualizan.
12. Gastar créditos → sesión por esa app → la app se puede usar.
13. Al expirar, vuelve a bloquearse.
14. Ningún contenido de Instagram/YouTube/etc. es leído, guardado ni enviado.

Si este vídeo y las declaraciones coinciden con el código, la revisión tiene una base sólida. Si se cambia el uso de Accessibility, hay que volver a enviar el formulario.

---

## 7. Resumen de riesgo residual

- Google puede seguir rechazando Accessibility en apps de bloqueo; la mitigación es honestidad (`isAccessibilityTool=false`), mínimo privilegio y vídeo claro. No hay alternativa pública equivalente.
- Algunos OEM restringen sensores en segundo plano. El `TYPE_STEP_COUNTER` acumulativo reduce el problema; no lo elimina.
- El HTML de la política está en `web/`; falta publicarlo en una URL HTTPS y completar Play Console.
- Hay que firmar el AAB de release con un keystore propio (el `build.gradle` de release sigue usando el debug keystore).

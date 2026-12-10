# SPEC: Conversación antes de pausar el bloqueo

**Estado:** Aprobada <!-- Borrador | En revisión | Aprobada -->

> **Modificada (2026-12-09):** RF-11 y RF-12 cambian según
> `docs/features/permisos-en-contexto/SPEC.md` (RF-03, RF-04): «Pausar» abre
> directamente el chat y los términos de uso de los datos aparecen al tocar
> «Enviar», antes de enviar nada. Si no se aceptan, la pausa se hace tras
> confirmar; la próxima vez que envíe sin aceptarlos, los vuelve a ver.

<!-- PARA LA PERSONA
Copia esta plantilla como SPEC.md en una carpeta de la funcionalidad.
Pide al agente que la complete contigo usando MOBILE_GUIDELINES.md.
SPEC.md define qué debe cumplirse; PLAN.md desarrolla cómo implementarlo;
TASKS.md organiza los pasos de ejecución.
-->

<!-- PARA EL AGENTE
- Lee las instrucciones del proyecto y MOBILE_GUIDELINES.md. Inspecciona el
  repositorio para comprobar el comportamiento actual. Si falta la guía, pide su ubicación.
- Completa esta spec con la persona: investiga lo comprobable y consulta las
  decisiones pendientes. Haz pocas preguntas por vez y actualiza las respuestas.
- No inventes requisitos ni exclusiones. Distingue propuestas de decisiones
  confirmadas y marca como PENDIENTE lo que aún no esté resuelto.
- Aplica las consideraciones mobile relevantes sin ampliar el alcance automáticamente.
- No incluyas diseño de clases, tablas, componentes, archivos o algoritmos:
  esos detalles pertenecen a PLAN.md. Sí registra restricciones explícitas del pedido.
- Mantén el documento breve y proporcional a la funcionalidad. Conserva los comentarios.
- Un documento completo no está aprobado automáticamente. Solicita aprobación
  antes de marcarlo como Aprobada. No implementes durante esta etapa.
-->

> Convención de este borrador: **Confirmado** = lo dijo la persona o se comprobó
> en el repositorio. **Propuesta** = sugerencia del agente, sin confirmar.
> **PENDIENTE** = decisión abierta (ver "Decisiones pendientes", `D-xx`).

## Qué construimos y para quién

<!-- Qué necesidad resolvemos, quién tiene esa necesidad y qué podrá hacer.
Describe el objetivo en lenguaje de producto. -->

**Confirmado (pedido):** hoy el bloqueo se puede apagar con un toque, justo en
el momento de más tentación. Queremos que pausarlo no sea inmediato: antes de
aplicar el cambio, un chat con un agente le hace preguntas a la persona,
intenta persuadirla de mantener el bloqueo y, si el motivo es urgente, lo
pausa sin poner trabas.

Para quién: personas que usan Paso a Paso para limitar sus apps y que, en un
impulso, quieren saltarse su propio límite. La persona conserva siempre el
control final (ver RF-04).

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

Comprobado en el repositorio:

- **Inicio:** cuando el estado es "bloqueando", hay un botón **Pausar** que
  desactiva el sistema al instante, sin confirmación. El estado pasa a
  "Bloqueo en pausa / Tus apps están libres" y aparece **Activar**. La pausa
  dura hasta que la persona toca Activar.
- **Ajustes:** el interruptor **Bloqueo activado** hace lo mismo, también sin
  confirmación.
- **Ajustes → Desbloqueo de emergencia:** abre una app elegida durante
  15 minutos. Descuenta de tu saldo y, si no alcanza, crea los minutos que
  faltan. Está disponible en el plan gratis. Los ajustes guardan un valor de
  "1 desbloqueo de emergencia por día", pero **hoy no se aplica ningún límite
  diario**.
- **Otras formas de aflojar el bloqueo:** quitar apps de la lista y cambiar el
  horario (ambas inmediatas). Revocar accesibilidad o superposición en Ajustes
  del sistema, o desinstalar Paso, no se puede impedir con APIs públicas
  (`docs/PLATAFORMA.md`, "Evasión").
- **Sin servidor:** la app funciona sin red ni cuenta. La política de
  privacidad (`web/privacidad.html` y la pantalla in-app) afirma que no hay
  servidor propio y que el permiso de Internet no se usa para enviar datos. La
  única dependencia de red es Google Play Billing.
- **Plan gratis / Plus:** el bucle caminar → créditos → desbloqueo es gratis;
  Plus quita límites de apps, horarios e historial.

Comportamientos que deben conservarse:

- Los términos de uso prometen que la persona **puede pausar y desactivar el
  sistema** ("Tu control"). La conversación añade fricción, pero no puede
  quitar esa posibilidad.
- Quitar apps, cambiar el horario y el desbloqueo de emergencia siguen
  funcionando como hoy (D-02).
- Reactivar el bloqueo es inmediato.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

En adelante, **"pausar el sistema"** designa cualquiera de las dos acciones de
RF-01.

- **RF-01 (Confirmado, D-02):** el chat se abre **solo** al intentar pausar el
  sistema, con cualquiera de estas dos acciones:
  1. **Pausar** en Inicio.
  2. Apagar **Bloqueo activado** en Ajustes.

  La pausa solo se aplica cuando la conversación termina con un resultado que
  la permite (ver "Datos y reglas de negocio"). Con el sistema ya pausado no
  hay nada que pausar, así que no aparece el chat. **Confirmado (D-15):** si
  faltan permisos de bloqueo (accesibilidad o superposición revocados) y el
  sistema ya no puede bloquear, apagar el interruptor no abre el chat: se
  apaga al instante, como hoy.
- **RF-02 (Confirmado, D-06):** el agente pregunta el motivo e intenta
  persuadir a la persona de no pausar el sistema. Puede proponer tres
  alternativas:
  - **usar minutos que ya tienes** en la app que quieres abrir, si hay
    saldo;
  - **caminar lo que falta**: cuántos pasos faltan para ganar los minutos
    necesarios;
  - **una pausa corta** de 5 o 10 minutos, tras la cual el bloqueo se
    reactiva solo (RF-13).

  No propone el desbloqueo de emergencia de una app como alternativa.
- **RF-03 (Confirmado, D-03, D-12):** si el motivo es urgente, el agente pausa
  el sistema sin poner trabas. La urgencia la detecta el agente a partir de lo
  que escribe la persona; no hay un botón de emergencia aparte. Cuentan como
  urgencia tres tipos de motivo:
  - **salud y seguridad**, propia o de otra persona (problema de salud,
    accidente, riesgo o crisis);
  - **personas a cargo** que necesitan contactarte (hijos, familiares,
    personas dependientes);
  - **trabajo o estudio impostergable**, con plazo inmediato, que solo se
    puede hacer desde una app bloqueada.

  Los trámites, pagos, transporte o citas **no** cuentan como urgencia: ante
  ellos el agente intenta persuadir como ante cualquier otro motivo.
- **RF-04 (Confirmado, D-04):** la persona nunca queda atrapada: tras
  **3 respuestas** suyas sin que el agente detecte urgencia, aparece la opción
  de pausar igualmente, aunque el agente no la haya convencido.
- **RF-05 (Confirmado, D-07):** si el agente no puede responder (sin
  conexión, error del servicio, espera excesiva), la persona ve un aviso de
  que el asistente no está disponible y puede pausar tras **confirmarlo** una
  vez.
- **RF-06 (Confirmado):** la persona puede abandonar la conversación en
  cualquier momento; si lo hace, el sistema sigue activo.
- **RF-07 (Confirmado):** reactivar el bloqueo sigue siendo inmediato y no pasa
  por la conversación.
- **RF-08 (Confirmado, D-08, D-16, D-19):** las conversaciones se guardan en
  el servidor **sin fecha de borrado automático** y se usan para:
  - revisar denuncias;
  - detectar fallos del agente (por ejemplo, urgencias mal clasificadas);
  - mejorar el agente;
  - elaborar estadísticas (por ejemplo, cuántas conversaciones terminan en
    urgencia, alternativa o "pausar igual").

  La persona puede borrar todas las suyas con un botón dentro de la app
  (propuesta: en Ajustes → Privacidad) y ve la confirmación de que se
  borraron. Como no hay cuentas, el borrado se asocia a la instalación: si
  desinstalas sin borrar, las conversaciones quedan en el servidor y ya no
  puedes borrarlas desde la app. **Confirmado (D-20):** de cada conversación
  se guardan solo los mensajes y su resultado (urgencia, alternativa aceptada,
  "pausar igual", abandono). Los datos de contexto de RF-10 (pasos, saldo,
  apps, horario) se usan para responder y no se guardan.
- **RF-09 (Confirmado, D-05):** el agente es igual para el plan gratis y para
  Paso Plus: mismas acciones, mismo límite de respuestas, sin funciones
  exclusivas.
- **RF-10 (Confirmado, D-01, D-11):** el agente es un modelo de lenguaje en
  la nube. La conversación necesita conexión. Salen del teléfono hacia el
  servicio propio y el proveedor del modelo:
  - el texto que escribe la persona;
  - desde dónde se pidió la pausa (Inicio o Ajustes);
  - el saldo de minutos y los pasos de hoy;
  - la lista de apps bloqueadas;
  - el horario de bloqueo.
- **RF-11 (Confirmado, D-13):** antes de la primera conversación, la persona
  ve una pantalla exclusiva que explica qué datos se envían (RF-10), a quién,
  para qué y cuánto tiempo se guardan (RF-08), con enlace a la política de
  privacidad, una casilla y un botón para aceptar. Esta pantalla no se mezcla
  con el disclosure de accesibilidad.
- **RF-12 (Confirmado, D-13, D-17):** si la persona no acepta, no se envía
  nada y la pausa se aplica tras una confirmación, igual que sin conexión
  (RF-05). **El rechazo se recuerda:** en los siguientes intentos no vuelve a
  aparecer la pantalla de aceptación ni el chat; se pausa directamente tras
  confirmar. La persona puede cambiar su decisión en Ajustes → Privacidad
  (aceptar o retirar la aceptación). Confirmado: retirar la aceptación no
  borra lo ya guardado; para eso está el botón de borrado de RF-08.
- **RF-13 (Confirmado, D-06, D-18):** cuando el agente propone la pausa corta,
  la persona elige **5 o 10 minutos**. El bloqueo se pausa entero durante ese
  tiempo y vuelve a activarse solo, sin que la persona haga nada, aunque la
  app esté cerrada o se cambie la hora del sistema. **Confirmado (D-18):** si
  el teléfono se reinicia durante la pausa corta, al encender el bloqueo ya
  está activo y la pausa corta se da por terminada. No hay máximo de pausas
  cortas al día (D-09). **Confirmado (D-21, durante el plan):** si durante
  una pausa corta la persona apaga **Bloqueo activado** en Ajustes para
  pausar del todo, se abre la conversación, igual que con el sistema activo.
- **RF-14 (Confirmado, D-14):** cada respuesta del agente tiene una opción
  para denunciarla. La denuncia marca esa respuesta en el servidor para
  revisión; la persona ve que su denuncia se envió.
- **RF-15 (Confirmado, D-10):** cuando la conversación termina permitiendo la
  pausa (urgencia, "pausar igual", agente no disponible o consentimiento no
  aceptado), la pausa dura como hoy: hasta que la persona toca Activar.
- **RF-16 (Confirmado, D-09):** no hay límites diarios de pausas, ni por
  urgencia ni cortas. La persona ve en la app un **historial de sus pausas**,
  guardado solo en el teléfono, con fecha, hora y resultado (urgencia,
  "pausar igual", sin conexión, sin aceptar, pausa corta de 5 o 10 minutos).
  No muestra los mensajes. Confirmado: el historial se consulta desde
  Ajustes, funciona sin conexión, sobrevive a las actualizaciones y se borra
  al desinstalar. **Confirmado (D-22, durante el plan):** guarda las pausas de
  los últimos 90 días; las anteriores se descartan solas.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Confirmado:

- Quitar apps de la lista, cambiar el horario y el desbloqueo de emergencia
  **no** pasan por el chat; siguen siendo inmediatos como hoy (D-02).
- Impedir que la persona revoque permisos en el sistema o desinstale Paso (no
  es posible con APIs públicas; `docs/PLATAFORMA.md`).
- iOS: no existe bloqueo en iOS, así que no hay nada que pausar ahí.
- Usar el chat para otros fines (soporte, consejos de salud, conversación
  libre).
- Cambiar las reglas de créditos, conversión o sesiones.
- Aplicar el límite diario del desbloqueo de emergencia que hoy no se aplica
  (podría tratarse en otra funcionalidad).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Con el sistema activo, la persona toca **Pausar** en Inicio o apaga
   **Bloqueo activado** en Ajustes.
2. **Primera vez:** pantalla de aceptación (RF-11). Si acepta, sigue al paso
   3. Si no acepta, confirma y el sistema se pausa (RF-12). Si ya la rechazó
   antes, no hay pantalla ni chat: confirma y el sistema se pausa.
3. En lugar de pausarse, se abre la conversación. El sistema sigue activo
   mientras dura y el interruptor de Ajustes sigue encendido.
4. El agente pregunta el motivo.
5. Según la respuesta:
   - **Urgencia detectada** (salud y seguridad, personas a cargo, trabajo o
     estudio impostergable): el sistema se pausa de inmediato y se confirma
     en pantalla.
   - **Sin urgencia:** el agente intenta persuadir y propone alternativas
     (usar minutos, caminar lo que falta, pausa corta de 5 o 10 minutos),
     usando el contexto de RF-10.
6. Resultado:
   - La persona acepta una alternativa o abandona → el sistema no se pausa.
     Si la alternativa es usar minutos, se canjean como hoy; si es la pausa
     corta, la persona elige 5 o 10 minutos y el bloqueo vuelve solo (RF-13).
   - Tras 3 respuestas suyas sin urgencia detectada → aparece "pausar
     igual"; si la persona lo elige, el sistema se pausa y se confirma.
   - **Sin conexión o error del agente** → aviso de que el asistente no está
     disponible y botón de confirmación; al confirmar, el sistema se pausa.
7. Inicio muestra el estado resultante igual que hoy: "Bloqueo en pausa" con
   **Activar** (pausa hasta reactivar, RF-15), "Bloqueando", o una pausa corta
   en curso (cómo se muestra, en el plan).

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar stores, claves de almacenamiento, modelos de
dominio ni módulos nativos. -->

- **Salidas de la conversación.** Solo cuatro resultados pausan el sistema
  hasta reactivar:
  1. urgencia detectada por el agente (D-03, D-12);
  2. 3 respuestas de la persona sin urgencia detectada, y la persona elige
     "pausar igual" (D-04);
  3. agente no disponible y la persona confirma (D-07);
  4. la persona no acepta el envío de datos y confirma (D-13).

  Las salidas 2, 3 y 4 son reglas fijas que no dependen del juicio del modelo.
  Así una urgencia mal clasificada no deja a la persona atrapada. La pausa
  corta (RF-13) es una alternativa aceptada, no una de estas salidas.
- **Riesgo aceptado (D-03):** como no hay botón de emergencia, una urgencia
  real que el modelo no reconozca exige hasta 3 respuestas antes de poder
  pausar.
- **Riesgo aceptado (D-07):** sin conexión (por ejemplo, en modo avión), basta
  una confirmación para pausar. Es una forma conocida de saltarse la
  conversación.
- **Riesgo aceptado (D-13, D-17):** no aceptar el envío de datos también
  permite pausar con una confirmación, y como el rechazo se recuerda, para
  esa persona el chat queda desactivado hasta que acepte en Ajustes. Es el
  precio de no obligar a nadie a enviar datos para poder usar su propio
  control.
- **Sin límites (D-09):** no hay cupo diario de pausas; una urgencia real
  nunca se rechaza por haber alcanzado un máximo. El historial (RF-16) da
  visibilidad en lugar de límites.
- **Riesgo aceptado (D-02):** quitar apps, cambiar el horario y el desbloqueo
  de emergencia siguen siendo inmediatos, así que siguen siendo formas
  rápidas de aflojar el bloqueo.
- **Confirmado:** el sistema solo se pausa cuando la conversación termina con
  una de esas cuatro salidas; cerrar la app o la conversación a mitad no lo
  pausa.
- **Costo (D-05):** el agente es gratuito para todos. El límite de 3
  respuestas acota también el costo de cada conversación.
- **Datos enviados (D-11):** texto, origen de la pausa, saldo, pasos de hoy,
  lista de apps bloqueadas y horario. No se envía la app en primer plano ni
  nada leído por el servicio de accesibilidad.
- **Datos guardados en el servidor (D-08, D-16, D-19, D-20):** solo los
  mensajes y el resultado de cada conversación, sin plazo de borrado
  automático, para revisar denuncias, detectar fallos, mejorar el agente y
  hacer estadísticas; la persona los borra con un botón. Pasos, saldo, apps y
  horario no se guardan.
- **Datos guardados en el teléfono (D-09, D-17):** el historial de pausas
  (RF-16) y la decisión de aceptar o rechazar el envío de datos.
- **Riesgo a revisar (D-16):** guardar mensajes sin plazo choca con el
  principio de conservar solo lo necesario de las leyes de protección de
  datos, sobre todo si la persona menciona su salud al explicar una
  urgencia. Hay que justificarlo en la política de privacidad; se revisa al
  redactarla en el plan.
- **Pausa corta (RF-13):** su duración se mide con el reloj que no se adelanta
  al cambiar la hora del sistema, como las pausas y sesiones actuales.
- Todo el texto de la interfaz, en español y en "tú".

## Comportamiento mobile y casos alternativos

<!-- Adapta la tabla usando MOBILE_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Confirmado: se ve que el agente está respondiendo; enviar no duplica mensajes; la persona puede cerrar la conversación mientras espera (el sistema no se pausa). |
| Sin datos | Confirmado: la conversación abre con una primera pregunta del agente; nunca empieza en blanco. |
| Entrada inválida | Confirmado: no se puede enviar un mensaje vacío. El límite de longitud lo fija el plan. |
| Error o espera excesiva | Confirmado (D-07): aviso de que el asistente no está disponible y confirmación para pausar. El tiempo máximo de espera lo fija el plan. |
| Sin conexión o conexión interrumpida | Confirmado (D-07): igual que el error. Si la conexión se corta a mitad de la conversación, se ofrece la misma salida. El resto de la app sigue funcionando sin red como hoy. |
| Cancelar o volver atrás | Confirmado: el sistema no se pausa y queda como estaba. |
| Pasar a segundo plano y regresar | Confirmado: se retoma la conversación en el mismo punto; el sistema sigue activo mientras tanto. |
| Recrear la pantalla | Confirmado: la conversación en curso no se pierde (rotación, tamaño de texto). |
| Reabrir después de terminarse el proceso | Confirmado: el sistema no se pausó; si la persona vuelve a intentarlo, la conversación y el contador de 3 respuestas empiezan de cero. |
| Permiso denegado o revocado, o capacidad no disponible (sensor, accesibilidad, overlay, alarmas, iOS) | Confirmado (D-15): si faltan permisos de bloqueo, apagar el interruptor no abre el chat y se apaga al instante. iOS: no aplica (no hay bloqueo). El chat no necesita permisos nuevos. |
| App cerrada, reinicio del teléfono o cambio de hora | Confirmado: una conversación sin terminar no pausa el sistema, aunque se cierre la app o se reinicie el teléfono. Confirmado (RF-13): la pausa corta termina sola aunque la app esté cerrada, cambiar la hora del sistema no la alarga y, si el teléfono se reinicia, el bloqueo vuelve al encender. |
| Plan gratis frente a Paso Plus | Confirmado (D-05): mismo comportamiento en ambos planes. Vencer o cancelar Plus no cambia nada del chat. |
| Cambios en disclosures, privacidad o declaraciones de Google Play | Sí cambian (D-01). Ver "Impacto en Google Play y privacidad" en "Restricciones". |
| Accesibilidad (lector de pantalla, texto grande) | Confirmado: los mensajes nuevos se anuncian con el lector de pantalla; "pausar igual", la elección de 5 o 10 minutos, la denuncia y la confirmación sin conexión tienen etiqueta clara y área táctil suficiente; nada depende solo del color. |
| Teclado | Confirmado: el campo de texto y el último mensaje quedan visibles con el teclado abierto. |

**Puntos de la guía no aplicables y motivo:** pasos del sensor y topes
antifraude (la conversación no genera créditos: "caminar lo que falta" solo
informa de los pasos; los créditos se ganan caminando como hoy); datos de
versiones anteriores (no se migran datos existentes; tras actualizar, la
aceptación del chat está sin decidir y el historial de pausas empieza vacío).
Confirmado.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: "No agregar permisos nuevos al manifiesto" o "Cobrar solo con Google
Play Billing" pueden ser restricciones; cómo se implementan va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

Del pedido:

- La interacción es un **chat con un agente** que hace preguntas e intenta
  persuadir.
- Ante un tema urgente, **no se ponen trabas**: se pausa el sistema.

Del proyecto (vigentes salvo que esta spec las cambie explícitamente):

- Sin permisos nuevos, sin cambios en el servicio de accesibilidad y sin
  servicio en primer plano sin una spec aprobada que cubra su impacto en Play
  (`AGENTS.md`).
- `docs/DECISIONES-PUBLICACION-ANDROID.md` §3.1: el uso de accesibilidad debe
  ser una regla determinista, "no un agente que decide solo". La conversación
  vive en la UI de Paso y no toca el servicio de accesibilidad; además, las
  salidas que no dependen del modelo son reglas fijas (ver "Datos y reglas de
  negocio").
- **Confirmado (D-01):** el agente usa un modelo de lenguaje en la nube.
  Consecuencias que esta spec acepta:
  - La clave del proveedor no puede ir dentro de la app: hace falta un
    servicio propio intermedio. Deja de ser cierto que Paso no tiene servidor.
  - Cada mensaje tiene un costo para el proyecto, que asume también en el
    plan gratis (D-05) y que acota el límite de 3 respuestas.
  - La conversación necesita conexión (D-07).

**Impacto en Google Play y privacidad** (comprobado contra
`docs/DECISIONES-PUBLICACION-ANDROID.md`; los textos finales se redactan en el
plan):

- **Permisos del manifiesto:** no cambian. `INTERNET` ya está declarado; hoy
  se justifica solo por React Native y pasará a usarse también para el chat.
- **Servicio de accesibilidad:** no cambia su uso ni su declaración. El chat
  vive en la interfaz de Paso y no lee otras apps. La regla del servicio
  sigue siendo determinista.
- **Política de privacidad** (`web/privacidad.html` y pantalla in-app): hay
  que reescribir "no hay servidor propio" y "Internet no se usa para enviar
  datos". Además hay que explicar qué se envía (RF-10), a quién (servicio
  propio y proveedor del modelo), para qué (RF-08), que no hay plazo de
  borrado automático y cómo se borra. La frase actual "los datos de salud no
  se comparten con terceros" debe revisarse, porque los pasos llegan al
  proveedor del modelo.
- **Data safety** (cambia de forma sustancial, D-08, D-11, D-19):

  | Tipo | Hoy | Con el chat |
  | --- | --- | --- |
  | Mensajes / contenido generado por el usuario | No se recoge | Recogido, guardado en el servidor, cifrado en tránsito |
  | Fitness (pasos de hoy) | En el dispositivo, "no sale del teléfono" | Recogido: se envía al servidor y al proveedor para responder; no se guarda (D-20) |
  | Actividad de apps (lista de apps bloqueadas, horario) | En el dispositivo | Recogido: se envía al servidor y al proveedor para responder; no se guarda (D-20) |
  | Identificadores | No | Probablemente sí, si hace falta un identificador anónimo para borrar las conversaciones guardadas |

  Finalidades a declarar: funcionalidad de la app, y también analítica
  (estadísticas) y desarrollo de la app (mejorar el agente). Hoy la app dice
  que no hay analítica; esas estadísticas son propias, no de terceros, pero
  igual se declaran. Se declara que la persona puede pedir el borrado (botón
  de RF-08). A verificar en la redacción: si el proveedor actúa como
  encargado del tratamiento, no cuenta como "compartido", y si el proveedor
  también retiene los mensajes; si pasos, apps y horario pueden declararse
  como "procesamiento efímero", ya que no se guardan.
- **Declaración de apps de salud:** los pasos se siguen usando para la misma
  función, pero ahora también salen del teléfono hacia un servicio de IA para
  personalizar la conversación (sin guardarse). Hay que revisar la
  declaración de `ACTIVITY_RECOGNITION` y la política de datos de salud de
  Play antes de publicar (a verificar en el plan).
- **Contenido generado por IA:** la política de Play para apps con IA
  generativa pide (a verificar al redactar el plan) que la persona pueda
  denunciar respuestas ofensivas desde la app. Se cubre con la denuncia en
  cada respuesta (RF-14).
- **Ficha de Play Store:** el borrador actual dice "Todo se queda en el
  teléfono"; hay que corregirlo.
- **Términos de uso** (pantalla in-app y página pública): "Tu control" tiene
  que explicar que pausar o desactivar el sistema pasa antes por el chat, y
  que siempre puedes pausar tras 3 respuestas o sin conexión. Disponible en
  el plan gratis.
- **Disclosure in-app:** pantalla exclusiva con casilla y botón antes del
  primer uso del chat (RF-11). No se mezcla con el disclosure de
  accesibilidad. Conviene incluirla en el vídeo de revisión de Play, con el
  camino de rechazo (RF-12).

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Dado el sistema activo, cuando la persona toca Pausar en
  Inicio o apaga el interruptor de Ajustes, entonces se abre la conversación,
  el sistema sigue activo y el interruptor sigue encendido.
- **CA-02 · RF-03:** Dado una conversación abierta, cuando la persona escribe
  un motivo de salud o seguridad, de una persona a cargo, o de trabajo o
  estudio impostergable, entonces el sistema se pausa sin más preguntas y se
  confirma en pantalla.
- **CA-03 · RF-02, RF-03:** Dado una conversación abierta, cuando la persona
  escribe un motivo no urgente (por ejemplo, aburrimiento, ganas de ver
  redes, un trámite o un pago), entonces el agente intenta persuadirla con
  alguna de las tres alternativas y el sistema no se pausa.
- **CA-04 · RF-04:** Dado una conversación sin urgencia detectada, cuando la
  persona envía su tercera respuesta, entonces aparece "pausar igual"; antes
  de la tercera no aparece.
- **CA-05 · RF-04, RF-15:** Dado que aparece "pausar igual", cuando la persona
  lo elige, entonces el sistema se pausa, se confirma y queda en pausa hasta
  que la persona toca Activar.
- **CA-06 · RF-05:** Dado que no hay conexión, o el servicio responde con
  error o tarda demasiado, cuando la persona intenta pausar el sistema,
  entonces ve que el asistente no está disponible y, al confirmar una vez, el
  sistema se pausa.
- **CA-07 · RF-06:** Dado una conversación abierta, cuando la persona vuelve
  atrás, cierra la conversación, cierra la app o reinicia el teléfono,
  entonces el sistema sigue activo.
- **CA-08 · RF-07:** Dado el sistema en pausa, cuando la persona toca Activar,
  entonces el sistema se activa al instante, sin conversación.
- **CA-09 · RF-09:** Dado una persona con plan gratis y otra con Paso Plus,
  cuando cada una intenta pausar el sistema, entonces ven la misma
  conversación, con el mismo límite de 3 respuestas.
- **CA-10 · RF-11:** Dado que la persona nunca aceptó el envío de datos,
  cuando intenta pausar el sistema, entonces ve la pantalla de aceptación
  antes del chat y no se envía nada hasta que marca la casilla y acepta.
- **CA-11 · RF-12:** Dado la pantalla de aceptación, cuando la persona no
  acepta, entonces no se envía ningún dato y, tras confirmar, el sistema se
  pausa.
- **CA-12 · RF-10:** Dado una conversación aceptada, cuando se envía un
  mensaje, entonces lo que sale del teléfono incluye solo lo listado en RF-10
  (por ejemplo, ni la app en primer plano ni datos de accesibilidad).
- **CA-13 · RF-08:** Dado que la persona tuvo conversaciones, cuando usa el
  botón de borrado, entonces ve la confirmación y sus conversaciones dejan de
  estar en el servidor; una conversación nueva posterior se guarda de nuevo.
- **CA-14 · RF-02:** Dado que hay saldo de minutos, cuando el agente propone
  usarlos, entonces el número de minutos que menciona coincide con el saldo
  de Inicio; y dado que no hay saldo, no propone usar minutos.
- **CA-15 · RF-13:** Dado que la persona acepta la pausa corta y elige 5 (o
  10) minutos, cuando pasa ese tiempo real, entonces el bloqueo vuelve a estar
  activo sin intervención, aunque la app esté cerrada o se haya adelantado la
  hora del sistema.
- **CA-16 · RF-14:** Dado una respuesta del agente, cuando la persona la
  denuncia, entonces ve que la denuncia se envió y esa respuesta queda
  marcada para revisión.
- **CA-17 · RF-01 (fuera de alcance, D-02):** Dado el sistema activo, cuando
  la persona quita una app, guarda un horario o usa el desbloqueo de
  emergencia, entonces la acción se aplica al instante, como hoy, sin chat.
- **CA-18 · RF-01 (D-15):** Dado el sistema activo con accesibilidad o
  superposición revocadas, cuando la persona apaga el interruptor, entonces
  se apaga al instante, sin chat.
- **CA-19 · RF-12:** Dado que la persona rechazó el envío de datos, cuando
  vuelve a intentar pausar, entonces no ve la pantalla de aceptación ni el
  chat y se pausa tras confirmar; y cuando acepta en Ajustes → Privacidad, el
  siguiente intento abre el chat.
- **CA-20 · RF-13:** Dado una pausa corta en curso, cuando se reinicia el
  teléfono, entonces al encender el bloqueo está activo.
- **CA-21 · RF-16:** Dado que la persona pausó por distintas salidas (urgencia,
  "pausar igual", sin conexión, pausa corta), cuando abre el historial, entonces
  ve cada pausa con su fecha, hora y resultado, sin los mensajes, también sin
  conexión.
- **CA-22 · RF-08:** Dado una conversación terminada, cuando se consulta lo
  guardado en el servidor, entonces figuran los mensajes y el resultado, y no
  los pasos, el saldo, las apps ni el horario.
- **CA-23 · RF-13 (D-21):** Dado una pausa corta en curso, cuando la persona
  apaga el interruptor de Ajustes, entonces se abre la conversación y el
  interruptor sigue encendido.
- **CA-24 · RF-16 (D-22):** Dado un historial con una pausa de hace más de 90
  días, cuando la persona abre el historial, entonces esa pausa no aparece y
  las de los últimos 90 días sí.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Sistema activo y en horario. (a) Tocar Pausar en Inicio; (b) apagar el interruptor en Ajustes. Sin terminar la conversación, abrir una app de la lista. | El chat se abre en ambos casos; el sistema sigue activo y la app se bloquea (Android físico). |
| CA-02 | Tocar Pausar; escribir un motivo de cada categoría urgente (salud y seguridad, persona a cargo, trabajo o estudio impostergable), en conversaciones separadas. Abrir una app de la lista. | En cada caso Inicio muestra "Bloqueo en pausa" sin más preguntas; la app se abre libre (Android físico). |
| CA-03 | Tocar Pausar; escribir motivos no urgentes (aburrimiento, ver redes, un pago o trámite). | El agente propone alternativas; Inicio sigue en "bloqueando". |
| CA-04 | Tocar Pausar; responder sin urgencia 1, 2 y 3 veces. | "Pausar igual" aparece solo después de la tercera respuesta. |
| CA-05 | Tras CA-04, elegir "pausar igual"; esperar más de una hora. | El sistema se pausa y sigue en pausa hasta tocar Activar. |
| CA-06 | (a) Modo avión; (b) servicio caído o con error simulado; (c) respuesta que no llega a tiempo. Tocar Pausar. | Aviso de asistente no disponible; al confirmar, el sistema se pausa. |
| CA-07 | Conversación abierta; (a) volver atrás, (b) cerrar el chat, (c) forzar el cierre de la app, (d) reiniciar el teléfono. Abrir una app de la lista. | En todos los casos el sistema sigue activo y la app se bloquea (Android físico). |
| CA-08 | Sistema en pausa; tocar Activar. | Se activa sin conversación. |
| CA-09 | Repetir CA-04 con plan gratis y con Paso Plus. | Mismo comportamiento en ambos. |
| CA-10 | Instalación nueva; tocar Pausar; observar el tráfico hacia el servicio antes de aceptar. | Aparece la pantalla de aceptación; no hay envío hasta aceptar. |
| CA-11 | Instalación nueva; en la pantalla de aceptación, no aceptar y confirmar. | El sistema se pausa; no hubo envío. |
| CA-12 | Conversación aceptada; inspeccionar lo enviado por la app. | Solo texto, origen, saldo, pasos de hoy, lista de apps y horario. |
| CA-13 | Tener al menos dos conversaciones; usar el botón de borrado; consultar el servidor. | Confirmación en pantalla; no quedan conversaciones de esa instalación. |
| CA-14 | (a) Con saldo de minutos; (b) sin saldo. Tocar Pausar y dar un motivo no urgente. | (a) El agente menciona el saldo correcto; (b) no propone usar minutos. |
| CA-15 | Aceptar la pausa corta con 5 y luego con 10 minutos; (a) esperar con la app abierta, (b) cerrar la app, (c) adelantar la hora del sistema. Abrir una app de la lista al terminar. | En todos los casos el bloqueo vuelve tras el tiempo real elegido y la app se bloquea (Android físico). |
| CA-16 | Denunciar una respuesta; consultar el servidor. | Aviso de denuncia enviada; la respuesta figura marcada. |
| CA-17 | Sistema activo; quitar una app, guardar un horario y usar el desbloqueo de emergencia. | Las tres acciones se aplican al instante, sin chat. |
| CA-18 | Sistema activo; revocar accesibilidad en Ajustes del sistema; apagar el interruptor en Paso. | Se apaga al instante, sin chat (Android físico). |
| CA-19 | Rechazar la aceptación; tocar Pausar de nuevo; luego aceptar en Ajustes → Privacidad y tocar Pausar. | Segundo intento: confirmación directa, sin chat. Tras aceptar: se abre el chat. |
| CA-20 | Aceptar una pausa corta de 10 minutos; reiniciar el teléfono a los 2 minutos; abrir una app de la lista. | El bloqueo está activo y la app se bloquea (Android físico). |
| CA-21 | Generar pausas por cada salida; activar modo avión; abrir el historial. | Aparecen todas con fecha, hora y resultado, sin mensajes. |
| CA-22 | Terminar una conversación; consultar el servidor. | Mensajes y resultado guardados; sin pasos, saldo, apps ni horario. |
| CA-23 | Aceptar una pausa corta; apagar el interruptor en Ajustes durante la pausa. | Se abre el chat; el interruptor sigue encendido. |
| CA-24 | Historial con una pausa de hace 91 días y otra de ayer; abrir el historial. | Solo aparece la de ayer. |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Resueltas:

- **D-01 · Motor del agente:** modelo de lenguaje en la nube. Descartados:
  conversación guiada local y modelo en el dispositivo.
- **D-02 · Acciones que pasan por el chat:** solo pausar el sistema (Pausar en
  Inicio e interruptor de Ajustes). Quitar apps, cambiar el horario y el
  desbloqueo de emergencia siguen siendo inmediatos. (Reemplaza la respuesta
  anterior de "las cinco acciones".)
- **D-03 · Cómo se reconoce una emergencia:** solo por detección del agente;
  sin botón de emergencia.
- **D-04 · Respuestas antes de dejar avanzar:** 3 respuestas de la persona
  sin urgencia detectada.
- **D-05 · Plan gratis y Paso Plus:** igual para todos.
- **D-06 · Alternativas:** usar minutos que ya tienes, caminar lo que falta y
  una pausa corta. No se ofrece el desbloqueo de emergencia de una app.
- **D-07 · Sin conexión o fallo del agente:** aviso y una confirmación para
  pausar.
- **D-08 · Qué se guarda:** las conversaciones, en el servidor.
- **D-10 · Duración de la pausa:** hasta que la persona toca Activar, como
  hoy.
- **D-11 · Contexto que recibe el modelo:** texto, origen de la pausa, saldo,
  pasos de hoy, lista de apps bloqueadas y horario.
- **D-12 · Qué cuenta como urgencia:** salud y seguridad, personas a cargo,
  trabajo o estudio impostergable. Trámites, pagos, transporte y citas no
  cuentan.
- **D-13 · Consentimiento:** aceptación explícita (pantalla exclusiva,
  casilla y botón). Si no acepta, se pausa tras una confirmación.
- **D-14 · Denuncia:** opción de denuncia en cada respuesta del agente; queda
  marcada en el servidor para revisión.
- **D-16 · Conservación y borrado:** sin fecha de borrado automático; botón
  para que la persona borre sus conversaciones.
- **D-09 · Límites o registro:** sin límites diarios; historial de pausas en
  el teléfono, sin mensajes.
- **D-15 · Permisos faltantes:** apagar el interruptor no abre el chat; se
  apaga al instante.
- **D-17 · Después de no aceptar:** el rechazo se recuerda; se cambia en
  Ajustes → Privacidad.
- **D-18 · Pausa corta:** la persona elige 5 o 10 minutos; si el teléfono se
  reinicia, el bloqueo vuelve al encender.
- **D-19 · Uso de las conversaciones guardadas:** revisar denuncias, detectar
  fallos, mejorar el agente y estadísticas.
- **D-20 · Qué se guarda de cada conversación:** solo mensajes y resultado;
  el contexto no se guarda.
- **D-21 · Interruptor durante una pausa corta (añadida durante el plan):**
  abre la conversación.
- **D-22 · Tamaño del historial (añadida durante el plan):** últimos 90 días.

Abiertas: ninguna. Las propuestas del borrador, las exclusiones de "Fuera de
alcance" y los puntos no aplicables de la guía quedaron confirmados por la
persona.

Para el plan (no bloquean la spec):

- Proveedor y modelo, y dónde se aloja el servicio intermedio. La política de
  privacidad tendrá que nombrarlos.
- Comprobar en las políticas vigentes de Play: contenido generado por IA,
  datos de salud, Data safety (procesamiento efímero, encargado del
  tratamiento).

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
mobile relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

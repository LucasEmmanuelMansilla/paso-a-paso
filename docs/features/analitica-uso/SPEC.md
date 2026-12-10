# SPEC: Analítica de uso

**Estado:** Aprobada <!-- Borrador | En revisión | Aprobada -->

> **Modificada durante el PLAN (2026-12-09), con confirmación de la persona:**
> RF-02 ya no incluye «batería», porque la app no pide ese permiso. RF-10
> registra los canjes hechos en la pantalla de bloqueo al volver a abrir la
> app (nuevo CA-13). El interruptor está en Ajustes → Datos de uso (RF-06).
> **Modificada en la implementación (2026-12-09, T-01), con confirmación:** la
> única excepción a «sin permisos nuevos» es
> `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE`,
> que necesita RF-09 (CA-09).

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

**Confirmado (pedido):** quien desarrolla Paso a Paso quiere saber:

1. Cuántas personas ven la ficha de Play Store y de dónde llegan.
2. Cuántas instalan la app.
3. Hasta dónde llegan dentro de la app y qué funciones usan.
4. Cuánto la usan el primer día y cuánto después de horas o días.

Para quién: la persona que decide el producto. Quien usa la app no gana
ninguna función nueva; debe poder saber qué se mide y, según D-02, apagarlo.

**Confirmado (conversación):** los puntos 1 y 2 se cubren con las
estadísticas de Play Console, sin cambios en la app. Esta spec trata los
puntos 3 y 4, y la atribución de instalaciones si se decide incluirla (D-06).

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

Comprobado en el repositorio:

- No hay ningún SDK de analítica ni de atribución instalado.
- `AGENTS.md` y `docs/DECISIONES-PUBLICACION-ANDROID.md` (§5.4) dicen que no
  hay analítica de terceros. `web/privacidad.html` (sección «Compartir y
  vender datos») dice que no se comparten pasos, apps bloqueadas ni el paquete
  en primer plano con «analítica de terceros». La tabla de Data safety de esa
  página ya declara «analítica propia» solo para los mensajes del chat del
  asistente.
- La única red propia es el servidor del asistente antes de pausar
  (`paso-a-paso-server`, Supabase), que identifica la instalación con un id
  aleatorio que sirve para borrar las conversaciones.
- El servicio de accesibilidad solo lee el paquete en primer plano, y la
  política pública promete que ese dato nunca sale del teléfono.

Se debe conservar:

- La app funciona sin red y sin cuenta.
- El paquete en primer plano nunca sale del teléfono.
- No se usa publicidad ni el identificador de publicidad.

Límite conocido: la medición empieza con la versión que la incluya; no hay
datos de versiones anteriores.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Confirmado (2026-12-09):** herramienta Firebase Analytics (D-01), activa con un ajuste
para apagarla (D-02), sin pasos ni minutos (D-04) y con atribución de
instalaciones (D-06), con la lista de hitos de RF-02 (D-03).

- **RF-01:** registrar qué pantallas de la app se ven, en qué orden y cuántas
  veces.
- **RF-02:** registrar estos hitos del recorrido para armar embudos (D-03):
  - **Configuración:** empezó, terminó cada paso (apps, horario, conversión)
    y terminó la configuración.
  - **Permisos:** cada permiso concedido o rechazado (actividad física,
    accesibilidad, superposición, alarmas exactas y notificaciones) y su
    revocación posterior.
  - **Uso:** activó el bloqueo, canjeó minutos y ganó sus primeros minutos.
  - **Pausa:** tocó «Pausar» y el resultado del chat (urgente, pausar igual,
    minutos, caminar, pausa corta de 5 o 10 minutos).
  - **Paso Plus:** vio el paywall y desde dónde, inició la compra, compró
    (mensual, anual o de por vida) o la compra falló.

  El bloqueo que ocurre con la app cerrada no se mide (RF-04): el embudo
  registra «activó el bloqueo», no qué app se bloqueó.
- **RF-03:** medir el tiempo de uso en primer plano por sesión y el regreso
  de la misma instalación a 1, 3, 7 y 30 días, para comparar el primer día con
  los siguientes.
- **RF-04:** lo que nunca se envía: nombres de paquetes (ni el de primer plano
  ni la lista elegida), contenido del chat, cantidades de pasos o minutos, ni
  exactas ni por rangos (D-04), identificador de publicidad, Android ID ni
  datos de contacto.
- **RF-05:** los eventos de analítica no se pueden vincular con las
  conversaciones guardadas del asistente.
- **RF-06:** la analítica está activa desde el primer arranque. La política
  explica qué se mide, y en Ajustes → Datos de uso hay un interruptor para
  apagarla, que queda guardado aunque se actualice la app (D-02).
- **RF-07:** la analítica nunca bloquea, retrasa ni hace fallar una función
  de la app, haya red o no.
- **RF-08:** antes de publicar la versión, coinciden con lo que se mide: la
  política web, la pantalla de privacidad de la app, el formulario de
  Seguridad de los datos, `DECISIONES-PUBLICACION-ANDROID.md` y la
  descripción del proyecto en `AGENTS.md`. La política nombra a Google
  Analytics para Firebase, como exigen sus condiciones.
- **RF-09:** saber de qué enlace o campaña llegó cada instalación instalada
  desde Play: se registran solo el origen, el medio y la campaña del enlace
  (`utm_source`, `utm_medium`, `utm_campaign`). Si no hay enlace con esos
  datos, la instalación cuenta como orgánica. Se registra una sola vez por
  instalación (D-06).
- **RF-10:** las pantallas nativas del bloqueo (la pantalla de bloqueo y el
  candado superpuesto) no generan eventos: no cuentan como vista de pantalla,
  ni abren una sesión, ni suman tiempo de uso. Así el tiempo de uso de RF-03
  mide solo la app abierta por la persona y no revela cuándo hubo un bloqueo.
  Los hitos que ocurren en la pantalla de bloqueo (sobre todo «canjeó
  minutos») se guardan en el teléfono y se registran la próxima vez que la
  persona abre la app, sin la hora real ni la app bloqueada.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- **Confirmado:** saber quién es cada visitante de la ficha de Play; Google
  solo da totales.
- **Confirmado:** grabación de sesiones (capturaría el chat y la pantalla de
  bloqueo).
- **Confirmado (2026-12-09):** mensajes in-app y notificaciones con Firebase.
  La persona los quiere a futuro y por eso eligió Firebase, pero tendrán su
  propia spec. Esa spec deberá definir qué pasa con quien apagó la analítica,
  porque los mensajes in-app de Firebase se disparan con eventos de analítica.
- **Confirmado:** publicidad, remarketing y audiencias publicitarias.
- **Confirmado:** medir qué app se bloqueó o cuándo ocurre un bloqueo con la
  app cerrada (RF-04).
- **Confirmado:** iOS; solo se mide en Android (D-05). En iOS no sale ningún
  evento.
- **Confirmado:** borrar desde la app los datos ya enviados al apagar la
  analítica (D-09).
- **Confirmado (2026-12-09):** no hay otras exclusiones.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Primer arranque: la medición empieza sin aviso propio; la política de
   privacidad lo explica (D-02). Si la instalación vino desde Play, se
   registra su origen (RF-09).
2. Uso normal: la app registra pantallas y hitos en segundo plano, sin nada
   visible.
3. Ajustes → Datos de uso (fila nueva junto a «Privacidad del asistente»): la
   persona ve qué se mide y puede apagarlo con un
   interruptor. Al apagarlo, no sale ningún evento más del teléfono desde ese
   momento y se descartan los que esperaban envío. Lo ya enviado se borra con
   el plazo de conservación (D-07). Al volver a encenderlo, la medición
   empieza con un identificador nuevo, sin vínculo con el anterior (D-09).

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar stores, claves de almacenamiento, modelos de
dominio ni módulos nativos. -->

- Cada evento lleva: nombre, momento, versión de la app y el identificador
  aleatorio de instalación que crea Firebase, distinto del que usa el
  asistente (RF-05).
- Datos del dispositivo: los que Firebase recoge solo (versión de Android,
  fabricante y modelo, idioma, ciudad y región aproximadas, porque los datos granulares de ubicación y dispositivo quedan activados en la propiedad). Google Analytics
  no guarda la IP.
- Eventos automáticos de Firebase que se aceptan: primer arranque, inicio de
  sesión, tiempo de uso, actualización de la app y del sistema, desinstalación
  y compra in-app. Los que contradigan RF-04 o RF-10 se desactivan.
- Pasos y minutos: no se envían. Los hitos dicen que algo pasó («ganó
  minutos», «canjeó»), nunca cuánto (D-04).
- Origen de la instalación: solo origen, medio y campaña del enlace de Play,
  u «orgánica» (RF-09).
- Conservación de los datos por instalación: 14 meses, el máximo de Google
  Analytics (D-07). Pasado ese plazo se borran. Los informes agregados
  (totales, retención) no dependen de ese plazo.
- Plan gratis y Paso Plus miden lo mismo; el plan solo se registra como
  atributo del evento.

## Comportamiento mobile y casos alternativos

<!-- Adapta la tabla usando MOBILE_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | La persona no ve nada; registrar un evento no demora ninguna acción (RF-07). |
| Sin datos | No aplica: no hay pantalla que muestre datos de analítica. |
| Entrada inválida | No aplica: la persona no ingresa datos. |
| Error o espera excesiva | Si el servicio no responde, los eventos quedan guardados y se reintentan más tarde, sin mensajes ni efecto en la app (D-08). |
| Sin conexión o conexión interrumpida | La app funciona igual. Los eventos se guardan en el teléfono con un límite y se envían al volver la red; si se supera el límite, se pierden los más viejos (D-08). |
| Cancelar o volver atrás | No aplica: no hay flujo propio que cancelar. |
| Pasar a segundo plano y regresar | Cierra y abre sesiones de uso para medir el tiempo en primer plano (RF-03). El tiempo en segundo plano no cuenta. |
| Recrear la pantalla | No duplica vistas de pantalla. |
| Reabrir después de terminarse el proceso | Cuenta una sesión nueva; los eventos pendientes no se duplican. |
| Permiso denegado o revocado, o capacidad no disponible (sensor, accesibilidad, overlay, alarmas, iOS) | Se registra que el permiso se rechazó o revocó, sin más detalle. La analítica no pide permisos en tiempo de ejecución; solo suma el permiso normal del Install Referrer (CA-09). |
| App cerrada, reinicio del teléfono o cambio de hora | El bloqueo con la app cerrada (accesibilidad, overlay, pantalla de bloqueo, alarmas) no registra eventos ni sesiones (RF-04, RF-10). Un cambio de hora no debe alterar la retención más allá de un día. |
| Plan gratis frente a Paso Plus | Igual en ambos planes. |
| Cambios en disclosures, privacidad o declaraciones de Google Play | Ver RF-08. Data safety: declarar «Actividad en la app» (interacciones, historial de pantallas) e «IDs del dispositivo u otros» (identificador de instalación de Firebase) como recogidos para analítica, con Google como proveedor de servicios (no cuenta como compartir si se apagan las opciones de uso compartido de datos de la propiedad). El PLAN contrasta la lista con la guía oficial de Firebase para Data safety. Política web y pantalla in-app: nueva sección de analítica que nombre a Google Analytics para Firebase y explique el interruptor. Accesibilidad y salud: sin cambios si se cumple RF-04. |
| Otros puntos aplicables de la guía | Privacidad: nada sensible en los eventos ni en los logs. Rendimiento: el envío no gasta batería ni datos de forma notable (agrupar envíos). |

**Puntos de la guía no aplicables y motivo:** formularios, teclado,
adaptación visual y accesibilidad de pantallas no aplican salvo el aviso o el
ajuste de D-02, que siguen las reglas de las pantallas existentes. Sensor y
antifraude no cambian.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: "No agregar permisos nuevos al manifiesto" o "Cobrar solo con Google
Play Billing" pueden ser restricciones; cómo se implementan va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- **Confirmado (`AGENTS.md`):** no agregar permisos sin una spec aprobada que
  cubra Play. Esta spec agrega solo
  `com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE`,
  un permiso normal (sin diálogo ni declaración en Play) que necesita la
  atribución de RF-09. No agrega `AD_ID` ni los permisos de anuncios
  `ACCESS_ADSERVICES_*`.
- **Confirmado (política pública):** el paquete en primer plano nunca sale
  del teléfono.
- **Confirmado (D-01, 2026-12-09):** Firebase Analytics, porque a futuro se
  quieren mensajes in-app y notificaciones con Firebase. Reemplaza a PostHog,
  elegido antes en esta misma spec.
- **Confirmado (RF-04):** sin identificador de publicidad. Firebase lo agrega
  por defecto, así que hay que quitarlo del manifiesto final.
- **Confirmado:** en la propiedad de Google Analytics, apagar las opciones de
  uso compartido de datos con Google y la personalización de anuncios.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

Ajustados a las decisiones resueltas.

- **CA-01 · RF-01:** Dado que la analítica está activa, cuando la persona
  abre Inicio y luego Ajustes, entonces el servicio recibe dos vistas de
  pantalla en ese orden y ninguna duplicada.
- **CA-02 · RF-02:** Dada una instalación nueva, cuando la persona termina la
  configuración, entonces el servicio tiene un evento por cada paso de la
  configuración y uno de configuración terminada.
- **CA-03 · RF-03:** Dada una instalación que abrió la app el día 0 y el
  día 3, cuando se consulta la retención, entonces esa instalación cuenta como
  activa en el día 3 con su tiempo en primer plano de cada día.
- **CA-04 · RF-04:** Dado un recorrido completo (configuración, bloqueo,
  canje, chat antes de pausar, paywall), cuando se revisa todo lo enviado,
  entonces no aparece ningún nombre de paquete, texto del chat, cantidad
  exacta de pasos o minutos ni identificador de publicidad.
- **CA-05 · RF-05:** Dado un evento de analítica y una conversación guardada
  de la misma instalación, cuando se comparan sus identificadores, entonces
  son distintos y no hay dato que los vincule.
- **CA-06 · RF-06:** Dado que la persona apagó la analítica en Ajustes →
  Privacidad, cuando sigue usando la app, cierra y vuelve a abrirla, o la
  actualiza, entonces el interruptor sigue apagado y no sale ningún evento del
  teléfono.
- **CA-07 · RF-07:** Dado el teléfono sin conexión o el servicio caído, cuando
  la persona configura, bloquea, canjea y pausa, entonces todo funciona igual
  y sin demoras visibles, y al volver la red llegan los eventos guardados sin
  duplicados.
- **CA-11 · RF-06:** Dado que la persona apagó y volvió a encender la
  analítica, cuando se revisan los eventos de antes y de después, entonces
  tienen identificadores distintos y no se envió ningún evento mientras
  estuvo apagada.
- **CA-08 · RF-08:** Dada la versión candidata, cuando se compara lo que envía
  con la política web, la pantalla in-app y el borrador de Data safety,
  entonces cada dato enviado está declarado y nada declarado como no enviado
  sale del teléfono.
- **CA-09 · RF-04:** Dada la versión candidata, cuando se revisa el manifiesto
  final, entonces no tiene `AD_ID` ni `ACCESS_ADSERVICES_*`, y el único
  permiso nuevo es `BIND_GET_INSTALL_REFERRER_SERVICE`.
- **CA-10 · RF-09:** Dada una instalación desde un enlace de Play con
  `utm_source`, `utm_medium` y `utm_campaign`, cuando se abre la app por
  primera vez, entonces se registra ese origen una sola vez; dada una
  instalación sin esos datos, se registra como orgánica.
- **CA-12 · RF-10:** Dada la app cerrada y una app limitada, cuando la persona
  la abre y aparece la pantalla de bloqueo, entonces no se registra ninguna
  vista de pantalla, sesión ni tiempo de uso.
- **CA-13 · RF-10:** Dado que la persona canjeó minutos en la pantalla de
  bloqueo, cuando después abre Paso a Paso, entonces se registra un evento
  «canjeó minutos» con origen «bloqueo», sin la app ni la cantidad, y no antes
  de abrir la app.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Teléfono real, analítica activa; navegar Inicio → Ajustes y revisar los eventos recibidos. | Dos vistas, en orden, sin duplicados. |
| CA-02 | Instalación limpia; completar la configuración. | Un evento por paso y uno final. |
| CA-03 | Instalación de prueba usada el día 0 y el día 3. | Aparece como activa el día 3 con su tiempo de uso. |
| CA-04 | Recorrido completo capturando todo el tráfico de analítica. | Ningún dato de la lista de RF-04. |
| CA-05 | Comparar los identificadores de un evento y de una conversación. | Distintos y sin vínculo. |
| CA-06 | Apagar la analítica, cerrar y reabrir, instalar una versión nueva encima y repetir el recorrido capturando tráfico. | Interruptor apagado y cero eventos enviados. |
| CA-07 | Modo avión y luego servicio inaccesible; repetir el recorrido y volver a conectar. | Mismo comportamiento y tiempos que sin analítica; los eventos llegan después, sin duplicados. |
| CA-08 | Revisión manual de documentos contra el tráfico capturado en CA-04. | Coinciden. |
| CA-09 | Revisar el manifiesto combinado de la build de release. | Sin `AD_ID` ni `ACCESS_ADSERVICES_*`; el único permiso nuevo es `BIND_GET_INSTALL_REFERRER_SERVICE`. |
| CA-10 | Instalar desde un enlace de prueba de Play con UTM (pista interna) y desde la ficha sin UTM. | Origen correcto una sola vez; la segunda, orgánica. |
| CA-11 | Apagar, usar la app, volver a encender y usarla capturando tráfico. | Nada enviado mientras estuvo apagada; identificador distinto después. |
| CA-12 | Teléfono real, app cerrada; abrir varias veces una app limitada y revisar los eventos en tiempo real. | Ningún evento ni sesión por los bloqueos. |
| CA-13 | Teléfono real; canjear minutos en la pantalla de bloqueo, luego abrir Paso a Paso. | El canje aparece solo después de abrir la app, sin app ni cantidad. |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Resueltas (2026-12-09):

- ~~**D-01 · Herramienta:**~~ Firebase Analytics (cambiada desde PostHog
  para sumar después mensajes in-app y notificaciones).
- ~~**D-02 · Consentimiento:**~~ activa con un interruptor para apagarla. Si
  la app se distribuye en el Espacio Económico Europeo, revisar si hace falta
  pedir consentimiento antes.
- ~~**D-03 · Hitos:**~~ la lista de RF-02.
- ~~**D-04 · Pasos y minutos:**~~ no se envían.
- ~~**D-05 · iOS:**~~ solo Android.
- ~~**D-06 · Atribución:**~~ se incluye (RF-09).
- ~~**D-08 · Sin conexión:**~~ se guardan con un límite y se envían después.
- ~~**D-09 · Apagar y volver a encender:**~~ al apagar se deja de medir; al
  volver a encender, identificador nuevo. No se borra desde la app.
- ~~**D-10 · Distribución en la UE:**~~ no se publica en el Espacio Económico
  Europeo. Si eso cambia, hay que revisar D-02 antes.

- ~~**D-07 · Conservación:**~~ 14 meses por instalación (reabierta y
  resuelta al cambiar a Firebase).

Abiertas: ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
mobile relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

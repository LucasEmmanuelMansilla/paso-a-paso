# SPEC: Permisos en contexto y términos del agente fuera de la configuración

**Estado:** Aprobada <!-- Borrador | En revisión | Aprobada -->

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

## Qué construimos y para quién

<!-- Qué necesidad resolvemos, quién tiene esa necesidad y qué podrá hacer.
Describe el objetivo en lenguaje de producto. -->

Para quien instala Paso a Paso: terminar la configuración sin pedir ningún
permiso, llegar enseguida a «Hoy» y conceder cada permiso cuando decide activar
el bloqueo, con la explicación de cada uno en ese momento. Los términos de uso
de los datos del asistente de pausa aparecen recién cuando el usuario envía su
primer mensaje en el chat: sin aceptarlos se usa toda la app salvo la
conversación con el asistente.

> **Cambio del 2026-12-09, pedido por la persona tras la implementación:** se
> quita el modal de términos de «Hoy» (antiguos RF-03, CA-02, CA-11). «Pausar»
> abre directamente el chat y los términos aparecen al tocar «Enviar» (RF-03 y
> RF-04 reescritos).

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

- La configuración tiene 6 pasos: bienvenida, apps, horario, pasos por minuto,
  permisos (Actividad física y Mostrar sobre otras apps) y Accesibilidad. Al
  terminar el paso 6 se intenta activar el bloqueo.
- Si después falta Actividad física o la superposición, la app vuelve sola al
  paso de permisos de la configuración.
- «Activar» en «Hoy» (y el interruptor de Ajustes), con permisos de bloqueo
  pendientes, muestra el aviso «Faltan permisos», que abre la explicación de
  Accesibilidad o la pantalla de Ajustes del sistema que falta.
- Ajustes → Permisos ya muestra Accesibilidad, Mostrar sobre otras apps,
  Actividad física y Alarmas exactas, con la explicación previa de cada una, el
  trato del rechazo definitivo de Actividad física y el modal de Accesibilidad
  a pantalla completa con casilla.
- Los términos del asistente se muestran la primera vez que el usuario quiere
  pausar. Si los rechaza, la app lo recuerda y las pausas siguientes se hacen
  tras confirmar, sin volver a preguntar (RF-11 y RF-12 de
  `docs/features/agent/SPEC.md`).
- El bloqueo empieza apagado por defecto.

Esta spec **reemplaza** el paso de permisos y el de Accesibilidad de la
configuración definidos en `docs/features/permisos-onboarding/SPEC.md` (RF-02,
RF-04 y el flujo del paso 5) y **modifica** RF-12 de
`docs/features/agent/SPEC.md`. Se conserva lo demás de
`permisos-onboarding`: sin Acceso de uso, textos de cada permiso, explicación
previa, rechazo definitivo de Actividad física y explicación de Accesibilidad.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** La configuración tiene 4 pasos (bienvenida, apps, horario y pasos
  por minuto), sin cambios en ellos. Al terminar el cuarto, la app abre en
  «Hoy». No se pide ningún permiso durante la configuración.
- **RF-02:** Al terminar la configuración, el bloqueo queda apagado.
- **RF-03:** «Pausar» (en «Hoy» y en Ajustes) abre directamente el chat con el
  asistente, haya o no aceptado los términos. No hay modal de términos al
  terminar la configuración.
- **RF-04:** Mientras los términos no estén aceptados, al tocar «Enviar» en el
  chat aparecen los términos de uso de los datos, antes de enviar nada. Si los
  acepta, el mensaje se envía; si no, la pausa se hace tras confirmar, sin
  enviar nada. La próxima vez que envíe sin haberlos aceptado, los vuelve a ver.
  Los términos no mencionan las 3 respuestas. (Modifica RF-11 y RF-12 del
  agente.)
- **RF-05:** «Activar» en «Hoy» y en Ajustes, si falta Accesibilidad, Mostrar
  sobre otras apps o Actividad física, abre la pantalla de Permisos.
- **RF-06:** Si el usuario llegó a Permisos desde «Activar» y vuelve con los
  tres permisos concedidos, el bloqueo se enciende solo.
- **RF-07:** En Permisos, Actividad física y Mostrar sobre otras apps se
  activan como ya están implementadas (explicación previa y rechazo
  definitivo). Accesibilidad muestra antes de abrir Ajustes su explicación a
  pantalla completa con casilla de aceptación.
- **RF-08:** Sin Actividad física, «Hoy» muestra en lugar de los pasos un aviso
  que lleva a Permisos.
- **RF-09:** Si se revoca un permiso después, la app ya no vuelve a la
  configuración: «Hoy» indica lo que falta y lleva a Permisos.
- **RF-10:** Quien actualice la app con la configuración a medio hacer (en el
  paso de permisos o el de Accesibilidad) pasa a «Hoy» sin repetir pasos.
  Quien ya la había terminado no ve cambios en su configuración.
- **RF-11:** La documentación de publicación describe el flujo nuevo que verá
  el revisor de Google Play.
- **RF-12:** La casilla de la explicación de Accesibilidad dice «He leído esta
  explicación y acepto el uso del servicio de accesibilidad.»

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Cambios en los pasos 1 a 4 de la configuración.
- Cambios en la conversación con el asistente, salvo cuándo se piden los
  términos.
- Revisado con la persona: no hay más exclusiones.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. El usuario hace los pasos 1 a 4 y llega a «Hoy», con el bloqueo apagado.
2. Toca «Activar». Como faltan permisos, se abre la pantalla de Permisos.
3. Activa Actividad física y Mostrar sobre otras apps, cada una con su
   explicación previa.
4. Toca «Activar» en Accesibilidad: ve la explicación a pantalla completa,
   marca la casilla, acepta y activa el servicio en Ajustes del sistema.
5. Vuelve a la app con los tres permisos concedidos: el bloqueo se enciende y
   ve «Hoy» con el bloqueo activo.
6. Alternativas:
   - Cierra Permisos sin conceder todo: vuelve a «Hoy» con el bloqueo apagado.
   - Quiere pausar: toca «Pausar», se abre el chat, escribe su motivo y toca
     «Enviar». Si no aceptó los términos, los ve en ese momento; si los acepta,
     el mensaje se envía; si no, pausa tras confirmar.
   - Sin Actividad física, «Hoy» muestra el aviso que lleva a Permisos.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar stores, claves de almacenamiento, modelos de
dominio ni módulos nativos. -->

- Permisos necesarios para encender el bloqueo: Accesibilidad, Mostrar sobre
  otras apps y Actividad física. Opcionales: notificaciones y Alarmas exactas.
- Nada se envía al asistente antes de que el usuario acepte los términos.
- Cerrar los términos con «atrás» no envía nada y deja el mensaje escrito.
- Los términos se pueden aceptar o retirar en Ajustes → Privacidad del
  asistente, como hoy.
- El encendido automático (RF-06) solo ocurre si el usuario pidió activar el
  bloqueo; conceder permisos desde Ajustes → Permisos sin haber tocado
  «Activar» no lo enciende. Esa intención se recuerda aunque la app se cierre
  mientras el usuario está en Ajustes del sistema.

## Comportamiento mobile y casos alternativos

<!-- Adapta la tabla usando MOBILE_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Mientras se comprueba el estado de los permisos, «Activar» no enciende ni abre nada dos veces. |
| Sin datos | Sin Actividad física, «Hoy» muestra el aviso de RF-08 en lugar de los pasos. |
| Entrada inválida | No aplica: no hay campos de texto nuevos. |
| Error o espera excesiva | Si no se puede leer el estado de los permisos, «Activar» abre Permisos. |
| Sin conexión o conexión interrumpida | Los términos no necesitan red. Sin conexión al enviar, se mantiene el comportamiento actual del asistente. |
| Cancelar o volver atrás | Volver desde Permisos lleva a «Hoy» sin encender el bloqueo. Cerrar los términos con «atrás» vuelve al chat sin enviar. |
| Pasar a segundo plano y regresar | Al volver de Ajustes del sistema, Permisos muestra el estado real y, si corresponde, se enciende el bloqueo (RF-06). |
| Recrear la pantalla | Sin cambios respecto del chat actual. |
| Reabrir después de terminarse el proceso | Si el proceso muere mientras el usuario está en Ajustes del sistema, al reabrir se muestra el estado real y se mantiene la intención de encender el bloqueo (RF-06). |
| Permiso denegado o revocado, o capacidad no disponible (sensor, accesibilidad, overlay, alarmas, iOS) | Rechazo definitivo de Actividad física: como ya está implementado. Revocación posterior: RF-09. Sensor ausente: sin cambios. iOS: no muestra los permisos de bloqueo ni bloquea; los términos del asistente al enviar sí aplican. |
| App cerrada, reinicio del teléfono o cambio de hora | Sin cambios: el bloqueo encendido sigue como hoy. |
| Plan gratis frente a Paso Plus | Sin diferencias. |
| Cambios en disclosures, privacidad o declaraciones de Google Play | La explicación de Accesibilidad sigue siendo exclusiva, antes de abrir Ajustes y con aceptación propia, pero ya no está en la configuración sino en Permisos: hay que volver a grabar el vídeo de la declaración de Accesibilidad y actualizar el flujo en `DECISIONES-PUBLICACION-ANDROID.md`. Los términos del asistente se piden justo antes del primer envío, sin cambiar qué datos se envían; la política de privacidad no cambia. |
| Otros puntos aplicables de la guía | Los términos respetan el tamaño de texto dinámico y se puede leer completo con desplazamiento. |

**Puntos de la guía no aplicables y motivo:** validación de formularios (no
hay campos), sincronización con servidor (el flujo no la cambia).

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: "No agregar permisos nuevos al manifiesto" o "Cobrar solo con Google
Play Billing" pueden ser restricciones; cómo se implementan va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Los pasos 1 a 4 de la configuración no cambian.
- No se agregan permisos al manifiesto.
- La explicación de Accesibilidad sigue cumpliendo lo que exige Google Play:
  exclusiva, a pantalla completa, con aceptación propia y antes de abrir Ajustes.
- Los términos del asistente son opcionales: sin aceptarlos, la app se usa
  entera salvo el asistente.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01, RF-02:** Dada una instalación nueva, cuando el usuario
  termina el paso de pasos por minuto, entonces ve «Hoy» con el bloqueo apagado
  y no se le pidió ningún permiso.
- **CA-02 · RF-03:** Dado el bloqueo activo, con o sin términos aceptados,
  cuando toca «Pausar», entonces se abre el chat; al terminar la configuración
  no aparece ningún modal de términos.
- **CA-03 · RF-04:** Dado que el usuario no aceptó los términos, cuando escribe
  un mensaje y toca «Enviar», entonces ve los términos y no se envía nada; si
  los acepta, el mensaje se envía; si no, pausa tras confirmar; la siguiente
  vez que envíe sin aceptarlos, los vuelve a ver.
- **CA-04 · RF-05:** Dado algún permiso de los tres sin conceder, cuando toca
  «Activar» en «Hoy» o en Ajustes, entonces se abre Permisos y el bloqueo sigue
  apagado.
- **CA-05 · RF-06:** Dado que llegó a Permisos desde «Activar», cuando vuelve
  con los tres permisos concedidos, entonces el bloqueo queda activo sin otro
  toque.
- **CA-06 · RF-07:** Dado Accesibilidad sin conceder, cuando toca «Activar» en
  su fila, entonces ve la explicación a pantalla completa y no puede abrir
  Ajustes sin marcar la casilla.
- **CA-07 · RF-08:** Dado Actividad física sin conceder, cuando abre «Hoy»,
  entonces ve el aviso en lugar de los pasos y tocarlo abre Permisos.
- **CA-08 · RF-09:** Dado el bloqueo activo, cuando se revoca la superposición,
  entonces la app no vuelve a la configuración y «Hoy» indica lo que falta.
- **CA-09 · RF-10:** Dado un usuario que estaba en el paso de permisos o de
  Accesibilidad de la versión anterior, cuando actualiza y abre la app,
  entonces ve «Hoy».
- **CA-10 · RF-11:** Dado `DECISIONES-PUBLICACION-ANDROID.md`, cuando se
  revisa, entonces describe el flujo nuevo y dónde aparece la explicación de
  Accesibilidad.
- **CA-11 · RF-04:** Dados los términos, cuando se muestran, entonces no
  mencionan las 3 respuestas.
- **CA-12 · RF-06:** Dado que el usuario no tocó «Activar», cuando concede los
  tres permisos desde Ajustes → Permisos, entonces el bloqueo sigue apagado.
- **CA-13 · RF-12:** Dada la explicación de Accesibilidad, cuando se muestra,
  entonces la casilla dice «He leído esta explicación y acepto el uso del
  servicio de accesibilidad.»

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Instalación limpia en un teléfono físico; hacer los pasos 1 a 4. | «Hoy» con el bloqueo apagado, sin diálogos de permisos. |
| CA-02 | Terminar la configuración; con el bloqueo activo, tocar «Pausar». | Sin modal en «Hoy»; se abre el chat. |
| CA-03 | Sin aceptar términos, escribir y tocar «Enviar»; rechazar; repetir y aceptar. | Términos al enviar; pausa tras confirmar; al aceptar, el mensaje se envía. |
| CA-04 | Sin permisos, tocar «Activar» en «Hoy» y en Ajustes. | Se abre Permisos; el bloqueo sigue apagado. |
| CA-05 | Desde «Activar», conceder los tres permisos y volver. | Bloqueo activo. |
| CA-06 | En Permisos, tocar «Activar» en Accesibilidad. | Explicación completa; Ajustes solo tras marcar la casilla. |
| CA-07 | Sin Actividad física, abrir «Hoy» y tocar el aviso. | Aviso visible; se abre Permisos. |
| CA-08 | Con el bloqueo activo, revocar la superposición y volver a la app. | Sigue en «Hoy», con lo que falta indicado. |
| CA-09 | Instalar la versión anterior, quedarse en el paso 5, actualizar. | Abre en «Hoy». |
| CA-10 | Revisar el documento. | Flujo nuevo descrito. |
| CA-11 | Abrir los términos desde el chat. | Sin mención a las 3 respuestas. |
| CA-12 | Sin tocar «Activar», conceder los tres permisos desde Ajustes → Permisos. | Bloqueo apagado. |
| CA-13 | Abrir la explicación de Accesibilidad. | Texto de la casilla nuevo. |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

Resueltas con la persona (2026-12-09): los términos aparecen en el chat al
tocar «Enviar» y, si no se aceptan, la pausa se hace tras confirmar (cambio
posterior a la implementación; antes era un modal en «Hoy»); el bloqueo se
enciende solo al volver con los tres permisos si se tocó «Activar»; sin
Actividad física, «Hoy» muestra un aviso que lleva a Permisos; al revocar un
permiso la app se
queda en «Hoy»; la casilla de Accesibilidad cambia a «He leído esta
explicación…».

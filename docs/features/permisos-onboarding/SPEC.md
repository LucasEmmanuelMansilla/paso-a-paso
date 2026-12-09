# SPEC: Revisión de permisos de la configuración inicial

**Estado:** Aprobada <!-- Borrador | En revisión | Aprobada -->

> **Reemplazada en parte (2026-12-09):** el paso de permisos y el de
> Accesibilidad de la configuración (RF-02, RF-04 y el flujo del paso 5) ya no
> existen; los permisos se piden en contexto según
> `docs/features/permisos-en-contexto/SPEC.md`. El resto sigue vigente.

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

Para quien instala Paso a Paso y llega a la configuración inicial: pedir solo
los permisos que la app necesita de verdad, explicar cada uno con lo que el
usuario gana o pierde, y no dejarlo nunca atascado. El usuario termina la
configuración sabiendo cuántos permisos se le pidieron, para qué sirve cada uno
y qué hacer si rechazó alguno.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

- El paso 5 se titula «Activa 3 permisos» y pide Actividad física, Mostrar sobre
  otras apps y Acceso de uso. «Continuar» queda desactivado hasta que estén los
  tres, sin decir qué falta. El paso 6 pide un cuarto permiso, Accesibilidad.
- En Android 13 o superior, el diálogo de Actividad física también pide
  notificaciones. La explicación previa no lo menciona.
- Si el usuario rechaza Actividad física de forma definitiva, Android deja de
  mostrar el diálogo: «Activar» no hace nada visible y el usuario queda atascado
  en el paso 5. En Ajustes → Permisos pasa lo mismo.
- Acceso de uso solo se consulta en dos casos: antes de que Accesibilidad haya
  visto alguna app desde que arrancó el proceso, y para cerrar el aviso de ayuda
  de Samsung cuando el usuario sale de Ajustes. Aun así, es obligatorio para la
  configuración inicial y para activar el bloqueo. La justificación de
  `docs/DECISIONES-PUBLICACION-ANDROID.md` (§2.3 y §4.3) dice que cubre eventos
  perdidos, y el código no lo hace.
- Los textos cortos dicen qué hace cada permiso («Muestra el bloqueo»), no qué
  pierde el usuario sin él. Acceso de uso abre la lista general de Ajustes sin
  indicar qué buscar.

Se conserva:

- La explicación a pantalla completa de Accesibilidad, separada y con casilla de
  aceptación (lo exige Google Play), y su ayuda para Samsung.
- La explicación previa a cada permiso, antes de abrir el diálogo o Ajustes.
- Actividad física, Mostrar sobre otras apps y Accesibilidad siguen siendo
  obligatorios para terminar la configuración.
- Alarmas exactas sigue siendo opcional y fuera de la configuración inicial.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** La app deja de usar y de declarar Acceso de uso. No aparece en la
  configuración inicial, en Ajustes → Permisos ni en el aviso «Faltan permisos»,
  y el bloqueo se activa con Accesibilidad y Mostrar sobre otras apps.
- **RF-02:** El paso de permisos se titula «Activar permisos» y explica que son
  necesarios para usar la app.
- **RF-03:** Cada permiso muestra en una línea qué pierde el usuario si no lo
  activa. La explicación previa dice para qué sirve y, cuando lleva a Ajustes,
  qué tiene que hacer allí.
- **RF-04:** Mientras «Continuar» esté desactivado, la pantalla pide activar
  los permisos para poder avanzar. Los que faltan son los que muestran
  «Activar».
- **RF-05:** Si Actividad física está rechazada de forma definitiva, «Activar»
  lo explica y abre la ficha de Paso a Paso en los ajustes del sistema. Al
  volver, la pantalla muestra el estado real.
- **RF-06:** La explicación previa de Actividad física avisa de que también se
  pedirán notificaciones y para qué sirven. Rechazar las notificaciones no
  impide continuar.
- **RF-07:** Ajustes → Permisos usa los mismos textos que la configuración
  inicial y el mismo trato del rechazo definitivo de Actividad física.
- **RF-08:** La política de privacidad (web y pantalla de la app) y la
  documentación de plataforma y de publicación dejan de mencionar Acceso de uso
  y reflejan los permisos que quedan.
- **RF-09:** El aviso de ayuda de Samsung para activar Accesibilidad se cierra
  como máximo a los 30 segundos, o antes si el usuario vuelve a Paso a Paso o
  activa el servicio.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Hacer opcional Mostrar sobre otras apps: se decidió mantenerlo obligatorio.
- Revisado con la persona: no hay más exclusiones.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En el paso 5, el usuario ve «Activar permisos» y que son necesarios para el
   uso de la app.
2. Toca «Activar» en Actividad física: lee para qué sirve, que también se piden
   notificaciones, y acepta. Aparecen los diálogos del sistema.
   - Si rechaza las notificaciones, la fila de Actividad física queda activada
     igualmente.
   - Si Actividad física está rechazada de forma definitiva, se le explica y se
     abre la ficha de la app en Ajustes. Al volver, ve el estado actualizado.
3. Toca «Activar» en Mostrar sobre otras apps: lee para qué sirve y qué hacer en
   Ajustes, y vuelve.
4. Mientras falte alguno, la pantalla le pide activarlos para poder avanzar.
5. Con los dos permisos activados, continúa al paso 6 (Accesibilidad), que no
   cambia.
6. Alternativa: en Ajustes → Permisos ve las mismas filas, sin Acceso de uso,
   con los mismos textos y el mismo trato del rechazo definitivo.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar stores, claves de almacenamiento, modelos de
dominio ni módulos nativos. -->

- Obligatorios para terminar la configuración: Actividad física, Mostrar sobre
  otras apps y Accesibilidad (Accesibilidad mantiene su «Más tarde» actual).
- Obligatorios para activar el bloqueo: Accesibilidad y Mostrar sobre otras apps.
- Opcionales: notificaciones y Alarmas exactas.
- Orden de las filas en el paso 5: Actividad física y después Mostrar sobre
  otras apps.
- Los usuarios que ya completaron la configuración no la repiten. Quien había
  concedido Acceso de uso no tiene que hacer nada.

**Textos (confirmados con la persona):**

| Dónde | Texto |
| --- | --- |
| Título del paso 5 | Activar permisos |
| Introducción del paso 5 | Son necesarios para el uso de la app |
| Fila Actividad física | Sin él no hay pasos ni minutos. |
| Fila Mostrar sobre otras apps | Sin él no ves la pantalla de bloqueo. |
| Fila Accesibilidad (Ajustes → Permisos) | Sin él no hay bloqueo. |
| Fila Alarmas exactas (Ajustes → Permisos) | Sin él el bloqueo puede retrasarse. |
| Explicación de Actividad física | Cuenta tus pasos para ganar minutos. |
| Añadido en Android 13 o superior | También pediremos notificaciones para avisarte de tus pasos y del bloqueo. Son opcionales. |
| Explicación de Mostrar sobre otras apps | Muestra la pantalla de bloqueo sobre las apps que bloqueaste. En Ajustes, busca Paso a Paso y activa el interruptor. |
| Qué falta (bajo las filas) | Activa los permisos para poder avanzar |
| Rechazo definitivo: título | Actividad física está desactivada |
| Rechazo definitivo: cuerpo | Lo rechazaste antes y Android ya no vuelve a preguntar. En los ajustes de Paso a Paso, entra en Permisos y permite Actividad física. |
| Rechazo definitivo: botón | Abrir ajustes |

Se retira «No se usa para publicidad» de la explicación de la superposición.

Ajuste durante la implementación (2026-12-09, confirmado con la persona): la
regla de vocabulario de la app prohíbe «candado», así que las dos filas de la
superposición dicen «pantalla de bloqueo».

Ajuste tras la prueba en el teléfono (2026-12-09, pedido por la persona): el
título, la introducción y el aviso de lo que falta cambian a los textos de la
tabla. El paso ya no anuncia cuántos permisos hay ni que Accesibilidad viene
después, y el aviso ya no nombra los permisos que faltan (RF-02, RF-04, CA-04,
CA-06).

Ajuste del paso 6 (2026-12-09, pedido por la persona): la explicación de
Accesibilidad se reduce a una introducción y la sección «Para qué se usa»; se
quitan «Qué datos se usan», «Qué no hace» y «Con quién se comparte». Para seguir
cubriendo lo que exige Google Play (qué datos, para qué y si se comparten), la
introducción termina con «Estos datos se procesan únicamente de forma local en
tu dispositivo y no se recopilan ni se comparten con terceros.» La casilla dice
«He leído los Términos y acepto el uso del servicio de accesibilidad.» y el aviso
para activar el servicio, «Activa el servicio desde las configuraciones del
teléfono para poder utilizar Paso a Paso correctamente.» Siguen la pantalla
completa, la casilla obligatoria y el orden (antes de abrir Ajustes).

Ajuste de la superposición (2026-12-09, pedido por la persona): en Android 11+
«Abrir ajustes» lleva a la lista general de apps, así que la explicación pide
buscar Paso a Paso.

## Comportamiento mobile y casos alternativos

<!-- Adapta la tabla usando MOBILE_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Mientras se comprueba el estado de los permisos se ve el estado de carga actual; las filas no muestran una marca falsa. |
| Sin datos | No aplica: siempre hay una lista fija de permisos. |
| Entrada inválida | No aplica: no hay campos de texto. |
| Error o espera excesiva | Si no se puede leer el estado de los permisos, se tratan como no concedidos y el usuario puede volver a intentarlo tocando «Activar». |
| Sin conexión o conexión interrumpida | No aplica: el flujo no usa la red. |
| Cancelar o volver atrás | «Más tarde» en una explicación cierra sin abrir el sistema. Volver atrás desde el paso 5 lleva al paso 4, como hoy. |
| Pasar a segundo plano y regresar | Al volver de Ajustes o de un diálogo del sistema, las filas reflejan el estado real. |
| Recrear la pantalla | Las filas se recalculan con el estado real; no se pierde el paso actual. |
| Reabrir después de terminarse el proceso | La configuración retoma en el paso en que estaba, con el estado real de los permisos. |
| Permiso denegado o revocado, o capacidad no disponible (sensor, accesibilidad, overlay, alarmas, iOS) | Actividad física rechazada de forma definitiva: RF-05. Superposición revocada después: el aviso «Faltan permisos» la nombra y abre su pantalla de Ajustes. Sensor ausente: sin cambios respecto a hoy. iOS: sin cambios (no muestra estos permisos de bloqueo). |
| App cerrada, reinicio del teléfono o cambio de hora | Sin cambios de comportamiento. Al quitar Acceso de uso, una sesión que expira justo tras reiniciarse el proceso, antes de cualquier cambio de app, se vuelve a bloquear en el siguiente cambio de app, no al instante. |
| Plan gratis frente a Paso Plus | Sin diferencias: los permisos son los mismos en ambos planes. |
| Cambios en disclosures, privacidad o declaraciones de Google Play | Se quita `PACKAGE_USAGE_STATS` del manifiesto y de la política de privacidad (web y app). Play Console: no hay una declaración específica de Acceso de uso que retirar; Data safety no cambia (el paquete en primer plano se sigue usando, vía Accesibilidad). La declaración de Accesibilidad no cambia. Revisar que el vídeo de demostración de Play no muestre Acceso de uso. |
| Otros puntos aplicables de la guía | Tamaño de texto dinámico: los textos nuevos (qué falta, rechazo definitivo) se leen completos con letra grande. Lectores de pantalla: cada fila anuncia su estado y qué falta. |

**Puntos de la guía no aplicables y motivo:** conectividad (el flujo es local),
validación de formularios (no hay campos), sincronización con servidor (no hay
backend en este flujo).

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: "No agregar permisos nuevos al manifiesto" o "Cobrar solo con Google
Play Billing" pueden ser restricciones; cómo se implementan va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- No agregar permisos nuevos al manifiesto.
- La explicación de Accesibilidad sigue cumpliendo lo que exige Google Play
  (separada, a pantalla completa, con aceptación explícita antes de abrir
  Ajustes).
- Mostrar sobre otras apps sigue siendo obligatorio.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Dado un teléfono Android con la nueva versión, cuando se
  revisan los permisos de la app en los ajustes del sistema, entonces Paso a
  Paso no aparece en la lista de Acceso de uso.
- **CA-02 · RF-01:** Dado Accesibilidad y Mostrar sobre otras apps concedidos y
  Acceso de uso no concedido, cuando el usuario termina la configuración o activa
  el bloqueo, entonces no se le pide Acceso de uso y abrir una app elegida
  muestra el candado.
- **CA-03 · RF-01:** Dado Ajustes → Permisos o el aviso «Faltan permisos»,
  cuando se muestran, entonces no mencionan Acceso de uso.
- **CA-04 · RF-02:** Dado el paso 5, cuando se muestra, entonces se ve
  «Activar permisos» y «Son necesarios para el uso de la app».
- **CA-05 · RF-03:** Dado el paso 5, cuando se muestran las filas, entonces cada
  una dice qué se pierde sin ese permiso, y la explicación de Mostrar sobre otras
  apps dice qué hacer en Ajustes.
- **CA-06 · RF-04:** Dado el paso 5 con algún permiso obligatorio sin conceder,
  cuando se muestra la pantalla, entonces dice «Activa los permisos para poder
  avanzar»; con todos concedidos, no lo dice.
- **CA-07 · RF-05:** Dado Actividad física rechazada de forma definitiva, cuando
  el usuario toca «Activar», entonces ve una explicación y se abre la ficha de
  Paso a Paso en los ajustes del sistema; al concederlo y volver, la fila aparece
  activada y puede continuar.
- **CA-08 · RF-06:** Dado Android 13 o superior, cuando el usuario abre la
  explicación de Actividad física, entonces el texto menciona las notificaciones
  y para qué sirven; si después las rechaza y acepta Actividad física, puede
  continuar.
- **CA-09 · RF-07:** Dado Ajustes → Permisos, cuando se muestran las filas y se
  da el caso de rechazo definitivo de Actividad física, entonces los textos y el
  comportamiento coinciden con los de la configuración inicial.
- **CA-10 · RF-08:** Dado la política de privacidad web y la de la app, y los
  documentos de plataforma y de publicación, cuando se revisan, entonces no
  mencionan Acceso de uso y su lista de permisos coincide con el manifiesto.
- **CA-11 · RF-09:** Dado un Samsung sin Accesibilidad activada, cuando el
  usuario abre Ajustes desde el paso 6 y luego cambia a otra app, entonces el
  aviso de ayuda desaparece como máximo a los 30 segundos.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Instalar la nueva versión en un teléfono físico y abrir Ajustes → Acceso de uso. | Paso a Paso no figura. |
| CA-02 | Instalación limpia; conceder Actividad física, superposición y Accesibilidad; terminar; abrir una app elegida sin minutos. En Samsung y en otro fabricante. | No se pide Acceso de uso; aparece el candado. |
| CA-03 | Revocar la superposición y abrir Ajustes → Permisos; intentar activar el bloqueo. | Ninguna pantalla menciona Acceso de uso. |
| CA-04 | Llegar al paso 5. | Título e introducción nuevos. |
| CA-05 | Revisar las filas y abrir la explicación de la superposición. | Consecuencias e instrucciones visibles. |
| CA-06 | En el paso 5, sin conceder la superposición; luego concederla. | Aparece el aviso y desaparece al concederla. |
| CA-07 | Rechazar Actividad física dos veces en un teléfono físico; tocar «Activar»; concederlo en Ajustes; volver. | Explicación, ficha de la app abierta, fila activada al volver. |
| CA-08 | Android 13+: abrir la explicación; rechazar notificaciones y aceptar Actividad física. | Texto con notificaciones; «Continuar» disponible. |
| CA-09 | Repetir CA-05 y CA-07 desde Ajustes → Permisos. | Mismo texto y comportamiento. |
| CA-10 | Revisar `web/privacidad.html`, la pantalla de privacidad y los documentos de `docs/`. | Sin menciones a Acceso de uso. |
| CA-11 | Samsung físico: paso 6, «Aceptar y abrir ajustes», cambiar a otra app y cronometrar. | El aviso desaparece en 30 s o menos. |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

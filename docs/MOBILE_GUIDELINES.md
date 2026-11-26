# Mobile Guidelines

Al crear una especificación, tener en cuenta los siguientes puntos y aplicar los que correspondan a la funcionalidad. Si falta definir un comportamiento, consultarlo antes de asumirlo.

- **Ciclo de vida:** contemplar qué ocurre al pasar a segundo plano, volver a la app, recrear una pantalla o terminarse el proceso. Definir qué sucede con las operaciones en curso.
- **Conservación del estado:** considerar qué debe mantenerse al navegar o reabrir la app, como formularios, selecciones y posición de desplazamiento. Distinguir estado temporal de datos persistentes.
- **Conectividad:** contemplar ausencia de conexión, red lenta, desconexiones durante una operación y recuperación. Diferenciar el primer uso de los casos con datos previamente descargados.
- **Persistencia y consistencia:** definir qué se guarda en el dispositivo y cómo convive con los datos remotos. Considerar actualizaciones, duplicados, conflictos y compatibilidad con datos guardados por versiones anteriores.
- **Estados de interfaz:** contemplar carga, contenido, vacío, error y éxito. Dar feedback sobre las acciones y permitir recuperarse de los errores cuando corresponda.
- **Navegación e interrupciones:** considerar volver atrás, cancelar, salir con cambios sin guardar y regresar desde otra app. Contemplar enlaces externos o notificaciones si forman parte del flujo.
- **Interacción y formularios:** tener en cuenta teclado, foco, validaciones y visibilidad de las acciones. Evitar que pulsaciones repetidas produzcan envíos u operaciones duplicadas.
- **Pantallas y adaptación visual:** contemplar tamaños de pantalla, orientaciones admitidas, áreas del sistema y cambios en el tamaño del texto. Evitar contenido cortado o controles inaccesibles.
- **Accesibilidad:** considerar lector de pantalla, etiquetas, orden de foco, contraste y áreas táctiles. No comunicar información únicamente mediante colores o gestos.
- **Permisos y capacidades del dispositivo:** contemplar permisos rechazados o revocados y capacidades no disponibles. Solicitar solo los accesos necesarios y definir alternativas cuando corresponda.
- **Rendimiento y recursos:** mantener la interfaz receptiva durante operaciones de red, almacenamiento y procesamiento. Considerar memoria, batería, uso de datos, imágenes y listas grandes.
- **Trabajo en segundo plano:** cuando aplique, contemplar que una tarea pueda retrasarse o interrumpirse. Definir cómo se reanuda y cómo se evitan efectos duplicados.
- **Privacidad y seguridad:** considerar qué información se almacena, transmite o muestra, cómo se protege y cuándo se elimina. Evitar datos sensibles en logs y mensajes de error.
- **Idiomas y formatos:** cuando aplique, contemplar traducciones, longitud de textos, fechas, zonas horarias, números y unidades.
- **Validación en mobile:** incluir pruebas de los escenarios relevantes, como interrupciones, reapertura, cambios de conectividad, permisos y distintos tamaños de pantalla. Complementar los tests automatizados con comprobaciones en dispositivo, emulador o simulador según lo que se necesite validar.

## Particularidades de Paso a Paso

Además de los puntos anteriores, revisar los que correspondan a la funcionalidad. El detalle técnico está en `docs/PLATAFORMA.md` y las decisiones de Play en `docs/DECISIONES-PUBLICACION-ANDROID.md`.

- **Android primero, iOS honesto:** el bloqueo solo existe en Android. En iOS, definir qué ve el usuario cuando una capacidad no está disponible; nunca simular un bloqueo.
- **Sin conexión por defecto:** la app funciona sin red y sin cuenta. Solo Google Play Billing necesita conexión; contemplar productos que no cargan, compras pendientes y compras ya hechas en otro dispositivo.
- **Pasos del sensor:** los créditos salen del contador de pasos del hardware. Contemplar sensor ausente, permiso de actividad física denegado o revocado, el reinicio diario a medianoche y los topes antifraude (pasos por segundo y por día).
- **Bloqueo con la app cerrada:** el servicio de accesibilidad, el overlay y las alarmas siguen funcionando aunque la interfaz de React Native esté cerrada. Definir qué pasa si el usuario desactiva accesibilidad, overlay, alarmas exactas o la optimización de batería, y cómo se le avisa.
- **Reloj y sesiones:** las sesiones de desbloqueo y las pausas no deben poder alargarse cambiando la hora del sistema. Contemplar reinicio del teléfono, cambio de zona horaria y el paso de un día a otro.
- **Fabricantes:** el comportamiento de accesibilidad, overlay y ahorro de batería varía según el fabricante (especialmente Samsung). Indicar qué escenarios hay que probar en qué dispositivos.
- **Plan gratis y Paso Plus:** indicar si la funcionalidad depende del plan, qué ve el usuario del plan gratis y qué pasa al vencer o cancelar la suscripción.
- **Políticas de Google Play:** si la funcionalidad agrega o cambia permisos, el uso del servicio de accesibilidad, el overlay, el trabajo en segundo plano o los datos que se guardan, indicar qué cambia en el disclosure de la app, en la política de privacidad (`web/privacidad.html` y la pantalla in-app) y en las declaraciones de Play Console (Data safety, accesibilidad, salud).
- **Datos guardados por versiones anteriores:** los datos se guardan solo en el dispositivo. Una actualización no debe perder créditos, apps bloqueadas, horarios ni ajustes del usuario.
- **Validación en dispositivo físico:** el emulador casi nunca tiene contador de pasos y no reproduce bien el bloqueo. Indicar qué criterios requieren un teléfono Android real.

Estos puntos no amplían automáticamente el alcance. Incorporar al SPEC.md los requisitos, decisiones técnicas y criterios de aceptación que se deriven de los puntos aplicables y de las decisiones confirmadas.

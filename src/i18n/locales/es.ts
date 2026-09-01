export const es = {
  app: {
    name: 'Paso a Paso',
    wordmark: 'Paso a Paso',
  },
  setup: {
    step: 'Paso {current} de {total}',
    back: 'Atrás',
    loading: 'Comprobando permisos…',
    welcomeTitle: 'Cómo funciona Paso a Paso',
    welcomeBody:
      'Tú eliges qué apps limitar, cuándo y cuántos pasos hacen falta para ganar un minuto. Los permisos sensibles se piden más adelante, uno a uno y con una explicación.',
    welcomeApps: '1. Eliges las apps. Solo esas entran en la lista de bloqueo.',
    welcomeSchedule: '2. Eliges el horario. Fuera de ese horario no se bloquea.',
    welcomeConversion: '3. Eliges cuántos pasos valen un minuto y tu objetivo diario.',
    welcomePerms:
      '4. Concedes permisos. Accesibilidad va en una pantalla aparte, como pide Google Play.',
    welcomePrivacy:
      'Tus pasos, créditos y lista de apps se quedan en el teléfono. No se envían a un servidor.',
    welcomeContinue: 'Elegir las apps',
    scheduleTitle: 'Elige tu horario de bloqueo',
    scheduleBody:
      'Ahora que ya elegiste las apps, decide cuándo se bloquean. Basta con un día: activa los que quieras y deja el resto apagado.',
    scheduleContinue: 'Continuar',
    scheduleNeedDay: 'Activa al menos un día para continuar.',
    conversionTitle: 'Tú decides cuántos pasos',
    conversionBody:
      'No hay un número impuesto. Elige cuántos pasos valen 1 minuto de desbloqueo y cuál es tu objetivo diario. Luego lo puedes cambiar en Ajustes.',
    conversionStepsLabel: 'Pasos para 1 minuto de desbloqueo',
    conversionGoalLabel: 'Objetivo diario de pasos',
    conversionCustom: 'O escribe el número exacto',
    conversionPreview:
      'Con tu objetivo de {goal} pasos ganarías unos {minutes} minutos al día.',
    conversionNeedValue: 'Indica al menos 1 paso por minuto y un objetivo diario.',
    conversionContinue: 'Continuar',
    appsTitle: 'Elige las apps a bloquear',
    appsBody:
      'Selecciona al menos una aplicación. Paso a Paso solo observará y limitará las que tú marques aquí. Sin esa lista no se pide ningún permiso de seguimiento.',
    appsContinue: 'Continuar',
    appsNeedOne: 'Selecciona al menos una app para continuar.',
    appsSelected: '{count} seleccionadas',
    permsTitle: 'Permisos para bloquear y contar pasos',
    permsBody:
      'Estos permisos aplican lo que acabas de configurar: el candado sobre las apps elegidas y el conteo de pasos. El servicio de accesibilidad se pide en el siguiente paso, en una pantalla solo para eso.',
    permsContinue: 'Continuar',
    permsNeedRuntime: 'Concede actividad física, superposición y acceso de uso para continuar.',
    a11yBody:
      'Esta explicación es solo del servicio de accesibilidad. No se mezcla con otros permisos. Léela entera, marca que la aceptas y entonces se abrirán los ajustes del sistema.',
    a11yNeedGrant:
      'Activa el servicio de Paso a Paso en Ajustes y vuelve aquí. Si lo dejas para después, podrás usar la app, pero el bloqueo no se activará.',
    a11yContinue: 'Empezar a usar Paso a Paso',
    grant: 'Conceder',
    openSettings: 'Abrir ajustes',
    granted: 'Listo',
    pending: 'Pendiente',
  },
  tabs: {
    home: 'Hoy',
    apps: 'Apps',
    activity: 'Actividad',
    schedule: 'Horarios',
    settings: 'Ajustes',
  },
  greetings: {
    night: 'Buenas noches',
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
  },
  common: {
    add: 'Añadir',
    added: 'Añadida',
    cancel: 'Cancelar',
    save: 'Guardar',
    granted: 'concedido',
    missing: 'faltante',
    grantedFemale: 'concedida',
    on: 'Activo',
    off: 'Pausado',
    optional: 'Opcional',
  },
  home: {
    brand: 'Paso a Paso',
    stepsToday: 'pasos hoy',
    progress: 'Progreso de hoy',
    goal: 'Objetivo {goal} pasos',
    credits: 'Créditos',
    nextUnlock: 'Próximo desbloqueo',
    chooseApp: 'Elige una app',
    stepsToMinute: 'Te faltan {steps} pasos para 1 minuto más.',
    lockOn: 'Modo bloqueo activo',
    lockOffSchedule: 'Fuera del horario de bloqueo',
    lockOffSystem: 'Activa el sistema para bloquear las apps elegidas',
    pauseSystem: 'Pausar sistema',
    enableSystem: 'Activar sistema',
    emptyApps: 'Selecciona aplicaciones en la pestaña Apps.',
    calories: 'kcal',
    streak: 'Racha',
    streakDays: '{days} días',
    earnedTitle: 'Tiempo ganado',
    earnedBody:
      'Caminando has generado este tiempo. Las apps no se desbloquean solas: tú decides cuándo y en cuál usarlo.',
    earnedEmpty:
      'Todavía no hay minutos. Camina para generar tiempo de desbloqueo; tú eliges cuándo usarlo.',
    unlockingNow: 'Desbloqueo en curso',
    unlockingNowBody:
      '{app} está desbloqueada ahora. El resto sigue bloqueado hasta que tú lo decidas.',
    appsTitle: 'Tiempo listo por app',
    appsHint:
      'Los minutos indican cuánto podrías gastar en cada app, según la prioridad. Puedes canjearlos aquí o directamente desde el candado cuando intentes abrirla.',
    appReady: 'Aún bloqueada',
    appUnlocked: 'Desbloqueada ahora',
    appNoTime: 'Sin minutos aún',
    appIdle: 'No se bloquea ahora',
    goToApps: 'Ir a desbloquear',
    systemHintOn:
      'Pausar el sistema deja las apps libres, aunque estés en horario de bloqueo.',
    systemHintOff:
      'Al activarlo, las apps elegidas se bloquean en el horario que configuraste.',
    blockingNow: 'Bloqueando ahora',
    notBlocking: 'Fuera de horario',
    systemPausedChip: 'Sistema pausado',
  },
  activity: {
    title: 'Actividad',
    today: 'Hoy',
    distance: 'Distancia',
    activeMinutes: 'Min. activos',
    generated: 'Generados',
    consumed: 'Usados',
    rejected: 'Pasos descartados: {steps}',
    history: 'Histórico reciente',
    emptyHistory: 'Aún no hay días anteriores.',
    week: 'Esta semana',
    calories: 'Calorías estimadas',
    streak: 'Racha',
    mockHint: 'Calorías y racha se estiman en el dispositivo.',
  },
  apps: {
    title: 'Aplicaciones',
    subtitle:
      'Tú eliges cuáles se bloquean y cuándo gastar el tiempo ganado. El orden es la prioridad.',
    empty: 'Todavía no hay apps controladas.',
    priority: 'Prioridad {priority}',
    cost: '{minutes} min por desbloqueo',
    up: 'Subir',
    down: 'Bajar',
    useCredits: 'Usar créditos',
    pick: 'Seleccionar aplicaciones',
    balanceTitle: 'Tiempo ganado',
    balanceReady:
      'Tienes {minutes} listos. Cada desbloqueo resta los minutos que indiques en esa app.',
    balanceEmpty:
      'Todavía no hay minutos. Camina para generar tiempo y desbloquea aquí cuando quieras.',
    blockSwitch: 'Incluir en el bloqueo',
    blockSwitchOn: 'Esta app se bloquea en el horario seleccionado hasta que tú la desbloquees.',
    blockSwitchOff: 'Esta app no se bloquea, aunque el horario esté activo.',
    enabledChip: 'Se bloquea',
    disabledChip: 'No se bloquea',
    unlockedChip: 'Desbloqueada ahora',
    remaining: 'Quedan {time}',
    priorityHint: 'La de más arriba recibe primero el tiempo ganado.',
    costLabel: 'Minutos por cada desbloqueo',
    costHint:
      'Son minutos de tiempo ganado, no pasos. Al desbloquear se restan de tu saldo.',
    costUnit: 'min',
    unlockNow: 'Desbloquear ahora · {minutes} min',
    unlockAdd: 'Sumar {minutes} min más',
    noCreditsTitle: 'Sin créditos',
    noCreditsBody: 'Camina un poco más para desbloquear esta app.',
    noCreditsChip: 'Saldo vacío',
    noCreditsCta: 'Seguir caminando',
    insufficientTitle: 'Créditos insuficientes',
    insufficientBody:
      'Tienes {available} min y quieres canjear {requested}. Elige un número igual o menor a tu saldo, o camina un poco más.',
    insufficientChip: 'Saldo corto',
    insufficientCta: 'Entendido',
    redeemedTitle: 'Tiempo canjeado',
    redeemedBody: 'Has desbloqueado {app} durante {minutes}.',
    redeemedChip: 'Canjeado',
    redeemedCta: 'Listo',
    sessionExtended: 'Se ha sumado tiempo a la sesión que ya estaba activa.',
  },
  picker: {
    title: 'Elegir apps',
    search: 'Buscar Instagram, TikTok...',
    add: 'Añadir',
    added: 'Añadida',
    header: 'Seleccionar apps',
  },
  schedule: {
    title: 'Horarios',
    autoHint:
      'Activa los días que quieras, uno a uno. Basta con un día. Si una app de tu lista sigue abierta, el candado se aplica en ese momento, sin que tengas que cerrarla. El sistema programa el bloqueo aunque Paso a Paso no esté abierta.',
    start: 'Inicio',
    end: 'Fin opcional (vacío = resto del día)',
    endPlaceholder: '23:59',
    invalidRange: 'El inicio tiene que ser anterior al fin.',
    confirm: 'Confirmar cambios',
    needDay: 'Activa al menos un día para guardar el horario.',
    unconfirmedHint: 'Hasta que confirmes, el bloqueo sigue con el horario anterior.',
    weekdays: {
      0: 'Domingo',
      1: 'Lunes',
      2: 'Martes',
      3: 'Miércoles',
      4: 'Jueves',
      5: 'Viernes',
      6: 'Sábado',
    },
  },
  settings: {
    title: 'Ajustes',
    system: 'Sistema activo',
    notifications: 'Notificaciones',
    conversion: 'Conversión',
    stepsPerMinute: 'Pasos por 1 minuto de desbloqueo',
    metersPerMinute: 'Metros por 1 minuto de desbloqueo',
    dailyGoal: 'Objetivo diario de pasos',
    conversionConfirm: 'Confirmar cambios',
    conversionConfirmBody:
      '¿Quieres aplicar los nuevos valores de pasos, metros y objetivo diario?',
    conversionNeedValue: 'Indica al menos 1 paso, 1 metro y un objetivo diario.',
    conversionUnconfirmedHint:
      'Hasta que confirmes, se siguen usando los valores de conversión anteriores.',
    permissions: 'Permisos',
    accessibility: 'Accesibilidad',
    overlay: 'Superposición',
    usage: 'Uso de apps',
    motion: 'Actividad física',
    alarms: 'Alarmas exactas',
    openAccessibility: 'Abrir accesibilidad',
    openOverlay: 'Abrir overlay',
    openUsage: 'Abrir acceso de uso',
    openAlarms: 'Alarmas exactas',
    openPrivacy: 'Leer política de privacidad',
    openTerms: 'Leer términos de uso',
    privacy: 'Privacidad',
    privacyBody:
      'Paso a Paso no envía tus pasos ni la lista de apps a un servidor. Todo vive en el teléfono. El servicio de accesibilidad solo lee el paquete en primer plano para interceptar las apps que tú elegiste. No lee el contenido de otras aplicaciones.',
    terms: 'Términos de uso',
    termsBody:
      'Los términos describen cuándo se aplica el candado, cómo canjear créditos desde esa pantalla y qué ocurre si una app de tu lista sigue abierta cuando se acaba el tiempo o llega el horario de bloqueo.',
    emergency: 'Desbloqueo de emergencia',
    emergencyTitle: 'Desbloqueo de emergencia',
    emergencyBody:
      'Esto gasta 15 minutos de saldo, o lo crea si no hay créditos. Úsalo solo si necesitas acceder ya.',
    emergencyConfirm: 'Desbloquear',
  },
  lock: {
    blocked: 'Bloqueada',
    unlocked: 'Desbloqueado',
    access: 'Acceso bloqueado',
    remaining: 'Tiempo restante',
    continue: 'Seguir',
    stepsToday: 'Hoy llevas {steps} pasos',
    stepsToMinute: 'Te faltan {steps} pasos para desbloquear 1 minuto.',
    useCredits: 'Usar créditos',
    useCreditsMinutes: 'Usar créditos · {minutes} min',
    keepMoving: 'Sigue moviéndote',
    goPaso: 'Ir a Paso a Paso',
    goHome: 'Volver al inicio',
    balanceLabel: 'Disponibles',
    costLabel: 'A canjear',
    minutesToUnlock: 'Minutos a canjear',
    minutesShort: '{minutes} min',
    redeemHint: 'Elige cuántos minutos. Al canjear, el candado desaparece y {app} vuelve a primer plano.',
    emptyHint: 'Camina un poco más para desbloquear esta app.',
    redeemingChip: 'Canjeando',
    redeemingTitle: 'Usando tus créditos…',
    resumingChip: 'Listo',
    resumingTitle: 'Volviendo a {app}',
    resumingBody: 'El candado se cierra y la app vuelve a primer plano.',
    openApp: 'Abrir {app}',
  },
  runtime: {
    permHint: 'Para bloquear las apps hace falta: {list}.',
    permOverlay: 'mostrar sobre otras apps',
    permUsage: 'uso de apps',
    permTitle: 'Permisos para bloquear apps',
    permBody:
      'Paso a Paso necesita Accesibilidad, superposición y acceso de uso para interceptar las apps que elegiste.',
    permA11yBody:
      'Sin el servicio de accesibilidad no se pueden bloquear las apps. Actívalo en Ajustes; hasta entonces el bloqueo no se puede usar.',
    permBodyOverlayUsage:
      'La superposición muestra el candado de Paso a Paso sobre las apps que tú elegiste. El acceso de uso es un respaldo para saber qué app está en primer plano. Ninguno se usa para anuncios ni para historiales de analítica.',
    later: 'Ahora no',
  },
  disclosure: {
    continue: 'Continuar',
    overlayTitle: 'Mostrar sobre otras apps',
    overlayBody:
      'El permiso de superposición permite mostrar la pantalla de bloqueo de Paso a Paso encima de las aplicaciones que tú has seleccionado. No se usa para publicidad ni para contenido ajeno al bloqueo.',
    usageTitle: 'Acceso de uso',
    usageBody:
      'El acceso de uso es un respaldo para saber qué aplicación está en primer plano si el servicio de accesibilidad no emite un evento. También sirve para reaplicar el candado si esa app sigue abierta. No se guarda un historial de uso para analítica ni se envía fuera del teléfono.',
    motionBody:
      'La actividad física se usa para contar tus pasos en el dispositivo y convertirlos en créditos de tiempo de desbloqueo. Los datos no salen del teléfono.',
    motionTitle: 'Actividad física',
    alarmsBody:
      'Las alarmas exactas activan el modo bloqueo a la hora que configuraste y también cuando se acaba el tiempo canjeado con créditos, aunque Paso a Paso no esté abierta. Si las deniegas, el candado puede retrasarse unos minutos.',
    a11yCard:
      'Solo detecta el paquete de la app en primer plano. No lee contenidos de otras apps. Verás una explicación completa antes de ir a Ajustes.',
    a11yTitle: 'Uso del servicio de accesibilidad',
    a11yIntro:
      'Paso a Paso necesita el servicio de Accesibilidad para una sola función: saber qué aplicación está en primer plano y compararla con la lista que tú mismo has elegido limitar. Eso incluye tanto cuando abres una de esas apps como cuando una de ellas sigue en pantalla y toca volver a bloquearla.',
    a11yDataTitle: 'Qué datos se usan',
    a11yData:
      'Únicamente el identificador de paquete (package name) de la aplicación que está en pantalla. No se leen textos, mensajes, fotos, botones, ni el contenido visual de otras apps.',
    a11yUseTitle: 'Para qué se usa',
    a11yUse:
      'Si el paquete está en tu lista de apps bloqueadas, no hay una pausa activa y no existe una sesión de desbloqueo vigente, Paso a Paso vuelve al inicio y muestra su propia pantalla de bloqueo. La misma regla se aplica si se acaba el tiempo que canjeaste con créditos o si llega la hora de inicio de bloqueo y esa app sigue en primer plano: no hace falta cerrarla y volver a abrirla. Es una regla fija: si ocurre X, se hace Y. No hay un agente autónomo que decida por ti.',
    a11yNotTitle: 'Qué no hace',
    a11yNot:
      'No lee el contenido de otras apps. No pulsa botones dentro de aplicaciones de terceros. No captura pantallas. No graba audio. No cambia ajustes del sistema. Paso a Paso no es una herramienta de accesibilidad para personas con discapacidad y no se declara como tal.',
    a11yShareTitle: 'Con quién se comparte',
    a11yShare:
      'Ese identificador de paquete no se envía a un servidor ni se usa para publicidad. Permanece en el teléfono para aplicar tu política de bloqueo.',
    a11yCheck: 'He leído esta explicación y acepto el uso descrito del servicio de accesibilidad.',
    a11yAccept: 'Entiendo y quiero continuar',
    a11yDecline: 'Ahora no',
  },
  privacy: {
    title: 'Privacidad',
    updated: 'Última actualización: 1 de septiembre de 2026.',
    intro:
      'Paso a Paso es una app de bienestar digital. Convierte actividad física —sobre todo pasos— en tiempo de uso de las aplicaciones que tú eliges limitar. Esta política describe qué datos se usan, para qué y dónde se quedan.',
    dataTitle: 'Datos que trata la app',
    data:
      'En el dispositivo se guardan: pasos del sensor, créditos de desbloqueo, la lista de apps que tú seleccionas, horarios, sesiones temporales, el estado de los permisos y, en Android, el estado local de la prueba y de Paso Plus. No se crea una cuenta. No hay servidor propio al que se envíen estos datos.',
    a11yTitle: 'Servicio de accesibilidad',
    a11y:
      'Se usa solo para leer el paquete de la app en primer plano y compararlo con tu lista. Eso cubre el momento en que abres una app y también el momento en que una app de tu lista sigue en pantalla cuando se acaba el tiempo canjeado o llega el horario de bloqueo. canRetrieveWindowContent está desactivado: la app no puede recuperar el contenido de las ventanas de terceros. No se declara isAccessibilityTool porque Paso a Paso no es una herramienta para personas con discapacidad.',
    usageTitle: 'Acceso de uso',
    usage:
      'PACKAGE_USAGE_STATS se consulta como respaldo para el paquete en primer plano, incluso si esa app lleva un rato abierta. No se construye un historial de uso para analítica, publicidad ni perfiles.',
    overlayTitle: 'Superposición',
    overlay:
      'SYSTEM_ALERT_WINDOW se usa exclusivamente para mostrar el candado de Paso a Paso sobre las apps que tú bloqueaste. No hay anuncios ni overlays ajenos al bloqueo.',
    healthTitle: 'Actividad física',
    health:
      'ACTIVITY_RECOGNITION y el sensor de pasos generan créditos de tiempo. Un servicio en primer plano de tipo health mantiene el conteo con una notificación visible mientras el sistema está activo y, si hay horario, solo dentro de esa ventana. Puedes ocultarla o deslizarla; en ese caso el conteo en segundo plano se detiene hasta que vuelvas a iniciar el seguimiento. Los datos de salud no se comparten con terceros. La actividad marcada como manual puede verse en el diario, pero no genera créditos.',
    shareTitle: 'Compartir y vender datos',
    share:
      'Paso a Paso no vende datos. No comparte pasos, apps bloqueadas ni identificadores de primer plano con anunciantes, analítica de terceros ni redes sociales. Las compras in-app las procesa Google Play; la app no recibe tu tarjeta ni el número de cuenta de Google.',
    billingTitle: 'Compras en Google Play',
    billing:
      'Paso Plus se vende solo en Android, con Google Play Billing. Hay una prueba de 14 días en el dispositivo, un plan mensual, un plan anual y un pago único de por vida. Google Play guarda el comprobante de la compra en tu cuenta de Google. Paso a Paso consulta en el teléfono si la suscripción o el pago único sigue activo, para desbloquear funciones. No se envían pasos, listas de apps ni el paquete en primer plano a Google ni a un servidor propio para cobrar.',
    retentionTitle: 'Conservación y control',
    retention:
      'Los datos viven en el almacenamiento local del teléfono. Si desinstalas la app o borras sus datos en Ajustes del sistema, se eliminan. Puedes desactivar accesibilidad, superposición, acceso de uso y actividad física en cualquier momento; la app dejará de poder bloquear o contar pasos.',
  },
  terms: {
    title: 'Términos de uso',
    updated: 'Última actualización: 1 de septiembre de 2026.',
    intro:
      'Estos términos describen cómo funciona el bloqueo de Paso a Paso. Al activar el sistema aceptas este comportamiento y la política de privacidad. El texto coincide con la página pública de términos.',
    serviceTitle: 'Qué hace la app',
    service:
      'Paso a Paso te ayuda a usar menos las apps que tú eliges. Caminar genera créditos. Los créditos se canjean por minutos de uso. Tú fijas la lista, el horario y cuántos pasos valen un minuto.',
    lockTitle: 'Cuándo se aplica el candado',
    lock:
      'Si una app de tu lista está en primer plano, el horario de bloqueo está activo y no hay una sesión de desbloqueo vigente, Paso a Paso vuelve al inicio y muestra su propia pantalla de bloqueo. Eso ocurre al abrir esa app y también si ya la tenías abierta: cuando se acaba el tiempo canjeado con créditos, o cuando llega la hora de inicio de bloqueo que configuraste. No hace falta cerrar la app y volver a entrar para que el candado se aplique.',
    methodTitle: 'Cómo se hace, sin leer otras apps',
    method:
      'Para saber qué app está en pantalla se usa el identificador de paquete, no el contenido. El servicio de accesibilidad no recupera textos, mensajes, fotos ni botones de terceros (canRetrieveWindowContent está desactivado). La superposición muestra solo el candado de Paso a Paso. El acceso de uso es un respaldo del paquete en primer plano. Las alarmas del sistema avisan al reloj de pared y al final de una sesión. No se añaden permisos extra para este rebloqueo.',
    creditsTitle: 'Créditos y sesiones',
    credits:
      'Una sesión dura el tiempo que pagaste con créditos. Cuando el sistema está activo y tienes saldo, puedes canjearlo desde el candado y elegir cuántos minutos usar, sin abrir primero Paso a Paso. Al canjear, el candado se cierra y la app a la que intentabas entrar vuelve a primer plano. Cuando ese tiempo termina, la sesión deja de estar vigente y, si sigues dentro de esa app, el candado se reaplica. También puedes canjear o extender una sesión desde la pestaña Apps.',
    controlTitle: 'Tu control',
    control:
      'Puedes quitar apps de la lista, cambiar el horario, pausar, desactivar el sistema o revocar accesibilidad, superposición, acceso de uso y actividad física. Si revocas esos permisos, Paso a Paso dejará de poder bloquear o contar pasos.',
    emergencyTitle: 'Desbloqueo de emergencia',
    emergency:
      'En Ajustes hay un desbloqueo de emergencia que gasta 15 minutos de saldo, o los crea si no hay créditos. Está pensado para un acceso puntual, no para sustituir el horario. No forma parte de Paso Plus: sigue disponible en el plan gratis.',
    plusTitle: 'Paso Plus',
    plus:
      'El bucle caminar, créditos y desbloqueo es gratis. Tras 14 días de prueba, el plan gratis limita a 3 apps, un horario común y sin historial largo. Plus (mensual, anual o de por vida, vía Google Play) quita esos límites. Puedes cancelar una suscripción en Google Play. Un desbloqueo de emergencia no se cobra como función de pago.',
    notA11yTitle: 'No es una herramienta de accesibilidad',
    notA11y:
      'Paso a Paso no es una ayuda para personas con discapacidad y no se declara como tal. El servicio de accesibilidad solo aplica la regla de bloqueo que tú configuraste.',
    acceptTitle: 'Aceptación',
    accept:
      'Si no estás de acuerdo con estos términos, no actives el sistema o desinstala la app. El tratamiento de datos se describe en la política de privacidad.',
  },
  plus: {
    screenTitle: 'Paso Plus',
    title: 'Más control, mismo candado',
    subtitle:
      'El bucle caminar → créditos → desbloqueo es gratis. Plus amplía cuántas apps y horarios controlas, y el historial.',
    chipTrial: 'Prueba · {days} días',
    chipFree: 'Plan gratis',
    bannerTrial:
      'Llevas Paso Plus de prueba. Te quedan {days} días con apps ilimitadas, horarios por día e historial.',
    bannerFree: 'Plan gratis: hasta 3 apps y un horario común. Plus desbloquea el resto.',
    seePlans: 'Ver planes',
    unlockCta: 'Desbloquear con Plus',
    includedTitle: 'Siempre gratis',
    includedFree:
      'Hasta 3 apps, un horario semanal compartido, conversión por presets, créditos, pausa y 1 desbloqueo de emergencia al día.',
    plusTitle: 'Con Plus',
    includedPlus:
      'Apps ilimitadas, hora distinta por día, saltar el bloqueo un día, conversión libre, modo aditivo, minutos distintos por app, racha, calorías e historial.',
    recommended: 'Recomendado',
    subscribe: 'Continuar con Google Play',
    working: 'Abriendo Google Play…',
    restore: 'Restaurar compras',
    pricePlay: 'Precio en Google Play',
    catalogHint:
      'Los precios salen de Google Play. Si no aparecen, abre la app con una cuenta de prueba o publica los productos en Play Console.',
    legal:
      'El pago lo procesa Google Play. Paso a Paso no ve tu tarjeta ni envía pasos o listas de apps a un servidor. Puedes cancelar la suscripción en Play Store.',
    errorRefresh: 'No se pudo consultar Google Play.',
    errorUnavailable: 'Las compras in-app solo están en Android con Google Play.',
    errorUnknownProduct: 'Ese plan no está disponible.',
    errorPurchase: 'Google Play no pudo completar la compra.',
    activeChip: 'Activo',
    activeTitle: 'Tienes Paso Plus',
    activeBody:
      'Apps ilimitadas, horarios por día e historial están desbloqueados. Gestiona o cancela la suscripción en Google Play.',
    appsLimitTitle: 'Límite del plan gratis',
    appsLimitBody: 'El plan gratis incluye 3 apps. Quita una o pasa a Plus para añadir más.',
    costLocked: 'En el plan gratis cada desbloqueo dura 10 minutos. Plus permite elegir el coste por app.',
    conversionLocked: 'El plan gratis usa presets. Plus permite números libres y el modo aditivo.',
    scheduleShared:
      'En el plan gratis todos los días activos usan el mismo horario. Plus permite una hora distinta por día.',
    skipToday: 'No bloquear hoy',
    skipTodayHint: 'Salta el horario solo para hoy. Disponible en Plus.',
    insightsLockedTitle: 'Historial y racha',
    insightsLockedBody: 'Hoy puedes ver tus pasos. La racha, las calorías y los días anteriores son Plus.',
    additive: 'Sumar pasos y distancia',
    additiveHint: 'Si está apagado, se usa lo que dé más créditos en cada tramo. Plus.',
    settingsStatusTrial: 'Prueba de Plus · {days} días',
    settingsStatusFree: 'Plan gratis',
    settingsStatusPlus: 'Paso Plus activo',
    settingsManage: 'Planes y restaurar compras',
    plan: {
      yearly: {
        title: 'Plus anual',
        subtitle: 'El plan que conviene si vas a usarlo cada día.',
      },
      monthly: {
        title: 'Plus mensual',
        subtitle: 'Más flexible. Sale más caro por mes que el anual.',
      },
      lifetime: {
        title: 'Plus de por vida',
        subtitle: 'Un solo pago. Sin renovación.',
      },
    },
  },
  weekdays: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
} as const;

export type Messages = typeof es;

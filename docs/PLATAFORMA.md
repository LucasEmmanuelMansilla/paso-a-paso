# Limitaciones de plataforma

Documento de lo que las APIs públicas permiten. No hay workarounds frágiles ni APIs privadas.

## Android (objetivo del MVP)

### Bloqueo de apps

Una app de consumidor **no puede** matar o desinstalar Instagram. Lo que sí puede hacer, con consentimiento:

1. `AccessibilityService` recibe `TYPE_WINDOW_STATE_CHANGED` y el package name.
2. Si el package está en la lista bloqueada y no hay sesión activa, se vuelve al inicio y se muestra el candado.
3. `SYSTEM_ALERT_WINDOW` dibuja el candado como superposición (mecanismo principal). Si no hay permiso o `addView` falla, se lanza `LockActivity` como respaldo.

No se usa `PACKAGE_USAGE_STATS`: Accessibility es el único detector de primer plano (ver `DECISIONES-PUBLICACION-ANDROID.md` §2.3).

**Play Store:** no marcar `isAccessibilityTool`. Hay que declarar el servicio, mostrar un disclosure y pedir consentimiento. Google puede rechazar el uso si considera que el servicio no está justificado.

**Descartado:** Device Owner / DPC (exige factory reset o MDM), Digital Wellbeing (no está abierto a terceros), `QUERY_ALL_PACKAGES` (se listan launchers con el intent MAIN/LAUNCHER).

### Actividad física

Fuente primaria: `Sensor.TYPE_STEP_COUNTER` + `ACTIVITY_RECOGNITION` (Android 10+). El listener vive con el proceso (app o AccessibilityService). El contador hardware es acumulativo: si el proceso muere, el próximo arranque recupera el delta. No hay foreground service. El aviso de conteo es una notificación normal, deslizable.

Health Connect es la vía oficial para distancia y entrenamientos. `recordingMethod` **no es fiable** en datos que vienen de Google Fit (suele llegar `UNKNOWN`). Por eso los créditos no dependen de entradas manuales de Fit: el sensor del dispositivo es la fuente de verdad.

### Background y horarios

- AccessibilityService sobrevive a que la UI de React Native se cierre.
- `StepTracker` registra el sensor mientras el proceso vive; no es un FGS.
- `AlarmManager.setExactAndAllowWhileIdle` + `SCHEDULE_EXACT_ALARM`, incluido el corte de medianoche.
- `BOOT_COMPLETED` vuelve a registrar el contador.

Si el usuario revoca accesibilidad, overlay o batería, el SO lo permite. Paso lo detecta y deja de poder interceptar; no hay forma legítima de impedirlo.

## iOS (Fase 3)

### Bloqueo

La única vía oficial es Screen Time:

- `FamilyControls` + `FamilyActivityPicker` (tokens opacos)
- `ManagedSettingsStore.shield`
- `DeviceActivityMonitor` para horarios
- `ShieldConfiguration` / `ShieldAction` para personalizar el escudo

El entitlement `com.apple.developer.family-controls` vale para desarrollo. **Distribuir en TestFlight/App Store exige aprobación de Family Controls (Distribution)** por cada bundle ID, incluidas las extensiones.

Sin ese entitlement, **no se implementa un falso bloqueo**. El módulo nativo responde `supported: false`.

iOS no permite listar las apps instaladas ni interceptar aperturas por package name.

### Actividad

- `CMPedometer` (pasos y distancia del propio iPhone)
- HealthKit para totales alineados con Salud y el Apple Watch (NSHealthShareUsageDescription + entitlement)

### Background

Muy restringido. No hay un equivalente a AccessibilityService. El horario real de shields se programa en la extensión `DeviceActivityMonitor`, no en la app RN.

## Evasión

| Vector | Mitigación | Impenetrable |
| --- | --- | --- |
| Cerrar Paso | El servicio nativo sigue | Forzar detención del servicio |
| Cambiar la hora | Sesiones con `elapsedRealtime` | Reboot (se reconcilia con reloj de pared) |
| Agitar el teléfono | Tope de 3 pasos/s y 80k/día | Algunos chipsets cuentan sacudidas |
| Datos manuales de Fit | Se ignora `manual`; se prioriza sensor | Fit a menudo marca `unknown` |
| Desinstalar Paso | Ninguna en una app de consumidor | Solo MDM / Device Owner |
| Otro usuario / work profile | Otro sandbox | Limitación del SO |

## Health Connect / HealthKit en este repo

El MVP acredita pasos del **sensor**. Health Connect/HealthKit se pueden enchufar en `ActivityProvider` sin tocar el dominio. No se finge un bloqueo iOS.

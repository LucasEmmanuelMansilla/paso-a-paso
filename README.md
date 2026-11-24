# Paso

Movimiento a cambio de pantalla. Paso bloquea las apps que elijas y solo las desbloquea cuando hay actividad física real medida por el sensor del teléfono.

El MVP está pensado para **Android**. iOS cuenta pasos con Core Motion, pero **no puede restringir otras apps** sin el entitlement de Family Controls.

El análisis de plataforma está en [docs/PLATAFORMA.md](docs/PLATAFORMA.md). También puedes abrir el canvas [plataforma-arquitectura](C:/Users/User/.cursor/projects/c-Users-User-Desktop-salud-app/canvases/plataforma-arquitectura.canvas.tsx) junto al chat.

## Requisitos

- Node.js **22.13+** (React Native 0.87 lo exige; con Node 20 Metro puede fallar)
- JDK 17
- Android Studio + SDK (compileSdk 37)
- Un **teléfono físico Android** para probar bloqueo y pasos (el emulador casi nunca tiene `TYPE_STEP_COUNTER`)

En Windows, si CMake/Ninja falla por rutas de más de 260 caracteres:

```powershell
$env:GRADLE_USER_HOME = "$env:USERPROFILE\.gradle"
npm run android
```

## Scripts

```sh
npm install
npm test
npx tsc --noEmit
npm start
npm run android
```

En iOS (macOS):

```sh
bundle exec pod install
npm run ios
```

## Cómo probar el flujo real en Android

1. Instala la app en un dispositivo físico: `npm run android`.
2. Abre **Ajustes > Permisos** en Paso y concede:
   - Actividad física / reconocimiento de actividad
   - Servicio de accesibilidad de Paso (obligatorio para interceptar apps)
   - Mostrar sobre otras apps (recomendado)
   - Acceso a uso (complementario)
   - Alarmas exactas (para el horario de las 08:00)
3. En **Bloqueo**, agrega Instagram, TikTok o YouTube y elige el horario.
4. En **Hoy**, comprueba que diga **Bloqueo activo**. Si dice **Bloqueo en pausa**, pulsa **Activar**.
5. Camina. Los créditos salen del **contador de pasos del hardware**, no de un botón.
6. Abre una app bloqueada: debe aparecer la pantalla de interceptación.
7. Gasta créditos. El temporizador usa `elapsedRealtime`, así que cambiar la hora del sistema no alarga la sesión.

## Qué es real y qué no

| Capacidad | Android | iOS |
| --- | --- | --- |
| Bloquear apps de terceros | Sí, AccessibilityService + actividad de bloqueo | No, sin Family Controls |
| Pasos reales | `Sensor.TYPE_STEP_COUNTER` | `CMPedometer` |
| Horario con la app cerrada | `AlarmManager` + boot receiver | Limitado; DeviceActivity en Fase 3 |
| Impedir desinstalar Paso | No (limitación del SO) | No |

No se usa Device Owner, APIs privadas ni `isAccessibilityTool=true`. Play Console exigirá declaración de AccessibilityService y consentimiento visible.

## Arquitectura

```
UI (screens, components)
  → application (casos de uso + runtime)
    → domain (créditos, prioridad, horarios, sesiones, antifraude)
      → infrastructure (MMKV, native bridges, ActivityProvider)
        → Android / iOS
```

Los tests de Jest cubren la lógica de negocio sin dispositivo.

## Diseño (Esfera)

- Colores, tipografía y espaciado en [`src/theme.ts`](src/theme.ts), con modo claro y oscuro según el sistema. Las vistas nativas usan la misma paleta en `android/.../ui/PasoTheme.kt`.
- Tipografía: Archivo (OFL) en [`assets/fonts`](assets/fonts), copiada a `android/app/src/main/assets/fonts` y registrada en `ios/Paso/Info.plist`. Tras agregar fuentes en iOS: `bundle exec pod install`.
- Íconos y splash: `python scripts/generate_brand_assets.py` regenera los PNG; el ícono adaptativo y el splash de Android son vectores en `res/drawable`.
- Gráficas de Play Store, anuncios y `web/og.png`: `node scripts/store-graphics/render.mjs` las redibuja con Chrome a partir de `scripts/store-graphics/graphics.html`. La web usa las mismas fuentes en woff2, en [`web/fonts`](web/fonts).

## Sitio web (landing + privacidad)

La carpeta [`web/`](web/) es un sitio estático: sin build, sin cookies, sin analítica de terceros.

- [`web/index.html`](web/index.html) — landing de producto
- [`web/privacidad.html`](web/privacidad.html) — política de privacidad y términos (esta es la URL para Play Console)

Publicación: apunta el directorio de salida a `web` y deja el comando de build vacío.

- **Vercel:** conecta el repo. El `vercel.json` de la raíz ya declara `outputDirectory: web`.
- **Cloudflare Pages:** sin comando de build. El `wrangler.toml` publica `web/`. En el dashboard, Output directory = `web`.
- **Netlify:** output directory `web`, sin build.
- **GitHub Pages:** publica el contenido de `web/` (el archivo `.nojekyll` ya está).

En Play Console pega `https://TU-DOMINIO/privacidad` (Cloudflare sirve `privacidad.html` en esa ruta). `https://TU-DOMINIO/privacidad.html` redirige a la misma página.



El usuario elige cuántos pasos valen 1 minuto y su objetivo diario durante el onboarding. También se pueden cambiar después en Ajustes.

Valores iniciales si aún no ha elegido:

- 100 pasos = 1 min
- 100 metros = 1 min (1 km = 10 min)
- Objetivo diario: 6.000 pasos
- Modo `best_of`: no se suman pasos y distancia del mismo tramo

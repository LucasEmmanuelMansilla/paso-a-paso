# Paso Plus — Google Play Billing

Las compras in-app van por **Google Play Billing** (obligatorio para bienes digitales en Play Store). No hay Stripe, RevenueCat ni servidor propio.

## Productos a crear en Play Console

Aplicación: `com.saludapp`.

| ID de producto | Tipo | Base plan | Notas |
| --- | --- | --- | --- |
| `paso_plus_yearly` | Suscripción | anual (P1Y) | Oferta por defecto en la app |
| `paso_plus_monthly` | Suscripción | mensual (P1M) | Ancla de precio |
| `paso_plus_lifetime` | Compra administrada (in-app) | — | Un solo pago, no consumible |

Precios sugeridos (ajústalos por país): anual ~ equivalente a 3–4 meses del mensual; mensual más caro por mes; lifetime ~ 2–3 anuales.

Opcional en la suscripción anual: periodo de prueba de Google (además de los 14 días locales de la app).

## Licencias de prueba

Añade cuentas de Gmail en Play Console → Ajustes → Licencias. En un dispositivo con esa cuenta, las compras de prueba no cobran de verdad.

Hasta que los productos estén publicados (aunque sea en borrador interno), `getProducts` puede devolver lista vacía. La app sigue funcionando: 14 días de Plus y luego límites free.

## Qué no hace el código

- No valida recibos en un backend. Confía en `queryPurchasesAsync` (compras activas de esa cuenta en ese dispositivo).
- Restaurar compras = volver a consultar Play.
- iOS no cobra: sin Family Controls no hay el mismo producto.

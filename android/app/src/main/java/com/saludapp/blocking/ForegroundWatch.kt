package com.saludapp.blocking

/**
 * Recuerda la app en primer plano según los eventos de Accesibilidad.
 *
 * Se guarda el último paquete de una app real para reaplicar el candado
 * cuando expire una sesión o arranque el horario, aunque no haya un
 * cambio de ventana.
 */
object ForegroundWatch {
  const val FALLBACK_INTERVAL_MS = 5_000L

  @Volatile
  private var lastUserPackage: String? = null

  fun rememberPackage(packageName: String) {
    if (packageName.isBlank() || isTransientUi(packageName)) {
      return
    }
    lastUserPackage = packageName
  }

  fun lastUserPackage(): String? = lastUserPackage

  private fun isTransientUi(packageName: String): Boolean {
    return packageName.startsWith("com.android.systemui") ||
      packageName.contains("inputmethod") ||
      packageName == "com.google.android.permissioncontroller" ||
      packageName == "com.android.permissioncontroller"
  }
}

package com.saludapp.analytics

import android.content.Context
import com.google.firebase.analytics.FirebaseAnalytics

/**
 * Controla la recogida de Firebase según quién esté al frente
 * (analitica-uso RF-06, RF-10):
 * - la pantalla de bloqueo la apaga, así no abre sesiones ni suma tiempo de
 *   uso ni revela cuándo hubo un bloqueo;
 * - la app normal la vuelve a encender solo si la persona no la apagó en
 *   Ajustes → Datos de uso. Ese interruptor lo manda JS con `setUserEnabled`.
 */
object AnalyticsGate {
  private const val PREFS = "paso_analytics"
  private const val KEY_ENABLED = "enabled"

  fun suspend(context: Context) {
    setCollection(context, false)
  }

  fun resume(context: Context) {
    setCollection(context, isUserEnabled(context))
  }

  /** Guarda el interruptor de la persona; por defecto está encendido (D-02). */
  fun setUserEnabled(context: Context, enabled: Boolean) {
    context.applicationContext
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(KEY_ENABLED, enabled)
      .apply()
  }

  private fun isUserEnabled(context: Context): Boolean =
    context.applicationContext
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getBoolean(KEY_ENABLED, true)

  private fun setCollection(context: Context, enabled: Boolean) {
    try {
      FirebaseAnalytics.getInstance(context.applicationContext)
        .setAnalyticsCollectionEnabled(enabled)
    } catch (_: Exception) {
      // Sin Firebase disponible no hay nada que apagar; el bloqueo sigue igual.
    }
  }
}

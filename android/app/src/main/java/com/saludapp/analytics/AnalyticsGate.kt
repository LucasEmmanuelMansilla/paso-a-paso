package com.saludapp.analytics

import android.content.Context
import com.google.firebase.analytics.FirebaseAnalytics

/**
 * Apaga la recogida de Firebase mientras se muestra la pantalla de bloqueo
 * (analitica-uso RF-10): esa pantalla no debe abrir sesiones ni sumar tiempo
 * de uso, ni revelar cuándo hubo un bloqueo.
 *
 * PROVISIONAL (T-02): `resume` vuelve a encender siempre. En T-11 debe
 * respetar el interruptor «Datos de uso» de la persona.
 */
object AnalyticsGate {
  fun suspend(context: Context) {
    setEnabled(context, false)
  }

  fun resume(context: Context) {
    setEnabled(context, true)
  }

  private fun setEnabled(context: Context, enabled: Boolean) {
    try {
      FirebaseAnalytics.getInstance(context.applicationContext)
        .setAnalyticsCollectionEnabled(enabled)
    } catch (_: Exception) {
      // Sin Firebase disponible no hay nada que apagar; el bloqueo sigue igual.
    }
  }
}

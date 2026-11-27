package com.saludapp.boot

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.saludapp.activity.StepTracker
import com.saludapp.blocking.PolicyStore
import com.saludapp.schedule.PasoAlarms

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (
      intent.action != Intent.ACTION_BOOT_COMPLETED &&
      intent.action != Intent.ACTION_LOCKED_BOOT_COMPLETED
    ) {
      return
    }
    // Un reinicio termina la pausa corta (D-18): al encender el bloqueo ya está activo.
    PolicyStore.setPause(context, 0)
    try {
      PasoAlarms.sync(context)
      StepTracker.start(context)
    } catch (_: Exception) {
      // Sin permiso de actividad o restricciones del SO: no hay conteo hasta el próximo arranque.
    }
  }
}

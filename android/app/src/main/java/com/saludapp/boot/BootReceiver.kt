package com.saludapp.boot

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.saludapp.activity.StepCounterService
import com.saludapp.schedule.PasoAlarms

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (
      intent.action != Intent.ACTION_BOOT_COMPLETED &&
      intent.action != Intent.ACTION_LOCKED_BOOT_COMPLETED
    ) {
      return
    }
    try {
      PasoAlarms.sync(context)
      StepCounterService.sync(context)
    } catch (_: Exception) {
      // Sin permiso de actividad o restricciones del SO: no hay conteo hasta el próximo arranque.
    }
  }
}

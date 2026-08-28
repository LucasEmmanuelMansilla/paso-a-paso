package com.saludapp.boot

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.saludapp.activity.StepCounterService
import com.saludapp.blocking.PolicyStore

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (
      intent.action != Intent.ACTION_BOOT_COMPLETED &&
      intent.action != Intent.ACTION_LOCKED_BOOT_COMPLETED
    ) {
      return
    }
    val policy = PolicyStore.load(context)
    if (policy.systemEnabled) {
      StepCounterService.start(context)
    }
  }
}

package com.saludapp.schedule

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.saludapp.R
import com.saludapp.activity.StepCounterService
import com.saludapp.blocking.AppBlocker
import com.saludapp.blocking.PolicyStore

class ScheduleReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getIntExtra("alarmId", PasoAlarms.START)
    when (id) {
      PasoAlarms.WARNING -> {
        notify(context, context.getString(R.string.lock_soon_title), context.getString(R.string.lock_soon_body))
      }
      PasoAlarms.END -> {
        val active = ScheduleEvaluator.isLockWindowActive(PolicyStore.load(context))
        PolicyStore.setLockMode(context, active)
        StepCounterService.sync(context)
        PasoAlarms.sync(context)
      }
      PasoAlarms.SESSION_END -> {
        AppBlocker.enforceForeground(context)
        PasoAlarms.sync(context)
      }
      else -> {
        PolicyStore.setLockMode(context, true)
        StepCounterService.sync(context)
        notify(context, context.getString(R.string.lock_now_title), context.getString(R.string.lock_now_body))
        AppBlocker.enforceForeground(context)
        PasoAlarms.sync(context)
      }
    }
  }

  private fun notify(context: Context, title: String, body: String) {
    val manager = context.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(
        NotificationChannel("paso-events", context.getString(R.string.app_name), NotificationManager.IMPORTANCE_DEFAULT),
      )
    }
    val notification = NotificationCompat.Builder(context, "paso-events")
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle(title)
      .setContentText(body)
      .build()
    manager.notify(88, notification)
  }
}

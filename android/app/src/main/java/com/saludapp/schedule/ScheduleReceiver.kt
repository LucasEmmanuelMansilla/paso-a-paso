package com.saludapp.schedule

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.saludapp.R
import com.saludapp.activity.StepTracker
import com.saludapp.blocking.AppBlocker
import com.saludapp.blocking.PolicyStore

class ScheduleReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (
      intent.action == Intent.ACTION_DATE_CHANGED ||
      intent.action == Intent.ACTION_TIMEZONE_CHANGED
    ) {
      StepTracker.refresh(context)
      PasoAlarms.sync(context)
      return
    }
    val id = intent.getIntExtra("alarmId", PasoAlarms.START)
    when (id) {
      PasoAlarms.WARNING -> {
        notify(context, context.getString(R.string.lock_soon_title), context.getString(R.string.lock_soon_body))
      }
      PasoAlarms.DAY_FLUSH, PasoAlarms.DAY_ROLLOVER -> {
        StepTracker.refresh(context)
        PasoAlarms.sync(context)
      }
      PasoAlarms.END -> {
        val active = ScheduleEvaluator.isLockWindowActive(PolicyStore.load(context))
        PolicyStore.setLockMode(context, active)
        StepTracker.start(context)
        PasoAlarms.sync(context)
      }
      PasoAlarms.SESSION_END -> {
        AppBlocker.enforceForeground(context)
        PasoAlarms.sync(context)
      }
      PasoAlarms.PAUSE_END -> {
        val active = ScheduleEvaluator.isLockWindowActive(PolicyStore.load(context))
        PolicyStore.setLockMode(context, active)
        AppBlocker.enforceForeground(context)
        PasoAlarms.sync(context)
      }
      else -> {
        PolicyStore.setLockMode(context, true)
        StepTracker.start(context)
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

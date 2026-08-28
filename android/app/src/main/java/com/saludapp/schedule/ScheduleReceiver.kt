package com.saludapp.schedule

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.saludapp.R
import com.saludapp.blocking.PolicyStore

class ScheduleReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getIntExtra("alarmId", 1)
    if (id == 2) {
      notify(context, context.getString(R.string.lock_soon_title), context.getString(R.string.lock_soon_body))
      return
    }
    PolicyStore.setLockMode(context, true)
    notify(context, context.getString(R.string.lock_now_title), context.getString(R.string.lock_now_body))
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

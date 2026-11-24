package com.saludapp.activity

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.saludapp.MainActivity
import com.saludapp.R

/**
 * Aviso de que se están contando pasos. No es un FGS: se puede deslizar o
 * ocultar y el sensor sigue registrado.
 */
object StepNotice {
  const val ACTION_DISMISS = "com.saludapp.action.DISMISS_STEP_NOTICE"
  private const val CHANNEL = "paso-steps"
  private const val NOTIFICATION_ID = 42

  fun showIfNeeded(context: Context) {
    val app = context.applicationContext
    if (StepStore.isNotificationDismissed(app)) {
      return
    }
    if (!canPost(app)) {
      return
    }
    val manager = app.getSystemService(NotificationManager::class.java) ?: return
    if (isPosted(manager)) {
      return
    }
    ensureChannel(app, manager)
    manager.notify(NOTIFICATION_ID, build(app))
  }

  fun dismiss(context: Context) {
    val app = context.applicationContext
    StepStore.setNotificationDismissed(app, true)
    app.getSystemService(NotificationManager::class.java)?.cancel(NOTIFICATION_ID)
  }

  private fun canPost(context: Context): Boolean {
    if (Build.VERSION.SDK_INT >= 33) {
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.POST_NOTIFICATIONS,
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) {
        return false
      }
    }
    val manager = context.getSystemService(NotificationManager::class.java) ?: return false
    return manager.areNotificationsEnabled()
  }

  private fun isPosted(manager: NotificationManager): Boolean {
    if (Build.VERSION.SDK_INT < 23) {
      return false
    }
    return manager.activeNotifications.any { it.id == NOTIFICATION_ID }
  }

  private fun ensureChannel(context: Context, manager: NotificationManager) {
    if (Build.VERSION.SDK_INT < 26) {
      return
    }
    val channel = NotificationChannel(
      CHANNEL,
      context.getString(R.string.steps_channel),
      NotificationManager.IMPORTANCE_LOW,
    )
    channel.description = context.getString(R.string.steps_notification)
    channel.setShowBadge(false)
    manager.createNotificationChannel(channel)
  }

  private fun build(context: Context) = NotificationCompat.Builder(context, CHANNEL)
    .setContentTitle(context.getString(R.string.app_name))
    .setContentText(context.getString(R.string.steps_notification))
    .setSmallIcon(R.drawable.ic_notification)
    .setContentIntent(launchIntent(context))
    .setDeleteIntent(dismissIntent(context))
    .setOngoing(false)
    .setAutoCancel(false)
    .setSilent(true)
    .setOnlyAlertOnce(true)
    .setPriority(NotificationCompat.PRIORITY_LOW)
    .addAction(
      android.R.drawable.ic_menu_close_clear_cancel,
      context.getString(R.string.steps_notification_hide),
      dismissIntent(context, requestCode = 2),
    )
    .build()

  private fun launchIntent(context: Context): PendingIntent {
    return PendingIntent.getActivity(
      context,
      0,
      Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun dismissIntent(context: Context, requestCode: Int = 1): PendingIntent {
    return PendingIntent.getBroadcast(
      context,
      requestCode,
      Intent(context, StepNoticeReceiver::class.java).setAction(ACTION_DISMISS),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}

class StepNoticeReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action == StepNotice.ACTION_DISMISS) {
      StepNotice.dismiss(context)
    }
  }
}

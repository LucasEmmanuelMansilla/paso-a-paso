package com.saludapp.activity

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import com.saludapp.MainActivity
import com.saludapp.R
import com.saludapp.blocking.LockOverlayWindow
import com.saludapp.blocking.PolicyStore
import com.saludapp.schedule.ScheduleEvaluator

class StepCounterService : Service(), SensorEventListener {
  private var sensorManager: SensorManager? = null
  private var usingDetector = false
  private val handler = Handler(Looper.getMainLooper())
  private val stopAtWindowEnd = Runnable { sync(this) }

  override fun onCreate() {
    super.onCreate()
    ensureChannel()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIFICATION_ID, buildNotification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)
    } else {
      startForeground(NOTIFICATION_ID, buildNotification())
    }
    sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
    val counter = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
    val detector = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)
    when {
      counter != null -> {
        usingDetector = false
        sensorManager?.registerListener(this, counter, SensorManager.SENSOR_DELAY_NORMAL)
      }
      detector != null -> {
        usingDetector = true
        sensorManager?.registerListener(this, detector, SensorManager.SENSOR_DELAY_NORMAL)
      }
    }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_HIDE) {
      hideAndStop()
      return START_NOT_STICKY
    }
    if (!shouldRun(this)) {
      stopQuietly()
      return START_NOT_STICKY
    }
    armWindowEndStop()
    return START_STICKY
  }

  override fun onSensorChanged(event: SensorEvent?) {
    if (!shouldRun(this)) {
      handler.post { sync(this) }
      return
    }
    val sensorType = event?.sensor?.type ?: return
    val value = event.values?.firstOrNull() ?: return
    when {
      sensorType == Sensor.TYPE_STEP_DETECTOR || usingDetector -> {
        StepStore.recordDetectorStep(this)
      }
      sensorType == Sensor.TYPE_STEP_COUNTER -> {
        StepStore.recordCounter(this, value)
      }
      else -> return
    }
    handler.post { LockOverlayWindow.updateProgress(this) }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  override fun onDestroy() {
    handler.removeCallbacks(stopAtWindowEnd)
    sensorManager?.unregisterListener(this)
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun stopQuietly() {
    handler.removeCallbacks(stopAtWindowEnd)
    if (Build.VERSION.SDK_INT >= 24) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    stopSelf()
  }

  private fun hideAndStop() {
    StepStore.setNotificationDismissed(this, true)
    stopQuietly()
  }

  private fun armWindowEndStop() {
    handler.removeCallbacks(stopAtWindowEnd)
    val endAt = ScheduleEvaluator.nextEndWallMs(PolicyStore.load(this)) ?: return
    val delay = endAt - System.currentTimeMillis()
    if (delay > 0) {
      handler.postDelayed(stopAtWindowEnd, delay + 250)
    }
  }

  private fun buildNotification(): Notification {
    val launch = PendingIntent.getActivity(
      this,
      0,
      Intent(this, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
      },
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val hide = PendingIntent.getService(
      this,
      1,
      Intent(this, StepCounterService::class.java).setAction(ACTION_HIDE),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, CHANNEL)
      .setContentTitle(getString(R.string.app_name))
      .setContentText(getString(R.string.steps_notification))
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentIntent(launch)
      .setOngoing(false)
      .setAutoCancel(false)
      .setSilent(true)
      .setOnlyAlertOnce(true)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setDeleteIntent(hide)
      .addAction(
        android.R.drawable.ic_menu_close_clear_cancel,
        getString(R.string.steps_notification_hide),
        hide,
      )
      .build()
  }

  private fun ensureChannel() {
    if (Build.VERSION.SDK_INT < 26) {
      return
    }
    val manager = getSystemService(NotificationManager::class.java)
    val channel = NotificationChannel(
      CHANNEL,
      getString(R.string.steps_channel),
      NotificationManager.IMPORTANCE_LOW,
    )
    channel.description = getString(R.string.steps_notification)
    channel.setShowBadge(false)
    manager.createNotificationChannel(channel)
  }

  companion object {
    private const val CHANNEL = "paso-steps"
    private const val NOTIFICATION_ID = 42
    const val ACTION_HIDE = "com.saludapp.action.HIDE_STEP_NOTIFICATION"

    /**
     * El FGS de pasos solo corre con el sistema activo, dentro del horario
     * de bloqueo (o siempre, si el horario está apagado) y si el usuario
     * no ocultó la notificación.
     */
    fun sync(context: Context) {
      if (!shouldRun(context)) {
        stop(context)
        return
      }
      startInternal(context)
    }

    fun start(context: Context) {
      StepStore.setNotificationDismissed(context, false)
      sync(context)
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, StepCounterService::class.java))
    }

    fun shouldRun(context: Context): Boolean {
      if (StepStore.isNotificationDismissed(context)) {
        return false
      }
      return ScheduleEvaluator.isLockWindowActive(PolicyStore.load(context))
    }

    private fun startInternal(context: Context) {
      if (!shouldRun(context)) {
        return
      }
      if (Build.VERSION.SDK_INT >= 29) {
        val granted = androidx.core.content.ContextCompat.checkSelfPermission(
          context,
          android.Manifest.permission.ACTIVITY_RECOGNITION,
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        if (!granted) {
          return
        }
      }
      val intent = Intent(context, StepCounterService::class.java)
      try {
        if (Build.VERSION.SDK_INT >= 26) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (_: Exception) {
        // Android 12+ puede bloquear un FGS desde segundo plano; se reintenta al abrir la app.
      }
    }
  }
}

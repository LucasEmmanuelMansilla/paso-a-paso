package com.saludapp.activity

import android.app.NotificationChannel
import android.app.NotificationManager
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
import com.saludapp.R
import com.saludapp.blocking.LockOverlayWindow

class StepCounterService : Service(), SensorEventListener {
  private var sensorManager: SensorManager? = null
  private var usingDetector = false
  private val handler = Handler(Looper.getMainLooper())

  override fun onCreate() {
    super.onCreate()
    ensureChannel()
    val notification = NotificationCompat.Builder(this, CHANNEL)
      .setContentTitle(getString(R.string.app_name))
      .setContentText(getString(R.string.steps_notification))
      .setSmallIcon(R.mipmap.ic_launcher)
      .setOngoing(true)
      .setSilent(true)
      .build()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)
    } else {
      startForeground(NOTIFICATION_ID, notification)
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
    return START_STICKY
  }

  override fun onSensorChanged(event: SensorEvent?) {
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
    sensorManager?.unregisterListener(this)
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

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
    manager.createNotificationChannel(channel)
  }

  companion object {
    private const val CHANNEL = "paso-steps"
    private const val NOTIFICATION_ID = 42

    fun start(context: Context) {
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
      if (Build.VERSION.SDK_INT >= 26) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }
  }
}

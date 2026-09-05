package com.saludapp.activity

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.saludapp.blocking.LockOverlayWindow

/**
 * Escucha el sensor de pasos mientras el proceso vive (app, accesibilidad o
 * una alarma). No usa foreground service: el TYPE_STEP_COUNTER es acumulativo
 * y, si el proceso muere, el próximo arranque recupera el delta. El aviso de
 * conteo es una notificación normal, no anclada.
 *
 * El conteo no depende del horario ni de que el sistema de bloqueo esté activo.
 */
object StepTracker : SensorEventListener {
  private val handler = Handler(Looper.getMainLooper())
  private val lock = Any()

  @Volatile
  private var appContext: Context? = null

  @Volatile
  private var sensorManager: SensorManager? = null

  @Volatile
  private var usingDetector = false

  @Volatile
  private var registered = false

  fun start(context: Context) {
    val app = context.applicationContext
    synchronized(lock) {
      appContext = app
      if (!registered) {
        registerLocked(app)
      }
    }
    if (registered) {
      StepNotice.showIfNeeded(app)
    }
  }

  fun refresh(context: Context) {
    stop()
    start(context)
  }

  fun stop() {
    synchronized(lock) {
      sensorManager?.unregisterListener(this)
      sensorManager = null
      registered = false
    }
  }

  override fun onSensorChanged(event: SensorEvent?) {
    val context = appContext ?: return
    val sensorType = event?.sensor?.type ?: return
    val value = event.values?.firstOrNull() ?: return
    when {
      sensorType == Sensor.TYPE_STEP_DETECTOR || usingDetector -> {
        StepStore.recordDetectorStep(context)
      }
      sensorType == Sensor.TYPE_STEP_COUNTER -> {
        StepStore.recordCounter(context, value)
      }
      else -> return
    }
    handler.post { LockOverlayWindow.updateProgress(context) }
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

  fun hasPermission(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < 29) {
      return true
    }
    return ContextCompat.checkSelfPermission(
      context,
      Manifest.permission.ACTIVITY_RECOGNITION,
    ) == PackageManager.PERMISSION_GRANTED
  }

  private fun registerLocked(app: Context) {
    if (!hasPermission(app)) {
      return
    }
    val manager = app.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    val counter = manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
    val detector = manager.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)
    val sensor = counter ?: detector ?: return
    usingDetector = counter == null
    val ok = manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL)
    if (!ok) {
      return
    }
    sensorManager = manager
    registered = true
  }
}

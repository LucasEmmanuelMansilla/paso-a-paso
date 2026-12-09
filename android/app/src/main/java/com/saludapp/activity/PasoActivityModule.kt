package com.saludapp.activity

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener

class PasoActivityModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), PermissionListener {
  private var permissionPromise: Promise? = null

  override fun getName() = "PasoActivity"

  @ReactMethod
  fun startTracking(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= 29 &&
        ContextCompat.checkSelfPermission(reactContext, Manifest.permission.ACTIVITY_RECOGNITION) !=
        PackageManager.PERMISSION_GRANTED
      ) {
        promise.reject("PERMISSION", "Se necesita el permiso de actividad física")
        return
      }
      StepTracker.start(reactContext)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("TRACKING", error)
    }
  }

  @ReactMethod
  fun stopTracking(promise: Promise) {
    // El diario de pasos no se detiene al pausar el bloqueo.
    promise.resolve(true)
  }

  @ReactMethod
  fun readSnapshot(promise: Promise) {
    val data = StepStore.snapshot(reactContext)
    val map = Arguments.createMap()
    map.putInt("steps", data["stepsToday"] as Int)
    map.putInt("sensorCounter", data["sensorCounter"] as Int)
    map.putDouble("distanceMeters", 0.0)
    map.putDouble("activeMinutes", 0.0)
    map.putDouble("elapsedMs", (data["elapsedMs"] as Long).toDouble())
    map.putDouble("wallMs", (data["wallMs"] as Long).toDouble())
    map.putString("source", "sensor")
    map.putString("recordingMethod", "automatic")
    map.putString("sensorType", data["sensorType"] as String)
    map.putBoolean("sensorAvailable", data["sensorAvailable"] as Boolean)
    if (!(data["sensorAvailable"] as Boolean)) {
      map.putDouble("elapsedMs", SystemClock.elapsedRealtime().toDouble())
      map.putDouble("wallMs", System.currentTimeMillis().toDouble())
    }
    promise.resolve(map)
  }

  @ReactMethod
  fun requestPermissions(promise: Promise) {
    val needed = mutableListOf<String>()
    if (Build.VERSION.SDK_INT >= 29 &&
      ContextCompat.checkSelfPermission(reactContext, Manifest.permission.ACTIVITY_RECOGNITION) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      needed.add(Manifest.permission.ACTIVITY_RECOGNITION)
    }
    if (Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(reactContext, Manifest.permission.POST_NOTIFICATIONS) !=
      PackageManager.PERMISSION_GRANTED
    ) {
      needed.add(Manifest.permission.POST_NOTIFICATIONS)
    }
    if (needed.isEmpty()) {
      StepTracker.start(reactContext)
      promise.resolve(RESULT_GRANTED)
      return
    }
    val activity = reactContext.currentActivity as? PermissionAwareActivity
    if (activity == null) {
      promise.resolve(RESULT_DENIED)
      return
    }
    permissionPromise = promise
    activity.requestPermissions(needed.toTypedArray(), 421, this)
  }

  override fun onRequestPermissionsResult(
    requestCode: Int,
    permissions: Array<String>,
    grantResults: IntArray,
  ): Boolean {
    if (requestCode != 421) {
      return false
    }
    val activityGranted = if (Build.VERSION.SDK_INT < 29) {
      true
    } else {
      val index = permissions.indexOf(Manifest.permission.ACTIVITY_RECOGNITION)
      if (index < 0) {
        ContextCompat.checkSelfPermission(reactContext, Manifest.permission.ACTIVITY_RECOGNITION) ==
          PackageManager.PERMISSION_GRANTED
      } else {
        grantResults.getOrNull(index) == PackageManager.PERMISSION_GRANTED
      }
    }
    val result = when {
      activityGranted -> RESULT_GRANTED
      isActivityRecognitionBlocked() -> RESULT_BLOCKED
      else -> RESULT_DENIED
    }
    if (activityGranted) {
      StepTracker.start(reactContext)
    }
    permissionPromise?.resolve(result)
    permissionPromise = null
    return true
  }

  /**
   * Tras un rechazo, Android deja de mostrar el diálogo cuando ya no
   * corresponde dar una explicación: es el rechazo definitivo. Solo se
   * llama después de un rechazo, porque antes del primer pedido también
   * devuelve false.
   */
  private fun isActivityRecognitionBlocked(): Boolean {
    if (Build.VERSION.SDK_INT < 29) {
      return false
    }
    val activity = reactContext.currentActivity ?: return false
    return !activity.shouldShowRequestPermissionRationale(Manifest.permission.ACTIVITY_RECOGNITION)
  }

  private companion object {
    const val RESULT_GRANTED = "granted"
    const val RESULT_DENIED = "denied"
    const val RESULT_BLOCKED = "blocked"
  }
}

package com.saludapp.clock

import android.os.SystemClock
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.UUID

class PasoClockModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "PasoClock"

  @ReactMethod
  fun getElapsedRealtime(promise: Promise) {
    promise.resolve(SystemClock.elapsedRealtime().toDouble())
  }

  /** Identificador aleatorio de la instalación; no deriva de ningún dato del dispositivo. */
  @ReactMethod
  fun randomId(promise: Promise) {
    promise.resolve(UUID.randomUUID().toString())
  }
}

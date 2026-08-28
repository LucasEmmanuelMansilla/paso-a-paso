package com.saludapp.clock

import android.os.SystemClock
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PasoClockModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "PasoClock"

  @ReactMethod
  fun getElapsedRealtime(promise: Promise) {
    promise.resolve(SystemClock.elapsedRealtime().toDouble())
  }
}

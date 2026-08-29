package com.saludapp.schedule

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PasoScheduleModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "PasoSchedule"

  @ReactMethod
  fun scheduleExact(id: Int, triggerAtWallMs: Double, promise: Promise) {
    PasoAlarms.schedule(reactContext, id, triggerAtWallMs.toLong())
    promise.resolve("exact")
  }

  @ReactMethod
  fun cancel(id: Int, promise: Promise) {
    PasoAlarms.cancel(reactContext, id)
    promise.resolve(true)
  }

  @ReactMethod
  fun cancelAll(promise: Promise) {
    PasoAlarms.cancelAll(reactContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun resync(promise: Promise) {
    PasoAlarms.sync(reactContext)
    promise.resolve(true)
  }
}

package com.saludapp.schedule

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PasoScheduleModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "PasoSchedule"

  @ReactMethod
  fun scheduleExact(id: Int, triggerAtWallMs: Double, promise: Promise) {
    val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val pending = pending(id)
    val trigger = triggerAtWallMs.toLong()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
      alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending)
      promise.resolve("inexact")
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pending)
    } else {
      alarmManager.setExact(AlarmManager.RTC_WAKEUP, trigger, pending)
    }
    promise.resolve("exact")
  }

  @ReactMethod
  fun cancel(id: Int, promise: Promise) {
    val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.cancel(pending(id))
    promise.resolve(true)
  }

  @ReactMethod
  fun cancelAll(promise: Promise) {
    val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.cancel(pending(1))
    alarmManager.cancel(pending(2))
    promise.resolve(true)
  }

  private fun pending(id: Int): PendingIntent {
    val intent = Intent(reactContext, ScheduleReceiver::class.java)
    intent.putExtra("alarmId", id)
    return PendingIntent.getBroadcast(
      reactContext,
      id,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}

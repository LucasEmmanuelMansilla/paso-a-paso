package com.saludapp.activity

import android.content.Context
import android.os.SystemClock
import java.util.Calendar

object StepStore {
  private const val PREFS = "paso_steps"

  fun recordCounter(context: Context, counter: Float) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val today = todayKey()
    val storedDay = prefs.getString("dayKey", today)
    var stepsToday = prefs.getInt("stepsToday", 0)
    val last = prefs.getFloat("lastCounter", -1f)
    if (storedDay != today) {
      stepsToday = 0
    }
    if (last >= 0 && counter >= last) {
      stepsToday += (counter - last).toInt()
    }
    prefs.edit()
      .putString("dayKey", today)
      .putInt("stepsToday", stepsToday)
      .putFloat("lastCounter", counter)
      .putLong("elapsedMs", SystemClock.elapsedRealtime())
      .putLong("wallMs", System.currentTimeMillis())
      .apply()
  }

  fun recordDetectorStep(context: Context) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val last = prefs.getFloat("lastCounter", 0f)
    recordCounter(context, last + 1f)
  }

  fun snapshot(context: Context): Map<String, Any> {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    return mapOf(
      "stepsToday" to prefs.getInt("stepsToday", 0),
      "sensorCounter" to prefs.getFloat("lastCounter", 0f).toInt(),
      "elapsedMs" to prefs.getLong("elapsedMs", SystemClock.elapsedRealtime()),
      "wallMs" to prefs.getLong("wallMs", System.currentTimeMillis()),
      "sensorAvailable" to prefs.contains("lastCounter"),
    )
  }

  private fun todayKey(): String {
    val cal = Calendar.getInstance()
    val y = cal.get(Calendar.YEAR)
    val m = cal.get(Calendar.MONTH) + 1
    val d = cal.get(Calendar.DAY_OF_MONTH)
    return "%04d-%02d-%02d".format(y, m, d)
  }
}

package com.saludapp.activity

import android.content.Context
import android.os.SystemClock
import java.util.Calendar

/**
 * Snapshot del sensor. No es el ledger económico: los créditos se calculan
 * en JS a partir del contador acumulado (`sensorCounter`) y de la validación.
 *
 * `stepsToday` se reinicia con el día civil (00:00). Sirve para pintar el
 * candado nativo cuando React Native no está en primer plano.
 */
object StepStore {
  private const val PREFS = "paso_steps"
  const val SOURCE_NONE = "none"
  const val SOURCE_COUNTER = "counter"
  const val SOURCE_DETECTOR = "detector"
  private const val MAX_STEPS_PER_DAY = 80_000

  fun recordCounter(context: Context, counter: Float) {
    applySample(context, counter, SOURCE_COUNTER)
  }

  fun recordDetectorStep(context: Context) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val last = if (prefs.contains("lastCounter")) prefs.getFloat("lastCounter", 0f) else 0f
    val source = prefs.getString("sensorSource", SOURCE_NONE)
    val baseline = if (source == SOURCE_DETECTOR) last + 1f else 1f
    applySample(context, baseline, SOURCE_DETECTOR)
  }

  fun stepsToday(context: Context): Int {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    if (prefs.getString("dayKey", todayKey()) != todayKey()) {
      return 0
    }
    return prefs.getInt("stepsToday", 0)
  }

  fun isNotificationDismissed(context: Context): Boolean {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getBoolean("noticeDismissed", false)
  }

  fun setNotificationDismissed(context: Context, dismissed: Boolean) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putBoolean("noticeDismissed", dismissed)
      .apply()
  }

  fun snapshot(context: Context): Map<String, Any> {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val today = todayKey()
    val storedDay = prefs.getString("dayKey", today)
    val stepsToday = if (storedDay == today) prefs.getInt("stepsToday", 0) else 0
    return mapOf(
      "stepsToday" to stepsToday,
      "sensorCounter" to prefs.getFloat("lastCounter", 0f).toInt(),
      "elapsedMs" to prefs.getLong("elapsedMs", SystemClock.elapsedRealtime()),
      "wallMs" to prefs.getLong("wallMs", System.currentTimeMillis()),
      "sensorAvailable" to prefs.contains("lastCounter"),
      "sensorType" to (prefs.getString("sensorSource", SOURCE_NONE) ?: SOURCE_NONE),
    )
  }

  private fun applySample(context: Context, counter: Float, source: String) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val today = todayKey()
    val storedDay = prefs.getString("dayKey", today) ?: today
    val last = if (prefs.contains("lastCounter")) prefs.getFloat("lastCounter", -1f) else -1f
    val storedSource = prefs.getString("sensorSource", SOURCE_NONE) ?: SOURCE_NONE
    val lastElapsed = prefs.getLong("elapsedMs", -1L)
    val nowElapsed = SystemClock.elapsedRealtime()
    var stepsToday = if (storedDay == today) prefs.getInt("stepsToday", 0) else 0

    val firstSample = last < 0
    val rebooted = lastElapsed >= 0 && nowElapsed + 5_000L < lastElapsed
    val sourceChanged = storedSource != SOURCE_NONE && storedSource != source
    val counterReset = !firstSample && counter + 0.5f < last
    val mustBaseline = firstSample || rebooted || sourceChanged || counterReset

    if (!mustBaseline && counter >= last) {
      stepsToday += (counter - last).toInt()
    }
    stepsToday = stepsToday.coerceIn(0, MAX_STEPS_PER_DAY)

    prefs.edit()
      .putString("dayKey", today)
      .putInt("stepsToday", stepsToday)
      .putFloat("lastCounter", counter)
      .putString("sensorSource", source)
      .putLong("elapsedMs", nowElapsed)
      .putLong("wallMs", System.currentTimeMillis())
      .apply()
  }

  private fun todayKey(): String {
    val cal = Calendar.getInstance()
    val y = cal.get(Calendar.YEAR)
    val m = cal.get(Calendar.MONTH) + 1
    val d = cal.get(Calendar.DAY_OF_MONTH)
    return "%04d-%02d-%02d".format(y, m, d)
  }
}

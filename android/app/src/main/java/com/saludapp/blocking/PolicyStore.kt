package com.saludapp.blocking

import android.content.Context
import com.saludapp.schedule.ScheduleEvaluator
import org.json.JSONArray
import org.json.JSONObject

data class NativeDaySchedule(
  val weekday: Int,
  val enabled: Boolean,
  val startMinutes: Int,
  val endMinutes: Int?,
)

data class NativeSchedule(
  val enabled: Boolean,
  val days: List<NativeDaySchedule>,
  val pauseUntilWallMs: Long,
  val pauseUntilElapsedMs: Long,
  val disabledDates: Set<String>,
)

data class NativePolicy(
  val systemEnabled: Boolean,
  val lockModeActive: Boolean,
  val blockedPackages: Set<String>,
  val sessionCosts: Map<String, Int>,
  val sessions: Map<String, Long>,
  val pauseUntilElapsedMs: Long,
  val display: JSONObject,
  val schedule: NativeSchedule?,
) {
  fun shouldBlock(packageName: String, elapsedRealtime: Long): Boolean {
    if (!ScheduleEvaluator.isLockWindowActive(this, System.currentTimeMillis(), elapsedRealtime)) {
      return false
    }
    if (isPaused(elapsedRealtime)) {
      return false
    }
    if (!blockedPackages.contains(packageName)) {
      return false
    }
    val sessionEnd = sessions[packageName] ?: return true
    return elapsedRealtime >= sessionEnd
  }

  /**
   * Pausa corta vigente. Se ignora si termina más de MAX_PAUSE_MS después de
   * ahora: tras un reinicio elapsedRealtime vuelve a cero y un valor viejo
   * quedaría "en el futuro" durante días.
   */
  fun isPaused(elapsedRealtime: Long): Boolean {
    val remaining = pauseUntilElapsedMs - elapsedRealtime
    return remaining in 1..MAX_PAUSE_MS
  }

  companion object {
    const val MAX_PAUSE_MS = 10 * 60_000L
  }
}

/**
 * Única puerta de escritura de la política nativa. Las mutaciones van
 * sincronizadas para evitar carreras leer-modificar-guardar sobre el JSON.
 * Un JSON corrupto falla de forma segura: no bloquea.
 */
object PolicyStore {
  private const val PREFS = "paso_policy"
  private const val KEY = "json"
  private val lock = Any()

  fun saveJson(context: Context, json: String) {
    synchronized(lock) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY, json)
        .commit()
    }
  }

  fun raw(context: Context): String {
    synchronized(lock) {
      return rawUnlocked(context)
    }
  }

  fun load(context: Context): NativePolicy {
    synchronized(lock) {
      return parse(rawUnlocked(context))
    }
  }

  fun setLockMode(context: Context, active: Boolean) {
    mutate(context) { obj ->
      obj.put("lockModeActive", active)
    }
  }

  fun setBlockedPackages(context: Context, packages: Collection<String>) {
    mutate(context) { obj ->
      val array = JSONArray()
      packages.forEach { array.put(it) }
      obj.put("blockedPackages", array)
    }
  }

  fun setSession(context: Context, packageName: String, endElapsedMs: Long) {
    mutate(context) { obj ->
      val sessions = obj.optJSONObject("sessions") ?: JSONObject()
      sessions.put(packageName, endElapsedMs)
      obj.put("sessions", sessions)
    }
  }

  fun removeSession(context: Context, packageName: String) {
    mutate(context) { obj ->
      val sessions = obj.optJSONObject("sessions") ?: JSONObject()
      sessions.remove(packageName)
      obj.put("sessions", sessions)
    }
  }

  fun setPause(context: Context, pauseUntilElapsedMs: Long) {
    mutate(context) { obj ->
      obj.put("pauseUntilElapsedMs", pauseUntilElapsedMs)
    }
  }

  private fun mutate(context: Context, transform: (JSONObject) -> Unit) {
    synchronized(lock) {
      val obj = try {
        JSONObject(rawUnlocked(context))
      } catch (_: Exception) {
        JSONObject()
      }
      transform(obj)
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY, obj.toString())
        .commit()
    }
  }

  private fun rawUnlocked(context: Context): String {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}") ?: "{}"
  }

  private fun parse(json: String): NativePolicy {
    return try {
      val obj = JSONObject(json)
      val packages = mutableSetOf<String>()
      val array: JSONArray = obj.optJSONArray("blockedPackages") ?: JSONArray()
      for (i in 0 until array.length()) {
        packages.add(array.getString(i))
      }
      val sessions = mutableMapOf<String, Long>()
      val sessionObj = obj.optJSONObject("sessions") ?: JSONObject()
      sessionObj.keys().forEach { key ->
        sessions[key] = sessionObj.optLong(key)
      }
      val sessionCosts = mutableMapOf<String, Int>()
      val costsObj = obj.optJSONObject("sessionCosts") ?: JSONObject()
      costsObj.keys().forEach { key ->
        sessionCosts[key] = costsObj.optInt(key)
      }
      NativePolicy(
        systemEnabled = obj.optBoolean("systemEnabled", false),
        lockModeActive = obj.optBoolean("lockModeActive", false),
        blockedPackages = packages,
        sessionCosts = sessionCosts,
        sessions = sessions,
        pauseUntilElapsedMs = obj.optLong("pauseUntilElapsedMs", 0),
        display = obj.optJSONObject("display") ?: JSONObject(),
        schedule = parseSchedule(obj.optJSONObject("schedule")),
      )
    } catch (_: Exception) {
      NativePolicy(false, false, emptySet(), emptyMap(), emptyMap(), 0, JSONObject(), null)
    }
  }

  private fun parseSchedule(obj: JSONObject?): NativeSchedule? {
    if (obj == null) {
      return null
    }
    val days = mutableListOf<NativeDaySchedule>()
    val array = obj.optJSONArray("days") ?: JSONArray()
    for (i in 0 until array.length()) {
      val day = array.optJSONObject(i) ?: continue
      val end = if (!day.has("endMinutes") || day.isNull("endMinutes")) {
        null
      } else {
        day.optInt("endMinutes")
      }
      days.add(
        NativeDaySchedule(
          weekday = day.optInt("weekday"),
          enabled = day.optBoolean("enabled", false),
          startMinutes = day.optInt("startMinutes"),
          endMinutes = end,
        ),
      )
    }
    val disabledDates = mutableSetOf<String>()
    val exceptions = obj.optJSONArray("exceptions") ?: JSONArray()
    for (i in 0 until exceptions.length()) {
      val item = exceptions.optJSONObject(i) ?: continue
      if (item.optBoolean("disabled", false)) {
        val key = item.optString("dateKey")
        if (key.isNotBlank()) {
          disabledDates.add(key)
        }
      }
    }
    return NativeSchedule(
      enabled = obj.optBoolean("enabled", false),
      days = days,
      pauseUntilWallMs = obj.optLong("pauseUntilWallMs", 0),
      pauseUntilElapsedMs = obj.optLong("pauseUntilElapsedMs", 0),
      disabledDates = disabledDates,
    )
  }
}

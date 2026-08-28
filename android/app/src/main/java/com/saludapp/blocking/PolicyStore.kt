package com.saludapp.blocking

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class NativePolicy(
  val systemEnabled: Boolean,
  val lockModeActive: Boolean,
  val blockedPackages: Set<String>,
  val sessions: Map<String, Long>,
  val pauseUntilElapsedMs: Long,
  val display: JSONObject,
) {
  fun shouldBlock(packageName: String, elapsedRealtime: Long): Boolean {
    if (!systemEnabled || !lockModeActive) {
      return false
    }
    if (pauseUntilElapsedMs > elapsedRealtime) {
      return false
    }
    if (!blockedPackages.contains(packageName)) {
      return false
    }
    val sessionEnd = sessions[packageName] ?: return true
    return elapsedRealtime >= sessionEnd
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
      NativePolicy(
        systemEnabled = obj.optBoolean("systemEnabled", false),
        lockModeActive = obj.optBoolean("lockModeActive", false),
        blockedPackages = packages,
        sessions = sessions,
        pauseUntilElapsedMs = obj.optLong("pauseUntilElapsedMs", 0),
        display = obj.optJSONObject("display") ?: JSONObject(),
      )
    } catch (_: Exception) {
      NativePolicy(false, false, emptySet(), emptyMap(), 0, JSONObject())
    }
  }
}

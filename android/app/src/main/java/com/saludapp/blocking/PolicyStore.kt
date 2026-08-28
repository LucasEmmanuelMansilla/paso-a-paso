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

object PolicyStore {
  private const val PREFS = "paso_policy"
  private const val KEY = "json"

  fun saveJson(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY, json)
      .commit()
  }

  fun raw(context: Context): String {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}") ?: "{}"
  }

  fun load(context: Context): NativePolicy {
    return try {
      val obj = JSONObject(raw(context))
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

  fun setLockMode(context: Context, active: Boolean) {
    val obj = JSONObject(raw(context))
    obj.put("lockModeActive", active)
    saveJson(context, obj.toString())
  }
}

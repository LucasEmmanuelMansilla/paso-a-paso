package com.saludapp.blocking

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

/**
 * Fallback de Usage Stats: solo consulta los eventos recientes de
 * ACTIVITY_RESUMED. No persiste historial ni lo envía fuera del dispositivo.
 */
object ForegroundApp {
  fun current(context: Context): String? {
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
      ?: return null
    val end = System.currentTimeMillis()
    val start = end - 15_000
    val events = try {
      manager.queryEvents(start, end)
    } catch (_: SecurityException) {
      return null
    } catch (_: Exception) {
      return null
    }
    var last: String? = null
    var lastStamp = 0L
    val event = UsageEvents.Event()
    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val type = event.eventType
      val isResume = type == UsageEvents.Event.ACTIVITY_RESUMED
      if (isResume && !event.packageName.isNullOrBlank()) {
        last = event.packageName
        lastStamp = event.timeStamp
      }
    }
    if (last == null || System.currentTimeMillis() - lastStamp > 2_000) {
      return null
    }
    return last
  }
}

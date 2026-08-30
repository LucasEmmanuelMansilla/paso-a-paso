package com.saludapp.blocking

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

/**
 * Fallback de Usage Stats: consulta el último ACTIVITY_RESUMED. No persiste
 * historial ni lo envía fuera del dispositivo. La recencia de 2 s se evitó
 * a propósito: si la app lleva abierta un rato no hay un resume reciente.
 */
object ForegroundApp {
  private const val LOOKBACK_MS = 60 * 60_000L

  fun current(context: Context): String? {
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
      ?: return null
    val end = System.currentTimeMillis()
    val start = end - LOOKBACK_MS
    val events = try {
      manager.queryEvents(start, end)
    } catch (_: SecurityException) {
      return null
    } catch (_: Exception) {
      return null
    }
    var last: String? = null
    val event = UsageEvents.Event()
    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED && !event.packageName.isNullOrBlank()) {
        last = event.packageName
      }
    }
    return last
  }
}

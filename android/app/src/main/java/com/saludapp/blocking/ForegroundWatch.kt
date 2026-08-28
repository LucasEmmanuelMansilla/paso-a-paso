package com.saludapp.blocking

import android.os.SystemClock

/**
 * Coordina las dos fuentes de primer plano.
 *
 * Accessibility es el mecanismo principal (eventos). Usage Stats es solo
 * un fallback de recuperación cuando el servicio no ha recibido eventos
 * recientes, para no duplicar polling ni consumir batería sin necesidad.
 */
object ForegroundWatch {
  const val FALLBACK_INTERVAL_MS = 5_000L
  private const val FALLBACK_AFTER_MS = 4_000L

  @Volatile
  private var lastAccessibilityElapsedMs = 0L

  fun onAccessibilityDetection() {
    lastAccessibilityElapsedMs = SystemClock.elapsedRealtime()
  }

  fun shouldPollUsageStats(): Boolean {
    if (lastAccessibilityElapsedMs == 0L) {
      return true
    }
    return SystemClock.elapsedRealtime() - lastAccessibilityElapsedMs >= FALLBACK_AFTER_MS
  }
}

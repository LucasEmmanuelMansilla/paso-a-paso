package com.saludapp.blocking

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent

class AppMonitorService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val fallbackPoll = object : Runnable {
    override fun run() {
      if (ForegroundWatch.shouldPollUsageStats()) {
        ForegroundApp.current(this@AppMonitorService)?.let { pkg ->
          AppBlocker.consider(this@AppMonitorService, pkg, this@AppMonitorService)
        }
      }
      if (LockOverlayWindow.isShowing()) {
        LockOverlayWindow.updateProgress(this@AppMonitorService)
      }
      handler.postDelayed(this, ForegroundWatch.FALLBACK_INTERVAL_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    handler.post(fallbackPoll)
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) {
      return
    }
    val type = event.eventType
    if (
      type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
      type != AccessibilityEvent.TYPE_WINDOWS_CHANGED
    ) {
      return
    }
    ForegroundWatch.onAccessibilityDetection()
    val pkg = event.packageName?.toString() ?: return
    AppBlocker.consider(this, pkg, this)
  }

  override fun onInterrupt() = Unit

  override fun onDestroy() {
    handler.removeCallbacks(fallbackPoll)
    super.onDestroy()
  }
}

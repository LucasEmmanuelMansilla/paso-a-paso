package com.saludapp.blocking

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent

class AppMonitorService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val poll = object : Runnable {
    override fun run() {
      ForegroundApp.current(this@AppMonitorService)?.let { pkg ->
        AppBlocker.consider(this@AppMonitorService, pkg, this@AppMonitorService)
      }
      handler.postDelayed(this, 900)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    handler.post(poll)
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
    val pkg = event.packageName?.toString() ?: ForegroundApp.current(this) ?: return
    AppBlocker.consider(this, pkg, this)
  }

  override fun onInterrupt() = Unit

  override fun onDestroy() {
    handler.removeCallbacks(poll)
    super.onDestroy()
  }
}

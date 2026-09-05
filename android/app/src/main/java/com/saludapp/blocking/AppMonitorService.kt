package com.saludapp.blocking

import android.accessibilityservice.AccessibilityService
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import com.saludapp.activity.StepTracker

class AppMonitorService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val fallbackPoll = object : Runnable {
    override fun run() {
      AppBlocker.enforceForeground(this@AppMonitorService, this@AppMonitorService)
      if (LockOverlayWindow.isShowing()) {
        LockOverlayWindow.updateProgress(this@AppMonitorService)
      }
      handler.postDelayed(this, ForegroundWatch.FALLBACK_INTERVAL_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    AccessibilityHintOverlay.dismiss()
    StepTracker.start(this)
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
    val pkg = event.packageName?.toString() ?: return
    ForegroundWatch.rememberPackage(pkg)
    AppBlocker.consider(
      this,
      pkg,
      this,
      fromUserWindow = type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED,
    )
  }

  override fun onInterrupt() = Unit

  override fun onDestroy() {
    handler.removeCallbacks(fallbackPoll)
    super.onDestroy()
  }
}

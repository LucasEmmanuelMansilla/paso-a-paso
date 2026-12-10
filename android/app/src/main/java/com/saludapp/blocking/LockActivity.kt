package com.saludapp.blocking

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.saludapp.analytics.AnalyticsGate

class LockActivity : ReactActivity() {
  override fun getMainComponentName(): String = "LockOverlay"

  override fun onCreate(savedInstanceState: Bundle?) {
    // Antes de super, para que Firebase no cuente esta pantalla (analitica-uso RF-10).
    AnalyticsGate.suspend(this)
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      window.setDecorFitsSystemWindows(true)
    }
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
      override fun getLaunchOptions(): Bundle {
        return intent.extras ?: Bundle()
      }
    }
  }

  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    AppBlocker.goToDesktop(this)
    finish()
  }

  companion object {
    fun show(
      context: Context,
      packageName: String,
      appName: String,
      autoRedeem: Boolean = false,
      minutes: Int = 0,
    ) {
      val intent = Intent(context, LockActivity::class.java)
      intent.addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_CLEAR_TOP or
          Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
          Intent.FLAG_ACTIVITY_NO_ANIMATION or
          Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS,
      )
      intent.putExtra("packageName", packageName)
      intent.putExtra("appName", appName)
      intent.putExtra("autoRedeem", autoRedeem)
      if (minutes > 0) {
        intent.putExtra("minutes", minutes)
      }
      try {
        context.startActivity(intent)
      } catch (_: Exception) {
        // Si el sistema impide abrir la actividad, no hay más fallback visual.
      }
    }
  }
}

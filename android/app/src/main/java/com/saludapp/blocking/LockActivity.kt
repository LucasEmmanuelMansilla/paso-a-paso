package com.saludapp.blocking

import android.content.Context
import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class LockActivity : ReactActivity() {
  override fun getMainComponentName(): String = "LockOverlay"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    AppBlocker.dismissOverlay()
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
    val home = Intent(Intent.ACTION_MAIN)
    home.addCategory(Intent.CATEGORY_HOME)
    home.flags = Intent.FLAG_ACTIVITY_NEW_TASK
    startActivity(home)
    finish()
  }

  companion object {
    fun show(context: Context, packageName: String, appName: String) {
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
      try {
        context.startActivity(intent)
      } catch (_: Exception) {
        // Si el sistema impide abrir la actividad, el overlay nativo cubre el hueco.
      }
    }
  }
}

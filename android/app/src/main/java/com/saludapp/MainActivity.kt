package com.saludapp

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.saludapp.activity.StepTracker
import com.saludapp.analytics.AnalyticsGate

class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "Paso"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    StepTracker.start(this)
  }

  override fun onResume() {
    // La app normal vuelve a medir después de la pantalla de bloqueo (analitica-uso RF-10).
    AnalyticsGate.resume(this)
    super.onResume()
    StepTracker.start(this)
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}

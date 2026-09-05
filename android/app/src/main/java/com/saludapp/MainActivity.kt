package com.saludapp

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.saludapp.activity.StepTracker

class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "Paso"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    StepTracker.start(this)
  }

  override fun onResume() {
    super.onResume()
    StepTracker.start(this)
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}

package com.saludapp

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
import com.saludapp.activity.PasoActivityModule
import com.saludapp.blocking.PasoAppBlockModule
import com.saludapp.clock.PasoClockModule
import com.saludapp.schedule.PasoScheduleModule

class PasoPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
    return listOf(
      PasoClockModule(reactContext),
      PasoActivityModule(reactContext),
      PasoAppBlockModule(reactContext),
      PasoScheduleModule(reactContext),
    )
  }

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
    return emptyList()
  }
}

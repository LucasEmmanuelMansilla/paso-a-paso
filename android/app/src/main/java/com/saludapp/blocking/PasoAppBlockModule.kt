package com.saludapp.blocking

import android.accessibilityservice.AccessibilityServiceInfo
import android.app.AlarmManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.saludapp.MainActivity
import com.saludapp.analytics.AnalyticsGate
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

class PasoAppBlockModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), LifecycleEventListener {
  override fun getName() = "PasoAppBlock"

  init {
    reactContext.addLifecycleEventListener(this)
  }

  override fun onHostResume() {
    AccessibilityHintOverlay.onHostResumed()
  }

  override fun onHostPause() = Unit

  override fun onHostDestroy() {
    AccessibilityHintOverlay.dismiss()
  }

  companion object {
    private val WELL_KNOWN_PACKAGES = listOf(
      "com.instagram.android",
      "com.instagram.lite",
      "com.zhiliaoapp.musically",
      "com.ss.android.ugc.trill",
      "com.facebook.katana",
      "com.facebook.lite",
      "com.google.android.youtube",
      "com.reddit.frontpage",
      "com.twitter.android",
      "com.snapchat.android",
      "com.netflix.mediaclient",
    )
    private const val EXTRA_FRAGMENT_ARG_KEY = ":settings:fragment_args_key"
    private const val EXTRA_SHOW_FRAGMENT_ARGUMENTS = ":settings:show_fragment_args"
    private const val SAMSUNG_INSTALLED_ACCESSIBILITY =
      "com.samsung.accessibility.installed_service"
    private const val ACTION_ACCESSIBILITY_DETAILS_SETTINGS =
      "android.settings.ACCESSIBILITY_DETAILS_SETTINGS"

    /**
     * Resolving a label loads the other app's resources, which took ~1.1 s for
     * ~100 apps on a cold open of the app picker. The process lives all day
     * (accessibility service), so labels are kept in memory. The key includes
     * the APK path, which changes when the app is updated, and the locale.
     */
    private val labelCache = ConcurrentHashMap<String, String>()
  }

  private fun cachedLabel(key: String, load: () -> String): String =
    labelCache.getOrPut("$key|${Locale.getDefault().toLanguageTag()}", load)

  @ReactMethod
  fun getBlockingCapability(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("supported", true)
    map.putString("reason", "accessibility_overlay")
    promise.resolve(map)
  }

  @ReactMethod
  fun getInstalledApps(promise: Promise) {
    try {
      val pm = reactContext.packageManager
      val seen = LinkedHashMap<String, String>()
      queryLauncherApps(pm).forEach { (pkg, label) ->
        if (pkg != reactContext.packageName) {
          seen[pkg] = label
        }
      }
      WELL_KNOWN_PACKAGES.forEach { pkg ->
        if (!seen.containsKey(pkg)) {
          labelForPackage(pm, pkg)?.let { seen[pkg] = it }
        }
      }
      val result = Arguments.createArray()
      seen.entries
        .sortedBy { it.value.lowercase() }
        .forEach { (pkg, label) ->
          val item = Arguments.createMap()
          item.putString("packageName", pkg)
          item.putString("displayName", label)
          result.pushMap(item)
        }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("INSTALLED_APPS", error)
    }
  }

  @ReactMethod
  fun getPermissionStatus(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("activityRecognition", hasActivityRecognition())
    map.putBoolean("overlay", Settings.canDrawOverlays(reactContext))
    map.putBoolean("accessibility", isAccessibilityEnabled())
    map.putBoolean("notifications", hasNotifications())
    map.putBoolean("exactAlarms", canExactAlarms())
    map.putBoolean("healthConnect", false)
    map.putBoolean("motion", hasActivityRecognition())
    promise.resolve(map)
  }

  @ReactMethod
  fun openOverlaySettings(promise: Promise) {
    val intent = Intent(
      Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
      Uri.parse("package:${reactContext.packageName}"),
    )
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactContext.startActivity(intent)
    promise.resolve(true)
  }

  @ReactMethod
  fun openAccessibilitySettings(promise: Promise) {
    openAccessibilityServiceSettings()
    promise.resolve(true)
  }

  @ReactMethod
  fun openNotificationSettings(promise: Promise) {
    open(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
    promise.resolve(true)
  }

  @ReactMethod
  fun openExactAlarmSettings(promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
      intent.data = Uri.parse("package:${reactContext.packageName}")
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactContext.startActivity(intent)
    }
    promise.resolve(true)
  }

  @ReactMethod
  fun syncPolicy(json: String, promise: Promise) {
    PolicyStore.saveJson(reactContext, json)
    try {
      com.saludapp.schedule.PasoAlarms.sync(reactContext)
      com.saludapp.activity.StepTracker.start(reactContext)
    } catch (_: Exception) {
      // El servicio de pasos puede fallar sin permiso; el bloqueo sigue por accesibilidad.
    }
    promise.resolve(true)
  }

  @ReactMethod
  fun dismissLock(packageName: String, promise: Promise) {
    val activity = reactContext.currentActivity
    if (packageName.isNotBlank()) {
      AppBlocker.resumeApp(reactContext, packageName, activity)
    } else {
      AppBlocker.dismissOverlay()
    }
    activity?.finish()
    promise.resolve(true)
  }

  @ReactMethod
  fun openPaso(promise: Promise) {
    val intent = Intent(reactContext, MainActivity::class.java)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
    try {
      reactContext.startActivity(intent)
    } catch (_: Exception) {
      // Algunos OEMs bloquean el arranque desde segundo plano.
    }
    AppBlocker.dismissOverlay()
    val activity = reactContext.currentActivity
    if (activity != null && activity !is MainActivity) {
      activity.finish()
    }
    promise.resolve(true)
  }

  /** Interruptor «Datos de uso» (analitica-uso RF-06); lo lee AnalyticsGate al abrir la app. */
  @ReactMethod
  fun setAnalyticsEnabled(enabled: Boolean, promise: Promise) {
    AnalyticsGate.setUserEnabled(reactContext, enabled)
    if (reactContext.currentActivity is MainActivity) {
      AnalyticsGate.resume(reactContext)
    }
    promise.resolve(true)
  }

  /** true si al frente está la app normal y no la pantalla de bloqueo (analitica-uso RF-10). */
  @ReactMethod
  fun isMainActivityInFront(promise: Promise) {
    promise.resolve(reactContext.currentActivity is MainActivity)
  }

  @ReactMethod
  fun goHome(promise: Promise) {
    AppBlocker.goToDesktop(reactContext)
    reactContext.currentActivity?.finish()
    promise.resolve(true)
  }

  private fun queryLauncherApps(pm: PackageManager): List<Pair<String, String>> {
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      pm.queryIntentActivities(
        intent,
        PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong()),
      )
    } else {
      @Suppress("DEPRECATION")
      pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
    }
    return resolved.map { info ->
      val activity = info.activityInfo
      val key = "${activity.packageName}/${activity.name}|${activity.applicationInfo.sourceDir}"
      activity.packageName to cachedLabel(key) { info.loadLabel(pm).toString() }
    }
  }

  private fun labelForPackage(pm: PackageManager, packageName: String): String? {
    return try {
      val appInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        pm.getApplicationInfo(packageName, PackageManager.ApplicationInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        pm.getApplicationInfo(packageName, 0)
      }
      cachedLabel("$packageName|${appInfo.sourceDir}") {
        pm.getApplicationLabel(appInfo).toString()
      }
    } catch (_: PackageManager.NameNotFoundException) {
      null
    }
  }

  private fun open(action: String) {
    val intent = Intent(action)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    intent.putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName)
    startExternal(intent)
  }

  /**
   * En stock (Motorola, Pixel) ACTION_ACCESSIBILITY_SETTINGS suele listar el
   * servicio. En Samsung One UI el interruptor está un nivel más abajo, en
   * «Aplicaciones instaladas». Se intenta esa lista primero; si el OEM no la
   * expone, se cae al menú general y se resalta Paso a Paso.
   */
  private fun openAccessibilityServiceSettings() {
    val component = ComponentName(reactContext, AppMonitorService::class.java)
    val serviceId = component.flattenToString()
    if (isSamsung()) {
      if (startExternalOrFalse(highlightedAccessibilityIntent(SAMSUNG_INSTALLED_ACCESSIBILITY, serviceId))) {
        AccessibilityHintOverlay.showAfterOpeningSettings(reactContext)
        return
      }
    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val details = Intent(ACTION_ACCESSIBILITY_DETAILS_SETTINGS)
      details.putExtra(Intent.EXTRA_COMPONENT_NAME, serviceId)
      if (startExternalOrFalse(details)) {
        return
      }
    }
    if (startExternalOrFalse(highlightedAccessibilityIntent(Settings.ACTION_ACCESSIBILITY_SETTINGS, serviceId))) {
      if (isSamsung()) {
        AccessibilityHintOverlay.showAfterOpeningSettings(reactContext)
      }
      return
    }
    try {
      startExternal(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
      if (isSamsung()) {
        AccessibilityHintOverlay.showAfterOpeningSettings(reactContext)
      }
    } catch (_: Exception) {
      // Sin pantalla de Accesibilidad no hay atajo; el usuario lo activa a mano.
    }
  }

  private fun highlightedAccessibilityIntent(action: String, serviceId: String): Intent {
    val args = Bundle()
    args.putString(EXTRA_FRAGMENT_ARG_KEY, serviceId)
    val intent = Intent(action)
    intent.putExtra(EXTRA_FRAGMENT_ARG_KEY, serviceId)
    intent.putExtra(EXTRA_SHOW_FRAGMENT_ARGUMENTS, args)
    return intent
  }

  private fun isSamsung(): Boolean {
    return Build.MANUFACTURER.equals("samsung", ignoreCase = true) ||
      Build.BRAND.equals("samsung", ignoreCase = true)
  }

  private fun startExternalOrFalse(intent: Intent): Boolean {
    return try {
      startExternal(intent)
      true
    } catch (_: Exception) {
      false
    }
  }

  private fun startExternal(intent: Intent) {
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val activity = reactContext.currentActivity
    if (activity != null) {
      activity.startActivity(intent)
    } else {
      reactContext.startActivity(intent)
    }
  }

  private fun isAccessibilityEnabled(): Boolean {
    val manager = reactContext.getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
    val enabled = manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_GENERIC)
    return enabled.any { it.resolveInfo.serviceInfo.packageName == reactContext.packageName }
  }

  private fun hasActivityRecognition(): Boolean {
    if (Build.VERSION.SDK_INT < 29) {
      return true
    }
    return reactContext.checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) ==
      android.content.pm.PackageManager.PERMISSION_GRANTED
  }

  private fun hasNotifications(): Boolean {
    if (Build.VERSION.SDK_INT < 33) {
      return true
    }
    return reactContext.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) ==
      android.content.pm.PackageManager.PERMISSION_GRANTED
  }

  private fun canExactAlarms(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
      return true
    }
    val alarms = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    return alarms.canScheduleExactAlarms()
  }
}

package com.saludapp.blocking

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.accessibilityservice.AccessibilityServiceInfo
import android.app.AlarmManager
import android.view.accessibility.AccessibilityManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import android.content.pm.PackageManager
import com.saludapp.MainActivity

class PasoAppBlockModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "PasoAppBlock"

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
  }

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
    map.putBoolean("usageStats", hasUsageAccess())
    map.putBoolean("overlay", Settings.canDrawOverlays(reactContext))
    map.putBoolean("accessibility", isAccessibilityEnabled())
    map.putBoolean("notifications", hasNotifications())
    map.putBoolean("exactAlarms", canExactAlarms())
    map.putBoolean("healthConnect", false)
    map.putBoolean("motion", hasActivityRecognition())
    promise.resolve(map)
  }

  @ReactMethod
  fun openUsageAccessSettings(promise: Promise) {
    open(Settings.ACTION_USAGE_ACCESS_SETTINGS)
    promise.resolve(true)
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
    open(Settings.ACTION_ACCESSIBILITY_SETTINGS)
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
      com.saludapp.activity.StepCounterService.sync(reactContext)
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
      info.activityInfo.packageName to info.loadLabel(pm).toString()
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
      pm.getApplicationLabel(appInfo).toString()
    } catch (_: PackageManager.NameNotFoundException) {
      null
    }
  }

  private fun open(action: String) {
    val intent = Intent(action)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    intent.putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName)
    reactContext.startActivity(intent)
  }

  private fun hasUsageAccess(): Boolean {
    val appOps = reactContext.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = appOps.checkOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS,
      Process.myUid(),
      reactContext.packageName,
    )
    return mode == AppOpsManager.MODE_ALLOWED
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

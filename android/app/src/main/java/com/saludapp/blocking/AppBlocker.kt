package com.saludapp.blocking

import android.accessibilityservice.AccessibilityService
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import androidx.core.app.NotificationCompat
import com.saludapp.R

object AppBlocker {
  private const val CHANNEL = "paso-lock"
  private var lastPackage = ""
  private var lastLockAt = 0L

  fun consider(context: Context, packageName: String, accessibility: AccessibilityService? = null) {
    if (packageName.isBlank() || shouldIgnore(context, packageName)) {
      return
    }
    if (LockOverlayWindow.isShowing() && packageName == lastPackage) {
      LockOverlayWindow.updateProgress(context)
      return
    }
    val elapsed = SystemClock.elapsedRealtime()
    val policy = PolicyStore.load(context)
    if (!policy.shouldBlock(packageName, elapsed)) {
      return
    }
    if (packageName == lastPackage && elapsed - lastLockAt < 800) {
      return
    }
    lastPackage = packageName
    lastLockAt = elapsed

    val label = labelFor(context, packageName)
    sendHome(context, accessibility)
    notifyBlocked(context, label)
    val overlayShown =
      Settings.canDrawOverlays(context) &&
        LockOverlayWindow.show(context, packageName, label, policy)
    if (!overlayShown) {
      LockActivity.show(context, packageName, label)
    }
  }

  fun dismissOverlay() {
    LockOverlayWindow.dismiss()
  }

  private fun sendHome(context: Context, accessibility: AccessibilityService?) {
    if (accessibility != null) {
      accessibility.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME)
      return
    }
    val home = Intent(Intent.ACTION_MAIN)
    home.addCategory(Intent.CATEGORY_HOME)
    home.flags = Intent.FLAG_ACTIVITY_NEW_TASK
    try {
      context.startActivity(home)
    } catch (_: Exception) {
      // Algunos OEMs bloquean el arranque de actividades desde servicios.
    }
  }

  private fun shouldIgnore(context: Context, packageName: String): Boolean {
    if (packageName == context.packageName) {
      return true
    }
    return packageName.startsWith("com.android.systemui") ||
      packageName.startsWith("com.android.launcher") ||
      packageName.startsWith("com.google.android.apps.nexuslauncher") ||
      packageName.startsWith("com.sec.android.app.launcher") ||
      packageName.startsWith("com.miui.home") ||
      packageName.startsWith("com.huawei.android.launcher") ||
      packageName.contains("inputmethod") ||
      packageName == "com.google.android.permissioncontroller" ||
      packageName == "com.android.permissioncontroller" ||
      packageName == "com.android.settings" ||
      packageName == "com.android.systemui"
  }

  private fun labelFor(context: Context, packageName: String): String {
    return try {
      val pm = context.packageManager
      pm.getApplicationLabel(pm.getApplicationInfo(packageName, 0)).toString()
    } catch (_: Exception) {
      packageName
    }
  }

  private fun notifyBlocked(context: Context, appName: String) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "Bloqueo", NotificationManager.IMPORTANCE_LOW),
      )
    }
    val notification = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle("$appName bloqueada")
      .setContentText(context.getString(R.string.lock_now_body))
      .setAutoCancel(true)
      .build()
    try {
      manager.notify(91, notification)
    } catch (_: Exception) {
      // Sin permiso de notificaciones el bloqueo sigue funcionando.
    }
  }
}

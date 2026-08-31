package com.saludapp.blocking

import android.accessibilityservice.AccessibilityService
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import java.lang.ref.WeakReference

object AppBlocker {
  private const val USER_HOME_GRACE_MS = 1_500L
  private const val RESUME_GRACE_MS = 2_000L
  private var lastPackage = ""
  private var lastLockAt = 0L
  private var suppressUntilElapsed = 0L
  private var accessibilityRef: WeakReference<AccessibilityService>? = null

  fun consider(
    context: Context,
    packageName: String,
    accessibility: AccessibilityService? = null,
    fromUserWindow: Boolean = false,
  ) {
    if (accessibility != null) {
      accessibilityRef = WeakReference(accessibility)
    }
    if (SystemClock.elapsedRealtime() < suppressUntilElapsed) {
      return
    }
    if (packageName.isBlank()) {
      return
    }
    if (shouldIgnore(context, packageName)) {
      if (fromUserWindow && LockOverlayWindow.isShowing() && isSystemNavPackage(packageName)) {
        val wait = if (packageName.startsWith("com.android.systemui")) 400L else USER_HOME_GRACE_MS
        if (SystemClock.elapsedRealtime() - lastLockAt > wait) {
          dismissOverlay()
        }
      }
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
    val overlayShown =
      Settings.canDrawOverlays(context) &&
        LockOverlayWindow.show(context, packageName, label, policy)
    if (!overlayShown) {
      LockActivity.show(context, packageName, label)
    }
  }

  /**
   * Reaplica la política a la app que sigue en primer plano, sin esperar
   * a un cambio de ventana. Usa el último paquete visto por accesibilidad
   * o, si aún no hay ninguno, Usage Stats.
   */
  fun enforceForeground(context: Context, accessibility: AccessibilityService? = null) {
    val pkg = ForegroundWatch.lastUserPackage() ?: ForegroundApp.current(context) ?: return
    consider(context, pkg, accessibility ?: accessibilityRef?.get())
  }

  fun dismissOverlay() {
    LockOverlayWindow.dismiss()
  }

  fun goToDesktop(context: Context) {
    suppressUntilElapsed = SystemClock.elapsedRealtime() + USER_HOME_GRACE_MS
    sendHome(context, accessibilityRef?.get())
    dismissOverlay()
  }

  /**
   * Quita el candado y trae de nuevo a primer plano la app que el usuario
   * intentaba abrir. La gracia evita que el monitor vuelva a bloquearla
   * mientras la política con la sesión nueva acaba de aplicarse.
   */
  fun resumeApp(context: Context, packageName: String, fromActivity: Activity? = null) {
    if (packageName.isBlank()) {
      dismissOverlay()
      return
    }
    suppressUntilElapsed = SystemClock.elapsedRealtime() + RESUME_GRACE_MS
    lastPackage = ""
    dismissOverlay()
    val launch = launchIntent(context, packageName) ?: return
    launch.addFlags(
      Intent.FLAG_ACTIVITY_NEW_TASK or
        Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED or
        Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
        Intent.FLAG_ACTIVITY_NO_ANIMATION,
    )
    try {
      (fromActivity ?: context).startActivity(launch)
    } catch (_: Exception) {
      if (fromActivity != null) {
        try {
          context.startActivity(launch)
        } catch (_: Exception) {
          // El usuario puede reabrir la app desde el launcher; ya no está bloqueada.
        }
      }
    }
  }

  private fun launchIntent(context: Context, packageName: String): Intent? {
    val pm = context.packageManager
    pm.getLaunchIntentForPackage(packageName)?.let { return it }
    val probe = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    probe.setPackage(packageName)
    val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      pm.queryIntentActivities(
        probe,
        PackageManager.ResolveInfoFlags.of(0),
      )
    } else {
      @Suppress("DEPRECATION")
      pm.queryIntentActivities(probe, 0)
    }
    val info = resolved.firstOrNull()?.activityInfo ?: return null
    return Intent(probe).setClassName(info.packageName, info.name)
  }

  private fun sendHome(context: Context, accessibility: AccessibilityService?) {
    if (accessibility?.performGlobalAction(AccessibilityService.GLOBAL_ACTION_HOME) == true) {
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

  private fun isSystemNavPackage(packageName: String): Boolean {
    return packageName.startsWith("com.android.systemui") ||
      packageName.startsWith("com.android.launcher") ||
      packageName.startsWith("com.google.android.apps.nexuslauncher") ||
      packageName.startsWith("com.sec.android.app.launcher") ||
      packageName.startsWith("com.miui.home") ||
      packageName.startsWith("com.huawei.android.launcher")
  }

  private fun labelFor(context: Context, packageName: String): String {
    return try {
      val pm = context.packageManager
      pm.getApplicationLabel(pm.getApplicationInfo(packageName, 0)).toString()
    } catch (_: Exception) {
      packageName
    }
  }
}

package com.saludapp.blocking

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import com.saludapp.MainActivity
import com.saludapp.activity.StepStore
import kotlin.math.max

object LockOverlayWindow {
  private const val TAG_STEPS = "paso_lock_steps"
  private const val TAG_HINT = "paso_lock_hint"
  private const val MIN_UPDATE_MS = 700L

  private val main = Handler(Looper.getMainLooper())
  private var view: View? = null
  private var lastUpdateElapsed = 0L

  fun isShowing(): Boolean = view != null

  fun show(context: Context, packageName: String, appName: String, policy: NativePolicy): Boolean {
    if (!Settings.canDrawOverlays(context)) {
      return false
    }
    val appContext = context.applicationContext
    dismiss()
    val overlay = buildView(appContext, packageName, appName, policy)
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      overlayType(),
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    )
    params.gravity = Gravity.CENTER
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      params.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    }
    val windowManager = appContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    return try {
      windowManager.addView(overlay, params)
      view = overlay
      lastUpdateElapsed = SystemClock.elapsedRealtime()
      true
    } catch (_: Exception) {
      view = null
      false
    }
  }

  fun updateProgress(context: Context) {
    if (view == null) {
      return
    }
    val now = SystemClock.elapsedRealtime()
    if (now - lastUpdateElapsed < MIN_UPDATE_MS) {
      return
    }
    lastUpdateElapsed = now
    val appContext = context.applicationContext
    if (Looper.myLooper() == Looper.getMainLooper()) {
      applyProgress(appContext)
    } else {
      main.post { applyProgress(appContext) }
    }
  }

  fun dismiss() {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      removeCurrentView()
    } else {
      main.post { removeCurrentView() }
    }
  }

  private fun removeCurrentView() {
    val current = view ?: return
    view = null
    try {
      val windowManager = current.context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
      windowManager.removeView(current)
    } catch (_: Exception) {
      // Ya no estaba en pantalla.
    }
  }

  private fun applyProgress(context: Context) {
    val root = view ?: return
    val policy = PolicyStore.load(context)
    val copy = copyForDisplay(context, policy)
    val stepsView = root.findViewWithTag<TextView>(TAG_STEPS) ?: return
    val hintView = root.findViewWithTag<TextView>(TAG_HINT) ?: return
    stepsView.text = "Hoy llevas ${copy.first} pasos"
    hintView.text = copy.second
  }

  private fun copyForDisplay(context: Context, policy: NativePolicy): Pair<Int, String> {
    val live = StepStore.stepsToday(context)
    val snapshot = policy.display.optInt("stepsToday", live)
    val nextAtSnapshot = policy.display.optInt("stepsForNextUnlock", 0)
    val gained = max(0, live - snapshot)
    val next = max(0, nextAtSnapshot - gained)
    val steps = max(live, snapshot)
    val hint = if (next > 0) {
      "Te faltan $next pasos para desbloquear 1 minuto."
    } else {
      "Abre Paso para usar créditos o sigue moviéndote."
    }
    return steps to hint
  }

  private fun overlayType(): Int {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }
  }

  private fun buildView(
    context: Context,
    packageName: String,
    appName: String,
    policy: NativePolicy,
  ): View {
    val pad = dp(context, 24)
    val root = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(Color.parseColor("#1C1915"))
      setPadding(pad, pad, pad, pad)
      gravity = Gravity.CENTER
    }
    val copy = copyForDisplay(context, policy)
    root.addView(
      text(context, "BLOQUEADA", 14, Color.parseColor("#D7E6DE")),
    )
    root.addView(
      text(context, appName.ifBlank { packageName }.uppercase(), 28, Color.WHITE).apply {
        setPadding(0, dp(context, 8), 0, dp(context, 16))
      },
    )
    root.addView(
      text(context, "Hoy llevas ${copy.first} pasos", 18, Color.parseColor("#FFFBF4")).apply {
        tag = TAG_STEPS
      },
    )
    root.addView(
      text(context, copy.second, 15, Color.parseColor("#E6DCCF")).apply {
        tag = TAG_HINT
        setPadding(0, dp(context, 8), 0, dp(context, 24))
      },
    )
    root.addView(actionButton(context, "Ir a Paso") {
      val intent = Intent(context, MainActivity::class.java)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
      context.startActivity(intent)
      dismiss()
    })
    root.addView(actionButton(context, "Volver al inicio") {
      AppBlocker.goToDesktop(context)
    })
    return root
  }

  private fun text(context: Context, value: String, sizeSp: Int, color: Int): TextView {
    return TextView(context).apply {
      text = value
      setTextColor(color)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp.toFloat())
      gravity = Gravity.CENTER
    }
  }

  private fun actionButton(context: Context, label: String, onClick: () -> Unit): Button {
    return Button(context).apply {
      text = label
      setBackgroundColor(Color.parseColor("#1F5C45"))
      setTextColor(Color.parseColor("#FFFBF4"))
      setOnClickListener { onClick() }
      val params = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      )
      params.topMargin = dp(context, 10)
      layoutParams = params
    }
  }

  private fun dp(context: Context, value: Int): Int {
    return TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value.toFloat(),
      context.resources.displayMetrics,
    ).toInt()
  }
}

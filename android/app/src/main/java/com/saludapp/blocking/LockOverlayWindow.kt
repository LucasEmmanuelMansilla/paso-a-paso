package com.saludapp.blocking

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import com.saludapp.MainActivity

object LockOverlayWindow {
  private var view: View? = null

  fun isShowing(): Boolean = view != null

  fun show(context: Context, packageName: String, appName: String, policy: NativePolicy) {
    if (!Settings.canDrawOverlays(context)) {
      return
    }
    val appContext = context.applicationContext
    dismiss()
    val overlay = buildView(appContext, packageName, appName, policy)
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      overlayType(),
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
      PixelFormat.TRANSLUCENT,
    )
    params.gravity = Gravity.CENTER
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      params.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    }
    val windowManager = appContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    try {
      windowManager.addView(overlay, params)
      view = overlay
    } catch (_: Exception) {
      view = null
    }
  }

  fun dismiss() {
    val current = view ?: return
    try {
      val windowManager = current.context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
      windowManager.removeView(current)
    } catch (_: Exception) {
      // Ya no estaba en pantalla.
    }
    view = null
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
    val steps = policy.display.optInt("stepsToday", 0)
    val next = policy.display.optInt("stepsForNextUnlock", 0)
    root.addView(
      text(context, "BLOQUEADA", 14, Color.parseColor("#D7E6DE")),
    )
    root.addView(
      text(context, appName.ifBlank { packageName }.uppercase(), 28, Color.WHITE).apply {
        setPadding(0, dp(context, 8), 0, dp(context, 16))
      },
    )
    root.addView(
      text(context, "Hoy llevas $steps pasos", 18, Color.parseColor("#FFFBF4")),
    )
    val hint = if (next > 0) {
      "Te faltan $next pasos para desbloquear 1 minuto."
    } else {
      "Abre Paso para usar créditos o sigue moviéndote."
    }
    root.addView(
      text(context, hint, 15, Color.parseColor("#E6DCCF")).apply {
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
      val home = Intent(Intent.ACTION_MAIN)
      home.addCategory(Intent.CATEGORY_HOME)
      home.flags = Intent.FLAG_ACTIVITY_NEW_TASK
      context.startActivity(home)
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

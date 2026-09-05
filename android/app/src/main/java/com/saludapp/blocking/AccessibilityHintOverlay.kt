package com.saludapp.blocking

import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import com.saludapp.R

/**
 * Aviso flotante en Samsung: One UI abre Accesibilidad, no la lista
 * «Aplicaciones instaladas». No intercepta toques fuera de la tarjeta y
 * no cubre el diálogo del sistema al activar el servicio.
 */
object AccessibilityHintOverlay {
  private const val WATCH_MS = 900L
  private const val SHOW_DELAY_MS = 450L
  private const val MAX_VISIBLE_MS = 2 * 60_000L

  private val colorCard = Color.parseColor("#161C19")
  private val colorInk = Color.parseColor("#F3F7F4")
  private val colorMuted = Color.parseColor("#8B9D93")
  private val colorAccent = Color.parseColor("#3EE6A0")
  private val colorWarn = Color.parseColor("#E8A54B")

  private val main = Handler(Looper.getMainLooper())
  private var view: View? = null
  private var shownAt = 0L

  private val watch = object : Runnable {
    override fun run() {
      val current = view ?: return
      if (System.currentTimeMillis() - shownAt >= MAX_VISIBLE_MS) {
        dismiss()
        return
      }
      val pkg = ForegroundApp.current(current.context)
      if (pkg != null && !isSettingsPackage(pkg)) {
        dismiss()
        return
      }
      main.postDelayed(this, WATCH_MS)
    }
  }

  fun showAfterOpeningSettings(context: Context) {
    if (!isSamsung()) {
      return
    }
    val app = context.applicationContext
    main.removeCallbacksAndMessages(null)
    main.postDelayed({ tryShow(app) }, SHOW_DELAY_MS)
  }

  fun dismiss() {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      removeCurrentView()
    } else {
      main.post { removeCurrentView() }
    }
  }

  fun onHostResumed() {
    main.postDelayed({
      val current = view ?: return@postDelayed
      val pkg = ForegroundApp.current(current.context)
      if (pkg != null && isSettingsPackage(pkg)) {
        return@postDelayed
      }
      dismiss()
    }, 800)
  }

  private fun tryShow(context: Context) {
    if (view != null || LockOverlayWindow.isShowing()) {
      return
    }
    if (!Settings.canDrawOverlays(context)) {
      return
    }
    val overlay = buildView(context)
    val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      overlayType(),
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
        WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT,
    )
    params.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
    params.y = statusBarHeight(context) + dp(context, 8)
    params.horizontalMargin = 0.04f
    try {
      windowManager.addView(overlay, params)
      view = overlay
      shownAt = System.currentTimeMillis()
      main.postDelayed(watch, 1_200L)
    } catch (_: Exception) {
      view = null
    }
  }

  private fun removeCurrentView() {
    main.removeCallbacks(watch)
    val current = view ?: return
    view = null
    try {
      val windowManager = current.context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
      windowManager.removeView(current)
    } catch (_: Exception) {
      // Ya no estaba en pantalla.
    }
  }

  private fun buildView(context: Context): View {
    val pad = dp(context, 16)
    val card = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      background = rounded(colorCard, dp(context, 16).toFloat()).apply {
        setStroke(dp(context, 1), colorWarn)
      }
      setPadding(pad, pad, pad, pad)
      elevation = dp(context, 8).toFloat()
    }
    card.addView(
      text(context, context.getString(R.string.samsung_a11y_hint_kicker), 12, colorWarn, true).apply {
        letterSpacing = 0.06f
        setPadding(0, 0, 0, dp(context, 4))
      },
    )
    val header = LinearLayout(context).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    header.addView(
      text(context, context.getString(R.string.samsung_a11y_hint_title), 15, colorInk, true).apply {
        layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
      },
    )
    header.addView(
      text(context, context.getString(R.string.samsung_a11y_hint_dismiss), 14, colorAccent, true).apply {
        setPadding(dp(context, 8), dp(context, 4), 0, dp(context, 4))
        setOnClickListener { dismiss() }
      },
    )
    card.addView(header)
    card.addView(
      text(context, context.getString(R.string.samsung_a11y_hint_body), 14, colorMuted).apply {
        setPadding(0, dp(context, 8), 0, 0)
        gravity = Gravity.START
      },
    )
    val wrap = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(context, 16), 0, dp(context, 16), 0)
    }
    wrap.addView(
      card,
      LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ),
    )
    return wrap
  }

  private fun isSettingsPackage(pkg: String): Boolean {
    return pkg == "com.android.settings" ||
      pkg.contains("settings", ignoreCase = true) ||
      pkg.contains("accessibility", ignoreCase = true)
  }

  private fun isSamsung(): Boolean {
    return Build.MANUFACTURER.equals("samsung", ignoreCase = true) ||
      Build.BRAND.equals("samsung", ignoreCase = true)
  }

  private fun overlayType(): Int {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }
  }

  private fun statusBarHeight(context: Context): Int {
    val id = context.resources.getIdentifier("status_bar_height", "dimen", "android")
    return if (id > 0) context.resources.getDimensionPixelSize(id) else dp(context, 28)
  }

  private fun text(
    context: Context,
    value: String,
    sizeSp: Int,
    color: Int,
    bold: Boolean = false,
  ): TextView {
    return TextView(context).apply {
      text = value
      setTextColor(color)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp.toFloat())
      if (bold) {
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      }
    }
  }

  private fun rounded(color: Int, radius: Float): GradientDrawable {
    return GradientDrawable().apply {
      cornerRadius = radius
      setColor(color)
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

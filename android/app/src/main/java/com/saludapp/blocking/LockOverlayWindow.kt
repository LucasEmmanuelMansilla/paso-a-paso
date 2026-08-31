package com.saludapp.blocking

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.saludapp.MainActivity
import com.saludapp.activity.StepStore
import kotlin.math.max

object LockOverlayWindow {
  private const val TAG_STEPS = "paso_lock_steps"
  private const val TAG_HINT = "paso_lock_hint"
  private const val TAG_MINUTES = "paso_lock_minutes"
  private const val TAG_REDEEM = "paso_lock_redeem"
  private const val MIN_UPDATE_MS = 700L

  private val colorBg = Color.parseColor("#070A08")
  private val colorCard = Color.parseColor("#161C19")
  private val colorInk = Color.parseColor("#F3F7F4")
  private val colorMuted = Color.parseColor("#8B9D93")
  private val colorAccent = Color.parseColor("#3EE6A0")
  private val colorAccentFg = Color.parseColor("#04150E")
  private val colorWarn = Color.parseColor("#E8A54B")
  private val colorWarnSoft = Color.parseColor("#3A2A14")
  private val colorLine = Color.parseColor("#2A3530")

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
    overlay.isFocusable = true
    overlay.isFocusableInTouchMode = true
    overlay.setOnKeyListener { _, keyCode, event ->
      if (event.action == KeyEvent.ACTION_UP && isSystemNavKey(keyCode)) {
        AppBlocker.goToDesktop(appContext)
        true
      } else {
        false
      }
    }
    overlay.setOnTouchListener { _, event ->
      if (event.action == MotionEvent.ACTION_OUTSIDE) {
        AppBlocker.dismissOverlay()
        true
      } else {
        false
      }
    }
    val windowManager = appContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      overlayType(),
      WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
        WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
      PixelFormat.TRANSLUCENT,
    )
    applyOverlayBounds(params, appContext, windowManager)
    return try {
      windowManager.addView(overlay, params)
      overlay.requestFocus()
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
    stepsView.text = "Hoy llevas ${copy.steps} pasos"
    hintView.text = copy.stepsHint
  }

  private data class DisplayCopy(
    val steps: Int,
    val stepsHint: String,
    val balanceMinutes: Int,
    val costMinutes: Int,
    val kind: String,
  )

  private fun copyForDisplay(context: Context, policy: NativePolicy, packageName: String = ""): DisplayCopy {
    val live = StepStore.stepsToday(context)
    val snapshot = policy.display.optInt("stepsToday", live)
    val nextAtSnapshot = policy.display.optInt("stepsForNextUnlock", 0)
    val gained = max(0, live - snapshot)
    val next = max(0, nextAtSnapshot - gained)
    val steps = max(live, snapshot)
    val stepsHint = if (next > 0) {
      "Te faltan $next pasos para desbloquear 1 minuto."
    } else {
      "Ya puedes generar el siguiente minuto; el canje es inmediato si tienes saldo."
    }
    val balanceMinutes = policy.display.optInt("balanceMinutes", 0)
    val kind = if (balanceMinutes <= 0) "empty" else "redeem"
    val defaultCost = if (packageName.isNotBlank()) {
      policy.sessionCosts[packageName] ?: 1
    } else {
      1
    }
    val costMinutes = if (kind == "redeem") {
      defaultCost.coerceIn(1, balanceMinutes)
    } else {
      defaultCost.coerceAtLeast(0)
    }
    return DisplayCopy(steps, stepsHint, balanceMinutes, costMinutes, kind)
  }

  private fun overlayType(): Int {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      @Suppress("DEPRECATION")
      WindowManager.LayoutParams.TYPE_PHONE
    }
  }

  /**
   * Recorta la ventana para que no cubra la barra de navegación ni los
   * gestos laterales. fitInsetsTypes no es fiable en TYPE_APPLICATION_OVERLAY.
   */
  private fun applyOverlayBounds(
    params: WindowManager.LayoutParams,
    context: Context,
    windowManager: WindowManager,
  ) {
    params.gravity = Gravity.TOP or Gravity.START
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val metrics = windowManager.currentWindowMetrics
      val bounds = metrics.bounds
      val nav = metrics.windowInsets.getInsets(
        WindowInsets.Type.navigationBars() or WindowInsets.Type.mandatorySystemGestures(),
      )
      val gestures = metrics.windowInsets.getInsets(WindowInsets.Type.systemGestures())
      params.width = (bounds.width() - gestures.left - gestures.right).coerceAtLeast(1)
      params.height = (bounds.height() - nav.bottom).coerceAtLeast(1)
      params.x = gestures.left
      params.y = 0
      return
    }
    val nav = navigationBarHeight(context)
    val dm = context.resources.displayMetrics
    params.width = dm.widthPixels
    params.height = (dm.heightPixels - nav).coerceAtLeast(1)
    params.x = 0
    params.y = 0
  }

  private fun isSystemNavKey(keyCode: Int): Boolean {
    return keyCode == KeyEvent.KEYCODE_BACK ||
      keyCode == KeyEvent.KEYCODE_HOME ||
      keyCode == KeyEvent.KEYCODE_APP_SWITCH
  }

  private fun navigationBarHeight(context: Context): Int {
    val id = context.resources.getIdentifier("navigation_bar_height", "dimen", "android")
    return if (id > 0) context.resources.getDimensionPixelSize(id) else 0
  }

  private fun buildView(
    context: Context,
    packageName: String,
    appName: String,
    policy: NativePolicy,
  ): View {
    val pad = dp(context, 24)
    val screen = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(colorBg)
      setPadding(pad, pad, pad, pad)
      gravity = Gravity.CENTER
    }
    val copy = copyForDisplay(context, policy, packageName)
    val label = appName.ifBlank { packageName }
    val card = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      background = rounded(colorCard, dp(context, 22).toFloat())
      setPadding(pad, pad, pad, pad)
    }

    card.addView(eyebrow(context, "ACCESO BLOQUEADO"))
    card.addView(chip(context, "BLOQUEADA", colorWarnSoft, colorWarn))
    card.addView(
      text(context, label.uppercase(), 26, colorInk, true).apply {
        setPadding(0, dp(context, 8), 0, dp(context, 12))
      },
    )
    card.addView(
      text(context, "Hoy llevas ${copy.steps} pasos", 16, colorInk, true).apply {
        tag = TAG_STEPS
      },
    )
    card.addView(
      text(context, copy.stepsHint, 14, colorMuted).apply {
        tag = TAG_HINT
        setPadding(0, dp(context, 6), 0, dp(context, 16))
      },
    )
    card.addView(creditBlock(context, copy, label))
    addActions(context, card, packageName, label, copy)

    screen.addView(
      card,
      LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      ),
    )
    return ScrollView(context).apply {
      isFillViewport = true
      addView(
        screen,
        LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT,
          LinearLayout.LayoutParams.MATCH_PARENT,
        ),
      )
    }
  }

  private fun creditBlock(context: Context, copy: DisplayCopy, appName: String): View {
    val block = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      background = rounded(Color.parseColor("#1C2420"), dp(context, 16).toFloat())
      setPadding(dp(context, 14), dp(context, 14), dp(context, 14), dp(context, 14))
    }
    block.addView(stat(context, "Disponibles", "${copy.balanceMinutes} min"))
    val hint = if (copy.kind == "redeem") {
      "Elige cuántos minutos. Al canjear, $appName vuelve a primer plano."
    } else {
      "Camina un poco más para desbloquear esta app."
    }
    block.addView(
      text(context, hint, 13, colorMuted).apply {
        setPadding(0, dp(context, 10), 0, 0)
      },
    )
    val params = LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.WRAP_CONTENT,
    )
    params.bottomMargin = dp(context, 16)
    block.layoutParams = params
    return block
  }

  private fun addActions(
    context: Context,
    card: LinearLayout,
    packageName: String,
    appName: String,
    copy: DisplayCopy,
  ) {
    if (copy.kind == "redeem") {
      val selected = intArrayOf(copy.costMinutes.coerceIn(1, copy.balanceMinutes))
      val minutesView = text(context, "${selected[0]} min", 20, colorInk, true).apply {
        tag = TAG_MINUTES
      }
      val redeem = actionButton(context, "Usar créditos · ${selected[0]} min", primary = true) {
        LockActivity.show(context, packageName, appName, autoRedeem = true, minutes = selected[0])
        dismiss()
      }.apply { tag = TAG_REDEEM }
      val refresh = {
        minutesView.text = "${selected[0]} min"
        redeem.text = "Usar créditos · ${selected[0]} min"
      }
      card.addView(minuteStepper(context, minutesView, onMinus = {
        selected[0] = (selected[0] - 1).coerceAtLeast(1)
        refresh()
      }, onPlus = {
        selected[0] = (selected[0] + 1).coerceAtMost(copy.balanceMinutes)
        refresh()
      }))
      card.addView(redeem)
      card.addView(
        actionButton(context, "Volver al inicio", primary = false) {
          AppBlocker.goToDesktop(context)
        },
      )
      return
    }
    card.addView(
      actionButton(context, "Sigue moviéndote", primary = true) {
        AppBlocker.goToDesktop(context)
      },
    )
    card.addView(
      actionButton(context, "Ir a Paso a Paso", primary = false) {
        openPaso(context)
      },
    )
  }

  private fun minuteStepper(
    context: Context,
    valueView: TextView,
    onMinus: () -> Unit,
    onPlus: () -> Unit,
  ): LinearLayout {
    return LinearLayout(context).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      addView(stepperButton(context, "−", onMinus))
      addView(
        valueView,
        LinearLayout.LayoutParams(dp(context, 96), LinearLayout.LayoutParams.WRAP_CONTENT),
      )
      addView(stepperButton(context, "+", onPlus))
      val params = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      )
      params.bottomMargin = dp(context, 8)
      layoutParams = params
    }
  }

  private fun stepperButton(context: Context, label: String, onClick: () -> Unit): Button {
    return Button(context).apply {
      text = label
      isAllCaps = false
      setTextColor(colorAccentFg)
      background = rounded(colorAccent, dp(context, 12).toFloat())
      minimumWidth = 0
      minimumHeight = 0
      minWidth = 0
      minHeight = 0
      setOnClickListener { onClick() }
      layoutParams = LinearLayout.LayoutParams(dp(context, 48), dp(context, 48)).apply {
        marginStart = dp(context, 8)
        marginEnd = dp(context, 8)
      }
    }
  }

  private fun openPaso(context: Context) {
    val intent = Intent(context, MainActivity::class.java)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
    context.startActivity(intent)
    dismiss()
  }

  private fun eyebrow(context: Context, value: String): TextView {
    return text(context, value, 12, colorMuted).apply {
      letterSpacing = 0.08f
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, dp(context, 4))
    }
  }

  private fun chip(context: Context, value: String, fill: Int, foreground: Int): TextView {
    return TextView(context).apply {
      text = value
      setTextColor(foreground)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      gravity = Gravity.CENTER
      setBackground(rounded(fill, dp(context, 999).toFloat()))
      setPadding(dp(context, 12), dp(context, 6), dp(context, 12), dp(context, 6))
      val params = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.WRAP_CONTENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      )
      params.gravity = Gravity.CENTER_HORIZONTAL
      layoutParams = params
    }
  }

  private fun stat(context: Context, label: String, value: String): LinearLayout {
    return LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      addView(text(context, label, 12, colorMuted))
      addView(
        text(context, value, 18, colorAccent, true).apply {
          setPadding(0, dp(context, 4), 0, 0)
        },
      )
    }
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
      gravity = Gravity.CENTER
      if (bold) {
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      }
    }
  }

  private fun actionButton(
    context: Context,
    label: String,
    primary: Boolean,
    onClick: () -> Unit,
  ): Button {
    return Button(context).apply {
      text = label
      isAllCaps = false
      if (primary) {
        background = rounded(colorAccent, dp(context, 16).toFloat())
        setTextColor(colorAccentFg)
      } else {
        background = GradientDrawable().apply {
          cornerRadius = dp(context, 16).toFloat()
          setStroke(dp(context, 1), colorLine)
          setColor(Color.TRANSPARENT)
        }
        setTextColor(colorInk)
      }
      setOnClickListener { onClick() }
      val params = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      )
      params.topMargin = dp(context, 10)
      layoutParams = params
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

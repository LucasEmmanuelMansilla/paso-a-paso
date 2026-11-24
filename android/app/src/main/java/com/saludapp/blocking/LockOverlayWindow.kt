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
import com.saludapp.ui.DialView
import com.saludapp.ui.PasoTheme
import kotlin.math.max

object LockOverlayWindow {
  private const val TAG_STEPS = "paso_lock_steps"
  private const val TAG_HINT = "paso_lock_hint"
  private const val TAG_MINUTES = "paso_lock_minutes"
  private const val TAG_REDEEM = "paso_lock_redeem"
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
    stepsView.text = "Hoy llevas ${copy.steps} pasos."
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
      "Te faltan $next para otro minuto."
    } else {
      "Ya ganaste otro minuto."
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
      // La ventana se coloca bajo la barra de estado: hay que descontarla o el final queda tapado.
      val status = metrics.windowInsets.getInsets(WindowInsets.Type.statusBars())
      params.width = (bounds.width() - gestures.left - gestures.right).coerceAtLeast(1)
      params.height = (bounds.height() - nav.bottom - status.top).coerceAtLeast(1)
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
    val p = PasoTheme.palette(context)
    val pad = dp(context, 20)
    val copy = copyForDisplay(context, policy, packageName)
    val appLabel = appName.ifBlank { packageName }

    val screen = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(p.bg)
      setPadding(pad, dp(context, 48), pad, pad)
    }

    val top = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
    }
    top.addView(badge(context, appLabel))
    top.addView(
      text(context, "$appLabel está bloqueada", 30, p.ink, PasoTheme.condensed(context)).apply {
        setPadding(0, dp(context, 14), 0, dp(context, 6))
      },
    )
    top.addView(
      text(context, "Hoy llevas ${copy.steps} pasos.", 14, p.muted).apply {
        tag = TAG_STEPS
      },
    )
    top.addView(
      text(context, copy.stepsHint, 14, p.muted).apply {
        tag = TAG_HINT
        setPadding(0, dp(context, 2), 0, dp(context, 18))
      },
    )
    val dial = DialView(context)
    dial.progress = copy.balanceMinutes.coerceAtMost(60) / 60f
    dial.value = copy.balanceMinutes.toString()
    dial.label = "min disponibles"
    top.addView(dial, LinearLayout.LayoutParams(dp(context, 176), dp(context, 176)))
    screen.addView(top)

    screen.addView(View(context), LinearLayout.LayoutParams(1, 0, 1f))

    val actions = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(0, dp(context, 24), 0, 0)
    }
    addActions(context, actions, packageName, appLabel, copy)
    screen.addView(actions)

    val topPad = dp(context, 48)
    return ScrollView(context).apply {
      isFillViewport = true
      setBackgroundColor(p.bg)
      // Si la ventana queda bajo la barra de navegación, los botones no deben quedar tapados.
      setOnApplyWindowInsetsListener { _, insets ->
        val bottom = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          insets.getInsets(WindowInsets.Type.navigationBars()).bottom
        } else {
          @Suppress("DEPRECATION")
          insets.systemWindowInsetBottom
        }
        screen.setPadding(pad, topPad, pad, pad + bottom)
        insets
      }
      addView(
        screen,
        LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT,
          LinearLayout.LayoutParams.MATCH_PARENT,
        ),
      )
    }
  }

  private fun badge(context: Context, appName: String): TextView {
    val p = PasoTheme.palette(context)
    val initial = appName.trim().firstOrNull()?.uppercaseChar()?.toString() ?: "?"
    return TextView(context).apply {
      text = initial
      gravity = Gravity.CENTER
      setTextColor(p.ink)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
      typeface = PasoTheme.condensed(context)
      background = GradientDrawable().apply {
        cornerRadius = dp(context, 14).toFloat()
        setColor(p.sunken)
        setStroke(dp(context, 1), p.line)
      }
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      layoutParams = LinearLayout.LayoutParams(dp(context, 52), dp(context, 52))
    }
  }

  private fun addActions(
    context: Context,
    container: LinearLayout,
    packageName: String,
    appName: String,
    copy: DisplayCopy,
  ) {
    if (copy.kind == "redeem") {
      val selected = intArrayOf(copy.costMinutes.coerceIn(1, copy.balanceMinutes))
      val p = PasoTheme.palette(context)
      val minutesView = text(context, "${selected[0]}", 30, p.ink, PasoTheme.figure(context)).apply {
        tag = TAG_MINUTES
      }
      val redeem = actionButton(context, redeemLabel(selected[0]), primary = true) {
        LockActivity.show(context, packageName, appName, autoRedeem = true, minutes = selected[0])
        dismiss()
      }.apply { tag = TAG_REDEEM }
      val refresh = {
        minutesView.text = "${selected[0]}"
        minutesView.contentDescription = "${selected[0]} minutos"
        redeem.text = redeemLabel(selected[0])
      }
      container.addView(
        minuteStepper(context, minutesView, onMinus = {
          selected[0] = (selected[0] - 1).coerceAtLeast(1)
          refresh()
        }, onPlus = {
          selected[0] = (selected[0] + 1).coerceAtMost(copy.balanceMinutes)
          refresh()
        }),
      )
      container.addView(redeem)
      container.addView(
        actionButton(context, "Volver al inicio", primary = false) {
          AppBlocker.goToDesktop(context)
        },
      )
      return
    }
    val p = PasoTheme.palette(context)
    container.addView(
      text(context, "Todavía no tienes minutos. Camina un poco y vuelve.", 14, p.muted).apply {
        setPadding(0, 0, 0, dp(context, 6))
      },
    )
    container.addView(
      actionButton(context, "Salir y caminar", primary = true) {
        AppBlocker.goToDesktop(context)
      },
    )
    container.addView(
      actionButton(context, "Ir a Paso a Paso", primary = false) {
        openPaso(context)
      },
    )
  }

  private fun redeemLabel(minutes: Int): String =
    if (minutes == 1) "Usar 1 minuto" else "Usar $minutes minutos"

  private fun minuteStepper(
    context: Context,
    valueView: TextView,
    onMinus: () -> Unit,
    onPlus: () -> Unit,
  ): LinearLayout {
    val p = PasoTheme.palette(context)
    return LinearLayout(context).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      background = GradientDrawable().apply {
        cornerRadius = dp(context, 20).toFloat()
        setColor(p.surface)
        setStroke(dp(context, 1), p.line)
      }
      setPadding(dp(context, 6), dp(context, 6), dp(context, 6), dp(context, 6))
      addView(stepperButton(context, "−", "Usar un minuto menos", onMinus))
      val middle = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        addView(valueView)
        addView(text(context, "minutos", 12, p.muted))
      }
      addView(middle, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
      addView(stepperButton(context, "+", "Usar un minuto más", onPlus))
      val params = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT,
      )
      params.bottomMargin = dp(context, 4)
      layoutParams = params
    }
  }

  private fun stepperButton(
    context: Context,
    label: String,
    description: String,
    onClick: () -> Unit,
  ): Button {
    val p = PasoTheme.palette(context)
    return Button(context).apply {
      text = label
      contentDescription = description
      isAllCaps = false
      stateListAnimator = null
      setTextColor(p.ink)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
      typeface = PasoTheme.regular(context)
      background = rounded(p.sunken, dp(context, 14).toFloat())
      minimumWidth = 0
      minimumHeight = 0
      minWidth = 0
      minHeight = 0
      setPadding(0, 0, 0, 0)
      setOnClickListener { onClick() }
      layoutParams = LinearLayout.LayoutParams(dp(context, 52), dp(context, 52))
    }
  }

  private fun openPaso(context: Context) {
    val intent = Intent(context, MainActivity::class.java)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
    context.startActivity(intent)
    dismiss()
  }

  private fun text(
    context: Context,
    value: String,
    sizeSp: Int,
    color: Int,
    face: Typeface? = null,
  ): TextView {
    return TextView(context).apply {
      text = value
      setTextColor(color)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp.toFloat())
      gravity = Gravity.CENTER
      typeface = face ?: PasoTheme.regular(context)
      setLineSpacing(0f, 1.1f)
    }
  }

  private fun actionButton(
    context: Context,
    label: String,
    primary: Boolean,
    onClick: () -> Unit,
  ): Button {
    val p = PasoTheme.palette(context)
    return Button(context).apply {
      text = label
      isAllCaps = false
      stateListAnimator = null
      typeface = PasoTheme.semibold(context)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      minHeight = dp(context, 52)
      if (primary) {
        background = rounded(p.button, dp(context, 14).toFloat())
        setTextColor(p.buttonInk)
      } else {
        background = GradientDrawable().apply {
          cornerRadius = dp(context, 14).toFloat()
          setStroke(dp(context, 1), p.line)
          setColor(Color.TRANSPARENT)
        }
        setTextColor(p.ink)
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

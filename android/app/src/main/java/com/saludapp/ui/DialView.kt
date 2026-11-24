package com.saludapp.ui

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.view.View
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Esfera de 60 marcas con una aguja ámbar, igual que el componente Dial de la app.
 * En el bloqueo cada marca es un minuto disponible.
 */
class DialView(context: Context) : View(context) {
  private val palette = PasoTheme.palette(context)
  private val tickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeCap = Paint.Cap.ROUND }
  private val handPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    strokeCap = Paint.Cap.ROUND
    color = palette.accent
  }
  private val valuePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = palette.ink
    textAlign = Paint.Align.CENTER
    typeface = PasoTheme.figure(context)
  }
  private val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = palette.muted
    textAlign = Paint.Align.CENTER
    typeface = PasoTheme.regular(context)
  }

  /** 0–1 */
  var progress: Float = 0f
    set(value) {
      field = value.coerceIn(0f, 1f)
      invalidate()
    }
  var value: String = ""
    set(v) {
      field = v
      contentDescription = "$v $label"
      invalidate()
    }
  var label: String = ""
    set(v) {
      field = v
      contentDescription = "$value $v"
      invalidate()
    }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val size = min(width, height).toFloat()
    val unit = size / 240f
    val cx = width / 2f
    val cy = height / 2f
    val on = Math.round(progress * 60)
    for (i in 0 until 60) {
      val a = i / 60.0 * Math.PI * 2
      val major = i % 5 == 0
      val r1 = 116 * unit
      val r2 = (if (major) 100 else 106) * unit
      tickPaint.color = if (i < on) palette.ink else palette.tick
      tickPaint.strokeWidth = (if (major) 3f else 2f) * unit
      canvas.drawLine(
        cx + (sin(a) * r1).toFloat(),
        cy - (cos(a) * r1).toFloat(),
        cx + (sin(a) * r2).toFloat(),
        cy - (cos(a) * r2).toFloat(),
        tickPaint,
      )
    }
    val ha = progress * Math.PI * 2
    handPaint.strokeWidth = 5f * unit
    canvas.drawLine(
      cx + (sin(ha) * 84 * unit).toFloat(),
      cy - (cos(ha) * 84 * unit).toFloat(),
      cx + (sin(ha) * 118 * unit).toFloat(),
      cy - (cos(ha) * 118 * unit).toFloat(),
      handPaint,
    )
    valuePaint.textSize = 64f * unit
    labelPaint.textSize = 15f * unit
    canvas.drawText(value, cx, cy + 14f * unit, valuePaint)
    canvas.drawText(label, cx, cy + 42f * unit, labelPaint)
  }
}

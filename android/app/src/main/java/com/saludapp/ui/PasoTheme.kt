package com.saludapp.ui

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Typeface

/**
 * Paleta Esfera para las vistas nativas (bloqueo y avisos sobre otras apps).
 * Debe coincidir con src/theme.ts.
 */
data class PasoPalette(
  val bg: Int,
  val surface: Int,
  val sunken: Int,
  val ink: Int,
  val muted: Int,
  val line: Int,
  val tick: Int,
  val accent: Int,
  val accentSoft: Int,
  val button: Int,
  val buttonInk: Int,
)

object PasoTheme {
  private val light = PasoPalette(
    bg = Color.parseColor("#ECEDEA"),
    surface = Color.parseColor("#F8F8F6"),
    sunken = Color.parseColor("#E2E3DF"),
    ink = Color.parseColor("#1A1C1E"),
    muted = Color.parseColor("#62666A"),
    line = Color.parseColor("#D3D5D1"),
    tick = Color.parseColor("#C6C8C4"),
    accent = Color.parseColor("#DE9B00"),
    accentSoft = Color.parseColor("#F4E6C2"),
    button = Color.parseColor("#1A1C1E"),
    buttonInk = Color.parseColor("#F8F8F6"),
  )

  private val dark = PasoPalette(
    bg = Color.parseColor("#17191B"),
    surface = Color.parseColor("#212427"),
    sunken = Color.parseColor("#1C1F21"),
    ink = Color.parseColor("#ECEDEA"),
    muted = Color.parseColor("#9A9EA1"),
    line = Color.parseColor("#303437"),
    tick = Color.parseColor("#383C3F"),
    accent = Color.parseColor("#F2B321"),
    accentSoft = Color.parseColor("#3A2F14"),
    button = Color.parseColor("#ECEDEA"),
    buttonInk = Color.parseColor("#17191B"),
  )

  fun isDark(context: Context): Boolean {
    val mode = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
    return mode == Configuration.UI_MODE_NIGHT_YES
  }

  fun palette(context: Context): PasoPalette = if (isDark(context)) dark else light

  private val faces = HashMap<String, Typeface>()

  /** Archivo desde assets/fonts. Si no está, cae a la fuente del sistema. */
  fun font(context: Context, name: String): Typeface {
    faces[name]?.let { return it }
    val face = try {
      Typeface.createFromAsset(context.assets, "fonts/$name.ttf")
    } catch (_: Exception) {
      Typeface.DEFAULT
    }
    faces[name] = face
    return face
  }

  fun regular(context: Context) = font(context, "Archivo-Regular")
  fun semibold(context: Context) = font(context, "Archivo-SemiBold")
  fun condensed(context: Context) = font(context, "ArchivoCondensed-SemiBold")
  fun figure(context: Context) = font(context, "ArchivoExtraCondensed-SemiBold")
}

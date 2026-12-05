#!/usr/bin/env bash
# One navigation loop through every Paso screen with adb taps, for the
# moto g200 (1080x2460) layout. It only opens screens and leaves with BACK:
# it never taps toggles ("Bloqueo activado", "Bloquear X") or the emergency
# unlock. Coordinates come from `uiautomator dump`; recheck them if the UI
# changes. Paso must be in the foreground on any tab.
# Usage: nav.sh [loops=1]
set -u
LOOPS="${1:-1}"
t() { adb shell input tap "$1" "$2"; sleep 1.2; }
b() { adb shell input keyevent KEYCODE_BACK; sleep 1.0; }
swipe_up() { adb shell input swipe 540 1900 540 700 150; sleep 0.8; }
swipe_down() { adb shell input swipe 540 700 540 1900 150; sleep 0.8; }

for _ in $(seq 1 "$LOOPS"); do
  t 135 2280                      # tab Hoy
  t 675 2280; swipe_up; swipe_down # tab Actividad
  t 405 2280                      # tab Bloqueo
  t 168 874; sleep 1              # Agregar apps (installed apps list)
  swipe_up; swipe_up; swipe_up; swipe_down; swipe_down; swipe_down; b
  t 540 1117; b                   # Horario
  t 945 2280                      # tab Ajustes
  t 540 496; b                    # Pasos y minutos
  t 540 647; b                    # Permisos
  t 540 798; swipe_up; b          # Paso Plus
  t 540 949; b                    # Historial de pausas
  t 540 1100; b                   # Privacidad del asistente
  t 540 1402; b                   # Privacidad y términos
  t 135 2280                      # back to Hoy
done

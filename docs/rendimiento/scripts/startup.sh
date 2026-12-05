#!/usr/bin/env bash
# Measures Paso startup with `am start -W` and appends rows to a CSV.
#   cold: process killed (force-stop) before each launch.
#   warm: process alive, activity destroyed with BACK before relaunch.
#   hot:  process and activity alive, app sent to background with HOME.
# Usage: startup.sh <out.csv> <label> [runs=5]
set -u
OUT="$1"
LABEL="$2"
RUNS="${3:-5}"
ACT=com.saludapp/.MainActivity
PKG=com.saludapp

[ -f "$OUT" ] || echo "label,type,run,launch_state,total_time_ms,wait_time_ms" > "$OUT"

launch() {
  adb shell am start -W -n "$ACT" | tr -d '\r' |
    awk -F': ' '/LaunchState/{s=$2} /TotalTime/{t=$2} /WaitTime/{w=$2} END{print s","t","w}'
}

for i in $(seq 1 "$RUNS"); do
  adb shell am force-stop "$PKG"; sleep 3
  echo "$LABEL,cold,$i,$(launch)" >> "$OUT"; sleep 6
done
for i in $(seq 1 "$RUNS"); do
  adb shell input keyevent KEYCODE_BACK; sleep 3
  echo "$LABEL,warm,$i,$(launch)" >> "$OUT"; sleep 4
done
for i in $(seq 1 "$RUNS"); do
  adb shell input keyevent KEYCODE_HOME; sleep 3
  echo "$LABEL,hot,$i,$(launch)" >> "$OUT"; sleep 4
done

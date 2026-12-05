#!/usr/bin/env bash
# Samples memory (PSS breakdown) and CPU of the Paso process every N seconds
# into a CSV. CPU% is computed from /proc/<pid>/stat deltas (100% = one core).
#
# Usage: sample.sh <out.csv> [interval_s=5] [duration_s=0 (until killed)]
set -u
OUT="$1"
INTERVAL="${2:-5}"
DURATION="${3:-0}"
PKG=com.saludapp

echo "ts,elapsed_s,pid,total_pss_kb,java_heap_kb,native_heap_kb,graphics_kb,code_kb,stack_kb,cpu_pct" > "$OUT"
start=$(date +%s)
prev_ticks=""
prev_up=""
while :; do
  now=$(date +%s)
  elapsed=$((now - start))
  if [ "$DURATION" -gt 0 ] && [ "$elapsed" -ge "$DURATION" ]; then break; fi
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  if [ -z "$pid" ]; then
    echo "$(date -Iseconds),$elapsed,,,,,,,," >> "$OUT"
    prev_ticks=""; sleep "$INTERVAL"; continue
  fi
  stat=$(adb shell "cat /proc/$pid/stat; cat /proc/uptime" | tr -d '\r')
  ticks=$(echo "$stat" | head -1 | sed 's/.*) //' | awk '{print $12 + $13}')
  up=$(echo "$stat" | tail -1 | awk '{print $1}')
  cpu=""
  if [ -n "$prev_ticks" ]; then
    # CLK_TCK is 100 on Android.
    cpu=$(awk -v t="$ticks" -v pt="$prev_ticks" -v u="$up" -v pu="$prev_up" \
      'BEGIN { d = u - pu; if (d > 0) printf "%.1f", (t - pt) / (100 * d) * 100 }')
  fi
  prev_ticks=$ticks; prev_up=$up
  mem=$(adb shell dumpsys meminfo "$PKG" | tr -d '\r')
  get() { echo "$mem" | grep -m1 -E "^ +$1:" | awk -F: '{print $2}' | awk '{print $1}'; }
  pss=$(echo "$mem" | grep -m1 -E "TOTAL PSS:" | awk '{print $3}')
  echo "$(date -Iseconds),$elapsed,$pid,$pss,$(get 'Java Heap'),$(get 'Native Heap'),$(get 'Graphics'),$(get 'Code'),$(get 'Stack'),$cpu" >> "$OUT"
  sleep "$INTERVAL"
done

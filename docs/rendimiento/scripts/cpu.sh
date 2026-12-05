#!/usr/bin/env bash
# Per-thread CPU of the Paso process over a window, without dumpsys (which
# itself costs CPU in the sampled process). 100% = one core; CLK_TCK = 100.
# Usage: cpu.sh <seconds> [label]   (run the scenario while it waits)
# Prints one line per busy thread and a TOTAL line prefixed with the label.
set -u
SECS="$1"; LABEL="${2:-cpu}"
P=$(adb shell pidof com.saludapp | tr -d '\r')
[ -n "$P" ] || { echo "Paso is not running" >&2; exit 1; }
snap() {
  adb shell "cat /proc/uptime; for t in /proc/$P/task/*; do echo \"\$(basename \$t)|\$(cat \$t/comm)|\$(cut -d' ' -f14,15 \$t/stat 2>/dev/null)\"; done" | tr -d '\r'
}
A=$(snap); sleep "$SECS"; B=$(snap)
awk -F'|' -v L="$LABEL" '
  NR==FNR { if (FNR==1) { split($0,u," "); u0=u[1]; next } split($3,x," "); a[$1]=x[1]+x[2]; next }
  FNR==1 { split($0,u," "); u1=u[1]; next }
  { split($3,x," "); d=($1 in a) ? x[1]+x[2]-a[$1] : x[1]+x[2]; t[$2]+=d; tot+=d }
  END {
    for (k in t) if (t[k]>0) printf "%s thread %-24s %6.2f%%\n", L, k, t[k]/(u1-u0)
    printf "%s TOTAL %.2f%% of one core over %.1fs\n", L, tot/(u1-u0), u1-u0
  }' <(echo "$A") <(echo "$B") | sort -k4 -nr

#!/usr/bin/env bash
# Perceived cold start: records the screen during a cold launch and finds,
# with ffmpeg scene detection (status and nav bars cropped out), the first
# visual change (launch animation starts) and the last one (content settled).
# Appends: label,run,am_total_time_ms,first_change_s,content_s,last_change_s,to_content_ms,to_settled_ms
# Usage: ttfd.sh <out.csv> <label> <tmp_dir> [runs=5] [component=com.saludapp/.MainActivity]
set -u
export MSYS_NO_PATHCONV=1
OUT="$1"; LABEL="$2"; TMP="$3"; RUNS="${4:-5}"
ACT="${5:-com.saludapp/.MainActivity}"
mkdir -p "$TMP"
[ -f "$OUT" ] || echo "label,run,am_total_time_ms,first_change_s,content_s,last_change_s,to_content_ms,to_settled_ms" > "$OUT"

for i in $(seq 1 "$RUNS"); do
  adb shell input keyevent KEYCODE_HOME
  adb shell am force-stop com.saludapp; sleep 3
  (adb shell "screenrecord --time-limit 5 /sdcard/paso_ttfd.mp4" &)
  sleep 1.5
  total=$(adb shell am start -W -n "$ACT" | tr -d '\r' | awk -F': ' '/TotalTime/{print $2}')
  sleep 5
  adb pull /sdcard/paso_ttfd.mp4 "$TMP/$LABEL-$i.mp4" >/dev/null
  times=$(ffmpeg -hide_banner -i "$TMP/$LABEL-$i.mp4" \
    -vf "crop=iw:ih-300:0:130,select='gt(scene,0.003)',showinfo" -f null - 2>&1 |
    grep -oE "pts_time:[0-9.]+" | cut -d: -f2)
  # first: launch animation starts. content: first change after a >150 ms
  # gap (the blank window while JS loads ends). last: screen settles.
  row=$(echo "$times" | awk 'NR==1{f=$1} NR>1 && c=="" && $1-p>0.15{c=$1} {p=$1} END{
    if(c=="") c=p; printf "%s,%s,%s,%d,%d", f, c, p, (c-f)*1000, (p-f)*1000}')
  echo "$LABEL,$i,$total,$row" >> "$OUT"
  sleep 2
done

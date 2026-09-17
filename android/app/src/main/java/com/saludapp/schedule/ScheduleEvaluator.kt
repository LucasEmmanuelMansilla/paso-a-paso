package com.saludapp.schedule

import android.os.SystemClock
import com.saludapp.blocking.NativeDaySchedule
import com.saludapp.blocking.NativePolicy
import java.util.Calendar

object ScheduleEvaluator {
  fun isLockWindowActive(
    policy: NativePolicy,
    wallMs: Long = System.currentTimeMillis(),
    elapsedMs: Long = SystemClock.elapsedRealtime(),
  ): Boolean {
    if (!policy.systemEnabled) {
      return false
    }
    val schedule = policy.schedule
    val pauseElapsed = maxOf(policy.pauseUntilElapsedMs, schedule?.pauseUntilElapsedMs ?: 0L)
    if (pauseElapsed > elapsedMs) {
      return false
    }
    val pauseWall = schedule?.pauseUntilWallMs ?: 0L
    if (pauseWall > 0L && wallMs < pauseWall) {
      return false
    }
    if (schedule == null) {
      return policy.lockModeActive
    }
    if (!schedule.enabled) {
      return true
    }
    if (schedule.disabledDates.contains(dayKey(wallMs))) {
      return false
    }
    val day = dayFor(schedule.days, weekdayJs(wallMs)) ?: return false
    if (!day.enabled) {
      return false
    }
    return isWithinDayWindow(minutesSinceMidnight(wallMs), day.startMinutes, day.endMinutes)
  }

  fun nextStartWallMs(policy: NativePolicy, now: Long = System.currentTimeMillis()): Long? {
    val schedule = policy.schedule ?: return null
    if (!schedule.enabled) {
      return null
    }
    for (offset in 0 until 8) {
      val midnight = midnightPlusDays(now, offset)
      val day = dayFor(schedule.days, weekdayJs(midnight)) ?: continue
      if (!day.enabled) {
        continue
      }
      val start = atMinutes(midnight, day.startMinutes)
      if (start > now) {
        return start
      }
    }
    return null
  }

  fun nextEndWallMs(policy: NativePolicy, now: Long = System.currentTimeMillis()): Long? {
    val schedule = policy.schedule ?: return null
    if (!schedule.enabled) {
      return null
    }
    val currentEnd = endOfCurrentWindow(schedule.days, now)
    if (currentEnd != null && currentEnd > now) {
      return currentEnd
    }
    val nextStart = nextStartWallMs(policy, now) ?: return null
    val upcoming = endOfCurrentWindow(schedule.days, nextStart)
    return if (upcoming != null && upcoming > now) upcoming else null
  }

  fun isWithinDayWindow(minutes: Int, startMinutes: Int, endMinutes: Int?): Boolean {
    if (endMinutes == null) {
      return minutes >= startMinutes
    }
    if (startMinutes == endMinutes) {
      return true
    }
    if (startMinutes < endMinutes) {
      return minutes >= startMinutes && minutes < endMinutes
    }
    return minutes >= startMinutes || minutes < endMinutes
  }

  private fun endOfCurrentWindow(days: List<NativeDaySchedule>, atMs: Long): Long? {
    val day = dayFor(days, weekdayJs(atMs)) ?: return null
    if (!day.enabled) {
      return null
    }
    val minutes = minutesSinceMidnight(atMs)
    if (!isWithinDayWindow(minutes, day.startMinutes, day.endMinutes)) {
      return null
    }
    val midnight = midnightPlusDays(atMs, 0)
    val endMinutes = day.endMinutes
    if (endMinutes == null || day.startMinutes == endMinutes) {
      return midnightPlusDays(atMs, 1)
    }
    if (day.startMinutes < endMinutes) {
      return atMinutes(midnight, endMinutes)
    }
    if (minutes >= day.startMinutes) {
      return atMinutes(midnightPlusDays(atMs, 1), endMinutes)
    }
    return atMinutes(midnight, endMinutes)
  }

  private fun dayFor(days: List<NativeDaySchedule>, weekday: Int): NativeDaySchedule? {
    return days.find { it.weekday == weekday }
  }

  private fun weekdayJs(wallMs: Long): Int {
    val cal = Calendar.getInstance()
    cal.timeInMillis = wallMs
    return cal.get(Calendar.DAY_OF_WEEK) - 1
  }

  private fun minutesSinceMidnight(wallMs: Long): Int {
    val cal = Calendar.getInstance()
    cal.timeInMillis = wallMs
    return cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
  }

  private fun dayKey(wallMs: Long): String {
    val cal = Calendar.getInstance()
    cal.timeInMillis = wallMs
    return "%04d-%02d-%02d".format(
      cal.get(Calendar.YEAR),
      cal.get(Calendar.MONTH) + 1,
      cal.get(Calendar.DAY_OF_MONTH),
    )
  }

  private fun midnightPlusDays(wallMs: Long, days: Int): Long {
    val cal = Calendar.getInstance()
    cal.timeInMillis = wallMs
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    cal.add(Calendar.DATE, days)
    return cal.timeInMillis
  }

  private fun atMinutes(midnightMs: Long, minutes: Int): Long {
    val cal = Calendar.getInstance()
    cal.timeInMillis = midnightMs
    cal.add(Calendar.MINUTE, minutes)
    return cal.timeInMillis
  }
}

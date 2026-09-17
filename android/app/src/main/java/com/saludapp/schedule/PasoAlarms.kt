package com.saludapp.schedule

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import com.saludapp.blocking.PolicyStore
import java.util.Calendar

object PasoAlarms {
  const val START = 1
  const val WARNING = 2
  const val END = 3
  const val SESSION_END = 4
  const val DAY_FLUSH = 5
  const val DAY_ROLLOVER = 6
  const val PAUSE_END = 7

  fun sync(context: Context) {
    cancelAll(context)
    val now = System.currentTimeMillis()
    schedule(context, DAY_FLUSH, nextWallTime(now, 23, 59))
    schedule(context, DAY_ROLLOVER, nextWallTime(now, 0, 0))
    val policy = PolicyStore.load(context)
    if (!policy.systemEnabled) {
      return
    }
    val nextStart = ScheduleEvaluator.nextStartWallMs(policy, now)
    val nextEnd = ScheduleEvaluator.nextEndWallMs(policy, now)
    if (nextStart != null && nextStart > now) {
      schedule(context, START, nextStart)
      val warning = nextStart - 15 * 60_000L
      if (warning > now) {
        schedule(context, WARNING, warning)
      }
    }
    if (nextEnd != null && nextEnd > now) {
      schedule(context, END, nextEnd)
    }
    val nowElapsed = SystemClock.elapsedRealtime()
    val pauseUntil = maxOf(
      policy.pauseUntilElapsedMs,
      policy.schedule?.pauseUntilElapsedMs ?: 0L,
    )
    if (pauseUntil > nowElapsed) {
      scheduleElapsed(context, PAUSE_END, pauseUntil)
    }
    val nextSessionEnd = policy.sessions.values.filter { it > nowElapsed }.minOrNull()
    if (nextSessionEnd != null) {
      scheduleElapsed(context, SESSION_END, nextSessionEnd)
    }
  }

  fun schedule(context: Context, id: Int, triggerAtWallMs: Long) {
    setAlarm(context, id, AlarmManager.RTC_WAKEUP, triggerAtWallMs)
  }

  fun scheduleElapsed(context: Context, id: Int, triggerAtElapsedMs: Long) {
    setAlarm(context, id, AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAtElapsedMs)
  }

  fun cancel(context: Context, id: Int) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarmManager.cancel(pending(context, id))
  }

  fun cancelAll(context: Context) {
    cancel(context, START)
    cancel(context, WARNING)
    cancel(context, END)
    cancel(context, SESSION_END)
    cancel(context, DAY_FLUSH)
    cancel(context, DAY_ROLLOVER)
    cancel(context, PAUSE_END)
  }

  private fun nextWallTime(now: Long, hour: Int, minute: Int): Long {
    val cal = Calendar.getInstance()
    cal.timeInMillis = now
    cal.set(Calendar.HOUR_OF_DAY, hour)
    cal.set(Calendar.MINUTE, minute)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    if (cal.timeInMillis <= now) {
      cal.add(Calendar.DATE, 1)
    }
    return cal.timeInMillis
  }

  private fun setAlarm(context: Context, id: Int, type: Int, triggerAtMs: Long) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val pending = pending(context, id)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
      alarmManager.setAndAllowWhileIdle(type, triggerAtMs, pending)
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      alarmManager.setExactAndAllowWhileIdle(type, triggerAtMs, pending)
    } else {
      alarmManager.setExact(type, triggerAtMs, pending)
    }
  }

  private fun pending(context: Context, id: Int): PendingIntent {
    val intent = Intent(context, ScheduleReceiver::class.java)
    intent.putExtra("alarmId", id)
    return PendingIntent.getBroadcast(
      context,
      id,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}

package com.saludapp.schedule

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import com.saludapp.blocking.PolicyStore

object PasoAlarms {
  const val START = 1
  const val WARNING = 2
  const val END = 3
  const val SESSION_END = 4

  fun sync(context: Context) {
    cancelAll(context)
    val policy = PolicyStore.load(context)
    if (!policy.systemEnabled) {
      return
    }
    val now = System.currentTimeMillis()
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

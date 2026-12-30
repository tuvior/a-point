package expo.modules.thermolink

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import kotlin.math.roundToInt

/** Everything the app says outside its own screen. */
class Notices(private val context: Context) {
  private val manager = context.getSystemService(NotificationManager::class.java)
  private var shown = ""

  init {
    manager.createNotificationChannels(listOf(
      NotificationChannel(COOK, "Current cook", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) },
      NotificationChannel(ALARM, "Alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null) // AlarmPlayer makes the noise, on the alarm volume
        enableVibration(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      },
      NotificationChannel(PROBLEM, "Problems", NotificationManager.IMPORTANCE_HIGH),
    ))
  }

  fun degrees(celsius: Double, f: Boolean) = "${(if (f) celsius * 1.8 + 32 else celsius).roundToInt()}°"

  fun cook(c: Cook?, core: Double?, now: Long, f: Boolean): Notification {
    val (title, text) = cookText(c, core, now, f)
    return NotificationCompat.Builder(context, COOK)
      .setSmallIcon(R.drawable.ic_thermo_slice).setColor(COLOR)
      .setContentTitle(title).setContentText(text)
      .setOngoing(true).setOnlyAlertOnce(true).setSilent(true).setShowWhen(false)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setContentIntent(openApp())
      .build()
  }

  fun updateCook(c: Cook, core: Double?, now: Long, f: Boolean) {
    val text = cookText(c, core, now, f).toString()
    if (text == shown) return
    shown = text
    manager.notify(COOK_ID, cook(c, core, now, f))
  }

  private fun cookText(c: Cook?, core: Double?, now: Long, f: Boolean): Pair<String, String> {
    if (c == null) return "Meat Thermo" to "Connecting"
    val goal = "target ${degrees(c.target, f)}"
    if (core == null) return "No reading" to goal.replaceFirstChar { it.uppercase() }
    if (c.phase == Phase.RESTING) return "${degrees(core, f)}, $goal" to "Resting"
    val eta = when (val e = c.eta) {
      is Eta.Ready -> range(e, now)
      Eta.Reached -> if (c.phase == Phase.COOKING) "Almost there" else "Ready to eat"
      Eta.Measuring -> "Estimating time"
      Eta.Steady -> "Not getting hotter"
    }
    return "${degrees(core, f)}, $goal" to eta
  }

  /** The same three shapes the screen uses: one figure, a range, or only the lower end. */
  private fun range(e: Eta.Ready, now: Long): String {
    val from = (e.from - now) / 60_000.0
    val to = (e.to - now) / 60_000.0
    return when {
      to - from <= maxOf(3.0, (e.at - now) / 60_000.0 * 0.35) -> "Take out in about ${duration(e.at - now)}"
      to > from * 3 && to > 20 -> "At least ${duration(e.from - now)} left"
      else -> "Take out in ${duration(e.from - now)} to ${duration(e.to - now)}"
    }
  }

  private fun duration(ms: Long): String {
    val m = (ms / 60_000.0).let { if (it >= 20) (it / 5).roundToInt() * 5 else it.roundToInt().coerceAtLeast(1) }
    return if (m < 60) "$m min" else if (m % 60 == 0) "${m / 60} h" else "${m / 60} h ${m % 60} min"
  }

  fun alarm(c: Cook, f: Boolean) {
    val silence = PendingIntent.getService(context, 1, Intent(context, CookService::class.java).setAction(CookService.SILENCE), PendingIntent.FLAG_IMMUTABLE)
    manager.notify(ALARM_ID, NotificationCompat.Builder(context, ALARM)
      .setSmallIcon(R.drawable.ic_thermo_slice).setColor(COLOR)
      .setContentTitle("Take it out").setContentText(if (c.takeOutAt < c.target) "Resting takes it to about ${degrees(c.target, f)}. Leave the probe in." else "${c.label}, ${degrees(c.target, f)}")
      .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true).setContentIntent(openApp()).setFullScreenIntent(openApp(), true)
      .addAction(0, "Stop alarm", silence)
      .build())
  }

  fun clearAlarm() = manager.cancel(ALARM_ID)

  fun rested(c: Cook, f: Boolean) = problem("Ready to eat", "${c.label}, ${degrees(c.target, f)}")

  fun fellShort(c: Cook, f: Boolean) = problem("Put it back in",
    "It stopped at ${degrees(c.fellShortAt ?: c.target, f)}")

  fun problem(title: String, text: String) = manager.notify(PROBLEM_ID, NotificationCompat.Builder(context, PROBLEM)
    .setSmallIcon(R.drawable.ic_thermo_slice).setColor(COLOR)
    .setContentTitle(title).setContentText(text).setStyle(NotificationCompat.BigTextStyle().bigText(text))
    .setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true).setContentIntent(openApp()).build())

  fun clearProblem() = manager.cancel(PROBLEM_ID)

  private fun openApp(): PendingIntent = PendingIntent.getActivity(context, 0,
    context.packageManager.getLaunchIntentForPackage(context.packageName)!!.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  companion object {
    const val COOK_ID = 1
    private const val ALARM_ID = 2
    private const val PROBLEM_ID = 3
    private const val COOK = "cook"
    private const val ALARM = "alarm"
    private const val PROBLEM = "problem"
    private const val COLOR = 0xFFD9455F.toInt()
  }
}

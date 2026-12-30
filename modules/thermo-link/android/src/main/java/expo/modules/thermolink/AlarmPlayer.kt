package expo.modules.thermolink

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager

/** Rings like an alarm clock: on the alarm volume, so silent mode does not mute it. */
class AlarmPlayer(private val context: Context) {
  private var player: MediaPlayer? = null
  private val vibrator get() = context.getSystemService(VibratorManager::class.java).defaultVibrator

  fun start() {
    stop()
    val sound = listOf(RingtoneManager.TYPE_ALARM, RingtoneManager.TYPE_RINGTONE, RingtoneManager.TYPE_NOTIFICATION)
      .mapNotNull { RingtoneManager.getActualDefaultRingtoneUri(context, it) ?: RingtoneManager.getDefaultUri(it) }
    for (uri in sound) {
      val p = MediaPlayer()
      val ok = runCatching {
        p.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        p.setDataSource(context, uri)
        p.isLooping = true
        p.prepare()
        p.start()
      }.isSuccess
      if (ok) { player = p; break } else p.release()
    }
    val pattern = VibrationEffect.createWaveform(longArrayOf(0, 700, 400, 700, 1200), 0)
    if (Build.VERSION.SDK_INT >= 33) vibrator.vibrate(pattern, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    else @Suppress("DEPRECATION") vibrator.vibrate(pattern, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
  }

  fun stop() {
    player?.let { runCatching { it.stop() }; it.release() }
    player = null
    vibrator.cancel()
  }
}

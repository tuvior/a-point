package expo.modules.thermolink

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.util.Log

/** Tells Android that a cook is running, so it leaves the Bluetooth link and the alarm alone. */
class CookService : Service() {
  override fun onBind(intent: Intent?) = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val thermo = Thermo.get(this)
    try {
      startForeground(Notices.COOK_ID, thermo.cookNotification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
    } catch (e: Exception) {
      Log.w("ThermoLink", "could not go to the foreground", e)
      stopSelf()
      return START_NOT_STICKY
    }
    if (intent?.action == SILENCE) thermo.silence()
    // A null intent means Android restarted us after killing the app.
    if (thermo.cook == null && !thermo.restore()) { stopSelf(); return START_NOT_STICKY }
    return START_STICKY
  }

  companion object { const val SILENCE = "silence" }
}

package expo.modules.thermolink

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/** Lets the ringing screen appear over the lock screen. It stays there until the screen turns off, so the meat can be seen resting. */
class ThermoLinkPackage : Package {
  override fun createReactActivityLifecycleListeners(context: Context) = listOf(object : ReactActivityLifecycleListener {
    override fun onCreate(activity: Activity, savedInstanceState: Bundle?) = apply(activity)
    override fun onResume(activity: Activity) = apply(activity)
    override fun onPause(activity: Activity) = apply(activity)
    override fun onNewIntent(intent: Intent?): Boolean = false

    private fun apply(activity: Activity) {
      val ringing = Thermo.get(activity).cook?.phase == Phase.RINGING
      activity.setShowWhenLocked(ringing)
      activity.setTurnScreenOn(ringing)
    }
  })
}

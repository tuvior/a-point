package expo.modules.thermolink

import android.app.NotificationManager
import android.bluetooth.BluetoothAdapter
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ThermoLinkModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private fun thermo(action: Thermo.() -> Unit) { Thermo.get(context).run { handler.post { action() } } }

  /** False once the app is fully hidden. Behind a system dialog it still shows, so it keeps updating. */
  private fun onScreen() = (appContext.currentActivity as? LifecycleOwner)?.lifecycle?.currentState?.isAtLeast(Lifecycle.State.STARTED) == true

  override fun definition() = ModuleDefinition {
    Name("ThermoLink")
    Events("onState")

    OnStartObserving("onState") {
      thermo {
        restore()
        // A cook lasts for hours, mostly with the screen off. Drawing it then only costs battery.
        onState = { if (onScreen()) sendEvent("onState", state()) }
        setVisible(true)
        sendEvent("onState", state())
      }
    }
    OnStopObserving("onState") { thermo { onState = null } }
    OnActivityEntersForeground { thermo { setVisible(true); onState?.invoke() } }
    OnActivityEntersBackground { thermo { setVisible(false) } }

    Function("connect") { thermo { connect() } }
    Function("pick") { address: String -> thermo { pick(address) } }
    Function("forget") { thermo { forget() } }
    Function("startCook") { meat: String, label: String, target: Double -> thermo { startCook(meat, label, target) } }
    Function("changeTarget") { label: String, target: Double -> thermo { changeTarget(label, target) } }
    Function("silence") { thermo { silence() } }
    Function("stopCook") { thermo { stopCook() } }
    Function("setFahrenheit") { on: Boolean -> thermo { setUnit(on) } }
    Function("setEarly") { on: Boolean -> thermo { setEarly(on) } }

    /** Things in the phone's settings that could stop the alarm from being heard or seen. The first is the most important. */
    Function("alarmProblems") {
      val notifications = context.getSystemService(NotificationManager::class.java)
      val audio = context.getSystemService(AudioManager::class.java)
      buildList {
        if (!notifications.areNotificationsEnabled()) add("notifications")
        if (audio.getStreamVolume(AudioManager.STREAM_ALARM) <= audio.getStreamMinVolume(AudioManager.STREAM_ALARM)) add("volume")
        if (notifications.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_NONE) add("silence")
        // Below high importance Android shows neither the alarm screen nor a banner.
        val channel = notifications.getNotificationChannel(Notices.ALARM)
        if (channel != null && channel.importance < NotificationManager.IMPORTANCE_HIGH) add("channel")
        if (Build.VERSION.SDK_INT >= 34 && !notifications.canUseFullScreenIntent()) add("fullScreen")
        if (!context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)) add("battery")
      }
    }

    Function("fix") { problem: String ->
      val pkg = Uri.parse("package:${context.packageName}")
      val intent = when (problem) {
        "bluetooth" -> Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE)
        "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        "channel" -> Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
          .putExtra(Settings.EXTRA_CHANNEL_ID, Notices.ALARM)
        "fullScreen" -> Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg)
        "volume" -> Intent(Settings.ACTION_SOUND_SETTINGS)
        "silence" -> Intent("android.settings.ZEN_MODE_SETTINGS")
        "battery" -> Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkg)
        else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
      }
      runCatching { (appContext.currentActivity ?: throw Exceptions.MissingActivity()).startActivity(intent) }
        .onFailure { context.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
      Unit
    }
  }
}

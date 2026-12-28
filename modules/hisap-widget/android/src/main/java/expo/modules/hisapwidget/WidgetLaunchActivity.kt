package expo.modules.hisapwidget

import android.app.Activity
import android.os.Bundle

data class Launch(val action: String, val bookId: String?)

/** The last widget tap, held until JS picks it up. */
object PendingLaunch {
  private var launch: Launch? = null

  @Synchronized
  fun set(value: Launch) {
    launch = value
  }

  @Synchronized
  fun take(): Launch? = launch.also { launch = null }
}

/**
 * Invisible hop between the widget and the app. It records the tap, then opens
 * the app exactly like its launcher icon does. Putting the tap in the app's own
 * intent instead would replay it whenever Android restores the task later.
 */
class WidgetLaunchActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val action = intent.getStringExtra(EXTRA_ACTION)
    if (action != null) PendingLaunch.set(Launch(action, intent.getStringExtra(EXTRA_BOOK_ID)))
    packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
    finish()
  }

  companion object {
    const val EXTRA_ACTION = "action"
    const val EXTRA_BOOK_ID = "bookId"
  }
}

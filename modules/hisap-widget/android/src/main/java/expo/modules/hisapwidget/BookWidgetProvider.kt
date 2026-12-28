package expo.modules.hisapwidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.widget.RemoteViews

/** Home-screen widget: a swipeable stack with one card per active book. */
class BookWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val launch = Intent(context, WidgetLaunchActivity::class.java)
    // Mutable, because each card fills in its own book and action.
    val mutable = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
    val cardTap =
      PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or mutable)
    val emptyTap =
      PendingIntent.getActivity(
        context,
        1,
        launch,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

    val views = RemoteViews(context.packageName, R.layout.hisap_widget).apply {
      setRemoteAdapter(R.id.hisap_widget_stack, Intent(context, BookWidgetService::class.java))
      setEmptyView(R.id.hisap_widget_stack, R.id.hisap_widget_empty)
      setPendingIntentTemplate(R.id.hisap_widget_stack, cardTap)
      setOnClickPendingIntent(R.id.hisap_widget_empty, emptyTap)
    }
    manager.updateAppWidget(ids, views)
    manager.notifyAppWidgetViewDataChanged(ids, R.id.hisap_widget_stack)
  }

  companion object {
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, BookWidgetProvider::class.java))
      if (ids.isNotEmpty()) manager.notifyAppWidgetViewDataChanged(ids, R.id.hisap_widget_stack)
    }
  }
}

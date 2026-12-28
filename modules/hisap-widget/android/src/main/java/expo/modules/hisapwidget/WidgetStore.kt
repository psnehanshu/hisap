package expo.modules.hisapwidget

import android.content.Context
import org.json.JSONArray

data class WidgetBook(
  val id: String,
  val name: String,
  val emoji: String,
  val color: String,
  val total: String
)

/**
 * The widget's own copy of what it shows, pushed from JS whenever data changes.
 *
 * The widget deliberately does not open hisap.db: expo-sqlite bundles its own
 * SQLite, and a second SQLite library opening the same file in one process can
 * drop the first one's locks and corrupt the database.
 */
object WidgetStore {
  private const val KEY = "books"

  private fun prefs(context: Context) =
    context.getSharedPreferences("hisap_widget", Context.MODE_PRIVATE)

  /** Returns false when nothing changed. */
  fun save(context: Context, json: String): Boolean {
    val prefs = prefs(context)
    if (prefs.getString(KEY, null) == json) return false
    prefs.edit().putString(KEY, json).apply()
    return true
  }

  /** Null until the app has saved something. */
  fun load(context: Context): List<WidgetBook>? {
    val array = JSONArray(prefs(context).getString(KEY, null) ?: return null)
    return List(array.length()) { i ->
      val o = array.getJSONObject(i)
      WidgetBook(
        o.getString("id"),
        o.getString("name"),
        o.getString("emoji"),
        o.getString("color"),
        o.getString("total")
      )
    }
  }
}

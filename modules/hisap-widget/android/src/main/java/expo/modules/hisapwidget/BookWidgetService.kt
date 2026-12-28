package expo.modules.hisapwidget

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import kotlin.math.ceil

class BookWidgetService : RemoteViewsService() {
  override fun onGetViewFactory(intent: Intent): RemoteViewsFactory = BookCards(applicationContext)
}

private class BookCards(private val context: Context) : RemoteViewsService.RemoteViewsFactory {
  /** Null until the app has run once. */
  private var books: List<WidgetBook>? = null

  override fun onCreate() {}

  override fun onDestroy() {}

  override fun onDataSetChanged() {
    books = WidgetStore.load(context)
  }

  /** One card per book, then the "create book" card. */
  override fun getCount() = books?.let { it.size + 1 } ?: 0

  /**
   * StackView goes to the previous position on an upward swipe, so everything
   * after the first card is laid out in reverse: swiping up then walks the books
   * in order, reaches "create book" last, and wraps to the first book.
   */
  private fun bookAt(position: Int): WidgetBook? =
    books?.let { it.getOrNull((it.size + 1 - position) % (it.size + 1)) }

  override fun getViewAt(position: Int): RemoteViews? {
    if (books == null) return null
    return bookAt(position)?.let(::bookCard) ?: createCard()
  }

  private fun bookCard(book: WidgetBook) =
    RemoteViews(context.packageName, R.layout.hisap_widget_card).apply {
      setTextViewText(R.id.hisap_card_emoji, book.emoji)
      setInt(R.id.hisap_card_avatar, "setColorFilter", parseColor(book.color))
      setTextViewText(R.id.hisap_card_name, book.name)
      setImageViewBitmap(R.id.hisap_card_total, drawAmount(book.total))
      setContentDescription(R.id.hisap_card_total, book.total)
      setContentDescription(
        R.id.hisap_card_add,
        context.getString(R.string.hisap_widget_add, book.name)
      )
      setOnClickFillInIntent(R.id.hisap_card, tap("open", book))
      setOnClickFillInIntent(R.id.hisap_card_add, tap("add", book))
    }

  private fun createCard() =
    RemoteViews(context.packageName, R.layout.hisap_widget_create).apply {
      setOnClickFillInIntent(R.id.hisap_create, tap("create"))
    }

  override fun getLoadingView() =
    RemoteViews(context.packageName, R.layout.hisap_widget_loading)

  override fun getViewTypeCount() = 2

  override fun getItemId(position: Int) =
    bookAt(position)?.id?.hashCode()?.toLong() ?: Long.MAX_VALUE

  override fun hasStableIds() = true

  private fun tap(action: String, book: WidgetBook? = null) =
    Intent()
      .putExtra(WidgetLaunchActivity.EXTRA_ACTION, action)
      .putExtra(WidgetLaunchActivity.EXTRA_BOOK_ID, book?.id)

  private fun parseColor(hex: String) =
    try {
      Color.parseColor(hex)
    } catch (e: IllegalArgumentException) {
      ContextCompat.getColor(context, R.color.hisap_widget_accent)
    }

  /**
   * Widgets can't use an app's custom fonts in a TextView, so the amount is drawn
   * in the app's display face here. The ImageView shrinks long amounts to fit.
   */
  private fun drawAmount(text: String): Bitmap {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
      typeface = ResourcesCompat.getFont(context, R.font.caprasimo)
      textSize = 34 * context.resources.displayMetrics.density
      color = ContextCompat.getColor(context, R.color.hisap_widget_text)
    }
    val metrics = paint.fontMetrics
    val width = ceil(paint.measureText(text)).toInt().coerceAtLeast(1)
    val height = ceil(metrics.descent - metrics.ascent).toInt()
    return Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).also {
      Canvas(it).drawText(text, 0f, -metrics.ascent, paint)
    }
  }
}

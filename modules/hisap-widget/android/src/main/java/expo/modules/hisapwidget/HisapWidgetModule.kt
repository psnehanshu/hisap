package expo.modules.hisapwidget

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HisapWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("HisapWidget")

    Function("setBooks") { json: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      if (WidgetStore.save(context, json)) BookWidgetProvider.refresh(context)
    }

    Function("takeLaunch") {
      PendingLaunch.take()?.let { mapOf("action" to it.action, "bookId" to it.bookId) }
    }
  }
}

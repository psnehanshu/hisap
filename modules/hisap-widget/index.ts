import { requireOptionalNativeModule } from 'expo';

/** One card in the home-screen widget. */
export type WidgetBook = { id: string; name: string; emoji: string; color: string; total: string };

/** What the user tapped on the widget to open the app. */
export type WidgetLaunch =
  | { action: 'add' | 'open'; bookId: string }
  | { action: 'create' };

type NativeWidget = {
  setBooks(json: string): void;
  takeLaunch(): WidgetLaunch | null;
};

// Null on iOS and in Expo Go, where the widget doesn't exist.
const native = requireOptionalNativeModule<NativeWidget>('HisapWidget');

export const isWidgetAvailable = native != null;

/** Replace the widget's cards. Cheap to call when nothing changed. */
export function setWidgetBooks(books: WidgetBook[]) {
  native?.setBooks(JSON.stringify(books));
}

/** The pending widget tap, if any. Each tap is returned only once. */
export function takeWidgetLaunch(): WidgetLaunch | null {
  return native?.takeLaunch() ?? null;
}

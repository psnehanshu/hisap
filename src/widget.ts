import {
  NavigationContainerRefWithCurrent,
  StackActions,
} from '@react-navigation/native';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { isWidgetAvailable, setWidgetBooks, takeWidgetLaunch } from '../modules/hisap-widget';
import {
  getActiveBooks,
  getDefaultCurrency,
  getExpenses,
  useActiveBooks,
  useDefaultCurrency,
  useExpenses,
} from './db/queries';
import { formatAmount } from './lib/format';
import { total } from './lib/stats';
import type { DrawerParamList } from './navigation/types';

/** Keep the home-screen widget's totals in step with the database. */
export function useWidgetSync() {
  const books = useActiveBooks();
  const expenses = useExpenses();
  const currency = useDefaultCurrency();

  useEffect(() => {
    if (!isWidgetAvailable) return;
    // The live hooks only signal a change. They start out empty, so read the
    // current rows directly rather than briefly blanking the widget.
    const all = getExpenses();
    const code = getDefaultCurrency();
    setWidgetBooks(
      getActiveBooks().map((b) => ({
        id: b.id,
        name: b.name,
        emoji: b.emoji,
        color: b.color,
        total: formatAmount(total(all.filter((e) => e.bookId === b.id)), code),
      }))
    );
  }, [books, expenses, currency]);
}

/**
 * Follow widget taps, both on launch and when the app is already running.
 * Returns the handler to call once navigation is ready.
 */
export function useWidgetLaunch(nav: NavigationContainerRefWithCurrent<DrawerParamList>) {
  const follow = useCallback(() => {
    if (!nav.isReady()) return;
    const launch = takeWidgetLaunch();
    if (!launch) return;
    if (launch.action === 'create') {
      nav.dispatch(StackActions.push('BookEdit'));
      return;
    }
    const { action, bookId } = launch;
    // The book may have been archived or deleted since the widget was drawn.
    if (!getActiveBooks().some((b) => b.id === bookId)) return;
    if (action === 'add') {
      // Push, so a half-filled form that's already open is left as it was.
      nav.dispatch(StackActions.push('AddExpense', { bookId }));
    } else {
      nav.dispatch(StackActions.popTo('Home', { bookId, openedAt: Date.now() }));
    }
  }, [nav]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') follow();
    });
    return () => sub.remove();
  }, [follow]);

  return follow;
}

import { DrawerActions, useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../components/AppText';
import BookFilterSheet from '../components/BookFilterSheet';
import DailyChart from '../components/DailyChart';
import ExpensesSheet from '../components/ExpensesSheet';
import Icon from '../components/Icon';
import PieChart from '../components/PieChart';
import { Header, Screen } from '../components/Screen';
import { formatAmount } from '../lib/format';
import {
  byBook,
  byCategory,
  byWeek,
  colorForPie,
  dayKey,
  mergeOther,
  OTHER_KEY,
  PieSlice,
  Slice,
  total,
} from '../lib/stats';
import { useAllBooks, useCategories, useDefaultCurrency, useExpenses } from '../db/queries';
import { colors, radius, space, textMuted } from '../theme';
import type { StackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<StackParamList, 'Stats'>;

/** The slice or bar whose expenses are being listed. */
type Detail = { kind: 'category'; key: string } | { kind: 'day'; key: string; date: Date };

export default function StatsScreen({ navigation, route }: Props) {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const allBooks = useAllBooks();
  const categories = useCategories();
  const expenses = useExpenses();
  const defaultCurrency = useDefaultCurrency();

  // Empty means every book.
  const [bookIds, setBookIds] = useState<string[]>(
    route.params?.bookId ? [route.params.bookId] : []
  );
  const [pickBooks, setPickBooks] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  // Separate from `detail` so the list keeps its content while it slides away.
  const [detailOpen, setDetailOpen] = useState(false);
  const isFocused = useIsFocused();

  const books = useMemo(
    () => [...allBooks].sort((a, b) => Number(a.archived) - Number(b.archived)),
    [allBooks]
  );
  const filtered = useMemo(
    () => (bookIds.length ? expenses.filter((e) => bookIds.includes(e.bookId)) : expenses),
    [expenses, bookIds]
  );
  const catSlices = useMemo(() => {
    const ranking = byCategory(expenses, categories).map((s) => s.key);
    const slices = byCategory(filtered, categories).filter((s) => s.amount > 0);
    return colorForPie(slices, ranking);
  }, [expenses, filtered, categories]);
  const pieSlices = useMemo(() => mergeOther(catSlices), [catSlices]);
  const bookSlices = useMemo(() => byBook(filtered, allBooks), [filtered, allBooks]);
  const weeks = useMemo(() => byWeek(filtered), [filtered]);

  const bookLabel =
    bookIds.length === 0
      ? 'All books'
      : bookIds.length === 1
        ? (allBooks.find((b) => b.id === bookIds[0])?.name ?? '')
        : `${bookIds.length} books`;

  const detailExpenses = useMemo(() => {
    if (!detail) return [];
    return filtered.filter((e) =>
      detail.kind === 'category'
        ? e.categoryId === detail.key
        : dayKey(new Date(e.date)) === detail.key
    );
  }, [filtered, detail]);
  // Nothing left to list, e.g. its last expense was just deleted or moved.
  useEffect(() => {
    if (detailOpen && detailExpenses.length === 0) setDetailOpen(false);
  }, [detailOpen, detailExpenses.length]);
  const detailTitle =
    detail?.kind === 'day'
      ? detail.date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          ...(detail.date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
        })
      : (catSlices.find((s) => s.key === detail?.key)?.label ?? '');

  const openDetail = (d: Detail) => {
    setDetail(d);
    setDetailOpen(true);
  };
  const pressCategory = (key: string) => {
    if (key === OTHER_KEY) setOtherOpen((open) => !open);
    else openDetail({ kind: 'category', key });
  };
  const highlighted =
    detailOpen && detail?.kind === 'category' && pieSlices.some((s) => s.key === detail.key)
      ? detail.key
      : otherOpen
        ? OTHER_KEY
        : null;

  return (
    <Screen>
      <Header
        title="Stats"
        leftIcon={route.params?.bookId ? 'back' : 'menu'}
        onLeft={() =>
          route.params?.bookId ? navigation.goBack() : nav.dispatch(DrawerActions.openDrawer())
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
        <Pressable
          onPress={() => setPickBooks(true)}
          style={styles.select}
          accessibilityRole="button"
          accessibilityLabel={`Books: ${bookLabel}`}
        >
          <AppText variant="medium" size={15} numberOfLines={1} style={{ flex: 1 }}>
            {bookLabel}
          </AppText>
          <Icon name="chevronDown" size={18} />
        </Pressable>

        <View style={styles.totalWrap}>
          <AppText size={12} color={textMuted}>
            Total spent
          </AppText>
          <AppText variant="heading" size={32}>
            {formatAmount(total(filtered), defaultCurrency)}
          </AppText>
        </View>

        {filtered.length === 0 ? (
          <AppText size={14} color={textMuted} style={{ textAlign: 'center', marginTop: 30 }}>
            No expenses here yet.
          </AppText>
        ) : (
          <View style={{ paddingHorizontal: space[3] }}>
            <SectionLabel>By category</SectionLabel>
            {catSlices.length > 0 && (
              <PieChart slices={pieSlices} selected={highlighted} onSelect={pressCategory} />
            )}
            <CategoryList
              slices={pieSlices}
              rest={catSlices.filter((c) => !pieSlices.some((p) => p.key === c.key))}
              currency={defaultCurrency}
              selected={highlighted}
              otherOpen={otherOpen}
              onPress={pressCategory}
            />

            {bookSlices.length > 1 && (
              <>
                <SectionLabel>By book</SectionLabel>
                <BarList slices={bookSlices} currency={defaultCurrency} />
              </>
            )}

            <SectionLabel>By day</SectionLabel>
            {/* Keyed so a new selection starts from its own latest week. */}
            <DailyChart
              key={bookIds.join()}
              weeks={weeks}
              currency={defaultCurrency}
              picked={detailOpen && detail?.kind === 'day' ? detail.key : null}
              onPick={(d) => openDetail({ kind: 'day', key: d.key, date: d.date })}
            />
          </View>
        )}
      </ScrollView>

      <BookFilterSheet
        visible={pickBooks}
        onClose={() => setPickBooks(false)}
        books={books}
        selected={bookIds}
        onChange={(ids) => {
          setBookIds(ids);
          setOtherOpen(false);
        }}
      />
      <ExpensesSheet
        // Steps aside while an expense is being edited and is back on return.
        visible={detailOpen && isFocused}
        onClose={() => setDetailOpen(false)}
        title={detailTitle}
        expenses={detailExpenses}
        categories={categories}
        books={allBooks}
        currency={defaultCurrency}
        show={{
          date: detail?.kind === 'category',
          category: detail?.kind === 'day',
          book: bookIds.length !== 1,
        }}
        onOpenExpense={(id) => navigation.navigate('AddExpense', { expenseId: id })}
      />
    </Screen>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <AppText variant="bold" size={11} color={textMuted} style={styles.sectionLabel}>
      {String(children).toUpperCase()}
    </AppText>
  );
}

/** The pie's legend, with exact amounts. "Other" expands to list what's in it. */
function CategoryList({
  slices,
  rest,
  currency,
  selected,
  otherOpen,
  onPress,
}: {
  slices: PieSlice[];
  /** The categories merged into "Other". */
  rest: PieSlice[];
  currency: string;
  selected: string | null;
  otherOpen: boolean;
  onPress: (key: string) => void;
}) {
  return (
    <View style={styles.catList}>
      {slices.map((s) => {
        const isOther = s.key === OTHER_KEY;
        const open = isOther && otherOpen;
        return (
          <React.Fragment key={s.key}>
            <Pressable
              onPress={() => onPress(s.key)}
              style={[styles.catRow, selected != null && selected !== s.key && { opacity: 0.35 }]}
            >
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <View style={styles.catName}>
                <AppText size={14} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {isOther ? `${s.label} (${rest.length})` : s.label}
                </AppText>
                {isOther && <Icon name={open ? 'chevronDown' : 'chevronRight'} size={15} />}
              </View>
              <CategoryAmount slice={s} currency={currency} />
            </Pressable>
            {open &&
              rest.map((r) => (
                <Pressable
                  key={r.key}
                  onPress={() => onPress(r.key)}
                  style={[styles.catRow, styles.catSubRow]}
                >
                  <AppText size={14} numberOfLines={1} style={{ flex: 1 }}>
                    {r.label}
                  </AppText>
                  <CategoryAmount slice={r} currency={currency} />
                </Pressable>
              ))}
          </React.Fragment>
        );
      })}
    </View>
  );
}

function CategoryAmount({ slice, currency }: { slice: PieSlice; currency: string }) {
  return (
    <>
      <AppText size={14} variant="medium">
        {formatAmount(slice.amount, currency)}
      </AppText>
      <AppText size={13} color={textMuted} style={styles.catPct}>
        {slice.pct < 1 ? '<1' : slice.pct}%
      </AppText>
    </>
  );
}

function BarList({ slices, currency }: { slices: Slice[]; currency: string }) {
  return (
    <View style={{ gap: 9, marginBottom: 20 }}>
      {slices.map((s) => (
        <View key={s.key}>
          <View style={styles.barRow}>
            <View style={styles.barLabel}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <AppText size={12.5}>{s.label}</AppText>
            </View>
            <AppText size={12.5} style={{ opacity: 0.75 }}>
              {formatAmount(s.amount, currency)} · {s.pct}%
            </AppText>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(2, s.pct)}%`, backgroundColor: s.color }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: space[3],
    marginTop: 6,
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  totalWrap: { alignItems: 'center', marginBottom: 18 },
  sectionLabel: { letterSpacing: 1, marginBottom: 8 },
  barRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  catList: { marginTop: 14, marginBottom: 24 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38 },
  catName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  catSubRow: { paddingLeft: 19, minHeight: 36 },
  catPct: { width: 38, textAlign: 'right' },
});

import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import AppText from '../components/AppText';
import BookFilterSheet from '../components/BookFilterSheet';
import DailyChart from '../components/DailyChart';
import Icon from '../components/Icon';
import PieChart from '../components/PieChart';
import { Header, Screen } from '../components/Screen';
import { formatAmount } from '../lib/format';
import {
  byBook,
  byCategory,
  byWeek,
  colorForPie,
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

export default function StatsScreen({ navigation, route }: Props) {
  const nav = useNavigation();
  const allBooks = useAllBooks();
  const categories = useCategories();
  const expenses = useExpenses();
  const defaultCurrency = useDefaultCurrency();

  // Empty means every book.
  const [bookIds, setBookIds] = useState<string[]>(
    route.params?.bookId ? [route.params.bookId] : []
  );
  const [pickBooks, setPickBooks] = useState(false);
  const [category, setCategory] = useState<string | null>(null);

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

  const pieKeyOf = (key: string) => (pieSlices.some((s) => s.key === key) ? key : OTHER_KEY);
  const toggleCategory = (key: string) => setCategory((cur) => (cur === key ? null : key));

  return (
    <Screen>
      <Header
        title="Stats"
        leftIcon={route.params?.bookId ? 'back' : 'menu'}
        onLeft={() =>
          route.params?.bookId ? navigation.goBack() : nav.dispatch(DrawerActions.openDrawer())
        }
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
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
              <PieChart slices={pieSlices} selected={category} onSelect={toggleCategory} />
            )}
            <CategoryList
              slices={catSlices}
              currency={defaultCurrency}
              isDimmed={(key) => category != null && pieKeyOf(key) !== category}
              onPress={(key) => toggleCategory(pieKeyOf(key))}
            />

            {bookSlices.length > 1 && (
              <>
                <SectionLabel>By book</SectionLabel>
                <BarList slices={bookSlices} currency={defaultCurrency} />
              </>
            )}

            <SectionLabel>By day</SectionLabel>
            {/* Keyed so a new selection starts from its own latest week. */}
            <DailyChart key={bookIds.join()} weeks={weeks} currency={defaultCurrency} />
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
          setCategory(null);
        }}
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

/** Every category with its exact amount; doubles as the pie's legend. */
function CategoryList({
  slices,
  currency,
  isDimmed,
  onPress,
}: {
  slices: PieSlice[];
  currency: string;
  isDimmed: (key: string) => boolean;
  onPress: (key: string) => void;
}) {
  return (
    <View style={styles.catList}>
      {slices.map((s) => (
        <Pressable
          key={s.key}
          onPress={() => onPress(s.key)}
          style={[styles.catRow, isDimmed(s.key) && { opacity: 0.35 }]}
        >
          <View style={[styles.dot, { backgroundColor: s.color }]} />
          <AppText size={14} numberOfLines={1} style={{ flex: 1 }}>
            {s.label}
          </AppText>
          <AppText size={14} variant="medium">
            {formatAmount(s.amount, currency)}
          </AppText>
          <AppText size={13} color={textMuted} style={styles.catPct}>
            {s.pct < 1 ? '<1' : s.pct}%
          </AppText>
        </Pressable>
      ))}
    </View>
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
  catPct: { width: 38, textAlign: 'right' },
});

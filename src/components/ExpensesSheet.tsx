import React from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { formatAmount, groupLabel } from '../lib/format';
import { total } from '../lib/stats';
import { divider, textMuted } from '../theme';
import type { Book, Category, Expense } from '../types';
import AppText from './AppText';
import Avatar from './Avatar';
import Sheet from './Sheet';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  expenses: Expense[];
  categories: Category[];
  books: Book[];
  currency: string;
  /** What each row says under its name; leave out whatever the title already covers. */
  show: { date?: boolean; category?: boolean; book?: boolean };
  onOpenExpense: (id: string) => void;
};

/** The expenses behind a number on the stats screen. */
export default function ExpensesSheet({
  visible,
  onClose,
  title,
  expenses,
  categories,
  books,
  currency,
  show,
  onOpenExpense,
}: Props) {
  const { height } = useWindowDimensions();

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <AppText size={13} color={textMuted} style={styles.summary}>
        {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} ·{' '}
        {formatAmount(total(expenses), currency)}
      </AppText>
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        style={{ maxHeight: height * 0.55 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: e }) => {
          const category = categories.find((c) => c.id === e.categoryId);
          const details = [
            show.date && groupLabel(e.date),
            // Skip it when the category is already standing in for a missing description.
            show.category && e.description && (category?.label ?? 'Uncategorized'),
            show.book && books.find((b) => b.id === e.bookId)?.name,
          ].filter(Boolean);
          return (
            <Pressable
              onPress={() => onOpenExpense(e.id)}
              style={styles.row}
              accessibilityRole="button"
            >
              <Avatar emoji={category?.emoji ?? '💸'} size={36} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText size={14} numberOfLines={1}>
                  {e.description || category?.label || 'Expense'}
                </AppText>
                {details.length > 0 && (
                  <AppText size={12} color={textMuted} numberOfLines={1}>
                    {details.join(' · ')}
                  </AppText>
                )}
              </View>
              <AppText variant="medium" size={14}>
                {formatAmount(e.amount, e.currency)}
              </AppText>
            </Pressable>
          );
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  summary: { marginTop: -8, marginBottom: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    borderBottomWidth: 1,
    borderBottomColor: divider,
  },
});

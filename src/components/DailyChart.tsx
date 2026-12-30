import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { formatAmount, formatCompact } from '../lib/format';
import type { Day } from '../lib/stats';
import { colors, radius, textMuted } from '../theme';
import AppText from './AppText';
import Icon from './Icon';

type Props = {
  /** 7-day pages, newest first. */
  weeks: Day[][];
  currency: string;
};

const BAR_AREA = 120;

const shortDate = (d: Date, withYear: boolean) =>
  d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });

/** Daily spending, a week per page. Swipe (or fling) right to go back in time. */
export default function DailyChart({ weeks, currency }: Props) {
  // Open on the latest week that has spending, so an old trip doesn't start on a blank page.
  const [initial] = useState(() =>
    Math.max(0, weeks.findIndex((w) => w.some((d) => d.count > 0)))
  );
  const [page, setPage] = useState(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<Day[]>>(null);

  const index = Math.min(page, weeks.length - 1);
  const week = weeks[index];
  const today = useMemo(() => new Date().toDateString(), [weeks]);
  const isCurrent = week[6].date.toDateString() === today;
  const withYear = week[0].date.getFullYear() !== new Date().getFullYear();
  const range = `${shortDate(week[0].date, false)} – ${shortDate(week[6].date, withYear)}`;
  const sum = week.reduce((s, d) => s + d.amount, 0);
  const pickedDay = week.find((d) => d.key === picked);

  const show = (i: number) => {
    setPage(i);
    setPicked(null);
  };
  const go = (i: number) => {
    list.current?.scrollToIndex({ index: i, animated: true });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Arrow
          label="Earlier week"
          back
          disabled={index >= weeks.length - 1}
          onPress={() => go(index + 1)}
        />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <AppText variant="medium" size={14}>
            {isCurrent ? 'Last 7 days' : range}
          </AppText>
          <AppText size={12} color={textMuted}>
            {pickedDay
              ? `${pickedDay.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${formatAmount(pickedDay.amount, currency)} · ${pickedDay.count} ${pickedDay.count === 1 ? 'expense' : 'expenses'}`
              : `${formatAmount(sum, currency)} · ${formatAmount(sum / 7, currency)} a day`}
          </AppText>
        </View>
        <Arrow label="Later week" disabled={index === 0} onPress={() => go(index - 1)} />
      </View>

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ minHeight: BAR_AREA + 52 }}>
        {width > 0 && (
          <FlatList
            ref={list}
            horizontal
            inverted
            data={weeks}
            keyExtractor={(w) => w[0].key}
            initialScrollIndex={initial}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            showsHorizontalScrollIndicator={false}
            // Snapping (unlike paging) lets a hard fling cross several weeks.
            snapToInterval={width}
            decelerationRate="normal"
            initialNumToRender={1}
            windowSize={5}
            scrollEventThrottle={32}
            onScroll={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width);
              const next = Math.min(weeks.length - 1, Math.max(0, i));
              if (next !== page) show(next);
            }}
            renderItem={({ item }) => (
              <Week
                days={item}
                width={width}
                currency={currency}
                today={today}
                picked={picked}
                onPick={(k) => setPicked((cur) => (cur === k ? null : k))}
              />
            )}
          />
        )}
      </View>
    </View>
  );
}

function Week({
  days,
  width,
  currency,
  today,
  picked,
  onPick,
}: {
  days: Day[];
  width: number;
  currency: string;
  today: string;
  picked: string | null;
  onPick: (key: string) => void;
}) {
  const max = Math.max(...days.map((d) => d.amount), 0);
  return (
    <View style={[styles.week, { width }]}>
      {days.map((d) => {
        const isToday = d.date.toDateString() === today;
        const bar = max > 0 ? (d.amount / max) * BAR_AREA : 0;
        return (
          <Pressable
            key={d.key}
            onPress={() => onPick(d.key)}
            style={styles.col}
            accessibilityRole="button"
            accessibilityLabel={`${d.date.toDateString()}, ${formatAmount(d.amount, currency)}`}
          >
            <AppText size={11} variant="medium" numberOfLines={1} adjustsFontSizeToFit>
              {d.amount > 0 ? formatCompact(d.amount, currency) : ' '}
            </AppText>
            <View
              style={[
                styles.bar,
                d.amount > 0
                  ? { height: Math.max(4, bar), backgroundColor: colors.accentRamp[600] }
                  : { height: 2, backgroundColor: colors.neutral[400] },
                picked != null && picked !== d.key && { opacity: 0.4 },
              ]}
            />
            <AppText size={11} variant={isToday ? 'bold' : 'body'} color={isToday ? colors.text : textMuted}>
              {d.date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3)}
            </AppText>
            <AppText size={11} variant={isToday ? 'bold' : 'body'} color={isToday ? colors.text : textMuted}>
              {d.date.getDate()}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function Arrow({
  label,
  back,
  disabled,
  onPress,
}: {
  label: string;
  back?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.arrow, back && { transform: [{ rotate: '180deg' }] }, disabled && { opacity: 0.25 }]}
    >
      <Icon name="chevronRight" size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center' },
  arrow: { padding: 6, borderRadius: radius.pill, backgroundColor: colors.bg },
  week: { flexDirection: 'row' },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 2 },
  bar: {
    width: 24,
    marginTop: 4,
    marginBottom: 6,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import type { PieSlice } from '../lib/stats';
import { colors, fonts } from '../theme';

type Props = {
  slices: PieSlice[];
  size?: number;
  selected?: string | null;
  onSelect?: (key: string) => void;
};

/** Slices smaller than this have no room for a percentage inside. */
const MIN_LABEL_SHARE = 0.07;

/** A pie, clockwise from 12 o'clock. Tapping a slice highlights it. */
export default function PieChart({ slices, size = 220, selected, onSelect }: Props) {
  const c = size / 2;
  const sum = slices.reduce((s, x) => s + x.amount, 0);
  const point = (share: number, r: number) => {
    const a = share * 2 * Math.PI - Math.PI / 2;
    return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
  };

  let start = 0;
  const arcs = slices.map((s) => {
    const share = s.amount / sum;
    const arc = { s, share, start, end: start + share };
    start += share;
    return arc;
  });

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Pie chart. ${slices.map((s) => `${s.label} ${s.pct}%`).join(', ')}`}
    >
      <Svg width={size} height={size}>
        {arcs.map(({ s, share, start: a, end: b }) => {
          const opacity = selected && selected !== s.key ? 0.3 : 1;
          const onPress = () => onSelect?.(s.key);
          // An arc can't describe a full circle, so a lone slice is drawn as one.
          if (share > 0.9999) {
            return <Circle key={s.key} cx={c} cy={c} r={c} fill={s.color} onPress={onPress} />;
          }
          const p = point(a, c);
          const q = point(b, c);
          return (
            <Path
              key={s.key}
              d={`M${c} ${c}L${p.x} ${p.y}A${c} ${c} 0 ${share > 0.5 ? 1 : 0} 1 ${q.x} ${q.y}Z`}
              fill={s.color}
              fillOpacity={opacity}
              stroke={colors.bg}
              strokeWidth={2}
              strokeLinejoin="round"
              onPress={onPress}
            />
          );
        })}
        {arcs
          .filter((a) => a.share >= MIN_LABEL_SHARE)
          .map(({ s, share, start: a, end: b }) => {
            const p = share > 0.9999 ? { x: c, y: c } : point((a + b) / 2, c * 0.68);
            return (
              <SvgText
                key={s.key}
                x={p.x}
                y={p.y + 5}
                fontFamily={fonts.bodyBold}
                fontSize={14}
                textAnchor="middle"
                fill={selected && selected !== s.key ? colors.text : s.textColor}
                onPress={() => onSelect?.(s.key)}
              >
                {`${s.pct}%`}
              </SvgText>
            );
          })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
});

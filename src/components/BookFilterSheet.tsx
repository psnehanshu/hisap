import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Book } from '../types';
import { colors, divider } from '../theme';
import AppText from './AppText';
import Avatar from './Avatar';
import Button from './Button';
import Icon from './Icon';
import Sheet from './Sheet';

type Props = {
  visible: boolean;
  onClose: () => void;
  books: Book[];
  /** Selected book ids; empty means all books. */
  selected: string[];
  onChange: (ids: string[]) => void;
};

/** Pick any number of books. Stays open while choosing. */
export default function BookFilterSheet({ visible, onClose, books, selected, onChange }: Props) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <Sheet visible={visible} onClose={onClose} title="Show books">
      <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
        <Row label="All books" checked={selected.length === 0} onPress={() => onChange([])} />
        {books.map((b) => (
          <Row
            key={b.id}
            label={b.name}
            sublabel={b.archived ? 'Archived' : undefined}
            left={<Avatar emoji={b.emoji} size={30} bg={b.color} />}
            checked={selected.includes(b.id)}
            onPress={() => toggle(b.id)}
          />
        ))}
      </ScrollView>
      <Button label="Done" onPress={onClose} block height={48} style={{ marginTop: 16 }} />
    </Sheet>
  );
}

function Row({
  label,
  sublabel,
  left,
  checked,
  onPress,
}: {
  label: string;
  sublabel?: string;
  left?: React.ReactNode;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.row}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      {left}
      <View style={{ flex: 1 }}>
        <AppText size={15} variant={checked ? 'medium' : 'body'}>
          {label}
        </AppText>
        {sublabel != null && (
          <AppText size={12} muted>
            {sublabel}
          </AppText>
        )}
      </View>
      {checked ? <Icon name="check" size={22} color={colors.accent} /> : <View style={styles.empty} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    borderBottomWidth: 1,
    borderBottomColor: divider,
  },
  empty: {
    width: 19,
    height: 19,
    margin: 1.5,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.neutral[400],
  },
});

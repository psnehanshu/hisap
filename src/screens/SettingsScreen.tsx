import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import AppText from '../components/AppText';
import Icon from '../components/Icon';
import PickerSheet from '../components/PickerSheet';
import { Header, Screen } from '../components/Screen';
import { getExportDir, useAllBooks, useCategories, useDefaultCurrency, useExpenses } from '../db/queries';
import { clearExportDir, resetToSeed, setDefaultCurrency, setExportDir } from '../db/mutations';
import { buildExpensesCsv, csvFileName } from '../lib/csv';
import { saveCsv } from '../lib/exportCsv';
import { colors, divider, space, textMuted } from '../theme';
import { CURRENCIES, currencySymbol } from '../types';
import type { StackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<StackParamList, 'Settings'>;

export default function SettingsScreen({ navigation }: Props) {
  const nav = useNavigation();
  const books = useAllBooks();
  const categories = useCategories();
  const expenses = useExpenses();
  const defaultCurrency = useDefaultCurrency();
  const [pickCurrency, setPickCurrency] = useState(false);

  const exportCsv = async (chooseFolder = false) => {
    if (!expenses.length) {
      Alert.alert('Nothing to export', 'Add an expense first.');
      return;
    }
    if (chooseFolder) clearExportDir();
    const name = csvFileName();
    try {
      const result = await saveCsv(
        buildExpensesCsv(expenses, books, categories),
        name,
        chooseFolder ? undefined : getExportDir(),
        setExportDir
      );
      if (result.status === 'saved') {
        Alert.alert('Export complete', `Saved ${name} to ${result.folder}.`, [
          { text: 'Done', style: 'cancel' },
          ...(Platform.OS === 'android'
            ? [{ text: 'Save elsewhere', onPress: () => exportCsv(true) }]
            : []),
        ]);
      }
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not write the CSV file.');
    }
  };

  const confirmReset = () =>
    Alert.alert('Reset sample data', 'Replace all books, categories and expenses with the demo set?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => resetToSeed() },
    ]);

  const rows: {
    label: string;
    value?: string;
    onPress: () => void;
  }[] = [
    {
      label: 'Default currency',
      value: `${defaultCurrency} ${currencySymbol(defaultCurrency)}`,
      onPress: () => setPickCurrency(true),
    },
    {
      label: 'Manage categories',
      value: String(categories.length),
      onPress: () => navigation.navigate('ManageCategories'),
    },
    {
      label: 'Manage books',
      value: String(books.filter((b) => !b.archived).length),
      onPress: () => navigation.navigate('AllBooks'),
    },
    { label: 'Export data (CSV)', value: 'Save to folder', onPress: () => exportCsv() },
    {
      label: 'Backup & restore',
      value: 'Local only',
      onPress: () =>
        Alert.alert('Backup & restore', 'Your data is stored on this device only and never leaves it.'),
    },
    {
      label: 'About',
      value: 'v1.0',
      onPress: () => Alert.alert('Hisap', 'Offline expense tracker · v1.0\nBuilt with the Organic design system.'),
    },
  ];

  return (
    <Screen>
      <Header title="Settings" large leftIcon="menu" onLeft={() => nav.dispatch(DrawerActions.openDrawer())} />

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <AppText variant="bold" size={11} color={textMuted} style={styles.section}>
          GENERAL
        </AppText>
        {rows.map((r) => (
          <Row key={r.label} label={r.label} value={r.value} onPress={r.onPress} />
        ))}

        <AppText variant="bold" size={11} color={textMuted} style={styles.section}>
          DATA
        </AppText>
        <Row label="Reset sample data" value="" onPress={confirmReset} danger />
      </ScrollView>

      <PickerSheet
        visible={pickCurrency}
        onClose={() => setPickCurrency(false)}
        title="Default currency"
        options={CURRENCIES.map((c) => ({ key: c.code, label: `${c.code} ${c.symbol}` }))}
        selected={defaultCurrency}
        onSelect={setDefaultCurrency}
      />
    </Screen>
  );
}

function Row({
  label,
  value,
  onPress,
  danger,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <AppText size={14} style={{ flex: 1 }} color={danger ? colors.accentRamp[700] : colors.text}>
        {label}
      </AppText>
      {!!value && (
        <AppText size={13} color={textMuted} style={{ marginRight: 6 }}>
          {value}
        </AppText>
      )}
      <Icon name="chevronRight" size={15} color={textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space[4], paddingBottom: 40 },
  section: { letterSpacing: 1, marginTop: 12, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: divider,
  },
});

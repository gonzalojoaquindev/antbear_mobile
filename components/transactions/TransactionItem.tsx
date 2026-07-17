import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { TrendingDown, TrendingUp, ArrowLeftRight, DollarSign } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '../../src/constants/theme';
import { formatCurrency, formatShortDate } from '../../src/utils/format';
import { BrandIcon, hasBrandIcon } from '../ui/BrandIcon';

// type_id: 1=Gasto, 2=Ingreso, 3=Transferencia
const TYPE_CONFIG: Record<number, { label: string; color: string; icon: any; sign: '+' | '-' | '↔' }> = {
  1: { label: 'Gasto', color: colors.error, icon: TrendingDown, sign: '-' },
  2: { label: 'Ingreso', color: colors.success, icon: TrendingUp, sign: '+' },
  3: { label: 'Transferencia', color: colors.primary, icon: ArrowLeftRight, sign: '↔' },
};

// Legacy type-code fallback
const LEGACY_TYPE_ID: Record<string, number> = {
  IDD: 2, GCD: 1, TEC: 3, ADC: 2, GCC: 1, PCD: 1,
};

function resolveTypeId(tx: any): number {
  const code = tx.type_code ?? tx.type;
  if (code && LEGACY_TYPE_ID[code] != null) return LEGACY_TYPE_ID[code];
  if (typeof tx.type_id === 'number') return tx.type_id;
  return 1;
}

function resolveAmount(tx: any): number {
  if (tx.income != null) return Number(tx.income);
  if (tx.expense != null) return Number(tx.expense);
  return Number(tx.amount ?? 0);
}

function resolveOriginName(tx: any): string | null {
  return tx.origin_account?.name ?? tx.account?.name ?? null;
}

function resolveDestName(tx: any): string | null {
  return tx.destination_account?.name ?? null;
}

export function TransactionItem({ transaction: tx, onPress }: { transaction: any; onPress?: () => void }) {
  const typeId = resolveTypeId(tx);
  const cfg = TYPE_CONFIG[typeId] ?? TYPE_CONFIG[1];
  const Icon = cfg.icon;
  const amount = resolveAmount(tx);
  const originName = resolveOriginName(tx);
  const destName = resolveDestName(tx);

  const accountMeta = typeId === 3
    ? [originName, destName].filter(Boolean).join(' → ')
    : originName ?? destName ?? null;

  const categoryName = tx.category?.name ?? tx.category_name ?? null;
  const categoryIcon = tx.category?.icon ?? tx.category_icon ?? null;
  const categoryColor = tx.category?.color ?? tx.category_color ?? cfg.color;
  const subcategoryId: number | null = tx.subcategory?.id ?? tx.subcategory_id ?? null;
  const subcategoryName = tx.subcategory?.name ?? tx.subcategory_name ?? null;
  const subcategoryIcon = tx.subcategory?.icon ?? tx.subcategory_icon ?? null;

  const isBrand = hasBrandIcon(subcategoryId);
  const displayIcon = subcategoryIcon ?? categoryIcon ?? null;
  const iconColor = displayIcon ? categoryColor : cfg.color;
  const iconBg = isBrand ? 'transparent' : `${iconColor}20`;
  const subId = subcategoryId;



  const catLabel = categoryName
    ? subcategoryName
      ? `${categoryIcon ?? ''} ${categoryName} › ${subcategoryIcon ?? ''} ${subcategoryName}`.trim()
      : `${categoryIcon ?? ''} ${categoryName}`.trim()
    : null;

  return (
    <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.iconBg, { backgroundColor: iconBg }]}>
        {isBrand
          ? <BrandIcon subcategoryId={subId!} size={40} />
          : displayIcon
            ? <Text style={styles.categoryEmoji}>{displayIcon}</Text>
            : <Icon size={18} color={cfg.color} />
        }
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {tx.title ?? cfg.label}
        </Text>
        <Text style={styles.meta}>
          {[accountMeta, formatShortDate(tx.execution_date ?? tx.date)].filter(Boolean).join(' · ')}
        </Text>
        {catLabel && (
          <View style={[styles.catBadge, { backgroundColor: `${categoryColor}22` }]}>
            <Text style={[styles.catText, { color: categoryColor }]}>{catLabel}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.amount, { color: cfg.color }]}>
        {cfg.sign !== '↔' ? cfg.sign : ''}{formatCurrency(amount)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border },
  iconBg: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  info: { flex: 1 },
  title: { ...typography.body, color: colors.textPrimary, fontWeight: '500', marginBottom: 2 },
  meta: { ...typography.caption, color: colors.textMuted },
  catBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, alignSelf: 'flex-start', marginTop: 4 },
  catText: { fontSize: 10, fontWeight: '600' },
  amount: { ...typography.h4, marginLeft: spacing.sm },
  categoryEmoji: { fontSize: 20, lineHeight: 24 },
});

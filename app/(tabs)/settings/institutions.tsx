import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Plus, CreditCard as Edit2, Trash2, Building2, Globe, Phone, MapPin } from 'lucide-react-native';
import { useLocalInstitutions } from '@/src/hooks/local/useLocalInstitutions';
import { InstitutionsRepository } from '@/src/repositories/InstitutionsRepository';
import uuid from 'react-native-uuid';
import { Card } from '../../../components/ui/Card';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { colors, spacing, typography, radius } from '../../../src/constants/theme';


const INSTITUTION_TYPES = [
  { value: 'bank', label: 'Banco' },
  { value: 'fintech', label: 'Fintech' },
  { value: 'insurance', label: 'Aseguradora' },
  { value: 'investment', label: 'Inversiones' },
  { value: 'pension', label: 'Pensiones / AFP' },
  { value: 'cooperative', label: 'Cooperativa' },
  { value: 'exchange', label: 'Casa de cambio' },
  { value: 'other', label: 'Otro' },
];

const TYPE_COLORS: Record<string, string> = {
  bank: colors.primary, fintech: colors.success, insurance: colors.warning,
  investment: colors.info, pension: '#8B5CF6', cooperative: '#EC4899',
  exchange: '#F97316', other: colors.textMuted,
};

const INSTITUTION_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6', '#EC4899', '#F97316'];

export default function InstitutionsScreen() {
  /* const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true); */
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [country, setCountry] = useState('');
  const [website, setWebsite] = useState('');
  const [phone, setPhone] = useState('');
  const [color, setColor] = useState(INSTITUTION_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const {
    institutions,
    loading,
    reload: fetchInstitutions
  } = useLocalInstitutions();
  console.log('InstitutionsScreen render', { institutions, loading });

  useEffect(() => { fetchInstitutions(); }, [fetchInstitutions]);

  const openNew = () => {
    setEditItem(null);
    setName(''); setType('bank');
    setCountry('');
    setWebsite('');
    setPhone('');
    setColor(INSTITUTION_COLORS[0]);
    setShowForm(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item);
    setName(item.name || '');
    setType(item.type || 'bank');
    setCountry(item.country || '');
    setWebsite(item.website || '');
    setPhone(item.phone || '');
    setColor(item.color || INSTITUTION_COLORS[0]);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(
        'Error',
        'El nombre es requerido'
      );
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        type,
        country: country.trim() || null,
        website: website.trim() || null,
        phone: phone.trim() || null,
        color
      };
      if (editItem) {
        await InstitutionsRepository.update(
          editItem.id,
          payload
        );
      } else {
        await InstitutionsRepository.create({
          id: uuid.v4(),
          ...payload,
          created_at: new Date().toISOString()
        });
      }
      await fetchInstitutions();
      setShowForm(false);
    } catch (err) {
      console.error(
        'Error saving institution',
        err
      );
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = (item: any) => {
    Alert.alert(
      'Eliminar institución',
      `¿Eliminar "${item.name}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel'
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await InstitutionsRepository.delete(
              item.id
            );
            fetchInstitutions();
          }
        }
      ]
    );

  };

  const typeLabel = (type: string) => INSTITUTION_TYPES.find(t => t.value === type)?.label || type;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Instituciones</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openNew}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={institutions}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={fetchInstitutions}
        ListEmptyComponent={
          <EmptyState
            icon={<Building2 size={48} color={colors.textMuted} />}
            title="Sin instituciones"
            subtitle="Agrega los bancos e instituciones financieras que usas"
            action={<Button title="Agregar institución" onPress={openNew} icon={<Plus size={16} color="#fff" />} size="sm" />}
          />
        }
        renderItem={({ item }: any) => {
          const accentColor = item.color || TYPE_COLORS[item.type] || colors.primary;
          return (
            <Card style={[styles.instCard, { borderLeftColor: accentColor, borderLeftWidth: 3 }]}>
              <View style={styles.instHeader}>
                <View style={[styles.instIcon, { backgroundColor: `${accentColor}20` }]}>
                  <Building2 size={20} color={accentColor} />
                </View>
                <View style={styles.instInfo}>
                  <Text style={styles.instName}>{item.name}</Text>
                  <View style={styles.instBadgeRow}>
                    <Badge label={typeLabel(item.type)} color={accentColor} />
                    {item.country && <Text style={styles.instCountry}>📍 {item.country}</Text>}
                  </View>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                    <Edit2 size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={[styles.actionBtn, styles.deleteBtn]}>
                    <Trash2 size={14} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
              {(item.website || item.phone) && (
                <View style={styles.instMeta}>
                  {item.website && (
                    <View style={styles.metaRow}><Globe size={12} color={colors.textMuted} /><Text style={styles.metaText}>{item.website}</Text></View>
                  )}
                  {item.phone && (
                    <View style={styles.metaRow}><Phone size={12} color={colors.textMuted} /><Text style={styles.metaText}>{item.phone}</Text></View>
                  )}
                </View>
              )}
            </Card>
          );
        }}
        ListFooterComponent={<View style={{ height: spacing.xl }} />}
      />

      <BottomSheet visible={showForm} onClose={() => setShowForm(false)} title={editItem ? 'Editar institución' : 'Nueva institución'} snapPoint={0.85}>
        <Input label="Nombre de la institución" value={name} onChangeText={setName} placeholder="Ej: Banco de Chile" autoCapitalize="words" />
        <Select label="Tipo" value={type} options={INSTITUTION_TYPES} onChange={setType} />
        <Input label="País (opcional)" value={country} onChangeText={setCountry} placeholder="Chile" autoCapitalize="words" icon={<MapPin size={16} color={colors.textMuted} />} />
        <Input label="Sitio web (opcional)" value={website} onChangeText={setWebsite} placeholder="https://..." icon={<Globe size={16} color={colors.textMuted} />} />
        <Input label="Teléfono (opcional)" value={phone} onChangeText={setPhone} placeholder="+56 2 1234 5678" keyboardType="phone-pad" icon={<Phone size={16} color={colors.textMuted} />} />
        <Text style={styles.colorLabel}>Color de identificación</Text>
        <View style={styles.colorGrid}>
          {INSTITUTION_COLORS.map(c => (
            <TouchableOpacity key={c} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorSelected]} onPress={() => setColor(c)} />
          ))}
        </View>
        <Button title={editItem ? 'Guardar cambios' : 'Crear institución'} onPress={handleSave} loading={saving} style={{ marginTop: spacing.md }} />
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  backBtn: { padding: spacing.xs },
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  instCard: { marginBottom: spacing.sm },
  instHeader: { flexDirection: 'row', alignItems: 'center' },
  instIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  instInfo: { flex: 1 },
  instName: { ...typography.h4, color: colors.textPrimary, marginBottom: 4 },
  instBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  instCountry: { ...typography.caption, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { padding: spacing.xs, borderRadius: radius.sm, backgroundColor: colors.bgInput },
  deleteBtn: { backgroundColor: `${colors.error}15` },
  instMeta: { marginTop: spacing.sm, gap: 4, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  metaText: { ...typography.caption, color: colors.textMuted },
  colorLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorSelected: { borderWidth: 3, borderColor: '#fff' },
});

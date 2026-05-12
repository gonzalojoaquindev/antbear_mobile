import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, Image, ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Plus, CreditCard as Edit2, Trash2, Users, Camera, User, Gift } from 'lucide-react-native';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import { useAccounts } from '../../../hooks/useAccounts';
import { useCategories } from '../../../hooks/useCategories';
import { usePlanning } from '../../../hooks/usePlanning';
import { Card } from '../../../components/ui/Card';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { NewPlanForm, PlanInitialValues } from '../../../components/planning/NewPlanForm';
import { colors, spacing, typography, radius } from '../../../constants/theme';

// Subcategory id for "Regalo" = 64, category id for "Vida"
const REGALO_SUBCATEGORY_ID = '64';
const VIDA_CATEGORY_ID      = 'e32d5cd3-467d-4dbb-ad00-37e485d1a161';

function nextBirthdayDate(birthday: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bday = new Date(birthday);
  // Use current year first, then next year if already passed
  const candidate = new Date(today.getFullYear(), bday.getUTCMonth(), bday.getUTCDate());
  if (candidate < today) candidate.setFullYear(today.getFullYear() + 1);
  return candidate.toISOString().split('T')[0];
}

const BENEFITED_TYPES = [
  { value: 'self',      label: 'Yo mismo' },
  { value: 'family',    label: 'Familia' },
  { value: 'friend',    label: 'Amigo/a' },
  { value: 'partner',   label: 'Pareja' },
  { value: 'colleague', label: 'Colega' },
  { value: 'other',     label: 'Otro' },
];

const TYPE_COLORS: Record<string, string> = {
  self: colors.primary, family: colors.success, friend: colors.info,
  partner: '#EC4899', colleague: colors.warning, other: colors.textMuted,
};

const AVATAR_SIZE = 56;

export default function BenefitedScreen() {
  const { user } = useAuth();
  const { accounts, loading: accountsLoading } = useAccounts();
  const { categories } = useCategories();
  const { createPlanned } = usePlanning();

  const [benefited, setBenefited]   = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editItem, setEditItem]     = useState<any>(null);

  // Birthday plan sheet
  const [showBdayPlan, setShowBdayPlan]         = useState(false);
  const [bdayInitialValues, setBdayInitialValues] = useState<PlanInitialValues | undefined>();

  // form fields
  const [name, setName]         = useState('');
  const [birthday, setBirthday] = useState('');
  const [type, setType]         = useState('other');
  const [imgUri, setImgUri]     = useState<string | null>(null); // local URI preview
  const [imgUrl, setImgUrl]     = useState<string | null>(null); // saved remote URL
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving]     = useState(false);

  const fetchBenefited = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('benefited').select('*').order('name');
    setBenefited(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchBenefited(); }, [fetchBenefited]);

  /* ─── Image picker ─────────────────────────────────────────── */
  const pickImage = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para seleccionar una foto.');
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setImgUri(result.assets[0].uri);
    }
  };

  const uploadImage = async (uri: string): Promise<string | null> => {
    try {
      setUploading(true);
      const ext = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
      const fileName = `benefited_${Date.now()}.${ext}`;

      const response = await fetch(uri);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();

      const { error } = await supabase.storage
        .from('avatars')
        .upload(fileName, arrayBuffer, { contentType: `image/${ext}`, upsert: true });

      if (error) throw error;

      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      return data.publicUrl;
    } catch (err) {
      Alert.alert('Error', 'No se pudo subir la imagen. Intenta de nuevo.');
      return null;
    } finally {
      setUploading(false);
    }
  };

  /* ─── Form open/close ──────────────────────────────────────── */
  const openNew = () => {
    setEditItem(null); setName(''); setBirthday(''); setType('other');
    setImgUri(null); setImgUrl(null);
    setShowForm(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item); setName(item.name || ''); setBirthday(item.birthday || '');
    setType(item.type || 'other'); setImgUri(null); setImgUrl(item.img || null);
    setShowForm(true);
  };

  /* ─── Save ─────────────────────────────────────────────────── */
  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Error', 'El nombre es requerido'); return; }
    setSaving(true);

    let finalImgUrl = imgUrl;
    if (imgUri) {
      finalImgUrl = await uploadImage(imgUri);
      if (!finalImgUrl) { setSaving(false); return; }
    }

    const payload: any = { name: name.trim(), birthday: birthday.trim() || null, type, img: finalImgUrl };

    if (editItem) {
      await supabase.from('benefited').update(payload).eq('id', editItem.id);
    } else {
      await supabase.from('benefited').insert(payload);
    }

    await fetchBenefited();
    setSaving(false);
    setShowForm(false);
  };

  /* ─── Delete ───────────────────────────────────────────────── */
  const handleDelete = (item: any) => {
    Alert.alert('Eliminar beneficiado', `¿Eliminar a "${item.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        await supabase.from('benefited').delete().eq('id', item.id);
        setBenefited(prev => prev.filter(b => b.id !== item.id));
      }},
    ]);
  };

  /* ─── Birthday plan ───────────────────────────────────────── */
  const openBirthdayPlan = (item: any) => {
    const firtsPayment = nextBirthdayDate(item.birthday);
    setBdayInitialValues({
      description: `Cumple de ${item.name}`,
      benefitedId: String(item.id),
      categoryId: VIDA_CATEGORY_ID,
      subcategoryId: REGALO_SUBCATEGORY_ID,
      firtsPayment,
      repeat: true,
      every: '1',
      interval: 'año',
      planTypeId: '1',
    });
    setShowBdayPlan(true);
  };

  /* ─── Helpers ──────────────────────────────────────────────── */
  const getAge = (birthday: string) => {
    if (!birthday) return null;
    const diff = Date.now() - new Date(birthday).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  };

  const typeLabel = (t: string) => BENEFITED_TYPES.find(x => x.value === t)?.label ?? t;

  const currentPreview = imgUri ?? imgUrl ?? null;

  /* ─── Render ───────────────────────────────────────────────── */
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Beneficiados</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openNew}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={benefited}
        keyExtractor={(item: any) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={fetchBenefited}
        ListEmptyComponent={
          <EmptyState
            icon={<Users size={48} color={colors.textMuted} />}
            title="Sin beneficiados"
            subtitle="Agrega personas que se ven beneficiadas de tus transacciones"
            action={<Button title="Agregar persona" onPress={openNew} icon={<Plus size={16} color="#fff" />} size="sm" />}
          />
        }
        renderItem={({ item }: any) => {
          const color = TYPE_COLORS[item.type] || colors.textMuted;
          const age = getAge(item.birthday);
          return (
            <Card style={styles.personCard}>
              <View style={styles.personRow}>
                {/* Avatar */}
                <View style={styles.avatarWrap}>
                  {item.img ? (
                    <Image source={{ uri: item.img }} style={styles.avatarImg} />
                  ) : (
                    <View style={[styles.avatarFallback, { backgroundColor: `${color}25` }]}>
                      <User size={22} color={color} />
                    </View>
                  )}
                  <View style={[styles.typeDot, { backgroundColor: color }]} />
                </View>

                {/* Info */}
                <View style={styles.personInfo}>
                  <View style={styles.personNameRow}>
                    <Text style={styles.personName}>{item.name}</Text>
                    {item.type === 'self' && <Badge label="Yo" color={color} />}
                  </View>
                  <View style={styles.personMeta}>
                    <Badge label={typeLabel(item.type)} color={color} />
                    {age !== null && <Text style={styles.metaText}>{age} años</Text>}
                    {item.birthday && (
                      <Text style={styles.metaText}>
                        🎂 {new Date(item.birthday).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                  {item.birthday && (
                    <TouchableOpacity onPress={() => openBirthdayPlan(item)} style={[styles.actionBtn, styles.bdayBtn]}>
                      <Gift size={14} color={colors.success} />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                    <Edit2 size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={[styles.actionBtn, styles.deleteBtn]}>
                    <Trash2 size={14} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          );
        }}
        ListFooterComponent={<View style={{ height: spacing.xl }} />}
      />

      {/* ─── Birthday plan sheet ────────────────────────────────── */}
      <BottomSheet
        visible={showBdayPlan}
        onClose={() => { setShowBdayPlan(false); setBdayInitialValues(undefined); }}
        title="Planificar cumpleaños"
        snapPoint={0.95}
      >
        <NewPlanForm
          accounts={accounts}
          categories={categories}
          initialValues={bdayInitialValues}
          accountsLoading={accountsLoading}
          onSubmit={createPlanned}
          onClose={() => { setShowBdayPlan(false); setBdayInitialValues(undefined); }}
        />
      </BottomSheet>

      {/* ─── Form sheet ─────────────────────────────────────────── */}
      <BottomSheet
        visible={showForm}
        onClose={() => setShowForm(false)}
        title={editItem ? 'Editar beneficiado' : 'Nuevo beneficiado'}
        snapPoint={0.80}
      >
        {/* Photo picker */}
        <View style={styles.photoPicker}>
          <TouchableOpacity onPress={pickImage} style={styles.photoBtn} activeOpacity={0.8}>
            {currentPreview ? (
              <Image source={{ uri: currentPreview }} style={styles.photoPreview} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Camera size={28} color={colors.textMuted} />
                <Text style={styles.photoPlaceholderText}>Agregar foto</Text>
              </View>
            )}
            {/* Camera badge overlay */}
            <View style={styles.cameraBadge}>
              {uploading
                ? <ActivityIndicator size="small" color="#fff" />
                : <Camera size={13} color="#fff" />
              }
            </View>
          </TouchableOpacity>
          {currentPreview && (
            <TouchableOpacity
              onPress={() => { setImgUri(null); setImgUrl(null); }}
              style={styles.removePhotoBtn}
            >
              <Text style={styles.removePhotoText}>Quitar foto</Text>
            </TouchableOpacity>
          )}
        </View>

        <Input label="Nombre" value={name} onChangeText={setName} placeholder="Ej: Juan Pérez" autoCapitalize="words" />
        <Select label="Tipo de relación" value={type} options={BENEFITED_TYPES} onChange={setType} />
        <Input
          label="Fecha de nacimiento (opcional)"
          value={birthday}
          onChangeText={setBirthday}
          placeholder="YYYY-MM-DD"
          keyboardType="numeric"
        />
        <Button
          title={editItem ? 'Guardar cambios' : 'Agregar persona'}
          onPress={handleSave}
          loading={saving || uploading}
          style={{ marginTop: spacing.sm }}
        />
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

  /* Card */
  personCard: { marginBottom: spacing.sm },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },

  /* Avatar */
  avatarWrap: { position: 'relative', width: AVATAR_SIZE, height: AVATAR_SIZE },
  avatarImg: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, borderWidth: 2, borderColor: colors.border },
  avatarFallback: { width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  typeDot: { position: 'absolute', bottom: 1, right: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: colors.bgCard },

  /* Info */
  personInfo: { flex: 1 },
  personNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 5 },
  personName: { ...typography.h4, color: colors.textPrimary },
  personMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  metaText: { ...typography.caption, color: colors.textMuted },

  /* Actions */
  actions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { padding: spacing.xs, borderRadius: radius.sm, backgroundColor: colors.bgInput },
  deleteBtn: { backgroundColor: `${colors.error}15` },
  bdayBtn:   { backgroundColor: `${colors.success}15` },

  /* Photo picker */
  photoPicker: { alignItems: 'center', marginBottom: spacing.lg },
  photoBtn: { position: 'relative' },
  photoPreview: { width: 90, height: 90, borderRadius: 45, borderWidth: 2, borderColor: colors.border },
  photoPlaceholder: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: colors.bgInput,
    borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
  },
  photoPlaceholderText: { ...typography.caption, color: colors.textMuted },
  cameraBadge: {
    position: 'absolute', bottom: 2, right: 2,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.bgCard,
  },
  removePhotoBtn: { marginTop: spacing.sm },
  removePhotoText: { ...typography.caption, color: colors.error },
});

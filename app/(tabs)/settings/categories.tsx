import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Plus, CreditCard as Edit2, Trash2, Tag, ChevronDown, ChevronRight } from 'lucide-react-native';
import { useCategories } from '../../../hooks/useCategories';
import { useSubcategories } from '../../../hooks/useSubcategories';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../context/AuthContext';
import { Card } from '../../../components/ui/Card';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/Select';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { colors, spacing, typography, radius } from '../../../constants/theme';

/* ─── Palettes ─────────────────────────────── */
const CAT_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#84CC16',
  '#10B981', '#14B8A6', '#0EA5E9', '#3B82F6',
  '#8B5CF6', '#EC4899', '#64748B', '#06B6D4',
];

const CAT_ICONS = [
  '🛒', '🍔', '🥗', '🍕', '🍺',
  '📚', '🎓', '💻', '📱', '🎬',
  '🎮', '🎵', '✈️', '🏖️', '🚗',
  '🚌', '🏥', '💊', '👕', '👟',
  '🏠', '⚡', '🔧', '💡', '🐾',
  '💼', '📈', '💰', '💳', '🏦',
  '🎁', '🎉', '🍼', '🐶', '🌿',
];

/* ─── Bottom-sheet modes ──────────────────── */
type SheetMode = 'cat' | 'subcat';

export default function CategoriesScreen() {
  const { user } = useAuth();
  const { categories, fetchCategories } = useCategories();
  const { subcategories } = useSubcategories();

  // Subcats cache: { [catId]: SubcatRow[] }
  const [subcats, setSubcats] = useState<Record<string, any[]>>({});
  const [loadedCats, setLoadedCats] = useState<string[]>([]);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // Sheet state
  const [sheetMode, setSheetMode] = useState<SheetMode>('cat');
  const [showSheet, setShowSheet] = useState(false);

  // Category form
  const [editCat, setEditCat] = useState<any>(null);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState(CAT_COLORS[0]);
  const [catIcon, setCatIcon] = useState(CAT_ICONS[0]);
  const [catLoading, setCatLoading] = useState(false);

  // Subcategory form
  const [editSub, setEditSub] = useState<any>(null);
  const [subName, setSubName] = useState('');
  const [subCatId, setSubCatId] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [subLoading, setSubLoading] = useState(false);

  /* ─── Category actions ─── */
  const openNewCat = () => {
    setEditCat(null); setCatName(''); setCatColor(CAT_COLORS[0]); setCatIcon(CAT_ICONS[0]);
    setSheetMode('cat'); setShowSheet(true);
  };
  const openEditCat = (cat: any) => {
    setEditCat(cat); setCatName(cat.name); setCatColor(cat.color || CAT_COLORS[0]); setCatIcon(cat.icon || CAT_ICONS[0]);
    setSheetMode('cat'); setShowSheet(true);
  };

  const handleSaveCat = async () => {
    if (!catName.trim()) { Alert.alert('Error', 'El nombre es requerido'); return; }
    setCatLoading(true);
    if (editCat) {
      await supabase.from('categories').update({ name: catName.trim(), color: catColor, icon: catIcon }).eq('id', editCat.id);
    } else {
      await supabase.from('categories').insert({ name: catName.trim(), color: catColor, icon: catIcon, user_id: user!.id, is_default: false, type: 'expense' });
    }
    await fetchCategories();
    setCatLoading(false); setShowSheet(false);
  };

  const handleDeleteCat = (cat: any) => {
    if (cat.is_default) { Alert.alert('No permitido', 'No puedes eliminar categorías predeterminadas.'); return; }
    Alert.alert('Eliminar categoría', `¿Eliminar "${cat.name}" y todas sus subcategorías?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await supabase.from('categories').delete().eq('id', cat.id); fetchCategories(); } },
    ]);
  };

  /* ─── Subcategory actions ─── */
  const loadSubcats = async (catId: string) => {
    if (loadedCats.includes(catId)) return;
    const filteredSubcats = subcategories.filter(sub => sub.category_id === parseInt(catId));
    setSubcats(prev => ({ ...prev, [catId]: filteredSubcats }));
    setLoadedCats(prev => [...prev, catId]);
  };

  const toggleCat = async (catId: string) => {
    if (expandedCat === catId) { setExpandedCat(null); return; }
    setExpandedCat(catId);
    await loadSubcats(catId);
  };

  const openNewSub = (defaultCatId?: string) => {
    setEditSub(null); setSubName(''); setSubDesc('');
    setSubCatId(defaultCatId || (categories[0]?.id || ''));
    setSheetMode('subcat'); setShowSheet(true);
  };

  const openEditSub = (sub: any) => {
    setEditSub(sub); setSubName(sub.name); setSubDesc(sub.description || ''); setSubCatId(String(sub.category_id));
    setSheetMode('subcat'); setShowSheet(true);
  };

  const handleSaveSub = async () => {
    if (!subName.trim() || !subCatId) { Alert.alert('Error', 'Nombre y categoría son requeridos'); return; }
    setSubLoading(true);
    if (editSub) {
      await supabase.from('subcategories').update({ name: subName.trim(), description: subDesc.trim() || null, category_id: subCatId }).eq('id', editSub.id);
      setSubcats(prev => ({
        ...prev,
        [subCatId]: (prev[subCatId] || []).map(s => s.id === editSub.id ? { ...s, name: subName.trim(), description: subDesc.trim() || null } : s),
      }));
    } else {
      const { data } = await supabase.from('subcategories').insert({ name: subName.trim(), description: subDesc.trim() || null, category_id: subCatId }).select().single();
      if (data) setSubcats(prev => ({ ...prev, [subCatId]: [...(prev[subCatId] || []), data] }));
    }
    setSubLoading(false); setShowSheet(false);
  };

  const handleDeleteSub = (sub: any) => {
    Alert.alert('Eliminar subcategoría', `¿Eliminar "${sub.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive', onPress: async () => {
          await supabase.from('subcategories').delete().eq('id', sub.id);
          const cid = String(sub.category_id);
          setSubcats(prev => ({ ...prev, [cid]: (prev[cid] || []).filter(s => s.id !== sub.id) }));
        }
      },
    ]);
  };

  const catOptions = categories.map((c: any) => ({ value: String(c.id), label: c.name }));
  const userCats = categories.filter((c: any) => !c.is_default);
  const defaultCats = categories.filter((c: any) => c.is_default);

  const renderCategory = (cat: any) => {
    const accentColor = cat.color || colors.primary;
    const isExpanded = expandedCat === cat.id;
    const catSubcats = subcats[cat.id] || [];

    return (
      <View key={cat.id} style={styles.catBlock}>
        {/* Category header row */}
        <TouchableOpacity
          style={[styles.catHeader, { borderLeftColor: accentColor }]}
          onPress={() => toggleCat(cat.id)}
          activeOpacity={0.8}
        >
          <View style={[styles.catIconBg, { backgroundColor: `${accentColor}22` }]}>
            <Text style={styles.catIconText}>{cat.icon || '📁'}</Text>
          </View>
          <Text style={styles.catName}>{cat.name}</Text>
          {!cat.is_default && (
            <View style={styles.catActions}>
              <TouchableOpacity onPress={() => openEditCat(cat)} style={styles.actionBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Edit2 size={13} color={colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDeleteCat(cat)} style={[styles.actionBtn, styles.deleteBtnSm]} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Trash2 size={13} color={colors.error} />
              </TouchableOpacity>
            </View>
          )}
          {cat.is_default && <Badge label="Default" color={colors.textMuted} />}
          <View style={styles.chevronWrap}>
            {isExpanded
              ? <ChevronDown size={15} color={colors.textMuted} />
              : <ChevronRight size={15} color={colors.textMuted} />
            }
          </View>
        </TouchableOpacity>

        {/* Subcategories panel */}
        {isExpanded && (
          <View style={[styles.subcatPanel, { borderLeftColor: accentColor }]}>
            {loadedCats.includes(cat.id) && catSubcats.length === 0 && (
              <Text style={styles.emptySubText}>Sin subcategorías aún</Text>
            )}
            {!loadedCats.includes(cat.id) && (
              <Text style={styles.emptySubText}>Cargando...</Text>
            )}
            {catSubcats.map((sub: any, idx: number) => (
              <View key={sub.id} style={[styles.subcatRow, idx < catSubcats.length - 1 && styles.subcatRowBorder]}>
                <View style={[styles.subcatBullet, { backgroundColor: accentColor }]} />
                <View style={styles.subcatInfo}>
                  <Text style={styles.subcatName}>{sub.name}</Text>
                  {sub.description ? <Text style={styles.subcatDesc}>{sub.description}</Text> : null}
                </View>
                <View style={styles.subcatActions}>
                  <TouchableOpacity onPress={() => openEditSub(sub)} style={styles.actionBtn}>
                    <Edit2 size={12} color={colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteSub(sub)} style={[styles.actionBtn, styles.deleteBtnSm]}>
                    <Trash2 size={12} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            <TouchableOpacity style={styles.addSubRow} onPress={() => openNewSub(cat.id)}>
              <View style={[styles.addSubIcon, { backgroundColor: `${accentColor}18` }]}>
                <Plus size={12} color={accentColor} />
              </View>
              <Text style={[styles.addSubText, { color: accentColor }]}>Agregar subcategoría</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Categorías</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openNewCat}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={[
          { key: 'custom', label: 'Mis categorías', items: userCats, showEmpty: true },
          { key: 'default', label: 'Categorías predeterminadas', items: defaultCats, showEmpty: false },
        ]}
        keyExtractor={item => item.key}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: section }) => (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{section.label}</Text>
            {section.items.length === 0 && section.showEmpty ? (
              <EmptyState
                icon={<Tag size={32} color={colors.textMuted} />}
                title="Sin categorías propias"
                subtitle="Crea categorías personalizadas"
                action={<Button title="Nueva categoría" onPress={openNewCat} size="sm" icon={<Plus size={14} color="#fff" />} />}
              />
            ) : (
              section.items.map(renderCategory)
            )}
          </View>
        )}
        ListFooterComponent={<View style={{ height: spacing.xl * 2 }} />}
      />

      {/* ─── Category sheet ─── */}
      <BottomSheet
        visible={showSheet && sheetMode === 'cat'}
        onClose={() => setShowSheet(false)}
        title={editCat ? 'Editar categoría' : 'Nueva categoría'}
        snapPoint={0.82}
      >
        <Input label="Nombre" value={catName} onChangeText={setCatName} placeholder="Ej: Alimentación" autoCapitalize="words" />

        <Text style={styles.pickerLabel}>Ícono</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconScroll} nestedScrollEnabled>
          <View style={styles.iconGrid}>
            {CAT_ICONS.map(icon => (
              <TouchableOpacity
                key={icon}
                style={[styles.iconOption, catIcon === icon && { borderColor: catColor, backgroundColor: `${catColor}18` }]}
                onPress={() => setCatIcon(icon)}
              >
                <Text style={styles.iconOptionText}>{icon}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.pickerLabel}>Color</Text>
        <View style={styles.colorGrid}>
          {CAT_COLORS.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.colorDot, { backgroundColor: c }, catColor === c && styles.colorDotSelected]}
              onPress={() => setCatColor(c)}
            />
          ))}
        </View>

        {/* Preview */}
        <View style={[styles.preview, { borderLeftColor: catColor }]}>
          <View style={[styles.previewIcon, { backgroundColor: `${catColor}22` }]}>
            <Text style={{ fontSize: 20 }}>{catIcon}</Text>
          </View>
          <Text style={[styles.previewName, { color: catColor }]}>{catName || 'Vista previa'}</Text>
        </View>

        <Button title={editCat ? 'Guardar cambios' : 'Crear categoría'} onPress={handleSaveCat} loading={catLoading} style={{ marginTop: spacing.sm }} />
      </BottomSheet>

      {/* ─── Subcategory sheet ─── */}
      <BottomSheet
        visible={showSheet && sheetMode === 'subcat'}
        onClose={() => setShowSheet(false)}
        title={editSub ? 'Editar subcategoría' : 'Nueva subcategoría'}
        snapPoint={0.6}
      >
        <Select label="Categoría" value={subCatId} options={catOptions} onChange={setSubCatId} placeholder="Seleccionar categoría" />
        <Input label="Nombre" value={subName} onChangeText={setSubName} placeholder="Ej: Arriendo" autoCapitalize="words" />
        <Input label="Descripción (opcional)" value={subDesc} onChangeText={setSubDesc} placeholder="Descripción breve..." multiline numberOfLines={2} autoCapitalize="sentences" />
        <Button title={editSub ? 'Guardar cambios' : 'Crear subcategoría'} onPress={handleSaveSub} loading={subLoading} />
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
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  section: { marginBottom: spacing.lg },
  sectionLabel: { ...typography.label, color: colors.textMuted, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8 },

  /* Category row */
  catBlock: { marginBottom: spacing.xs },
  catHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.bgCard, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
  },
  catIconBg: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  catIconText: { fontSize: 17 },
  catName: { ...typography.body, color: colors.textPrimary, fontWeight: '600', flex: 1 },
  catActions: { flexDirection: 'row', gap: spacing.xs },
  chevronWrap: { marginLeft: spacing.xs },

  /* Subcat panel */
  subcatPanel: {
    marginTop: -4, borderLeftWidth: 3, borderLeftColor: colors.border,
    marginLeft: spacing.md, paddingLeft: spacing.sm,
    backgroundColor: colors.bgCard,
    borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg,
    borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  emptySubText: { ...typography.caption, color: colors.textMuted, padding: spacing.sm },
  subcatRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm - 1 },
  subcatRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  subcatBullet: { width: 5, height: 5, borderRadius: 3, marginRight: spacing.sm },
  subcatInfo: { flex: 1 },
  subcatName: { ...typography.body, color: colors.textPrimary },
  subcatDesc: { ...typography.caption, color: colors.textMuted },
  subcatActions: { flexDirection: 'row', gap: spacing.xs },
  addSubRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  addSubIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  addSubText: { ...typography.caption, fontWeight: '700' },

  /* Shared action buttons */
  actionBtn: { padding: 5, borderRadius: radius.sm, backgroundColor: colors.bgInput },
  deleteBtnSm: { backgroundColor: `${colors.error}15` },

  /* Form pickers */
  pickerLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm },
  iconScroll: { marginBottom: spacing.md },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  iconOption: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.bgInput, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  iconOptionText: { fontSize: 22 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2, marginBottom: spacing.md },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff', transform: [{ scale: 1.15 }] },

  /* Preview */
  preview: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    borderLeftWidth: 3, borderRadius: radius.md,
    backgroundColor: colors.bgInput, padding: spacing.sm, marginBottom: spacing.sm,
  },
  previewIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  previewName: { ...typography.body, fontWeight: '700' },
});

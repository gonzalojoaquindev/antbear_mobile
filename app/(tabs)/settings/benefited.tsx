import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import * as ImagePicker from 'expo-image-picker';

import {
  ArrowLeft,
  Plus,
  CreditCard as Edit2,
  Trash2,
  Users,
  Camera,
  User,
  Gift,
} from 'lucide-react-native';

import { useAuth } from '@/src/context/AuthContext';

import { useLocalBenefited } from '@/src/hooks/local/useLocalBenefited';
import { useLocalAccounts } from '@/src/hooks/local/useLocalAccounts';
import { useLocalCategories } from '@/src/hooks/local/useLocalCategories';
import { useLocalSubcategories } from '@/src/hooks/local/useLocalSubcategories';
import { useLocalPlannedTransactions } from '@/src/hooks/local/useLocalPlannedTransactions';
import { BenefitedRepository } from '@/src/repositories/BenefitedRepository';

import { Card } from '@/components/ui/Card';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Input } from '@/components/ui/Input';
import { DateField } from '@/components/ui/DateField';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { syncBenefited } from '@/src/services/syncBenefited';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { pullBenefited } from '@/src/services/pullBenefited';

import {
  NewPlanForm,
  PlanInitialValues,
} from '@/components/planning/NewPlanForm';

import {
  colors,
  spacing,
  typography,
  radius,
} from '@/src/constants/theme';

// Subcategory id for "Regalo" = 64
const REGALO_SUBCATEGORY_ID = '64';

// category id for "Vida"
const VIDA_CATEGORY_ID = 'e32d5cd3-467d-4dbb-ad00-37e485d1a161';



function nextBirthdayDate(birthday: string): string {

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const bday = new Date(birthday);

  const candidate = new Date(
    today.getFullYear(),
    bday.getUTCMonth(),
    bday.getUTCDate()
  );

  if (candidate < today) {
    candidate.setFullYear(today.getFullYear() + 1);
  }

  return candidate.toISOString().split('T')[0];
}

const BENEFITED_TYPES = [
  { value: 'self', label: 'Yo mismo' },
  { value: 'family', label: 'Familia' },
  { value: 'friend', label: 'Amigo/a' },
  { value: 'partner', label: 'Pareja' },
  { value: 'colleague', label: 'Colega' },
  { value: 'other', label: 'Otro' },
];

const TYPE_COLORS: Record<string, string> = {
  self: colors.primary,
  family: colors.success,
  friend: colors.info,
  partner: '#EC4899',
  colleague: colors.warning,
  other: colors.textMuted,
};

const AVATAR_SIZE = 56;

export default function BenefitedScreen() {

  const { user } = useAuth();
  const { accounts, loading: accountsLoading } = useLocalAccounts();
  const { categories } = useLocalCategories();
  const { subcategories } = useLocalSubcategories();
  const {
    transactionTypes,
    plannedTransactionTypes,
    createPlannedTransaction,
  } = useLocalPlannedTransactions();
  const { benefited, loading, reload } = useLocalBenefited();

  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);

  // Birthday plan sheet
  const [showBdayPlan, setShowBdayPlan] = useState(false);

  const [bdayInitialValues, setBdayInitialValues] =
    useState<PlanInitialValues | undefined>();

  // form fields
  const [name, setName] = useState('');
  const [birthday, setBirthday] = useState('');
  const [type, setType] = useState('other');
  const [imgUri, setImgUri] = useState<string | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  /* ─── Image picker ─────────────────────────────────────────── */

  const pickImage = async () => {

    if (Platform.OS !== 'web') {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso requerido',
          'Necesitamos acceso a tu galería.'
        );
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

  async function testPending() {

    const pending =
      await BenefitedRepository.getPendingSync();

    console.log(
      '📦 Pending actual:',
      pending
    );

  }
  const {
    isConnected,
    isInternetReachable
  } = useNetworkStatus();

  useEffect(() => {

    if (isInternetReachable) {
      console.log(
        '🌐 Internet disponible'
      );
      syncBenefited();

    }

  }, [isInternetReachable]);

  /* ─── Open form ────────────────────────────────────────────── */


  const openNew = () => {
    setEditItem(null);
    setName('');
    setBirthday('');
    setType('other');
    setImgUri(null);
    setImgUrl(null);
    setShowForm(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item);
    setName(item.name || '');
    setBirthday(item.birthday || '');
    setType(item.type || 'other');
    setImgUri(null);
    setImgUrl(item.img || null);
    setShowForm(true);
  };


  async function testPendingSync() {
    await syncBenefited();
  }

  /* ─── Save ─────────────────────────────────────────────────── */

  const handleSave = async () => {

    if (!name.trim()) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }

    setSaving(true);

    try {

      if (editItem) {

        await BenefitedRepository.update(
          editItem.id,
          {
            name: name.trim(),
            birthday: birthday || undefined,
            type,
            img: imgUrl || undefined,
          }
        );

      } else {

        await BenefitedRepository.create({
          user_id: user?.id,
          name: name.trim(),
          birthday: birthday || undefined,
          type,
          img: imgUrl || undefined,
        });

      }

      // 👇 sync inmediato si hay internet
      if (isInternetReachable) {

        await syncBenefited();

      }

      await reload();

      setShowForm(false);

    } catch (err) {

      console.error(err);

      Alert.alert(
        'Error',
        'No se pudo guardar'
      );

    } finally {

      setSaving(false);

    }

  };

  /* ─── Delete ───────────────────────────────────────────────── */
  const handleDelete = async (item: any) => {

    Alert.alert(
      'Eliminar',
      `¿Eliminar a ${item.name}?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {

            await BenefitedRepository.softDelete(
              item.id
            );

            // 👇 sync inmediato si hay internet
            if (isInternetReachable) {

              await syncBenefited();

            }

            await reload();

          }
        }
      ]
    );

  };
  /* ─── Birthday plan ───────────────────────────────────────── */

  const openBirthdayPlan = (item: any) => {

    const firstPayment = nextBirthdayDate(item.birthday);

    setBdayInitialValues({
      title: `Cumple de ${item.name}`,
      benefitedId: String(item.id),
      categoryId: VIDA_CATEGORY_ID,
      subcategoryId: REGALO_SUBCATEGORY_ID,
      firstPayment,
      is_recurrent: true,
      every: '1',
      interval: 'año',
    });

    setShowBdayPlan(true);
  };

  /* ─── Helpers ─────────────────────────────────────────────── */

  const getAge = (birthday: string) => {

    if (!birthday) return null;

    const diff =
      Date.now() - new Date(birthday).getTime();

    return Math.floor(
      diff / (1000 * 60 * 60 * 24 * 365.25)
    );
  };

  const typeLabel = (t: string) =>
    BENEFITED_TYPES.find(x => x.value === t)?.label ?? t;

  const currentPreview = imgUri ?? imgUrl ?? null;

  /* ─── Render ──────────────────────────────────────────────── */

  return (
    <SafeAreaView style={styles.root} edges={['top']}>

      <View style={styles.header}>
        <Text>

          {isInternetReachable
            ? '🟢 Online'
            : '🔴 Offline'}

        </Text>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
        >
          <ArrowLeft
            size={22}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        <Text style={styles.title}>
          Beneficiados
        </Text>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={openNew}
        >
          <Plus size={20} color="#fff" />
        </TouchableOpacity>

      </View>

      <FlatList
        data={benefited}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={reload}
        ListEmptyComponent={
          <EmptyState
            icon={
              <Users
                size={48}
                color={colors.textMuted}
              />
            }
            title="Sin beneficiados"
            subtitle="Agrega personas"
          />
        }
        renderItem={({ item }: any) => {

          const color =
            TYPE_COLORS[item.type] ||
            colors.textMuted;

          const age = getAge(item.birthday);

          return (
            <View>
              <Card style={styles.personCard}>


                <View style={styles.personRow}>

                  <View style={styles.avatarWrap}>

                    {item.img ? (
                      <Image
                        source={{ uri: item.img }}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <View
                        style={[
                          styles.avatarFallback,
                          {
                            backgroundColor: `${color}25`
                          }
                        ]}
                      >
                        <User
                          size={22}
                          color={color}
                        />
                      </View>
                    )}

                  </View>

                  <View style={styles.personInfo}>

                    <Text style={styles.personName}>
                      {item.name}
                    </Text>

                    <View style={styles.personMeta}>

                      <Badge
                        label={typeLabel(item.type)}
                        color={color}
                      />

                      {age !== null && (
                        <Text style={styles.metaText}>
                          {age} años
                        </Text>
                      )}

                    </View>


                  </View>

                  <View style={styles.actions}>

                    {item.birthday && (
                      <TouchableOpacity
                        onPress={() => openBirthdayPlan(item)}
                        style={styles.actionBtn}
                      >
                        <Gift
                          size={14}
                          color={colors.success}
                        />
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      onPress={() => openEdit(item)}
                      style={styles.actionBtn}
                    >
                      <Edit2
                        size={14}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleDelete(item)}
                      style={styles.actionBtn}
                    >
                      <Trash2
                        size={14}
                        color={colors.error}
                      />
                    </TouchableOpacity>

                  </View>

                </View>

              </Card>


            </View>
          );
        }}
      />

      {/* ─── Birthday plan ───────────────────────────────────── */}

      <View style={{ padding: 20, gap: 10 }}>

        <Button
          title="Push Sync"
          onPress={syncBenefited}
        />

        <Button
          title="Pull Sync"
          onPress={async () => {
            await pullBenefited();
            await reload();

          }}
        />

        <Button
          title="Ver pending"
          onPress={testPending}
        />

      </View>

      <BottomSheet
        visible={showBdayPlan}
        onClose={() => setShowBdayPlan(false)}
        title="Planificar cumpleaños"
        snapPoint={0.95}
      >

        <NewPlanForm
          accounts={accounts}
          transactionTypes={transactionTypes}
          plannedTransactionTypes={plannedTransactionTypes}
          subcategories={subcategories}
          benefited={benefited}
          categories={categories}
          initialValues={bdayInitialValues}
          accountsLoading={accountsLoading}
          onSubmit={createPlannedTransaction}
          onClose={() => setShowBdayPlan(false)}
        />

      </BottomSheet>

      {/* ─── Form ────────────────────────────────────────────── */}

      <BottomSheet
        visible={showForm}
        onClose={() => setShowForm(false)}
        title={
          editItem
            ? 'Editar beneficiado'
            : 'Nuevo beneficiado'
        }
        snapPoint={0.80}
      >

        <View style={styles.photoPicker}>

          <TouchableOpacity
            onPress={pickImage}
            style={styles.photoBtn}
          >

            {currentPreview ? (

              <Image
                source={{ uri: currentPreview }}
                style={styles.photoPreview}
              />

            ) : (

              <View style={styles.photoPlaceholder}>

                <Camera
                  size={28}
                  color={colors.textMuted}
                />

                <Text style={styles.photoPlaceholderText}>
                  Agregar foto
                </Text>

              </View>

            )}

          </TouchableOpacity>

        </View>

        <Input
          label="Nombre"
          value={name}
          onChangeText={setName}
          placeholder="Juan Pérez"
        />

        <Select
          label="Tipo"
          value={type}
          options={BENEFITED_TYPES}
          onChange={(value) => setType(value)}
        />

        <DateField
          label="Cumpleaños"
          value={birthday}
          onChange={setBirthday}
          maxDate={new Date().toISOString().split('T')[0]}
        />

        <Button
          title={
            editItem
              ? 'Guardar cambios'
              : 'Agregar persona'
          }
          onPress={handleSave}
          loading={saving || uploading}
          style={{ marginTop: spacing.sm }}
        />

      </BottomSheet>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },

  backBtn: {
    padding: spacing.xs,
  },

  title: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1,
  },

  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },

  personCard: {
    marginBottom: spacing.sm,
  },

  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  avatarWrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  },

  avatarImg: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },

  avatarFallback: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  personInfo: {
    flex: 1,
  },

  personName: {
    ...typography.h4,
    color: colors.textPrimary,
  },

  personMeta: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },

  metaText: {
    ...typography.caption,
    color: colors.textMuted,
  },

  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },

  actionBtn: {
    padding: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.bgInput,
  },

  photoPicker: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },

  photoBtn: {
    position: 'relative',
  },

  photoPreview: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },

  photoPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.bgInput,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },

  photoPlaceholderText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
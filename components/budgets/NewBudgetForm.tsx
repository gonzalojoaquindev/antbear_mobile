import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { Select } from '../ui/Select';
import { AmountInput } from '../ui/AmountInput';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { spacing } from '@/src/constants/theme';
import { BudgetWithProgress } from '@/src/hooks/local/useLocalBudgets';

const NO_SUBCATEGORY = '__none__';
const NO_ACCOUNT = '__none__';

interface NewBudgetFormProps {
    categories: any[];
    subcategories: any[];
    accounts: any[];
    editingBudget: BudgetWithProgress | null;
    // Claves ya usadas por otros presupuestos de este período: subcategory_id
    // si el presupuesto lo define, si no category_id — para no dejar crear
    // dos presupuestos que calcen con las mismas transacciones.
    usedKeys: string[];
    onSubmit: (payload: { category_id: string; subcategory_id?: string; origin_account_id?: string; amount: number; notes?: string }) => Promise<void>;
    onDelete?: () => Promise<void>;
    submitting?: boolean;
}

export function NewBudgetForm({ categories, subcategories, accounts, editingBudget, usedKeys, onSubmit, onDelete, submitting }: NewBudgetFormProps) {

    const [categoryId, setCategoryId] = useState(editingBudget?.category_id || '');
    const [subcategoryId, setSubcategoryId] = useState(editingBudget?.subcategory_id || NO_SUBCATEGORY);
    const [originAccountId, setOriginAccountId] = useState(editingBudget?.origin_account_id || NO_ACCOUNT);
    const [amount, setAmount] = useState(editingBudget ? String(Math.trunc(editingBudget.amount)) : '');
    const [notes, setNotes] = useState(editingBudget?.notes || '');

    useEffect(() => {
        setCategoryId(editingBudget?.category_id || '');
        setSubcategoryId(editingBudget?.subcategory_id || NO_SUBCATEGORY);
        setOriginAccountId(editingBudget?.origin_account_id || NO_ACCOUNT);
        setAmount(editingBudget ? String(Math.trunc(editingBudget.amount)) : '');
        setNotes(editingBudget?.notes || '');
    }, [editingBudget]);

    const categoryOptions = categories.map((c) => ({ value: c.id, label: `${c.icon ? c.icon + ' ' : ''}${c.name}` }));

    const subcategoriesForCategory = useMemo(
        () => subcategories.filter((s) => s.category_id === categoryId),
        [subcategories, categoryId]
    );

    const subcategoryOptions = [
        { value: NO_SUBCATEGORY, label: 'Toda la categoría' },
        ...subcategoriesForCategory.map((s) => ({ value: s.id, label: `${s.icon ? s.icon + ' ' : ''}${s.name}` })),
    ];

    const accountOptions = [
        { value: NO_ACCOUNT, label: 'Cualquier cuenta' },
        ...accounts.map((a) => ({ value: a.id, label: a.name })),
    ];

    // Si cambia la categoría y la subcategoría elegida ya no le pertenece,
    // se resetea a "toda la categoría".
    useEffect(() => {
        if (subcategoryId !== NO_SUBCATEGORY && !subcategoriesForCategory.some((s) => s.id === subcategoryId)) {
            setSubcategoryId(NO_SUBCATEGORY);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [categoryId]);

    const handleSubmit = async () => {
        if (!categoryId) { Alert.alert('Error', 'Selecciona una categoría'); return; }
        const numericAmount = parseFloat(amount || '0');
        if (!numericAmount || numericAmount <= 0) { Alert.alert('Error', 'Ingresa un monto límite válido'); return; }

        const effectiveKey = subcategoryId !== NO_SUBCATEGORY ? subcategoryId : categoryId;
        const isSameAsEditing = editingBudget && (editingBudget.subcategory_id || editingBudget.category_id) === effectiveKey;
        if (!isSameAsEditing && usedKeys.includes(effectiveKey)) {
            Alert.alert('Ya existe', 'Ya tienes un presupuesto para esta categoría o subcategoría en este período.');
            return;
        }

        await onSubmit({
            category_id: categoryId,
            subcategory_id: subcategoryId !== NO_SUBCATEGORY ? subcategoryId : undefined,
            origin_account_id: originAccountId !== NO_ACCOUNT ? originAccountId : undefined,
            amount: numericAmount,
            notes: notes.trim() || undefined,
        });
    };

    const handleDelete = () => {
        if (!onDelete) return;
        Alert.alert('Eliminar presupuesto', '¿Deseas eliminar este presupuesto?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Eliminar', style: 'destructive', onPress: onDelete },
        ]);
    };

    return (
        <View style={styles.container}>
            <Select
                label="Categoría"
                value={categoryId}
                onChange={setCategoryId}
                options={categoryOptions}
                placeholder="Selecciona una categoría"
            />

            {!!categoryId && (
                <Select
                    label="Subcategoría (opcional)"
                    value={subcategoryId}
                    onChange={setSubcategoryId}
                    options={subcategoryOptions}
                />
            )}

            <Select
                label="Cuenta de origen (opcional)"
                value={originAccountId}
                onChange={setOriginAccountId}
                options={accountOptions}
            />

            <AmountInput label="Monto límite" value={amount} onChangeText={setAmount} placeholder="0" />
            <Input label="Notas (opcional)" value={notes} onChangeText={setNotes} placeholder="Ej: incluye delivery" />

            <Button
                title={editingBudget ? 'Guardar cambios' : 'Crear presupuesto'}
                onPress={handleSubmit}
                loading={submitting}
                style={styles.submitBtn}
            />

            {editingBudget && onDelete && (
                <Button
                    title="Eliminar presupuesto"
                    onPress={handleDelete}
                    variant="danger"
                    icon={<Trash2 size={16} color="#fff" />}
                    style={styles.deleteBtn}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingBottom: spacing.md },
    submitBtn: { marginTop: spacing.xs },
    deleteBtn: { marginTop: spacing.sm },
});

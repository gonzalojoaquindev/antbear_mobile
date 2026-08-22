import React, { useMemo, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Select } from '../ui/Select';
import { AmountInput } from '../ui/AmountInput';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { spacing } from '@/src/constants/theme';

const NO_SUBCATEGORY = '__none__';
const NO_ACCOUNT = '__none__';

interface NewSharedBudgetFormProps {
    categories: any[];
    subcategories: any[];
    accounts: any[];
    onSubmit: (payload: {
        name: string;
        category_id?: string;
        subcategory_id?: string;
        origin_account_id?: string;
        target_amount: number;
        expected_amount?: number;
        notes?: string;
    }) => Promise<void>;
    submitting?: boolean;
}

export function NewSharedBudgetForm({ categories, subcategories, accounts, onSubmit, submitting }: NewSharedBudgetFormProps) {

    const [name, setName] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [subcategoryId, setSubcategoryId] = useState(NO_SUBCATEGORY);
    const [originAccountId, setOriginAccountId] = useState(NO_ACCOUNT);
    const [targetAmount, setTargetAmount] = useState('');
    const [expectedAmount, setExpectedAmount] = useState('');
    const [notes, setNotes] = useState('');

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

    const handleSubmit = async () => {
        if (!name.trim()) { Alert.alert('Error', 'Ponle un nombre al presupuesto compartido'); return; }
        if (!categoryId) { Alert.alert('Error', 'Selecciona una categoría'); return; }
        const numericTarget = parseFloat(targetAmount || '0');
        if (!numericTarget || numericTarget <= 0) { Alert.alert('Error', 'Ingresa el monto objetivo total'); return; }

        await onSubmit({
            name: name.trim(),
            category_id: categoryId,
            subcategory_id: subcategoryId !== NO_SUBCATEGORY ? subcategoryId : undefined,
            origin_account_id: originAccountId !== NO_ACCOUNT ? originAccountId : undefined,
            target_amount: numericTarget,
            expected_amount: expectedAmount ? parseFloat(expectedAmount) : undefined,
            notes: notes.trim() || undefined,
        });
    };

    return (
        <View style={styles.container}>
            <Input label="Nombre" value={name} onChangeText={setName} placeholder="Ej: Comida del hogar" autoCapitalize="sentences" />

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

            <AmountInput label="Monto objetivo total" value={targetAmount} onChangeText={setTargetAmount} placeholder="0" />
            <AmountInput label="Tu aporte comprometido (opcional)" value={expectedAmount} onChangeText={setExpectedAmount} placeholder="0" />
            <Input label="Notas (opcional)" value={notes} onChangeText={setNotes} placeholder="Ej: incluye delivery" />

            <Button
                title="Crear presupuesto compartido"
                onPress={handleSubmit}
                loading={submitting}
                style={styles.submitBtn}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingBottom: spacing.md },
    submitBtn: { marginTop: spacing.xs },
});

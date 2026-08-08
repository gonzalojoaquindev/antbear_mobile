import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { Select } from '../ui/Select';
import { AmountInput } from '../ui/AmountInput';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { spacing } from '@/src/constants/theme';
import { BudgetWithProgress } from '@/src/hooks/local/useLocalBudgets';

interface NewBudgetFormProps {
    categories: any[];
    editingBudget: BudgetWithProgress | null;
    usedCategoryIds: string[];
    onSubmit: (payload: { category_id: string; amount: number; notes?: string }) => Promise<void>;
    onDelete?: () => Promise<void>;
    submitting?: boolean;
}

export function NewBudgetForm({ categories, editingBudget, usedCategoryIds, onSubmit, onDelete, submitting }: NewBudgetFormProps) {

    const [categoryId, setCategoryId] = useState(editingBudget?.category_id || '');
    const [amount, setAmount] = useState(editingBudget ? String(Math.trunc(editingBudget.amount)) : '');
    const [notes, setNotes] = useState(editingBudget?.notes || '');

    useEffect(() => {
        setCategoryId(editingBudget?.category_id || '');
        setAmount(editingBudget ? String(Math.trunc(editingBudget.amount)) : '');
        setNotes(editingBudget?.notes || '');
    }, [editingBudget]);

    const categoryOptions = categories
        .filter((c) => c.id === editingBudget?.category_id || !usedCategoryIds.includes(c.id))
        .map((c) => ({ value: c.id, label: `${c.icon ? c.icon + ' ' : ''}${c.name}` }));

    const handleSubmit = async () => {
        if (!categoryId) { Alert.alert('Error', 'Selecciona una categoría'); return; }
        const numericAmount = parseFloat(amount || '0');
        if (!numericAmount || numericAmount <= 0) { Alert.alert('Error', 'Ingresa un monto límite válido'); return; }

        await onSubmit({ category_id: categoryId, amount: numericAmount, notes: notes.trim() || undefined });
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

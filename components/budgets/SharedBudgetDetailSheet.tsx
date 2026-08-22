import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Trash2, UserPlus } from 'lucide-react-native';
import { Input } from '../ui/Input';
import { AmountInput } from '../ui/AmountInput';
import { Button } from '../ui/Button';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';
import { SharedBudgetWithProgress } from '@/src/hooks/local/useLocalSharedBudgets';

interface SharedBudgetDetailSheetProps {
    budget: SharedBudgetWithProgress;
    onInvite: (email: string, expectedAmount?: number) => Promise<{ error: any; message?: string }>;
    onDelete: () => Promise<void>;
}

const STATUS_LABEL: Record<string, string> = {
    active: 'Activo',
    invited: 'Invitado',
    declined: 'Rechazó',
};

export function SharedBudgetDetailSheet({ budget, onInvite, onDelete }: SharedBudgetDetailSheetProps) {

    const [email, setEmail] = useState('');
    const [expectedAmount, setExpectedAmount] = useState('');
    const [inviting, setInviting] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleInvite = async () => {
        if (!email.trim()) { Alert.alert('Error', 'Ingresa el correo de la persona a invitar'); return; }
        setInviting(true);
        const { error, message } = await onInvite(email.trim(), expectedAmount ? parseFloat(expectedAmount) : undefined);
        setInviting(false);
        if (error) {
            Alert.alert('Error', error.message);
            return;
        }
        setEmail('');
        setExpectedAmount('');
        Alert.alert('Listo', message || 'Invitación enviada');
    };

    const handleDelete = () => {
        Alert.alert('Eliminar presupuesto compartido', `¿Eliminar "${budget.name}"? Esto no borra las transacciones de nadie, solo el acuerdo.`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Eliminar', style: 'destructive', onPress: async () => {
                    setDeleting(true);
                    await onDelete();
                    setDeleting(false);
                },
            },
        ]);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>Miembros</Text>
            {budget.progressAvailable ? (
                budget.members.map((m) => (
                    <View key={m.user_id} style={styles.memberRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.memberName}>{m.isMe ? 'Tú' : (m.user_name ?? m.user_id)}</Text>
                            <Text style={styles.memberMeta}>
                                {STATUS_LABEL[m.status] ?? m.status}
                                {m.expected_amount != null ? ` · comprometido ${formatCurrency(m.expected_amount)}` : ''}
                            </Text>
                        </View>
                        <Text style={styles.memberSpent}>{formatCurrency(m.spent)}</Text>
                    </View>
                ))
            ) : (
                <Text style={styles.offlineText}>Conéctate para ver el detalle por miembro</Text>
            )}

            {budget.isOwner && (
                <>
                    <Text style={styles.sectionTitle}>Invitar a alguien</Text>
                    <Input label="Correo" value={email} onChangeText={setEmail} placeholder="pareja@ejemplo.com" autoCapitalize="none" keyboardType="email-address" />
                    <AmountInput label="Aporte comprometido (opcional)" value={expectedAmount} onChangeText={setExpectedAmount} placeholder="0" />
                    <Button
                        title="Enviar invitación"
                        onPress={handleInvite}
                        loading={inviting}
                        icon={<UserPlus size={16} color="#fff" />}
                        style={styles.inviteBtn}
                    />

                    <Button
                        title={deleting ? 'Eliminando…' : 'Eliminar presupuesto compartido'}
                        onPress={handleDelete}
                        variant="danger"
                        disabled={deleting}
                        icon={deleting ? <ActivityIndicator color="#fff" size="small" /> : <Trash2 size={16} color="#fff" />}
                        style={styles.deleteBtn}
                    />
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingBottom: spacing.md, gap: spacing.xs },
    sectionTitle: { ...typography.label, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xs },
    memberRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.bgElevated, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs,
    },
    memberName: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
    memberMeta: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    memberSpent: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
    offlineText: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic', marginBottom: spacing.sm },
    inviteBtn: { marginTop: spacing.xs },
    deleteBtn: { marginTop: spacing.lg },
});

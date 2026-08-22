import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Check, X, Users } from 'lucide-react-native';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface PendingSharedInvitesProps {
    invites: any[];
    onRespond: (memberId: string, status: 'active' | 'declined') => Promise<{ error: any }>;
}

export function PendingSharedInvites({ invites, onRespond }: PendingSharedInvitesProps) {
    const [respondingId, setRespondingId] = useState<string | null>(null);

    if (invites.length === 0) return null;

    const respond = async (id: string, status: 'active' | 'declined') => {
        setRespondingId(id);
        await onRespond(id, status);
        setRespondingId(null);
    };

    return (
        <View style={styles.wrap}>
            {invites.map((invite) => (
                <View key={invite.id} style={styles.card}>
                    <View style={styles.iconWrap}>
                        <Users size={16} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.text}>
                            Te invitaron a <Text style={styles.bold}>{invite.budget_name}</Text>
                        </Text>
                        <Text style={styles.meta}>Objetivo: {formatCurrency(invite.target_amount)}</Text>
                    </View>
                    {respondingId === invite.id ? (
                        <ActivityIndicator color={colors.primary} size="small" />
                    ) : (
                        <View style={styles.actions}>
                            <TouchableOpacity style={[styles.actionBtn, styles.declineBtn]} onPress={() => respond(invite.id, 'declined')}>
                                <X size={14} color={colors.error} />
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, styles.acceptBtn]} onPress={() => respond(invite.id, 'active')}>
                                <Check size={14} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { gap: spacing.sm },
    card: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: `${colors.primary}0D`, borderWidth: 1, borderColor: `${colors.primary}40`,
        borderRadius: radius.lg, padding: spacing.md,
    },
    iconWrap: {
        width: 32, height: 32, borderRadius: 16, backgroundColor: `${colors.primary}20`,
        alignItems: 'center', justifyContent: 'center',
    },
    text: { ...typography.body, color: colors.textPrimary },
    bold: { fontWeight: '700' },
    meta: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    actions: { flexDirection: 'row', gap: spacing.xs },
    actionBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    acceptBtn: { backgroundColor: colors.success },
    declineBtn: { backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border },
});

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback, ViewStyle } from 'react-native';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { colors, spacing, radius, typography } from '../../src/constants/theme';

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// Parseo/formato locales (no UTC) para evitar el corrimiento de día clásico
// de `new Date('YYYY-MM-DD')`, que JS interpreta como medianoche UTC.
function parseDateStr(value: string | null | undefined): Date | null {
    if (!value) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) return null;
    const [, y, m, d] = match;
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return isNaN(date.getTime()) ? null : date;
}

function toDateStr(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function stripTime(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDisplay(date: Date): string {
    return capitalize(date.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }));
}

// Matriz de semanas (lunes a domingo) para el mes `month` (0-11) de `year`.
// Las celdas fuera del mes quedan como `null`.
function getMonthMatrix(year: number, month: number): (Date | null)[][] {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // lunes = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
    while (cells.length % 7 !== 0) cells.push(null);

    const weeks: (Date | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
}

/* ───────────────────────────────────────────── */
/* CALENDAR MODAL */
/* ───────────────────────────────────────────── */

function CalendarModal({
    visible,
    onClose,
    value,
    onSelect,
    minDate,
    maxDate,
}: {
    visible: boolean;
    onClose: () => void;
    value: Date | null;
    onSelect: (date: Date) => void;
    minDate?: Date | null;
    maxDate?: Date | null;
}) {

    const [viewYear, setViewYear] = useState((value ?? new Date()).getFullYear());
    const [viewMonth, setViewMonth] = useState((value ?? new Date()).getMonth());

    useEffect(() => {
        if (visible) {
            const anchor = value ?? new Date();
            setViewYear(anchor.getFullYear());
            setViewMonth(anchor.getMonth());
        }
    }, [visible]);

    const weeks = getMonthMatrix(viewYear, viewMonth);
    const monthLabel = capitalize(
        new Date(viewYear, viewMonth, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
    );

    const goPrev = () => {
        if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
        else setViewMonth(m => m - 1);
    };

    const goNext = () => {
        if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
        else setViewMonth(m => m + 1);
    };

    const today = stripTime(new Date());
    const min = minDate ? stripTime(minDate) : null;
    const max = maxDate ? stripTime(maxDate) : null;

    const isDisabled = (d: Date) => (!!min && d < min) || (!!max && d > max);

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay} />
            </TouchableWithoutFeedback>

            <View style={styles.sheet}>
                <View style={styles.handle} />

                <View style={styles.header}>
                    <Text style={styles.title}>Seleccionar fecha</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <X size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.nav}>
                    <TouchableOpacity style={styles.navBtn} onPress={goPrev}>
                        <ChevronLeft size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.navLabel}>{monthLabel}</Text>
                    <TouchableOpacity style={styles.navBtn} onPress={goNext}>
                        <ChevronRight size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.weekRow}>
                    {WEEKDAY_LABELS.map(w => (
                        <Text key={w} style={styles.weekLabel}>{w}</Text>
                    ))}
                </View>

                {weeks.map((week, wi) => (
                    <View key={wi} style={styles.weekRow}>
                        {week.map((d, di) => {
                            if (!d) return <View key={di} style={styles.dayCell} />;

                            const selected = value ? isSameDay(d, value) : false;
                            const isToday = isSameDay(d, today);
                            const disabled = isDisabled(d);

                            return (
                                <TouchableOpacity
                                    key={di}
                                    style={[styles.dayCell, selected && styles.dayCellSelected]}
                                    onPress={() => { onSelect(d); onClose(); }}
                                    disabled={disabled}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={[
                                            styles.dayText,
                                            isToday && !selected && styles.dayTextToday,
                                            selected && styles.dayTextSelected,
                                            disabled && styles.dayTextDisabled,
                                        ]}
                                    >
                                        {d.getDate()}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                ))}

                <TouchableOpacity
                    style={styles.todayBtn}
                    onPress={() => { onSelect(new Date()); onClose(); }}
                    disabled={isDisabled(today)}
                >
                    <Text style={styles.todayBtnText}>Hoy</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

/* ───────────────────────────────────────────── */
/* DATE FIELD */
/* ───────────────────────────────────────────── */

interface DateFieldProps {
    label?: string;
    value: string; // 'YYYY-MM-DD' o ''
    onChange: (value: string) => void;
    placeholder?: string;
    error?: string;
    minDate?: string;
    maxDate?: string;
    style?: ViewStyle;
}

export function DateField({
    label,
    value,
    onChange,
    placeholder = 'Seleccionar fecha',
    error,
    minDate,
    maxDate,
    style,
}: DateFieldProps) {

    const [visible, setVisible] = useState(false);
    const parsed = parseDateStr(value);

    return (
        <View style={[fieldStyles.wrap, style]}>
            {label && <Text style={fieldStyles.label}>{label}</Text>}

            <TouchableOpacity
                style={[fieldStyles.trigger, !!error && fieldStyles.triggerError]}
                onPress={() => setVisible(true)}
                activeOpacity={0.8}
            >
                <CalendarIcon size={16} color={colors.textMuted} />
                <Text
                    style={[fieldStyles.value, !parsed && fieldStyles.placeholder]}
                    numberOfLines={1}
                >
                    {parsed ? formatDisplay(parsed) : placeholder}
                </Text>
            </TouchableOpacity>

            {error && <Text style={fieldStyles.error}>{error}</Text>}

            <CalendarModal
                visible={visible}
                onClose={() => setVisible(false)}
                value={parsed}
                onSelect={(d) => onChange(toDateStr(d))}
                minDate={parseDateStr(minDate)}
                maxDate={parseDateStr(maxDate)}
            />
        </View>
    );
}

const fieldStyles = StyleSheet.create({
    wrap: { marginBottom: spacing.md },
    label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
    trigger: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        backgroundColor: colors.bgInput,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.md,
        height: 48,
    },
    triggerError: { borderColor: colors.error },
    value: { ...typography.body, color: colors.textPrimary, flex: 1 },
    placeholder: { color: colors.textMuted },
    error: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
});

const styles = StyleSheet.create({
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.bgCard,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: colors.border,
        paddingBottom: spacing.lg,
    },
    handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    title: { ...typography.h4, color: colors.textPrimary },
    closeBtn: { padding: spacing.xs },
    nav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingTop: spacing.md,
    },
    navBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    navLabel: { ...typography.h4, color: colors.textPrimary, textTransform: 'capitalize' },
    weekRow: { flexDirection: 'row', paddingHorizontal: spacing.md },
    weekLabel: {
        ...typography.caption,
        color: colors.textMuted,
        flex: 1,
        textAlign: 'center',
        paddingVertical: spacing.xs,
    },
    dayCell: {
        flex: 1,
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        margin: 2,
        borderRadius: radius.md,
    },
    dayCellSelected: { backgroundColor: colors.primary },
    dayText: { ...typography.body, color: colors.textPrimary, fontSize: 14 },
    dayTextToday: { color: colors.primary, fontWeight: '700' },
    dayTextSelected: { color: '#fff', fontWeight: '700' },
    dayTextDisabled: { color: colors.textMuted, opacity: 0.4 },
    todayBtn: { alignSelf: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
    todayBtnText: { ...typography.body, color: colors.primary, fontWeight: '600' },
});

// Deriva el tipo de planificación (Futura / Recurrente / Periódica) a partir
// de cómo el usuario configuró la repetición, en vez de pedirle que lo elija
// a mano: un valor manual puede quedar inconsistente con is_recurrent/ends y
// romper los filtros que dependen del tipo. Los tipos de crédito (tarjeta,
// crédito bancario) no pasan por acá: se resuelven en sus propios formularios.
//
//   - Sin repetición                      -> Futura
//   - Se repite con fecha/cantidad de fin -> Recurrente
//   - Se repite sin fecha de término       -> Periódica

const DIACRITICS_REGEX = /[̀-ͯ]/g;

function normalize(text: string): string {
    return text
        .normalize('NFD')
        .replace(DIACRITICS_REGEX, '')
        .toLowerCase()
        .trim();
}

export function resolvePlanTypeId(
    isRecurrent: boolean,
    ends: number | null | undefined,
    plannedTransactionTypes: any[]
): string {

    const wantedName = !isRecurrent
        ? 'futura'
        : (ends ?? 0) > 0
            ? 'recurrente'
            : 'periodica';

    const match = plannedTransactionTypes.find(
        (t: any) => normalize(String(t.name ?? '')) === wantedName
    );

    return match?.id ?? '';
}

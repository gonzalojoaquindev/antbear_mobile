import { useCallback, useEffect, useState } from "react";
import { ComparisonRepository } from "@/src/repositories/ComparisonRepository";

export function useLocalComparison(userId?: string) {

    const [comparisonData, setComparisonData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadComparison = useCallback(async () => {

        if (!userId) {
            setComparisonData([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);

            const data = await ComparisonRepository.getAll(userId);

            setComparisonData(data as any[]);

        } catch (error) {
            console.error("Error cargando comparación:", error);
        } finally {
            setLoading(false);
        }

    }, [userId]);

    const onRefresh = async () => {

        setRefreshing(true);

        await loadComparison();

        setRefreshing(false);

    };

    useEffect(() => {
        loadComparison();
    }, [loadComparison]);

    return {
        comparisonData,
        loading,
        refreshing,
        reload: loadComparison,
        onRefresh,
    };

}
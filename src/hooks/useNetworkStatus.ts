import { useEffect, useState } from 'react';

import NetInfo from '@react-native-community/netinfo';

export function useNetworkStatus() {
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [isInternetReachable, setIsInternetReachable] = useState<boolean>(false);

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener(state => {
            console.log('🌐 Network state:', state);
            setIsConnected(state.isConnected ?? false);
            setIsInternetReachable(state.isInternetReachable ?? false);
        });

        return () => unsubscribe();
    }, []);

    return {
        isConnected,
        isInternetReachable,
    };
}

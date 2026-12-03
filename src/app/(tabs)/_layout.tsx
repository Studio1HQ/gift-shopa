import AppTabs from '@/components/app-tabs';
import { useEffect } from 'react';
import { Measure, MeasureConfig } from '@measuresh/react-native';


export default function TabsLayout() {
    useEffect(() => {
        const initializeMeasure = async () => {
            const config = new MeasureConfig({});
            await Measure.init({ config });
            // setTimeout(() => {
            //     throw new Error("Test crash from Measure");
            // }, 2000);
        };

        void initializeMeasure();
    }, []);
    return <AppTabs />;
}


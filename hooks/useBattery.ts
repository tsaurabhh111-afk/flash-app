import { useState, useEffect } from 'react';
import { BatteryManager, NavigatorWithBattery } from '../types';

interface BatteryState {
  level: number | null;
  charging: boolean | null;
  supported: boolean;
}

export const useBattery = (): BatteryState => {
  const [batteryState, setBatteryState] = useState<BatteryState>({
    level: null,
    charging: null,
    supported: false,
  });

  useEffect(() => {
    const nav = navigator as NavigatorWithBattery;
    
    if (!nav.getBattery) {
      setBatteryState(s => ({ ...s, supported: false }));
      return;
    }

    let batteryManager: BatteryManager | null = null;

    const updateBattery = () => {
      if (batteryManager) {
        setBatteryState({
          level: batteryManager.level,
          charging: batteryManager.charging,
          supported: true,
        });
      }
    };

    nav.getBattery().then((bm) => {
      batteryManager = bm;
      updateBattery();
      
      bm.addEventListener('levelchange', updateBattery);
      bm.addEventListener('chargingchange', updateBattery);
    }).catch(() => {
      setBatteryState(s => ({ ...s, supported: false }));
    });

    return () => {
      if (batteryManager) {
        batteryManager.removeEventListener('levelchange', updateBattery);
        batteryManager.removeEventListener('chargingchange', updateBattery);
      }
    };
  }, []);

  return batteryState;
};
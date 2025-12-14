// Extended MediaTrackConstraints to support non-standard 'torch' property
export interface ExtendedMediaTrackConstraints extends MediaTrackConstraintSet {
  torch?: boolean;
}

// Navigator interface extension for Battery API
export interface BatteryManager extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  onchargingchange: ((this: BatteryManager, ev: Event) => void) | null;
  onlevelchange: ((this: BatteryManager, ev: Event) => void) | null;
  onchargingtimechange: ((this: BatteryManager, ev: Event) => void) | null;
  ondischargingtimechange: ((this: BatteryManager, ev: Event) => void) | null;
}

export interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManager>;
}

export enum LightMode {
  TORCH = 'TORCH',
  SCREEN = 'SCREEN',
}

export enum StrobeMode {
  OFF = 'OFF',
  SOS = 'SOS',
  STROBE = 'STROBE'
}

import React, { useState, useEffect, useRef } from 'react';
import { Power, Smartphone, Zap, Battery, BatteryCharging, AlertTriangle, Settings, Sun } from 'lucide-react';
import { useTorch } from './hooks/useTorch';
import { useBattery } from './hooks/useBattery';
import ScreenFlashlight from './components/ScreenFlashlight';
import { LightMode, StrobeMode } from './types';

// SOS Morse Code Pattern (dot=200ms, dash=600ms, gap=200ms)
// S (...) O (---) S (...)
const SOS_PATTERN = [
  200, 200, 200, 200, 200, 600, // S
  600, 200, 600, 200, 600, 600, // O
  200, 200, 200, 200, 200, 2000 // S + Pause
];

const App: React.FC = () => {
  // --- State ---
  const [isOn, setIsOn] = useState(false);
  const [mode, setMode] = useState<LightMode>(LightMode.TORCH);
  const [strobeMode, setStrobeMode] = useState<StrobeMode>(StrobeMode.OFF);
  const [strobeSpeed, setStrobeSpeed] = useState<number>(500); // ms
  const [screenColor, setScreenColor] = useState<string>('#ffffff');
  
  // --- Hooks ---
  const { isSupported: torchSupported, toggle: toggleTorch, isActive: torchActive, error: torchError, initialize: initTorch, hasPermission } = useTorch();
  const battery = useBattery();
  
  // --- Refs for Intervals ---
  const strobeIntervalRef = useRef<number | null>(null);
  const sosTimeoutRef = useRef<number | null>(null);
  const sosIndexRef = useRef(0);

  // --- Effects ---

  // Initialize Torch on mount if possible
  useEffect(() => {
    initTorch();
  }, [initTorch]);

  // Handle Mode Switching and Cleanup
  useEffect(() => {
    // If switching modes, ensure previous state is off
    if (mode === LightMode.SCREEN) {
      toggleTorch(false);
    }
  }, [mode, toggleTorch]);

  // Logic for Strobe and SOS effects
  useEffect(() => {
    // Clear any existing intervals/timeouts
    if (strobeIntervalRef.current) clearInterval(strobeIntervalRef.current);
    if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);

    if (!isOn) {
        toggleTorch(false);
        return;
    }

    if (mode === LightMode.TORCH) {
      if (strobeMode === StrobeMode.OFF) {
        toggleTorch(true);
      } else if (strobeMode === StrobeMode.STROBE) {
        let state = true;
        toggleTorch(true);
        strobeIntervalRef.current = window.setInterval(() => {
          state = !state;
          toggleTorch(state);
        }, strobeSpeed);
      } else if (strobeMode === StrobeMode.SOS) {
        // Complex SOS logic for Torch
        let isLightOn = false;
        
        const runSOS = () => {
           if (!isOn || strobeMode !== StrobeMode.SOS) return;

           const currentDuration = SOS_PATTERN[sosIndexRef.current];
           // Even indices are LIGHT ON, Odd are LIGHT OFF (gaps)
           // Actually, the pattern above assumes duration is ON time, gaps are implied?
           // Let's refine: Standard Morse is On, Gap, On, Gap.
           // My array above: 200(on), 200(gap), 200(on)... 
           // Wait, standard timing: dot=1 unit, dash=3 units, space parts=1 unit, space letters=3 units.
           // Simplified implementation:
           // We will just toggle ON/OFF based on a simpler fixed timing loop or just blink fast for now?
           // No, let's do proper SOS visually:
           // 3 short, 3 long, 3 short.
           
           // Re-implementing a simpler async loop for SOS to be robust
        };
        
        // Simpler SOS: . . . - - - . . .
        // We will use a generator-like pattern with setTimeout
        let step = 0;
        const sosSequence = [
           true, 200, false, 200, true, 200, false, 200, true, 200, false, 600, // S
           true, 600, false, 200, true, 600, false, 200, true, 600, false, 600, // O
           true, 200, false, 200, true, 200, false, 200, true, 200, false, 2000 // S
        ];

        const executeStep = () => {
          if (!isOn || strobeMode !== StrobeMode.SOS || mode !== LightMode.TORCH) return;
          
          const state = sosSequence[step] as boolean;
          const duration = sosSequence[step + 1] as number;
          
          toggleTorch(state);
          
          step = (step + 2) % sosSequence.length;
          sosTimeoutRef.current = window.setTimeout(executeStep, duration);
        };
        
        executeStep();
      }
    }

    return () => {
      if (strobeIntervalRef.current) clearInterval(strobeIntervalRef.current);
      if (sosTimeoutRef.current) clearTimeout(sosTimeoutRef.current);
    };
  }, [isOn, mode, strobeMode, strobeSpeed, toggleTorch]);


  // --- Handlers ---
  const handlePowerToggle = () => {
    // Vibrate for feedback
    if (navigator.vibrate) navigator.vibrate(50);
    setIsOn(!isOn);
  };

  const handleModeChange = (newMode: LightMode) => {
    if (isOn) setIsOn(false); // Turn off when switching context
    setMode(newMode);
  };

  // If Screen Mode is active and On, we render the overlay
  const showScreenLight = isOn && mode === LightMode.SCREEN;

  return (
    <div className="relative flex flex-col items-center justify-between h-full w-full max-w-md mx-auto p-6 bg-gray-900 text-slate-100">
      
      {/* Header / Top Bar */}
      <div className="w-full flex justify-between items-center mt-2">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Zap size={18} className="text-white fill-white" />
            </div>
            <h1 className="text-xl font-bold tracking-wider">LUMINA</h1>
        </div>
        
        {/* Battery Indicator */}
        {battery.supported && (
          <div className="flex items-center gap-2 bg-gray-800/50 px-3 py-1.5 rounded-full border border-gray-700">
            <span className={`text-xs font-mono font-bold ${battery.level! < 0.2 ? 'text-red-500' : 'text-emerald-400'}`}>
              {Math.round(battery.level! * 100)}%
            </span>
            {battery.charging ? (
              <BatteryCharging size={16} className="text-emerald-400" />
            ) : (
              <Battery size={16} className={battery.level! < 0.2 ? 'text-red-500' : 'text-gray-400'} />
            )}
          </div>
        )}
      </div>

      {/* Main Control Area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full gap-12">
        
        {/* Status Display */}
        <div className="text-center space-y-2 h-16">
            {!hasPermission && mode === LightMode.TORCH ? (
                 <div className="flex items-center gap-2 text-red-400 bg-red-900/20 px-4 py-2 rounded-lg border border-red-900/50">
                    <AlertTriangle size={18} />
                    <span className="text-sm font-medium">Camera permission needed</span>
                 </div>
            ) : (
                <>
                     <div className={`text-4xl font-black tracking-widest transition-all duration-300 ${isOn ? 'text-white blur-xs' : 'text-gray-700'}`}>
                        {isOn ? 'ON' : 'OFF'}
                    </div>
                    <div className="text-xs uppercase tracking-[0.2em] text-gray-500">
                        {strobeMode !== StrobeMode.OFF ? strobeMode : mode}
                    </div>
                </>
            )}
        </div>

        {/* Big Power Button */}
        <div className="relative group">
            {/* Glow Effect */}
            <div className={`absolute inset-0 rounded-full bg-amber-400 blur-3xl transition-opacity duration-500 ${isOn ? 'opacity-40' : 'opacity-0'}`}></div>
            
            <button
                onClick={handlePowerToggle}
                disabled={mode === LightMode.TORCH && !hasPermission}
                className={`
                    relative w-48 h-48 rounded-full border-8 transition-all duration-300 flex items-center justify-center
                    active:scale-95 touch-manipulation
                    ${isOn 
                        ? 'bg-gray-800 border-amber-500 shadow-[0_0_50px_rgba(245,158,11,0.4)]' 
                        : 'bg-gray-800 border-gray-700 shadow-xl'
                    }
                    ${mode === LightMode.TORCH && !hasPermission ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
            >
                <Power 
                    size={64} 
                    className={`transition-all duration-300 ${isOn ? 'text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]' : 'text-gray-600'}`} 
                    strokeWidth={2.5}
                />
            </button>
        </div>

        {/* Controls Grid */}
        <div className="w-full grid grid-cols-2 gap-4">
             {/* Strobe Toggle */}
             <div className="col-span-2 bg-gray-800 rounded-2xl p-4 border border-gray-700">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2 text-gray-300">
                        <Zap size={16} />
                        <span className="text-sm font-bold uppercase">Strobe / SOS</span>
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setStrobeMode(StrobeMode.OFF)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${strobeMode === StrobeMode.OFF ? 'bg-amber-500 text-black' : 'bg-gray-700 text-gray-400'}`}
                        >
                            OFF
                        </button>
                        <button 
                            onClick={() => setStrobeMode(StrobeMode.STROBE)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${strobeMode === StrobeMode.STROBE ? 'bg-amber-500 text-black' : 'bg-gray-700 text-gray-400'}`}
                        >
                            PULSE
                        </button>
                        <button 
                            onClick={() => setStrobeMode(StrobeMode.SOS)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${strobeMode === StrobeMode.SOS ? 'bg-red-500 text-white' : 'bg-gray-700 text-gray-400'}`}
                        >
                            SOS
                        </button>
                    </div>
                </div>
                
                {strobeMode === StrobeMode.STROBE && (
                    <div className="w-full">
                        <div className="flex justify-between text-xs text-gray-500 mb-2">
                            <span>Slow</span>
                            <span>{strobeSpeed}ms</span>
                            <span>Fast</span>
                        </div>
                        <input 
                            type="range" 
                            min="50" 
                            max="1000" 
                            step="50"
                            value={strobeSpeed} // Reverse logic if needed, but lower ms = faster
                            onChange={(e) => setStrobeSpeed(Number(e.target.value))}
                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                )}
             </div>
        </div>

      </div>

      {/* Bottom Tabs */}
      <div className="w-full grid grid-cols-2 gap-2 mt-8 p-1 bg-gray-800 rounded-xl">
        <button
            onClick={() => handleModeChange(LightMode.TORCH)}
            className={`flex items-center justify-center gap-2 py-3 rounded-lg transition-all ${mode === LightMode.TORCH ? 'bg-gray-700 text-amber-400 shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
        >
            <Smartphone size={20} />
            <span className="text-sm font-bold">Rear Flash</span>
        </button>
        <button
            onClick={() => handleModeChange(LightMode.SCREEN)}
            className={`flex items-center justify-center gap-2 py-3 rounded-lg transition-all ${mode === LightMode.SCREEN ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
        >
            <Sun size={20} />
            <span className="text-sm font-bold">Screen Light</span>
        </button>
      </div>

      {/* Screen Light Overlay */}
      {showScreenLight && (
        <ScreenFlashlight 
            color={screenColor} 
            onClose={() => setIsOn(false)} 
            isStrobing={strobeMode === StrobeMode.STROBE}
            strobeSpeed={strobeSpeed}
        />
      )}

      {/* Permission Request Modal if needed */}
      {!hasPermission && mode === LightMode.TORCH && (
          <div className="absolute bottom-24 left-6 right-6 bg-amber-500/10 backdrop-blur-md border border-amber-500/50 p-4 rounded-xl text-center">
              <p className="text-amber-200 text-sm mb-2">Camera access is required to control the LED flash.</p>
              <button 
                onClick={() => initTorch()}
                className="bg-amber-500 text-black font-bold text-sm px-6 py-2 rounded-full active:scale-95 transition-transform"
              >
                  Grant Permission
              </button>
          </div>
      )}

    </div>
  );
};

export default App;
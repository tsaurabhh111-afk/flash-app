import React from 'react';
import { X } from 'lucide-react';

interface ScreenFlashlightProps {
  color: string;
  onClose: () => void;
  isStrobing: boolean;
  strobeSpeed?: number;
}

const ScreenFlashlight: React.FC<ScreenFlashlightProps> = ({ color, onClose, isStrobing, strobeSpeed = 100 }) => {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    let interval: number;
    if (isStrobing) {
      interval = window.setInterval(() => {
        setVisible(v => !v);
      }, strobeSpeed);
    } else {
      setVisible(true);
    }
    return () => clearInterval(interval);
  }, [isStrobing, strobeSpeed]);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center transition-colors duration-100"
      style={{ backgroundColor: visible ? color : '#000000' }}
    >
      <button 
        onClick={onClose}
        className="absolute top-8 right-8 p-4 bg-black/20 rounded-full text-black hover:bg-black/30 backdrop-blur-sm transition-all"
        aria-label="Turn off screen light"
      >
        <X size={32} />
      </button>
      
      <div className="pointer-events-none text-black/10 font-bold text-4xl select-none">
        TAP X TO CLOSE
      </div>
    </div>
  );
};

export default ScreenFlashlight;
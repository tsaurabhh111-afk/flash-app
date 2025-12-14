import { useState, useRef, useCallback, useEffect } from 'react';
import { ExtendedMediaTrackConstraints } from '../types';

interface UseTorchResult {
  isSupported: boolean;
  isActive: boolean;
  error: string | null;
  toggle: (forceState?: boolean) => Promise<void>;
  hasPermission: boolean;
  initialize: () => Promise<void>;
}

export const useTorch = (): UseTorchResult => {
  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize the camera stream solely for the purpose of the torch
  const initialize = useCallback(async () => {
    setError(null);
    try {
      // Check for support first
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("MediaDevices API not supported");
      }

      // We request video but don't need to show it. 'environment' targets the rear camera.
      const constraints = {
        video: {
          facingMode: 'environment',
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      setHasPermission(true);

      const track = stream.getVideoTracks()[0];
      if (!track) {
        throw new Error("No video track found");
      }
      
      trackRef.current = track;

      // Check capabilities for 'torch'
      const capabilities = track.getCapabilities() as unknown as { torch?: boolean };
      
      if (capabilities.torch) {
        setIsSupported(true);
      } else {
        // Some devices support it but don't declare it in capabilities, specific to Chrome on Android
        // We will assume supported if it's a mobile device with a rear camera, but handle errors gracefully
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        setIsSupported(isMobile); 
      }

    } catch (err: any) {
      console.error("Torch initialization error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError("Camera permission denied. Required for flash.");
        setHasPermission(false);
      } else {
        setError("Flashlight not available on this device.");
        setIsSupported(false);
      }
    }
  }, []);

  const toggle = useCallback(async (forceState?: boolean) => {
    if (!trackRef.current) {
      await initialize();
      if (!trackRef.current) return;
    }

    const track = trackRef.current!;
    const newState = forceState !== undefined ? forceState : !isActive;

    try {
      await track.applyConstraints({
        advanced: [{ torch: newState } as ExtendedMediaTrackConstraints]
      });
      setIsActive(newState);
      
      // If turning off, we can optionally stop the stream to save battery, 
      // but keeping it warm makes toggling faster. 
      // For this app, we keep it active unless the component unmounts.
    } catch (err) {
      console.error("Torch toggle error:", err);
      // Fallback: if we can't apply constraints, maybe the stream died.
      setIsActive(false);
      setError("Failed to toggle light");
    }
  }, [isActive, initialize]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (trackRef.current) {
        trackRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  return { isSupported, isActive, error, toggle, hasPermission, initialize };
};
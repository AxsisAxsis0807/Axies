import { useEffect, useState } from 'react';

export interface GamepadStatus {
  supported: boolean;
  connected: boolean;
  name: string | null;
}

export function useGamepadStatus(): GamepadStatus {
  const supported = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    if (!supported) return;
    const read = () => {
      const pads = navigator.getGamepads();
      const connectedPad = pads ? Array.from(pads).find((pad) => pad !== null) : undefined;
      setName(connectedPad?.id ?? null);
    };
    read();
    window.addEventListener('gamepadconnected', read);
    window.addEventListener('gamepaddisconnected', read);
    return () => {
      window.removeEventListener('gamepadconnected', read);
      window.removeEventListener('gamepaddisconnected', read);
    };
  }, [supported]);

  return { supported, connected: name !== null, name };
}

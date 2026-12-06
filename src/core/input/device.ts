import type { DeviceClass, InputMethod, RecordedInputMethod } from '@/core/types';

export function detectDeviceClass(): DeviceClass {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1100) return 'tablet';
  return 'desktop';
}

export function inputMethodFromPointer(pointerType: string | undefined): InputMethod {
  if (pointerType === 'touch' || pointerType === 'pen') return 'touch';
  return 'mouse';
}

export function inputMethodFromKeyboard(): InputMethod {
  return 'keyboard';
}

/**
 * Tracks which input methods were actually used during a run. Games report the method of
 * the final interactions; this keeps records honest when a keyboard is used on a phone.
 */
export class InputTracker {
  private methods = new Set<InputMethod>();

  add(method: InputMethod): void {
    this.methods.add(method);
  }

  addPointer(pointerType: string | undefined): void {
    this.add(inputMethodFromPointer(pointerType));
  }

  primary(): RecordedInputMethod {
    if (this.methods.size === 0) return 'unknown';
    if (this.methods.size > 1) return 'unknown';
    return [...this.methods][0] ?? 'unknown';
  }

  has(method: InputMethod): boolean {
    return this.methods.has(method);
  }
}

const KEY_ALIASES: Record<string, string> = {
  ' ': 'Space',
  Spacebar: 'Space',
  Esc: 'Escape',
  Left: 'ArrowLeft',
  Right: 'ArrowRight',
  Up: 'ArrowUp',
  Down: 'ArrowDown',
};

/** Normalises legacy `key` values to `KeyboardEvent.code`-like codes. */
export function normalizeKeyCode(event: KeyboardEvent): string {
  if (event.code) return event.code;
  return KEY_ALIASES[event.key] ?? event.key;
}

/** Prevents key-repeat (held key) from producing repeated game inputs. */
export function isRepeat(event: KeyboardEvent): boolean {
  return event.repeat;
}

/** Human-readable label for a stored key code such as `KeyD` or `ArrowUp`. */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.replace('Arrow', '');
  if (code === 'Space') return 'Space';
  return code;
}

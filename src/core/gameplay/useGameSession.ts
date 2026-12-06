import { useCallback, useEffect, useRef, useState } from 'react';

export type SessionPhase =
  | 'ready'
  | 'countdown'
  | 'playing'
  | 'result'
  | 'cancelled'
  | 'invalid'
  | 'error';

export type InvalidReason = 'background' | 'focus';

export interface GameSession {
  phase: SessionPhase;
  countdown: number;
  invalidReason: InvalidReason | null;
  sessionStartedAt: number | null;
  start: () => void;
  finish: () => boolean;
  abort: () => void;
  fail: () => void;
  reset: () => void;
}

const COUNTDOWN_STEP_MS = 700;
const COUNTDOWN_FROM = 3;

/**
 * Owns IDLE → READY → COUNTDOWN → PLAYING → FINISHED → RESULT plus CANCELLED/INVALID/ERROR.
 * All timers are cleared on unmount and when the phase leaves PLAYING.
 */
export function useGameSession(): GameSession {
  const [phase, setPhase] = useState<SessionPhase>('ready');
  const [countdown, setCountdown] = useState(COUNTDOWN_FROM);
  const [invalidReason, setInvalidReason] = useState<InvalidReason | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const phaseRef = useRef<SessionPhase>('ready');
  const transition = useCallback((next: SessionPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    transition('ready');
    setCountdown(COUNTDOWN_FROM);
    setInvalidReason(null);
    setSessionStartedAt(null);
  }, [clearTimers, transition]);

  const start = useCallback(() => {
    clearTimers();
    setInvalidReason(null);
    setSessionStartedAt(null);
    transition('countdown');
    setCountdown(COUNTDOWN_FROM);

    const step = (remaining: number) => {
      const id = window.setTimeout(() => {
        if (remaining > 1) {
          setCountdown(remaining - 1);
          step(remaining - 1);
        } else {
          setCountdown(0);
          setSessionStartedAt(performance.now());
          transition('playing');
        }
      }, COUNTDOWN_STEP_MS);
      timers.current.push(id);
    };
    step(COUNTDOWN_FROM);
  }, [clearTimers, transition]);

  const finish = useCallback(() => {
    if (phaseRef.current !== 'playing') return false;
    if (document.visibilityState === 'hidden') {
      clearTimers();
      setInvalidReason('background');
      transition('invalid');
      return false;
    }
    clearTimers();
    transition('result');
    return true;
  }, [clearTimers, transition]);

  const abort = useCallback(() => {
    clearTimers();
    setInvalidReason(null);
    transition('cancelled');
  }, [clearTimers, transition]);

  const fail = useCallback(() => {
    clearTimers();
    transition('error');
  }, [clearTimers, transition]);

  useEffect(() => {
    const invalidate = (reason: InvalidReason) => {
      if (phaseRef.current !== 'playing' && phaseRef.current !== 'countdown') return;
      clearTimers();
      setInvalidReason(reason);
      transition('invalid');
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') invalidate('background');
    };
    const onBlur = () => invalidate('focus');
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (phaseRef.current === 'playing' || phaseRef.current === 'countdown') {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [clearTimers, transition]);

  // Always release pending timers when the runner unmounts.
  useEffect(() => clearTimers, [clearTimers]);

  return {
    phase,
    countdown,
    invalidReason,
    sessionStartedAt,
    start,
    finish,
    abort,
    fail,
    reset,
  };
}

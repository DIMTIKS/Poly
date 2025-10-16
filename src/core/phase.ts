import dayjs from 'dayjs';

export type StrategyPhase =
  | 'early'
  | 'mid'
  | 'late'
  | 'soft'
  | 'hard'
  | 'final';

const MINUTES_IN_HOUR = 60;

export interface HandoverWindow {
  start_min: number;
  end_min: number;
}

export interface PhaseConfig {
  soft_window: HandoverWindow;
  hard_window: HandoverWindow;
}

export function getMinutesIntoHour(date: Date): number {
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();
  return minutes + seconds / 60;
}

export function getPhase(now: Date, handover: PhaseConfig): StrategyPhase {
  const minute = getMinutesIntoHour(now);
  if (minute < 30) {
    return 'early';
  }
  if (minute < 45) {
    return 'mid';
  }
  const softStart = MINUTES_IN_HOUR - handover.soft_window.start_min;
  const softEnd = MINUTES_IN_HOUR - handover.soft_window.end_min;
  const hardEnd = MINUTES_IN_HOUR - handover.hard_window.end_min;

  if (minute < softStart) {
    return 'late';
  }
  if (minute < softEnd) {
    return 'soft';
  }
  if (minute < hardEnd) {
    return 'hard';
  }
  return 'final';
}

export function phaseAllowsNewFirsts(phase: StrategyPhase): boolean {
  return phase === 'early' || phase === 'mid' || phase === 'late';
}

export function isPairingOnlyPhase(phase: StrategyPhase): boolean {
  return phase === 'soft' || phase === 'hard' || phase === 'final';
}

export function nextPhaseChange(now: Date, handover: PhaseConfig): dayjs.Dayjs {
  const minute = getMinutesIntoHour(now);
  const hourStart = dayjs(now).startOf('hour');

  if (minute < 30) {
    return hourStart.add(30, 'minute');
  }
  if (minute < 45) {
    return hourStart.add(45, 'minute');
  }

  const softStart = MINUTES_IN_HOUR - handover.soft_window.start_min;
  if (minute < softStart) {
    return hourStart.add(softStart, 'minute');
  }
  const softEnd = MINUTES_IN_HOUR - handover.soft_window.end_min;
  if (minute < softEnd) {
    return hourStart.add(softEnd, 'minute');
  }
  const hardEnd = MINUTES_IN_HOUR - handover.hard_window.end_min;
  if (minute < hardEnd) {
    return hourStart.add(hardEnd, 'minute');
  }
  return hourStart.add(1, 'hour');
}

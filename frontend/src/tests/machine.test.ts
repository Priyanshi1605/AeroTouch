import { describe, expect, it } from 'vitest';
import { SafetyGuard, type Intent, type SafetyState } from '../safety/machine';
import { inZone } from '../safety/zone';

const g = (m: SafetyGuard, intent: Intent | null, now: number, extra = {}) =>
  m.send({ type: 'GESTURE', intent, inZone: true, confidence: 0.9, now, ...extra });

/** Engaged at 1000 ms, palm then released. */
function engaged(): SafetyGuard {
  const m = new SafetyGuard();
  g(m, 'PALM', 0);
  g(m, 'PALM', 1000);
  g(m, null, 1100);
  return m;
}

/** Hold an action from `start` for 300 ms. */
function hold(m: SafetyGuard, intent: Intent, start: number) {
  g(m, intent, start);
  return g(m, intent, start + 300);
}

describe('safety machine', () => {
  it('ST-01 gestures are blocked while locked', () => {
    expect(g(new SafetyGuard(), 'ZOOM_IN', 0)?.reason).toBe('not_engaged');
  });
  it('ST-02 palm for 0.5 s then removed stays locked', () => {
    const m = new SafetyGuard();
    g(m, 'PALM', 0);
    g(m, 'PALM', 500);
    g(m, null, 600);
    expect(m.state).toBe('LOCKED');
  });
  it('ST-03 palm for 1 s engages', () => {
    expect(engaged().state).toBe('ENGAGED');
  });
  it('ST-04 palm outside the zone stays locked', () => {
    const m = new SafetyGuard();
    g(m, 'PALM', 0, { inZone: false });
    g(m, 'PALM', 1000, { inZone: false });
    expect(m.state).toBe('LOCKED');
  });
  it('ST-05 gesture held 0.1 s is blocked', () => {
    const m = engaged();
    g(m, 'ZOOM_IN', 2000);
    expect(g(m, 'ZOOM_IN', 2100)?.reason).toBe('hold_too_short');
  });
  it('ST-06 second action 0.2 s later is blocked by cooldown', () => {
    const m = engaged();
    expect(hold(m, 'ZOOM_IN', 2000)?.type).toBe('execute');
    expect(g(m, 'ZOOM_IN', 2500)?.reason).toBe('cooldown');
    expect(g(m, 'ZOOM_IN', 3000)?.type).toBe('execute');
  });
  it('ST-07 hand lost for 2 s locks', () => {
    const m = engaged();
    m.send({ type: 'HAND_LOST', now: 2000 });
    m.send({ type: 'TICK', now: 3900 });
    expect(m.state).toBe('ENGAGED');
    m.send({ type: 'TICK', now: 4000 });
    expect(m.state).toBe('LOCKED');
  });
  it('ST-08 idle for 60 s locks', () => {
    const m = engaged();
    m.send({ type: 'TICK', now: 61000 });
    expect(m.state).toBe('LOCKED');
  });
  it('ST-09 reset asks to confirm and does not execute', () => {
    const m = engaged();
    expect(hold(m, 'RESET_VIEW', 2000)?.type).toBe('ask_confirm');
    expect(g(m, 'RESET_VIEW', 2800)).toBeNull();
    expect(m.state).toBe('AWAITING_CONFIRM');
  });
  it('ST-10 confirm in time executes (voice and thumbs up)', () => {
    const voice = engaged();
    hold(voice, 'RESET_VIEW', 2000);
    expect(voice.send({ type: 'CONFIRM', now: 3000 })).toMatchObject({ type: 'execute', intent: 'RESET_VIEW' });
    const thumb = engaged();
    hold(thumb, 'RESET_VIEW', 2000);
    expect(hold(thumb, 'CONFIRM', 2600)).toMatchObject({ type: 'execute', intent: 'RESET_VIEW' });
  });
  it('ST-11 confirm after 4 s is ignored', () => {
    const m = engaged();
    hold(m, 'RESET_VIEW', 2000);
    const d = m.send({ type: 'CONFIRM', now: 6300 });
    expect(d?.type).not.toBe('execute');
    expect(m.state).toBe('ENGAGED');
  });
  it('ST-12 disengage works from every state', () => {
    const arming = new SafetyGuard();
    g(arming, 'PALM', 0);
    const cooling = engaged();
    hold(cooling, 'ZOOM_IN', 2000);
    const waiting = engaged();
    hold(waiting, 'RESET_VIEW', 2000);
    const all: [SafetyGuard, SafetyState][] = [
      [new SafetyGuard(), 'LOCKED'], [arming, 'ARMING'], [engaged(), 'ENGAGED'],
      [cooling, 'COOLDOWN'], [waiting, 'AWAITING_CONFIRM'],
    ];
    for (const [m, state] of all) {
      expect(m.state).toBe(state);
      g(m, 'DISENGAGE', 3000, { inZone: false, confidence: 0 });
      expect(m.state).toBe('LOCKED');
    }
  });
  it('ST-13 confirm while not awaiting is ignored', () => {
    const m = engaged();
    expect(m.send({ type: 'CONFIRM', now: 2000 })).toBeNull();
    expect(m.state).toBe('ENGAGED');
  });
  it('held palm does not toggle twice; a second hold locks', () => {
    const m = new SafetyGuard();
    for (let t = 0; t <= 4000; t += 100) g(m, 'PALM', t);
    expect(m.state).toBe('ENGAGED');
    g(m, null, 4100);
    g(m, 'PALM', 4200);
    g(m, 'PALM', 5200);
    expect(m.state).toBe('LOCKED');
  });
  it('a moving palm never engages; a swipe needs no hold', () => {
    const m = new SafetyGuard();
    for (let t = 0; t <= 2000; t += 100) g(m, 'PALM', t, { moving: true });
    expect(m.state).not.toBe('ENGAGED');
    expect(g(engaged(), 'SERIES_NEXT', 2000)?.type).toBe('execute');
  });
  it('zone test', () => {
    expect(inZone({ x: 0.5, y: 0.5 })).toBe(true);
    expect(inZone({ x: 0.1, y: 0.5 })).toBe(false);
  });
});
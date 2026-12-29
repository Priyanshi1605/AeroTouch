import { assign, createActor, setup } from 'xstate';
import { SAFETY_CONFIG as cfg } from '../config';

export type Intent =
  | 'PALM' // open palm: hold to engage or disengage
  | 'ENGAGE'
  | 'DISENGAGE'
  | 'SCROLL_NEXT' | 'SCROLL_PREV' | 'ZOOM_IN' | 'ZOOM_OUT' | 'PAN'
  | 'SERIES_NEXT' | 'SERIES_PREV'
  | 'RESET_VIEW' | 'CLOSE_STUDY'
  | 'CONFIRM' | 'CANCEL';

// Every event carries the time, so tests can use any "clock" they like
export type SafetyEvent =
  | { type: 'GESTURE'; intent: Intent | null; inZone: boolean; confidence: number; moving?: boolean; now: number }
  | { type: 'HAND_LOST'; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'CONFIRM'; now: number }
  | { type: 'CANCEL'; now: number };

export interface Decision {
  type: 'execute' | 'blocked' | 'ask_confirm' | 'cancelled';
  intent: Intent;
  reason?: 'not_engaged' | 'outside_zone' | 'low_confidence' | 'hold_too_short' | 'cooldown';
}

interface Context {
  held: Intent | null;
  heldSince: number;
  palmUsed: boolean; // a palm must be released before it counts again
  lostSince: number | null;
  lastActivity: number;
  cooldownStart: number;
  pending: Intent | null;
  pendingSince: number;
  decision: Decision | null;
}

type GestureEvent = Extract<SafetyEvent, { type: 'GESTURE' }>;

const RISKY: Intent[] = ['RESET_VIEW', 'CLOSE_STUDY'];
const INSTANT: Intent[] = ['SERIES_NEXT', 'SERIES_PREV']; // swipes cannot be held

const heldFor = (c: Context, e: { now: number }) => e.now - c.heldSince;
const usable = (e: GestureEvent) => e.inZone && e.confidence >= cfg.minConfidence;

const palmHeld = (c: Context, e: GestureEvent) =>
  e.intent === 'PALM' && usable(e) && !c.palmUsed && heldFor(c, e) >= cfg.engageHoldMs;

const isAction = (i: Intent | null): i is Intent =>
  i !== null && !['PALM', 'ENGAGE', 'DISENGAGE', 'CONFIRM', 'CANCEL'].includes(i);

/** Guards 2 to 4: zone, confidence, hold time. */
function problem(c: Context, e: GestureEvent): Decision['reason'] | null {
  if (!e.inZone) return 'outside_zone';
  if (e.confidence < cfg.minConfidence) return 'low_confidence';
  if (!INSTANT.includes(e.intent!) && heldFor(c, e) < cfg.actionHoldMs) return 'hold_too_short';
  return null;
}

const base = setup({ types: { context: {} as Context, events: {} as SafetyEvent } });

// Remember which gesture is being held, and since when
const track = base.assign(({ context, event }) => {
  if (event.type !== 'GESTURE') return {};
  const restart = event.intent !== context.held || event.moving === true || !usable(event);
  return {
    held: event.intent,
    heldSince: restart ? event.now : context.heldSince,
    palmUsed: event.intent === 'PALM' ? context.palmUsed : false,
    lostSince: null,
  };
});

const lose = assign<Context, SafetyEvent, undefined, SafetyEvent, never>(({ context, event }) => ({
  held: null,
  palmUsed: false,
  lostSince: context.lostSince ?? event.now,
}));

const decide = (type: Decision['type'], intent: Intent, reason?: Decision['reason']) => ({
  decision: { type, intent, reason } as Decision,
});

const engage = base.assign(({ event }) => ({
  palmUsed: true,
  lastActivity: event.now,
  lostSince: null,
}));

const block = (reason?: Decision['reason']) =>
  base.assign(({ context, event }) => {
    const e = event as GestureEvent;
    if (!isAction(e.intent)) return {};
    return decide('blocked', e.intent, reason ?? problem(context, e)!);
  });

const execute = base.assign(({ context, event }) => ({
  ...decide('execute', (event as GestureEvent).intent ?? context.pending!),
  lastActivity: event.now,
  cooldownStart: event.now,
}));

const confirm = base.assign(({ context, event }) => ({
  ...decide('execute', context.pending!),
  pending: null,
  lastActivity: event.now,
  cooldownStart: event.now,
}));

const cancel = base.assign(({ context }) => ({
  ...decide('cancelled', context.pending!),
  pending: null,
}));

const answer = (c: Context, e: GestureEvent, wanted: Intent) =>
  e.intent === wanted && problem(c, e) === null;

export const safetyMachine = base.createMachine({
  id: 'safety',
  initial: 'LOCKED',
  context: {
    held: null, heldSince: 0, palmUsed: false, lostSince: null,
    lastActivity: 0, cooldownStart: 0, pending: null, pendingSince: 0, decision: null,
  },
  // Stopping must work from every state, with no other checks
  on: {
    GESTURE: {
      guard: ({ event }) => event.intent === 'DISENGAGE',
      target: '.LOCKED',
      actions: assign({ pending: null }),
    },
  },
  states: {
    LOCKED: {
      on: {
        GESTURE: [
          { guard: ({ event }) => event.intent === 'DISENGAGE', actions: track },
          { guard: ({ event }) => event.intent === 'ENGAGE', target: 'ENGAGED', actions: [track, engage] },
          {
            guard: ({ context, event }) => event.intent === 'PALM' && usable(event) && !context.palmUsed,
            target: 'ARMING',
            actions: track,
          },
          { actions: [track, block('not_engaged')] },
        ],
        HAND_LOST: { actions: lose },
      },
    },
    ARMING: {
      on: {
        GESTURE: [
          { guard: ({ event }) => event.intent === 'DISENGAGE', target: 'LOCKED' },
          {
            // track has not run yet, so also check this frame is still a still palm
            guard: ({ context, event }) => palmHeld(context, event) && !event.moving,
            target: 'ENGAGED',
            actions: [track, engage],
          },
          { guard: ({ event }) => event.intent === 'PALM' && usable(event), actions: track },
          { target: 'LOCKED', actions: track },
        ],
        HAND_LOST: { target: 'LOCKED', actions: lose },
      },
    },
    ENGAGED: {
      on: {
        GESTURE: [
          { guard: ({ event }) => event.intent === 'DISENGAGE', target: 'LOCKED', actions: track },
          {
            guard: ({ context, event }) => context.held === 'PALM' && palmHeld(context, event) && !event.moving,
            target: 'LOCKED',
            actions: [track, assign({ palmUsed: true })],
          },
          {
            // same gesture still held, or a swipe
            guard: ({ context, event }) =>
              isAction(event.intent) && RISKY.includes(event.intent) &&
              context.held === event.intent && problem(context, event) === null,
            target: 'AWAITING_CONFIRM',
            actions: [
              assign(({ event }) => {
                const e = event as GestureEvent;
                return { ...decide('ask_confirm', e.intent!), pending: e.intent, pendingSince: e.now };
              }),
              track,
            ],
          },
          {
            guard: ({ context, event }) =>
              isAction(event.intent) && problem(context, event) === null &&
              (context.held === event.intent || INSTANT.includes(event.intent)),
            target: 'COOLDOWN',
            actions: [execute, track],
          },
          {
            guard: ({ context, event }) => isAction(event.intent) && context.held !== event.intent,
            actions: [track, block()],
          },
          { actions: [block(), track] },
        ],
        HAND_LOST: { actions: lose },
        TICK: {
          guard: ({ context, event }) =>
            (context.lostSince !== null && event.now - context.lostSince >= cfg.handLostMs) ||
            event.now - context.lastActivity >= cfg.idleLockMs,
          target: 'LOCKED',
        },
      },
    },
    COOLDOWN: {
      on: {
        GESTURE: [
          { guard: ({ event }) => event.intent === 'DISENGAGE', target: 'LOCKED', actions: track },
          {
            guard: ({ context, event }) => context.held === 'PALM' && palmHeld(context, event) && !event.moving,
            target: 'LOCKED',
            actions: [track, assign({ palmUsed: true })],
          },
          { actions: [track, block('cooldown')] },
        ],
        HAND_LOST: { actions: lose },
        TICK: {
          guard: ({ context, event }) => event.now - context.cooldownStart >= cfg.cooldownMs,
          target: 'ENGAGED',
        },
      },
    },
    AWAITING_CONFIRM: {
      on: {
        CONFIRM: { target: 'COOLDOWN', actions: confirm },
        CANCEL: { target: 'ENGAGED', actions: cancel },
        GESTURE: [
          { guard: ({ event }) => event.intent === 'DISENGAGE', target: 'LOCKED', actions: assign({ pending: null }) },
          {
            guard: ({ context, event }) => context.held === 'CONFIRM' && answer(context, event, 'CONFIRM'),
            target: 'COOLDOWN',
            actions: [confirm, track],
          },
          {
            // thumbs down, or any other action held on purpose, cancels
            guard: ({ context, event }) =>
              event.intent !== null && event.intent !== context.pending && event.intent !== 'CONFIRM' &&
              context.held === event.intent && problem(context, event) === null,
            target: 'ENGAGED',
            actions: [cancel, track],
          },
          { actions: track },
        ],
        HAND_LOST: { actions: lose },
        TICK: {
          guard: ({ context, event }) => event.now - context.pendingSince > cfg.confirmWindowMs,
          target: 'ENGAGED',
          actions: cancel,
        },
      },
    },
  },
});

export type SafetyState = 'LOCKED' | 'ARMING' | 'ENGAGED' | 'COOLDOWN' | 'AWAITING_CONFIRM';

/** The only thing the rest of the app needs to use. */
export class SafetyGuard {
  private actor = createActor(safetyMachine).start();

  get state(): SafetyState {
    return this.actor.getSnapshot().value as SafetyState;
  }

  /** How full the progress ring is, 0 to 1. */
  progress(now: number): number {
    if (this.state !== 'ARMING') return 0;
    return Math.min(1, (now - this.actor.getSnapshot().context.heldSince) / cfg.engageHoldMs);
  }

  send(event: SafetyEvent): Decision | null {
    const before = this.actor.getSnapshot().context.decision;
    this.actor.send({ type: 'TICK', now: event.now }); // apply timeouts first
    if (event.type !== 'TICK') this.actor.send(event);
    const after = this.actor.getSnapshot().context.decision;
    return after === before ? null : after;
  }
}
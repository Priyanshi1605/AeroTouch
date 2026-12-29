import type { Decision, SafetyState } from '../safety/machine';

const COLOURS: Record<SafetyState, string> = {
  LOCKED: '#c62828',
  ARMING: '#ff8f00',
  ENGAGED: '#2e7d32',
  COOLDOWN: '#1565c0',
  AWAITING_CONFIRM: '#6a1b9a',
};

export class Hud {
  private el = document.createElement('div');
  private last = '';
  private blocked = '';

  constructor() {
    this.el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:10;padding:12px 18px;border-radius:8px;' +
      'color:#fff;font:bold 22px sans-serif;white-space:pre;';
    document.body.appendChild(this.el);
  }

  update(state: SafetyState, decision: Decision | null): void {
    if (decision?.type === 'blocked') this.blocked = `blocked: ${decision.intent} (${decision.reason})`;
    else if (decision) this.last = `${decision.type}: ${decision.intent}`;

    const prompt = state === 'AWAITING_CONFIRM' ? 'Thumbs up = yes, thumbs down = no' : '';
    this.el.style.background = COLOURS[state];
    this.el.textContent = [state, prompt, this.last, this.blocked].filter(Boolean).join('\n');
  }
}
/**
 * SillyCore — Shared Cross-Module Event Bus
 * Enables clean communication across all 10 modules without tight coupling.
 *
 * Standard events:
 * - 'chat:changed'         { chatId, characterId, characterName }
 * - 'turn:received'        { chatId, messageId, swipeId, text, isUser }
 * - 'turn:swiped'          { chatId, messageId, swipeId }
 * - 'turn:deleted'         { chatId, messageId }
 * - 'module:toggled'       { moduleId, enabled, mode }
 * - 'piggyback:parsed'     { chatId, messageId, swipeId, payload }
 * - 'timeline:dateChanged' { storyDate, storyTime, location }
 * - 'timeline:memoryAdded' { anchor }
 * - 'relations:levelUp'    { npc, axis, value }
 * - 'director:timeskip'    { deltaText, newDate, narration }
 * - 'npc:published'        { npc, targets }
 * - 'storage:modeChanged'  { mode }
 * - 'injection:updated'    { moduleId, tokens, totalTokens }
 */

class SillyCoreEventBus {
  constructor() {
    this._listeners = new Map();
    this._history = [];
    this._maxHistory = 40;
  }

  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  once(event, handler) {
    const wrapped = (payload) => {
      this.off(event, wrapped);
      handler(payload);
    };
    return this.on(event, wrapped);
  }

  off(event, handler) {
    const set = this._listeners.get(event);
    if (set) {
      set.delete(handler);
      if (set.size === 0) this._listeners.delete(event);
    }
  }

  emit(event, payload = {}) {
    this._history.push({
      event,
      timestamp: Date.now(),
      summary: typeof payload === 'object' && payload !== null ? Object.keys(payload) : [],
    });
    if (this._history.length > this._maxHistory) {
      this._history.shift();
    }

    const set = this._listeners.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[SillyCore EventBus] Error in listener for "${event}":`, err);
      }
    }
  }

  getRecentEvents(limit = 15) {
    return this._history.slice(-limit).reverse();
  }

  clearAll() {
    this._listeners.clear();
  }
}

export const eventBus = new SillyCoreEventBus();

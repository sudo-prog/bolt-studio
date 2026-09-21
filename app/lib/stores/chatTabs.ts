import { map } from 'nanostores';
import type { Message } from 'ai';

export interface ChatTab {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  provider: string;
  previewUrl?: string;
}

export interface ChatTabsState {
  tabs: ChatTab[];
  activeTabId: string | null;
}

const initial: ChatTabsState = { tabs: [], activeTabId: null };

export const chatTabsStore = map<ChatTabsState>(initial);

export function addTab(tab: Partial<ChatTab>): ChatTab {
  const newTab: ChatTab = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    title: tab.title || `Chat ${chatTabsStore.get().tabs.length + 1}`,
    messages: tab.messages || [],
    model: tab.model || 'auto/coding:free',
    provider: tab.provider || 'omniroute',
    previewUrl: tab.previewUrl,
  };
  const state = chatTabsStore.get();
  const tabs = [...state.tabs, newTab];
  chatTabsStore.setKey('tabs', tabs);

  if (!state.activeTabId || state.tabs.length === 0) {
    chatTabsStore.setKey('activeTabId', newTab.id);
  }

  return newTab;
}

export function switchTab(id: string) {
  chatTabsStore.setKey('activeTabId', id);
}

export function removeTab(id: string) {
  const state = chatTabsStore.get();
  const tabs = state.tabs.filter((t) => t.id !== id);
  const newActiveId = state.activeTabId === id ? (tabs[0]?.id ?? null) : state.activeTabId;
  chatTabsStore.setKey('tabs', tabs);
  chatTabsStore.setKey('activeTabId', newActiveId);
}

export function updateTabMessages(id: string, messages: Message[]) {
  const state = chatTabsStore.get();
  const tabs = state.tabs.map((t) => (t.id === id ? { ...t, messages } : t));
  chatTabsStore.setKey('tabs', tabs);
}

export function updateTabPreview(id: string, url: string | undefined) {
  const state = chatTabsStore.get();
  const tabs = state.tabs.map((t) => (t.id === id ? { ...t, previewUrl: url } : t));
  chatTabsStore.setKey('tabs', tabs);
}

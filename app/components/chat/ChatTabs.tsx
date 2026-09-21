import React from 'react';
import { useStore } from '@nanostores/react';
import { classNames } from '~/utils/classNames';
import { chatTabsStore, switchTab, removeTab } from '~/lib/stores/chatTabs';

export const ChatTabs: React.FC = () => {
  const state = useStore(chatTabsStore);
  const { tabs, activeTabId } = state;

  if (!tabs || tabs.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-4 pt-2 overflow-x-auto scrollbar-thin">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={classNames(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-sm whitespace-nowrap cursor-pointer transition-all',
            activeTabId === tab.id
              ? 'bg-bolt-elements-background-depth-1 border-b-2 border-bolt-elements-accent text-bolt-elements-textPrimary'
              : 'bg-bolt-elements-background-depth-2 text-bolt-elements-textSecondary hover:text-bolt-elements-textPrimary',
          )}
          onClick={() => switchTab(tab.id)}
        >
          <span className="truncate max-w-[120px]">{tab.title}</span>
          {tabs.length > 1 && (
            <button
              className="hover:text-bolt-elements-textPrimary"
              onClick={(e) => {
                e.stopPropagation();
                removeTab(tab.id);
              }}
            >
              <span className="i-ph:x text-xs" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

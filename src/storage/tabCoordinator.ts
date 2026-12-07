/**
 * Advisory multi-tab UI refresh notifier via BroadcastChannel.
 * Authority: ARCHITECTURE.md §5; TEST_PLAN.md TC-011.
 *
 * IMPORTANT: Inter-tab messaging ONLY prompts other open tabs to reload fresh data.
 * It is NOT a concurrency guarantee — real conflict prevention lives inside
 * IndexedDbPlannerRepository transactional localVersion checks.
 */

export type TabMessage =
  | {
      type: 'DATA_CHANGED';
      workspaceId: string;
      senderId: string;
      timestamp: string;
    }
  | {
      type: 'WORKSPACES_CHANGED';
      senderId: string;
      timestamp: string;
    };

const CHANNEL_NAME = 'yompaa-local-sync-v1';

export class TabCoordinator {
  private readonly senderId: string;
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(msg: TabMessage) => void>();

  constructor() {
    this.senderId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    if (typeof globalThis.BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event: MessageEvent<TabMessage>) => {
          const msg = event.data;
          if (!msg || msg.senderId === this.senderId) return;
          for (const listener of this.listeners) {
            listener(msg);
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  subscribe(listener: (msg: TabMessage) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notifyWorkspaceChanged(workspaceId: string): void {
    if (!this.channel) return;
    try {
      const msg: TabMessage = {
        type: 'DATA_CHANGED',
        workspaceId,
        senderId: this.senderId,
        timestamp: new Date().toISOString(),
      };
      this.channel.postMessage(msg);
    } catch {
      // Advisory only; never fail a committed write due to BroadcastChannel
    }
  }

  notifyWorkspacesListChanged(): void {
    if (!this.channel) return;
    try {
      const msg: TabMessage = {
        type: 'WORKSPACES_CHANGED',
        senderId: this.senderId,
        timestamp: new Date().toISOString(),
      };
      this.channel.postMessage(msg);
    } catch {
      // Advisory only
    }
  }

  close(): void {
    this.listeners.clear();
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }
}

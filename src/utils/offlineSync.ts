/**
 * DARZZY Offline Sync Queue
 * Enables offline use without internet and automatically syncs pending actions when online.
 */

import { supabase } from '../lib/supabase';

export interface OfflineAction {
  id: string;
  type: 'order' | 'payment' | 'customer' | 'inventory_adjustment' | 'pos_sale';
  businessId: string;
  payload: any;
  createdAt: string;
}

const OFFLINE_QUEUE_KEY = 'darzzy_offline_action_queue_v1';

const isValidUuid = (val?: string): boolean => {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
};

export const getOfflineQueue = (businessId?: string | null): OfflineAction[] => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
    if (businessId) {
      return queue.filter((item) => item.businessId === businessId);
    }
    return queue;
  } catch {
    return [];
  }
};

export const saveOfflineQueue = (queue: OfflineAction[]) => {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to persist offline queue:', e);
  }
};

export const enqueueOfflineAction = (action: Omit<OfflineAction, 'id' | 'createdAt'>): OfflineAction => {
  const item: OfflineAction = {
    ...action,
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
  queue.push(item);
  saveOfflineQueue(queue);
  window.dispatchEvent(new CustomEvent('darzzy_offline_queue_updated', { detail: { count: queue.length } }));
  return item;
};

export const clearSyncedAction = (actionId: string) => {
  const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
  const updated = queue.filter((a) => a.id !== actionId);
  saveOfflineQueue(updated);
  window.dispatchEvent(new CustomEvent('darzzy_offline_queue_updated', { detail: { count: updated.length } }));
};

export const clearOfflineQueueForCustomer = (customerId: string) => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
    const updated = queue.filter((a) => {
      if (a.type === 'customer' && (a.payload?.id === customerId || a.payload?.customerId === customerId)) return false;
      if (a.payload?.customer_id === customerId || a.payload?.customerId === customerId) return false;
      return true;
    });
    saveOfflineQueue(updated);
    window.dispatchEvent(new CustomEvent('darzzy_offline_queue_updated', { detail: { count: updated.length } }));
  } catch {}
};

export const clearOfflineQueueForOrder = (orderId: string) => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
    const updated = queue.filter((a) => {
      if (a.type === 'order' && (a.payload?.id === orderId || a.payload?.orderId === orderId)) return false;
      if (a.payload?.order_id === orderId || a.payload?.orderId === orderId) return false;
      return true;
    });
    saveOfflineQueue(updated);
    window.dispatchEvent(new CustomEvent('darzzy_offline_queue_updated', { detail: { count: updated.length } }));
  } catch {}
};

export const clearAllOfflineQueue = () => {
  try {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
    window.dispatchEvent(new CustomEvent('darzzy_offline_queue_updated', { detail: { count: 0 } }));
  } catch {}
};

export const processOfflineSync = async (targetBusinessId?: string | null): Promise<{ synced: number; failed: number }> => {
  if (!navigator.onLine || !supabase) {
    return { synced: 0, failed: 0 };
  }

  const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
  const queue: OfflineAction[] = raw ? JSON.parse(raw) : [];
  if (queue.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    // If targetBusinessId is specified, only sync items belonging to this business to avoid RLS permission errors
    if (targetBusinessId && item.businessId && item.businessId !== targetBusinessId) {
      continue;
    }

    try {
      // Validate business ID format before sending to Postgres
      if (!isValidUuid(item.businessId)) {
        console.warn('Skipping offline sync item with invalid business UUID:', item);
        clearSyncedAction(item.id);
        continue;
      }

      const payload = { ...item.payload };

      // Ensure item has a valid UUID for postgres primary key
      if (payload.id && !isValidUuid(payload.id)) {
        payload.id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : payload.id;
      }

      if (item.type === 'customer') {
        const { error } = await supabase.from('customers').upsert(payload, { onConflict: 'id' });
        if (error) throw error;
      } else if (item.type === 'order') {
        if (!isValidUuid(payload.customer_id)) {
          // If customer_id is not a valid uuid, skip to prevent foreign key errors
          console.warn('Skipping order with invalid customer UUID reference:', payload);
          clearSyncedAction(item.id);
          continue;
        }
        const { error } = await supabase.from('orders').upsert(payload, { onConflict: 'id' });
        if (error) throw error;
      } else if (item.type === 'payment') {
        if (!isValidUuid(payload.order_id) || !isValidUuid(payload.customer_id)) {
          console.warn('Skipping payment with invalid FK references:', payload);
          clearSyncedAction(item.id);
          continue;
        }
        const { error } = await supabase.from('payments').upsert(payload, { onConflict: 'id' });
        if (error) throw error;
      } else if (item.type === 'inventory_adjustment') {
        const { error } = await supabase.from('inventory_items').update(payload).eq('id', payload.id);
        if (error) throw error;
      }

      clearSyncedAction(item.id);
      synced++;
    } catch (err) {
      console.warn('Failed to sync offline item:', item.id, err);
      failed++;
    }
  }

  return { synced, failed };
};

"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getErpApi, getErrorMessage } from "../lib/erp-api";
import { businessLists } from "./business-list-data";

export type BusinessListSnapshot = {
  items: string[];
  records: BusinessListRecord[];
  error: string | null;
  loading: boolean;
};

export type BusinessListRecord = {
  id?: number;
  name: string;
  phone?: string;
  address?: string;
  email?: string;
  unit?: string;
  unitPrice?: number;
  isCash?: boolean | number;
};

const listIdMap: Record<string, "suppliers" | "expenseCategories" | "products" | "services" | "paymentMethods"> = {
  suppliers: "suppliers",
  "expense-categories": "expenseCategories",
  products: "products",
  services: "services",
  "payment-methods": "paymentMethods",
};

const snapshotCache = new Map<string, BusinessListSnapshot>();
const serverSnapshots = new Map(
  businessLists.map((list) => [list.id, { items: list.items, records: [], error: null, loading: true } satisfies BusinessListSnapshot]),
);
const listeners = new Set<() => void>();
let recordsByList: Record<string, BusinessListRecord[]> = {};
let loadPromise: Promise<void> | null = null;

const notify = () => listeners.forEach((listener) => listener());
const subscribe = (callback: () => void) => {
  listeners.add(callback);
  return () => listeners.delete(callback);
};

const readSnapshot = (id: string) => snapshotCache.get(id) ?? serverSnapshots.get(id) ?? {
  items: [],
  records: [],
  error: "This business list is not available.",
  loading: false,
};

function mapBusinessLists(lists: Awaited<ReturnType<ReturnType<typeof getErpApi>["getBusinessLists"]>>) {
  return {
    suppliers: lists.suppliers,
    "expense-categories": lists.expenseCategories,
    products: lists.products,
    services: lists.services,
    "payment-methods": lists.paymentMethods,
  } satisfies Record<string, BusinessListRecord[]>;
}

async function loadBusinessLists() {
  if (!loadPromise) {
    loadPromise = getErpApi().getBusinessLists()
      .then((lists) => {
        recordsByList = mapBusinessLists(lists);
        for (const [id, records] of Object.entries(recordsByList)) {
          snapshotCache.set(id, { items: records.map((record) => record.name), records, error: null, loading: false });
        }
      })
      .catch((error: unknown) => {
        const message = getErrorMessage(error);
        for (const list of businessLists) {
          snapshotCache.set(list.id, { items: list.items, records: [], error: message, loading: false });
        }
      })
      .finally(notify);
  }
  return loadPromise;
}

export function useBusinessListSnapshot(id: string) {
  const getSnapshot = useCallback(() => readSnapshot(id), [id]);
  const getServerSnapshot = useCallback(
    () => serverSnapshots.get(id) ?? { items: [], records: [], error: null, loading: true },
    [id],
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    void loadBusinessLists();
  }, []);

  return snapshot;
}

export async function saveBusinessListEntries(id: string, items: BusinessListRecord[]) {
  const listId = listIdMap[id];
  if (!listId) throw new Error("This business list is not available.");
  await loadBusinessLists();

  const payload = {
    listId,
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      phone: item.phone,
      address: item.address,
      email: item.email,
      unit: item.unit ?? (listId === "services" ? "service" : "unit"),
      unitPrice: item.unitPrice ?? 0,
      isCash: item.isCash === true || item.isCash === 1,
    })),
  };
  const lists = await getErpApi().saveBusinessList(payload);
  recordsByList = mapBusinessLists(lists);
  for (const [listKey, records] of Object.entries(recordsByList)) {
    snapshotCache.set(listKey, { items: records.map((record) => record.name), records, error: null, loading: false });
  }
  notify();
}

import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  getMeta: (key: string): Promise<string | null> => ipcRenderer.invoke('db:getMeta', key),
  setMeta: (key: string, value: string): Promise<void> => ipcRenderer.invoke('db:setMeta', key, value),

  getCategories: (): Promise<unknown[]> => ipcRenderer.invoke('db:getCategories'),
  createCategory: (name: string): Promise<void> => ipcRenderer.invoke('db:createCategory', name),
  updateCategory: (id: number, name: string): Promise<void> => ipcRenderer.invoke('db:updateCategory', id, name),
  deleteCategory: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteCategory', id),
  moveCategory: (id: number, direction: 'up' | 'down'): Promise<void> =>
    ipcRenderer.invoke('db:moveCategory', id, direction),

  createTask: (params: unknown): Promise<void> => ipcRenderer.invoke('db:createTask', params),
  updateTask: (id: number, patch: unknown): Promise<void> => ipcRenderer.invoke('db:updateTask', id, patch),
  strikeTask: (id: number, date: string): Promise<void> => ipcRenderer.invoke('db:strikeTask', id, date),
  unstrikeTask: (id: number): Promise<void> => ipcRenderer.invoke('db:unstrikeTask', id),
  unarchiveTask: (id: number): Promise<void> => ipcRenderer.invoke('db:unarchiveTask', id),
  deleteTask: (id: number): Promise<void> => ipcRenderer.invoke('db:deleteTask', id),

  getActiveTasks: (): Promise<unknown[]> => ipcRenderer.invoke('db:getActiveTasks'),
  getTodayVisibleTasks: (date: string): Promise<unknown[]> => ipcRenderer.invoke('db:getTodayVisibleTasks', date),
  getArchivedTasks: (): Promise<unknown[]> => ipcRenderer.invoke('db:getArchivedTasks'),

  runDailyRollover: (date: string): Promise<void> => ipcRenderer.invoke('db:runDailyRollover', date),
  updateSettlementSnapshots: (date: string): Promise<void> => ipcRenderer.invoke('db:updateSettlementSnapshots', date),
  getSettlement: (periodType: string, periodKey: string): Promise<unknown> =>
    ipcRenderer.invoke('db:getSettlement', periodType, periodKey),
  getSettlementHistory: (periodType: string, limit: number): Promise<unknown[]> =>
    ipcRenderer.invoke('db:getSettlementHistory', periodType, limit),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;

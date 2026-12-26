import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import * as db from './database';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

function registerIpcHandlers() {
  // Meta
  ipcMain.handle('db:getMeta', (_e, key: string) => db.getMeta(key));
  ipcMain.handle('db:setMeta', (_e, key: string, value: string) => db.setMeta(key, value));

  // Categories
  ipcMain.handle('db:getCategories', () => db.getCategories());
  ipcMain.handle('db:createCategory', (_e, name: string) => db.createCategory(name));
  ipcMain.handle('db:updateCategory', (_e, id: number, name: string) => db.updateCategory(id, name));
  ipcMain.handle('db:deleteCategory', (_e, id: number) => db.deleteCategory(id));
  ipcMain.handle('db:moveCategory', (_e, id: number, direction: 'up' | 'down') => db.moveCategory(id, direction));

  // Tasks
  ipcMain.handle('db:createTask', (_e, params: db.CreateTaskParams) => db.createTask(params));
  ipcMain.handle('db:updateTask', (_e, id: number, patch: db.UpdateTaskPatch) => db.updateTask(id, patch));
  ipcMain.handle('db:strikeTask', (_e, id: number, date: string) => db.strikeTask(id, date));
  ipcMain.handle('db:unstrikeTask', (_e, id: number) => db.unstrikeTask(id));
  ipcMain.handle('db:unarchiveTask', (_e, id: number) => db.unarchiveTask(id));
  ipcMain.handle('db:deleteTask', (_e, id: number) => db.deleteTask(id));

  // Queries
  ipcMain.handle('db:getActiveTasks', () => db.getActiveTasks());
  ipcMain.handle('db:getTodayVisibleTasks', (_e, date: string) => db.getTodayVisibleTasks(date));
  ipcMain.handle('db:getArchivedTasks', () => db.getArchivedTasks());

  // Rollover & settlement
  ipcMain.handle('db:runDailyRollover', (_e, date: string) => db.runDailyRollover(date));
  ipcMain.handle('db:updateSettlementSnapshots', (_e, date: string) => db.updateSettlementSnapshots(date));
  ipcMain.handle('db:getSettlement', (_e, periodType: string, periodKey: string) =>
    db.getSettlement(periodType as 'day' | 'week' | 'month', periodKey)
  );
  ipcMain.handle('db:getSettlementHistory', (_e, periodType: string, limit: number) =>
    db.getSettlementHistory(periodType as 'day' | 'week' | 'month', limit)
  );
}

app.whenReady().then(async () => {
  await db.initDatabase();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

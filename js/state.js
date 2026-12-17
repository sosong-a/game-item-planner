/**
 * アプリ全体で共有する状態・定数管理
 */
export const LOCAL_STORAGE_ROWS_KEY = 'rpgQuotaGoals_v1';
export const LEGACY_STORAGE_KEY = 'rpgQuotaCachedRows_v1';
export const SCRIPT_MODE_STORAGE_KEY = 'rpgQuotaScriptMode';

export const state = {
    goalRows: [],
    pendingDeleteIndex: null,
    pendingBulkMode: null,
    selectedRowIndices: new Set(),
    activeDetailRowIndex: null,
    // 初期表示は常に通常数値（raw）から開始する
    unitDisplayMode: 'raw',
    scriptMode: localStorage.getItem(SCRIPT_MODE_STORAGE_KEY) || 'kanji',
    activeCalendarTarget: null,
    calendarViewYear: new Date().getFullYear(),
    calendarViewMonth: new Date().getMonth(),
    hasUnsavedDetailChanges: false,
    detailFieldBackup: {}
};

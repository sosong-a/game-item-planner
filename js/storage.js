/**
 * localStorage 永続化・JSON エクスポート／インポート
 */
import { state, LOCAL_STORAGE_ROWS_KEY, LEGACY_STORAGE_KEY } from './state.js';
import { formatDateForInput, showToast, updateSyncBadge } from './utils.js';

/**
 * localStorage へ目標リストを保存
 */
export function saveGoalsToLocalStorage() {
    const isKanji = state.scriptMode === 'kanji';
    try {
        localStorage.setItem(LOCAL_STORAGE_ROWS_KEY, JSON.stringify(state.goalRows));
        const nowStr = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const syncLabel = document.getElementById('lastSyncedLabel');
        if (syncLabel) {
            syncLabel.innerHTML = isKanji
                ? `<span class="text-emerald-400">●</span> <span>最終保存: ${nowStr}</span>`
                : `<span class="text-emerald-400">●</span> <span>さいしゅうほぞん: ${nowStr}</span>`;
        }
        updateSyncBadge('ok', isKanji ? 'ローカル保存 ON' : 'ローカルほぞん ON');
        return true;
    } catch (e) {
        console.error('localStorage保存エラー:', e);
        updateSyncBadge('error', isKanji ? '保存容量エラー' : 'ほぞんエラー');
        showToast(isKanji ? 'ブラウザへの保存に失敗しました（容量上限など）' : 'ブラウザへの ほぞんに しっぱいしました', 'error');
        return false;
    }
}

/**
 * localStorage から目標リストを読み込み（旧キーからの移行にも対応）
 */
export function loadGoalsFromLocalStorage() {
    try {
        let raw = localStorage.getItem(LOCAL_STORAGE_ROWS_KEY);
        if (!raw) {
            const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
            if (legacyRaw) {
                raw = legacyRaw;
                localStorage.setItem(LOCAL_STORAGE_ROWS_KEY, legacyRaw);
            }
        }
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {
        console.error('localStorage読み込みエラー:', e);
    }
    return [];
}

/**
 * バックアップ用 JSON エクスポート
 */
export function exportLocalDataJson() {
    const isKanji = state.scriptMode === 'kanji';
    try {
        const blob = new Blob([JSON.stringify(state.goalRows, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quest-quota-backup-${formatDateForInput(new Date())}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast(isKanji ? 'バックアップファイルを保存しました' : 'バックアップファイルを ほぞんしました', 'success');
    } catch (e) {
        showToast(isKanji ? 'エクスポートに失敗しました' : 'エクスポートに しっぱいしました', 'error');
    }
}

/**
 * バックアップ用 JSON インポート
 */
export function importLocalDataJson(event, onImported) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const isKanji = state.scriptMode === 'kanji';
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const parsed = JSON.parse(String(e.target.result));
            if (!Array.isArray(parsed)) throw new Error('Invalid format');
            state.goalRows = parsed;
            saveGoalsToLocalStorage();
            if (onImported) onImported();
            showToast(isKanji ? `${state.goalRows.length} 件のデータを復元しました！` : `${state.goalRows.length} けんの データを ふくげんしました！`, 'success');
        } catch (err) {
            showToast(isKanji ? 'JSONファイルの形式が正しくありません' : 'JSONファイルの けいしきが ただしくありません', 'error');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

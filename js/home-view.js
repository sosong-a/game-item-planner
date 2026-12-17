/**
 * ホーム画面（目標設定フォーム・ノルマ計算・目標一覧・削除モーダル）
 */
import { state } from './state.js';
import {
    parseGameNumber,
    formatGameNumber,
    escapeHtml,
    formatDateForInput,
    normalizeDateStr,
    formatJapaneseDate,
    buildDateRangeArray,
    getRankBadgeInfo,
    getProgressColorTheme,
    showToast
} from './utils.js';
import { t } from './i18n.js';
import { saveGoalsToLocalStorage } from './storage.js';

let onOpenDetailCallback = null;

export function setHomeOpenDetailCallback(cb) {
    onOpenDetailCallback = cb;
}

/**
 * 作成フォームの記録モード切り替え（daily: 獲得数を入力 / total: 総所持数から逆算）
 */
export function selectFormRecordMode(mode) {
    const modeInput = document.getElementById('recordModeInput');
    if (modeInput) modeInput.value = mode;

    const btnDaily = document.getElementById('modeBtnDaily');
    const btnTotal = document.getElementById('modeBtnTotal');
    if (!btnDaily || !btnTotal) return;

    if (mode === 'total') {
        btnTotal.className = 'px-3 py-2 rounded-md border-2 border-cyan-400 bg-cyan-400/20 text-cyan-300 text-xs font-bold text-left transition-colors tap-bounce';
        btnDaily.className = 'px-3 py-2 rounded-md border-2 border-white/50 bg-black text-slate-300 hover:border-amber-400 text-xs font-bold text-left transition-colors tap-bounce';
    } else {
        btnDaily.className = 'px-3 py-2 rounded-md border-2 border-amber-400 bg-amber-400/20 text-amber-300 text-xs font-bold text-left transition-colors tap-bounce';
        btnTotal.className = 'px-3 py-2 rounded-md border-2 border-white/50 bg-black text-slate-300 hover:border-cyan-400 text-xs font-bold text-left transition-colors tap-bounce';
    }
}

export function updateDatePlaceholders() {
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    const startVal = startDateInput ? startDateInput.value : '';
    const endVal = endDateInput ? endDateInput.value : '';
    const startDisp = document.getElementById('startDateDisplay');
    const endDisp = document.getElementById('endDateDisplay');
    const openText = t('openCalendar');

    if (startDisp) {
        startDisp.textContent = startVal ? formatJapaneseDate(startVal) : openText;
        startDisp.className = startVal ? 'text-white font-bold' : 'text-slate-400';
    }
    if (endDisp) {
        endDisp.textContent = endVal ? formatJapaneseDate(endVal) : openText;
        endDisp.className = endVal ? 'text-white font-bold' : 'text-slate-400';
    }
}

export function initDefaultDates() {
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    if (startDateInput) startDateInput.value = '';
    if (endDateInput) endDateInput.value = '';
    updateDatePlaceholders();
}

export function calculateQuota() {
    const targetAmountInput = document.getElementById('targetAmountInput');
    const currentAmountInput = document.getElementById('currentAmountInput');
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');

    const target = Math.max(0, parseGameNumber(targetAmountInput.value));
    const current = Math.max(0, parseGameNumber(currentAmountInput.value));
    const remaining = Math.max(0, target - current);

    const startStr = startDateInput.value;
    const endStr = endDateInput.value;
    const isKanji = state.scriptMode === 'kanji';
    const uPiece = t('unitPiece');
    const uDay = t('unitDay');

    let diffDays = 1;
    if (startStr && endStr) {
        const start = new Date(startStr + 'T00:00:00');
        const end = new Date(endStr + 'T00:00:00');
        diffDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays < 1) diffDays = 1;
    }

    const dailyQuota = remaining === 0 ? 0 : Math.ceil(remaining / diffDays);
    const progressPct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
    const progTheme = getProgressColorTheme(progressPct);

    document.getElementById('resRemaining').textContent = formatGameNumber(remaining);
    document.getElementById('resDays').textContent = diffDays.toLocaleString('ja-JP');
    document.getElementById('resDailyQuota').textContent = formatGameNumber(dailyQuota);
    const resPctEl = document.getElementById('resProgressPercent');
    const resBarEl = document.getElementById('resProgressBar');
    resPctEl.textContent = `${progressPct.toFixed(1)}%`;
    resPctEl.className = `font-bold ${progTheme.textClass}`;
    resBarEl.className = `${progTheme.barClass} h-full transition-all duration-300`;
    resBarEl.style.width = `${progressPct}%`;

    const perRunEl = document.getElementById('resPerRunText');
    if (!startStr || !endStr) {
        perRunEl.textContent = isKanji ? '▶ カレンダーから開始日と終了日を選択してください' : '▶ カレンダーから かいしびと しゅうりょうびを えらんでください';
    } else if (target === 0) {
        perRunEl.textContent = isKanji ? '▶ 目標数と所持数を入力すると計算します' : '▶ もくひょうと しょじすうを いれると けいさんします';
    } else if (remaining === 0) {
        perRunEl.textContent = isKanji ? '★ 目標達成です！おめでとうございます！' : '★ もくひょう たっせいです！おめでとうございます！';
    } else {
        const fStart = formatJapaneseDate(startStr);
        const fEnd = formatJapaneseDate(endStr);
        perRunEl.textContent = isKanji
            ? `▶ ${fStart} 〜 ${fEnd} の ${diffDays}${uDay}間で、1日あたり ${formatGameNumber(dailyQuota)} ${uPiece}ずつ集めると達成できます！`
            : `▶ ${fStart} 〜 ${fEnd} の ${diffDays}${uDay}かんで、1にちあたり ${formatGameNumber(dailyQuota)} ${uPiece}ずつ あつめると たっせいできます！`;
    }

    return { target, current, remaining, startDate: startStr, endDate: endStr, diffDays, dailyQuota, progressPct: Number(progressPct.toFixed(1)) };
}

export function renderItemsList() {
    const container = document.getElementById('itemsListContainer');
    const rowCountEl = document.getElementById('rowCount');
    const bulkActionBar = document.getElementById('bulkActionBar');
    const quickJumpBar = document.getElementById('quickJumpBar');
    const quickJumpButtons = document.getElementById('quickJumpButtons');

    rowCountEl.textContent = state.goalRows.length;
    state.selectedRowIndices = new Set(Array.from(state.selectedRowIndices).filter(idx => idx >= 0 && idx < state.goalRows.length));

    if (state.goalRows.length === 0) {
        bulkActionBar.classList.add('hidden');
        quickJumpBar.classList.add('hidden');
        container.innerHTML = `
            <div class="text-center py-12 px-4 border-2 border-dashed border-white/40 rounded-md">
                <p class="text-sm font-bold text-amber-300 mb-1">▶ ${t('emptyListLine1')}</p>
                <p class="text-xs text-slate-300">${t('emptyListLine2')}</p>
            </div>
        `;
        return;
    }

    bulkActionBar.classList.remove('hidden');
    quickJumpBar.classList.remove('hidden');

    quickJumpButtons.innerHTML = state.goalRows.map((row, idx) => {
        const title = row[0] || `#${idx + 1}`;
        return `
            <button type="button" data-action="open-detail" data-index="${idx}"
                class="px-2.5 py-1 rounded-xs bg-black hover:bg-amber-400 text-white hover:text-black border border-white text-xs font-bold whitespace-nowrap transition-colors tap-bounce">
                ▶ ${escapeHtml(title)}
            </button>
        `;
    }).join('');

    container.innerHTML = state.goalRows.map((row, index) => {
        const name = row[0] || `#${index + 1}`;
        const target = parseGameNumber(row[1]);
        const current = parseGameNumber(row[2]);
        const endDate = normalizeDateStr(row[3]) || formatDateForInput(new Date());
        const isSelected = state.selectedRowIndices.has(index);

        let hasLoggedAnyDay = false;
        let loggedCount = 0;
        let loggedSum = 0;
        let itemStartDate = endDate;
        let itemBaseAmount = current;
        if (row[6]) {
            try {
                const parsed = JSON.parse(String(row[6]));
                if (parsed && typeof parsed === 'object') {
                    if (parsed.startDate) itemStartDate = normalizeDateStr(parsed.startDate) || endDate;
                    if (parsed.baseAmount !== undefined && String(parsed.baseAmount).trim() !== '') itemBaseAmount = parseGameNumber(parsed.baseAmount);
                    if (parsed.logs && typeof parsed.logs === 'object') {
                        const validEntries = Object.entries(parsed.logs)
                            .filter(([, v]) => v !== '' && v !== null && v !== undefined)
                            .sort(([d1], [d2]) => d1.localeCompare(d2));
                        hasLoggedAnyDay = validEntries.length > 0;
                        loggedCount = validEntries.length;
                        if (parsed.recordMode === 'total') {
                            let prevTot = itemBaseAmount;
                            loggedSum = validEntries.reduce((sum, [, v]) => {
                                const curTot = parseGameNumber(v);
                                const gained = Math.max(0, curTot - prevTot);
                                prevTot = curTot;
                                return sum + gained;
                            }, 0);
                        } else {
                            loggedSum = validEntries.reduce((sum, [, v]) => sum + parseGameNumber(v), 0);
                        }
                    }
                }
            } catch (e) {}
        }

        const todayStr = formatDateForInput(new Date());
        const endObj = new Date(endDate + 'T00:00:00');
        const todayObj = new Date(todayStr + 'T00:00:00');
        let diffDays = Math.floor((endObj - todayObj) / (1000 * 60 * 60 * 24)) + 1;
        if (diffDays < 1) diffDays = 1;

        const remaining = Math.max(0, target - current);
        const dailyQuota = remaining === 0 ? 0 : Math.ceil(remaining / diffDays);
        const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
        const cardProgTheme = getProgressColorTheme(pct);
        const isCompleted = remaining === 0 && target > 0;

        const totalPeriodDays = Math.max(1, buildDateRangeArray(itemStartDate, endDate).length);
        const initialRem = Math.max(0, target - itemBaseAmount);
        const expectedLogged = (initialRem / totalPeriodDays) * loggedCount;
        const loggedPacePct = !hasLoggedAnyDay ? 0 : (current >= target || expectedLogged <= 0) ? 100 : (loggedSum / expectedLogged) * 100;
        const rankInfo = getRankBadgeInfo(loggedPacePct, hasLoggedAnyDay);

        return `
            <div id="goal-card-${index}" class="rounded-md border-2 ${isSelected ? 'border-amber-400 bg-amber-400/10' : isCompleted ? 'border-emerald-400 bg-emerald-950/20' : 'border-white bg-black'} p-4 transition-all hover:border-amber-300">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-start space-x-3 min-w-0 flex-1">
                        <input type="checkbox" ${isSelected ? 'checked' : ''}
                            data-action="toggle-select" data-index="${index}"
                            class="mt-1 w-4 h-4 accent-amber-400 cursor-pointer shrink-0">
                        <div data-action="open-detail" data-index="${index}" class="min-w-0 flex-1 cursor-pointer group">
                            <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                <span class="px-1.5 py-0.5 text-[10px] font-bold border ${rankInfo.badgeClass}">${rankInfo.label}</span>
                                <span class="text-[10px] text-slate-400">${t('rankCriteriaHint')}</span>
                                ${isCompleted ? `<span class="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-400 text-black">CLEAR!</span>` : ''}
                                <h3 class="text-base font-bold text-white group-hover:text-amber-300 truncate transition-colors">
                                    ▶ ${escapeHtml(name)}
                                </h3>
                            </div>
                            <p class="text-xs text-slate-300">
                                ${t('cardPeriodPrefix')} <strong class="text-white">${escapeHtml(formatJapaneseDate(endDate))}</strong> まで（${t('cardRemainingPrefix')} <strong class="text-amber-300">${diffDays}</strong> ${t('unitDay')}）
                            </p>
                        </div>
                    </div>

                    <div class="flex items-center space-x-1.5 shrink-0">
                        <button type="button" data-action="edit-row" data-index="${index}"
                            class="px-2.5 py-1.5 rounded-xs bg-black hover:bg-amber-400 text-amber-300 hover:text-black border border-amber-400 text-xs font-bold transition-colors tap-bounce">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" data-action="delete-row" data-index="${index}"
                            class="px-2.5 py-1.5 rounded-xs bg-black hover:bg-rose-700 text-rose-300 hover:text-white border border-rose-400 text-xs font-bold transition-colors tap-bounce">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                <div data-action="open-detail" data-index="${index}" class="mt-3 pt-3 border-t border-white/20 cursor-pointer space-y-2">
                    <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <div>
                            <span class="text-slate-300">${t('cardDailyQuotaLabel')}</span>
                            <strong class="text-xl sm:text-2xl font-extrabold text-amber-300 ml-1">${formatGameNumber(dailyQuota)}</strong>
                            <span class="text-white font-bold text-xs sm:text-sm"> ${t('unitPiecePerDay')}</span>
                        </div>
                        <div class="text-right">
                            <span class="text-white font-bold">${formatGameNumber(current)}</span>
                            <span class="text-slate-400"> / ${formatGameNumber(target)} ${t('unitPiece')}</span>
                            <span class="ml-1.5 font-bold ${cardProgTheme.textClass}">(${pct.toFixed(1)}%)</span>
                        </div>
                    </div>

                    <div class="w-full bg-black border border-white h-3 p-0.5">
                        <div class="${cardProgTheme.barClass} h-full transition-all duration-300" style="width: ${pct}%"></div>
                    </div>

                    <div class="flex justify-end">
                        <span class="text-xs font-bold text-amber-300 hover:underline">${t('cardOpenDetailBtn')}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    updateBulkActionUI();
}

export function updateBulkActionUI() {
    const selectAllCb = document.getElementById('selectAllCheckbox');
    const deleteSelectedBtn = document.getElementById('bulkDeleteSelectedBtn');
    const selectedCountLabel = document.getElementById('selectedCountLabel');

    if (selectedCountLabel) selectedCountLabel.textContent = state.selectedRowIndices.size;
    if (deleteSelectedBtn) deleteSelectedBtn.disabled = state.selectedRowIndices.size === 0;
    if (selectAllCb) selectAllCb.checked = state.goalRows.length > 0 && state.selectedRowIndices.size === state.goalRows.length;
}

export function toggleSelectAll(checked) {
    if (checked) state.goalRows.forEach((_, idx) => state.selectedRowIndices.add(idx));
    else state.selectedRowIndices.clear();
    renderItemsList();
}

export function toggleRowSelection(index, checked) {
    if (checked) state.selectedRowIndices.add(index);
    else state.selectedRowIndices.delete(index);
    updateBulkActionUI();
}

/**
 * 目標の新規作成・更新を localStorage へ保存
 */
export function handleSaveQuota(event) {
    event.preventDefault();
    const isKanji = state.scriptMode === 'kanji';
    const itemNameInput = document.getElementById('itemNameInput');
    const targetAmountInput = document.getElementById('targetAmountInput');
    const currentAmountInput = document.getElementById('currentAmountInput');
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    const editRowIndexInput = document.getElementById('editRowIndex');

    if (!startDateInput.value || !endDateInput.value) {
        showToast(isKanji ? 'カレンダーから開始日と終了日を選択してください' : 'カレンダーから かいしびと しゅうりょうびを えらんでください', 'error');
        return;
    }

    const stats = calculateQuota();
    if (stats.target <= 0) {
        showToast(isKanji ? '目標数は1以上の数字を入力してください' : 'もくひょうすうは 1いじょうの すうじを いれてください', 'error');
        return;
    }

    const editIdxStr = editRowIndexInput.value;
    const isEdit = editIdxStr !== '';
    const itemName = itemNameInput.value.trim() || `#${isEdit ? Number(editIdxStr) + 1 : state.goalRows.length + 1}`;
    const rawTargetStr = targetAmountInput.value.trim();
    const rawCurrentStr = currentAmountInput.value.trim();
    const selectedRecordMode = document.getElementById('recordModeInput') ? document.getElementById('recordModeInput').value : 'daily';

    let existingLogs = {};
    if (isEdit && state.goalRows[Number(editIdxStr)] && state.goalRows[Number(editIdxStr)][6]) {
        try {
            const prevParsed = JSON.parse(String(state.goalRows[Number(editIdxStr)][6]));
            if (prevParsed && typeof prevParsed.logs === 'object') {
                existingLogs = prevParsed.logs;
            }
        } catch (e) {}
    }

    const metaObj = {
        startDate: stats.startDate,
        baseAmount: stats.current,
        rawTargetInput: rawTargetStr,
        rawBaseInput: rawCurrentStr,
        recordMode: selectedRecordMode,
        logs: existingLogs
    };

    const rowValues = [itemName, stats.target, stats.current, stats.endDate, stats.dailyQuota, `${stats.progressPct}%`, JSON.stringify(metaObj)];

    if (isEdit) {
        state.goalRows[Number(editIdxStr)] = rowValues;
    } else {
        state.goalRows.push(rowValues);
    }

    if (saveGoalsToLocalStorage()) {
        renderItemsList();
        showToast(
            isEdit
                ? (isKanji ? '記録を更新しました！' : 'きろくを こうしんしました！')
                : (isKanji ? '記録を保存しました！' : 'きろくを ほぞんしました！'),
            'success'
        );
        resetFormMode();
    }
}

export function startEditRow(index) {
    const row = state.goalRows[index];
    if (!row) return;

    const itemNameInput = document.getElementById('itemNameInput');
    const targetAmountInput = document.getElementById('targetAmountInput');
    const currentAmountInput = document.getElementById('currentAmountInput');
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    const editRowIndexInput = document.getElementById('editRowIndex');

    editRowIndexInput.value = String(index);
    itemNameInput.value = row[0] || '';
    let savedTargetStr = row[1] !== undefined ? String(row[1]) : '';
    const savedCurrentStr = row[2] !== undefined ? String(row[2]) : '';
    endDateInput.value = normalizeDateStr(row[3]) || formatDateForInput(new Date());

    let savedStart = formatDateForInput(new Date());
    let savedMode = 'daily';
    if (row[6]) {
        try {
            const parsed = JSON.parse(String(row[6]));
            const normalizedStart = parsed ? normalizeDateStr(parsed.startDate) : null;
            if (normalizedStart) savedStart = normalizedStart;
            if (parsed && parsed.rawTargetInput) savedTargetStr = String(parsed.rawTargetInput);
            if (parsed && (parsed.recordMode === 'total' || parsed.recordMode === 'daily')) savedMode = parsed.recordMode;
        } catch (e) {}
    }
    targetAmountInput.value = savedTargetStr;
    currentAmountInput.value = savedCurrentStr;
    startDateInput.value = savedStart;
    selectFormRecordMode(savedMode);
    updateDatePlaceholders();

    document.getElementById('editBadge').classList.remove('hidden');
    document.getElementById('cancelEditBtn').classList.remove('hidden');
    document.getElementById('submitBtnText').textContent = t('updateBtn');

    calculateQuota();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function resetFormMode() {
    document.getElementById('editRowIndex').value = '';
    document.getElementById('editBadge').classList.add('hidden');
    document.getElementById('cancelEditBtn').classList.add('hidden');
    document.getElementById('submitBtnText').textContent = t('saveBtn');

    document.getElementById('itemNameInput').value = '';
    document.getElementById('targetAmountInput').value = '';
    document.getElementById('currentAmountInput').value = '';
    selectFormRecordMode('daily');
    initDefaultDates();
    calculateQuota();
}

export function openDeleteModal(index) {
    const row = state.goalRows[index];
    if (!row) return;
    state.pendingBulkMode = null;
    state.pendingDeleteIndex = index;
    document.getElementById('deleteTargetName').textContent = row[0] || `#${index + 1}`;
    document.getElementById('deleteModal').classList.remove('hidden');
}

export function closeDeleteModal() {
    state.pendingDeleteIndex = null;
    state.pendingBulkMode = null;
    document.getElementById('deleteModal').classList.add('hidden');
}

export function executeDeleteRow() {
    if (state.pendingDeleteIndex === null) return;
    const indexToDelete = state.pendingDeleteIndex;
    const isKanji = state.scriptMode === 'kanji';

    closeDeleteModal();
    state.goalRows.splice(indexToDelete, 1);
    saveGoalsToLocalStorage();
    renderItemsList();
    showToast(isKanji ? '記録を削除しました' : 'きろくを けしました', 'success');
}

export function confirmBulkDelete(mode) {
    const isKanji = state.scriptMode === 'kanji';
    const targets = mode === 'all' ? state.goalRows.map((_, i) => i) : Array.from(state.selectedRowIndices);
    if (targets.length === 0) return;
    state.pendingBulkMode = mode;
    state.pendingDeleteIndex = null;

    document.getElementById('deleteTargetName').textContent = mode === 'all'
        ? (isKanji ? `全 ${targets.length} 件の記録` : `ぜんぶで ${targets.length} けんの きろく`)
        : (isKanji ? `選択した ${targets.length} 件の記録` : `えらんだ ${targets.length} けんの きろく`);

    document.getElementById('deleteModal').classList.remove('hidden');
}

export function executeBulkDelete() {
    const mode = state.pendingBulkMode;
    if (!mode) return;
    const isKanji = state.scriptMode === 'kanji';
    const indicesDesc = (mode === 'all' ? state.goalRows.map((_, i) => i) : Array.from(state.selectedRowIndices)).sort((a, b) => b - a);
    closeDeleteModal();
    if (indicesDesc.length === 0) return;

    for (const idx of indicesDesc) {
        state.goalRows.splice(idx, 1);
    }
    state.selectedRowIndices.clear();
    saveGoalsToLocalStorage();
    renderItemsList();
    showToast(isKanji ? `${indicesDesc.length} 件の記録を削除しました` : `${indicesDesc.length} けんの きろくを けしました`, 'success');
}

export function setupHomeDelegation() {
    const quickJumpButtons = document.getElementById('quickJumpButtons');
    if (quickJumpButtons) {
        quickJumpButtons.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-action="open-detail"]');
            if (!btn) return;
            const idx = Number(btn.getAttribute('data-index'));
            if (onOpenDetailCallback) onOpenDetailCallback(idx);
        });
    }

    const container = document.getElementById('itemsListContainer');
    if (container) {
        container.addEventListener('click', (event) => {
            const actionEl = event.target.closest('[data-action]');
            if (!actionEl) return;
            const action = actionEl.getAttribute('data-action');
            if (action === 'toggle-select') return;
            const idx = Number(actionEl.getAttribute('data-index'));
            if (action === 'open-detail' && onOpenDetailCallback) {
                onOpenDetailCallback(idx);
            } else if (action === 'edit-row') {
                startEditRow(idx);
            } else if (action === 'delete-row') {
                openDeleteModal(idx);
            }
        });

        container.addEventListener('change', (event) => {
            const cb = event.target.closest('input[data-action="toggle-select"]');
            if (!cb) return;
            const idx = Number(cb.getAttribute('data-index'));
            toggleRowSelection(idx, cb.checked);
        });
    }
}

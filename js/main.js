/**
 * アプリ起動時の初期化・各モジュール連携・イベントリスナー登録
 */
import { state } from './state.js';
import {
    setOnAutoUnitMode,
    activateFullWidthInput,
    activateHalfWidthInput,
    enforceGameNumericInput
} from './utils.js';
import {
    t,
    setI18nRefreshCallback,
    applyScriptMode,
    toggleScriptMode,
    toggleUnitDisplayMode
} from './i18n.js';
import {
    loadGoalsFromLocalStorage,
    exportLocalDataJson,
    importLocalDataJson
} from './storage.js';
import {
    setCalendarHomeUpdateCallback,
    openCalendarModal,
    closeCalendarModal,
    changeCalendarMonth,
    selectCalendarDate,
    selectCalendarToday,
    clearCalendarSelection
} from './calendar.js';
import {
    setHomeOpenDetailCallback,
    selectFormRecordMode,
    updateDatePlaceholders,
    initDefaultDates,
    calculateQuota,
    renderItemsList,
    toggleSelectAll,
    handleSaveQuota,
    startEditRow,
    resetFormMode,
    closeDeleteModal,
    executeDeleteRow,
    confirmBulkDelete,
    executeBulkDelete,
    setupHomeDelegation
} from './home-view.js';
import {
    setDetailCallbacks,
    setDetailRecordMode,
    toggleDetailFieldEdit,
    cancelDetailFieldEdit,
    handleDetailFieldBlur,
    openGoalDetail,
    renderDetailDateRows,
    recalculateDetailFromInputs,
    saveDetailLogsToLocal,
    closeGoalDetail,
    editCurrentDetailGoal,
    setupDetailDelegation
} from './detail-view.js';

function bindClick(selector, handler) {
    document.querySelectorAll(selector).forEach(el => {
        el.addEventListener('click', handler);
    });
}

function setupInlineFieldEvents(inputId, field) {
    const input = document.getElementById(inputId);
    if (!input) return;

    if (field === 'title') {
        input.addEventListener('focus', () => activateFullWidthInput(input));
    } else {
        input.addEventListener('focus', () => activateHalfWidthInput(input));
        input.addEventListener('input', (event) => enforceGameNumericInput(input, event));
        input.addEventListener('compositionend', () => enforceGameNumericInput(input));
    }

    input.addEventListener('blur', (event) => handleDetailFieldBlur(field, event));
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            toggleDetailFieldEdit(field, false, true);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            cancelDetailFieldEdit(field);
        }
    });
}

function setupEventListeners() {
    // ヘッダー操作
    bindClick('#unitModeToggleBtn', toggleUnitDisplayMode);
    bindClick('#scriptToggleBtn', toggleScriptMode);

    // 目標設定フォーム
    const calcForm = document.getElementById('calcForm');
    if (calcForm) calcForm.addEventListener('submit', handleSaveQuota);

    const itemNameInput = document.getElementById('itemNameInput');
    if (itemNameInput) {
        itemNameInput.addEventListener('focus', () => activateFullWidthInput(itemNameInput));
    }

    ['targetAmountInput', 'currentAmountInput'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('focus', () => activateHalfWidthInput(el));
        el.addEventListener('input', (event) => {
            enforceGameNumericInput(el, event);
            calculateQuota();
        });
        el.addEventListener('compositionend', () => {
            enforceGameNumericInput(el);
            calculateQuota();
        });
    });

    const currentAmountInput = document.getElementById('currentAmountInput');
    if (currentAmountInput) {
        currentAmountInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' && !event.isComposing) {
                event.preventDefault();
                openCalendarModal('start');
            }
        });
    }

    bindClick('#modeBtnDaily', () => selectFormRecordMode('daily'));
    bindClick('#modeBtnTotal', () => selectFormRecordMode('total'));
    bindClick('#startDateBtn', () => openCalendarModal('start'));
    bindClick('#endDateBtn', () => openCalendarModal('end'));
    bindClick('#cancelEditBtn', resetFormMode);

    // バックアップ（エクスポート／インポート）
    bindClick('[data-action="export-json"]', exportLocalDataJson);
    const importInput = document.getElementById('importJsonInput');
    if (importInput) {
        importInput.addEventListener('change', (event) => importLocalDataJson(event, renderItemsList));
    }

    // 一括操作
    const selectAllCb = document.getElementById('selectAllCheckbox');
    if (selectAllCb) {
        selectAllCb.addEventListener('change', () => toggleSelectAll(selectAllCb.checked));
    }
    bindClick('#bulkDeleteSelectedBtn', () => confirmBulkDelete('selected'));
    bindClick('[data-action="bulk-delete-all"]', () => confirmBulkDelete('all'));

    // 詳細画面ナビゲーション・インライン編集
    bindClick('[data-action="close-detail"]', closeGoalDetail);
    bindClick('[data-action="edit-current-detail"]', editCurrentDetailGoal);

    document.querySelectorAll('[data-edit-field]').forEach(btn => {
        const field = btn.getAttribute('data-edit-field');
        btn.addEventListener('click', () => toggleDetailFieldEdit(field, true));
    });

    document.querySelectorAll('[data-confirm-btn]').forEach(btn => {
        const field = btn.getAttribute('data-confirm-btn');
        if (field !== 'period') {
            btn.addEventListener('mousedown', (event) => event.preventDefault());
        }
        btn.addEventListener('click', () => toggleDetailFieldEdit(field, false, true));
    });

    setupInlineFieldEvents('detailTitleInput', 'title');
    setupInlineFieldEvents('detailTargetInput', 'target');
    setupInlineFieldEvents('detailBaseAmountInput', 'base');

    document.querySelectorAll('[data-cal-target]').forEach(btn => {
        const target = btn.getAttribute('data-cal-target');
        btn.addEventListener('click', () => openCalendarModal(target));
    });

    bindClick('#manualSaveDetailBtn', () => saveDetailLogsToLocal(false));
    bindClick('#detailModeBtnDaily', () => setDetailRecordMode('daily'));
    bindClick('#detailModeBtnTotal', () => setDetailRecordMode('total'));

    // 削除確認モーダル
    bindClick('[data-action="close-delete-modal"]', closeDeleteModal);
    bindClick('#confirmDeleteBtn', () => {
        if (state.pendingBulkMode) executeBulkDelete();
        else executeDeleteRow();
    });

    // カレンダーモーダル
    const calendarModal = document.getElementById('calendarModal');
    if (calendarModal) {
        calendarModal.addEventListener('click', (event) => {
            if (event.target === calendarModal) closeCalendarModal();
        });
    }
    bindClick('[data-action="close-calendar"]', closeCalendarModal);
    bindClick('[data-action="prev-month"]', () => changeCalendarMonth(-1));
    bindClick('[data-action="next-month"]', () => changeCalendarMonth(1));
    bindClick('[data-action="select-today"]', selectCalendarToday);
    bindClick('[data-action="clear-calendar"]', clearCalendarSelection);

    const calendarDaysGrid = document.getElementById('calendarDaysGrid');
    if (calendarDaysGrid) {
        calendarDaysGrid.addEventListener('click', (event) => {
            const btn = event.target.closest('button[data-cal-date]');
            if (!btn) return;
            selectCalendarDate(btn.getAttribute('data-cal-date'));
        });
    }

    setupHomeDelegation();
    setupDetailDelegation();
}

function connectCallbacks() {
    setOnAutoUnitMode(() => {
        const unitBtn = document.getElementById('unitModeToggleBtn');
        if (unitBtn) unitBtn.textContent = t('unitBtnAuto');
    });

    setI18nRefreshCallback(() => {
        updateDatePlaceholders();
        calculateQuota();
        if (state.goalRows.length > 0) renderItemsList();
        if (state.activeDetailRowIndex !== null) {
            const sDate = document.getElementById('detailStartDateInput').value;
            const eDate = document.getElementById('detailEndDateInput').value;
            const currentLogs = {};
            document.querySelectorAll('.detail-day-input').forEach(inp => {
                if (inp.value.trim() !== '') {
                    currentLogs[inp.getAttribute('data-date')] = inp.value.trim();
                }
            });
            renderDetailDateRows(sDate, eDate, currentLogs);
            recalculateDetailFromInputs();
        }
    });

    setCalendarHomeUpdateCallback(() => {
        updateDatePlaceholders();
        calculateQuota();
    });

    setHomeOpenDetailCallback(openGoalDetail);
    setDetailCallbacks({
        onCloseDetail: renderItemsList,
        onEditGoal: startEditRow
    });
}

function initApp() {
    connectCallbacks();
    setupEventListeners();
    initDefaultDates();
    applyScriptMode();
    state.goalRows = loadGoalsFromLocalStorage();
    renderItemsList();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

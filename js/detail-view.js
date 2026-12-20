/**
 * 詳細画面（日別獲得記録・インライン編集・自動保存）
 */
import { state } from './state.js';
import {
    parseGameNumber,
    formatGameNumber,
    activateHalfWidthInput,
    enforceGameNumericInput,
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

let onCloseDetailCallback = null;
let onEditGoalCallback = null;

export function setDetailCallbacks({ onCloseDetail, onEditGoal }) {
    onCloseDetailCallback = onCloseDetail;
    onEditGoalCallback = onEditGoal;
}

/**
 * 詳細画面の記録モード切り替え（daily: 獲得数入力 / total: 総所持数から逆算）
 */
export function setDetailRecordMode(newMode, skipConvert = false) {
    const modeInput = document.getElementById('detailRecordModeInput');
    const prevMode = modeInput ? modeInput.value : 'daily';
    if (modeInput) modeInput.value = newMode;

    const btnDaily = document.getElementById('detailModeBtnDaily');
    const btnTotal = document.getElementById('detailModeBtnTotal');
    if (btnDaily && btnTotal) {
        if (newMode === 'total') {
            btnTotal.className = 'px-2.5 py-1 text-xs font-bold bg-cyan-400 text-black transition-colors';
            btnDaily.className = 'px-2.5 py-1 text-xs font-bold bg-black text-slate-300 hover:text-white transition-colors';
        } else {
            btnDaily.className = 'px-2.5 py-1 text-xs font-bold bg-amber-400 text-black transition-colors';
            btnTotal.className = 'px-2.5 py-1 text-xs font-bold bg-black text-slate-300 hover:text-white transition-colors';
        }
    }

    if (!skipConvert && prevMode !== newMode) {
        const baseAmount = parseGameNumber(document.getElementById('detailBaseAmountInput').value);
        const inputs = Array.from(document.querySelectorAll('.detail-day-input'));
        let runningTotal = baseAmount;

        inputs.forEach(inp => {
            const raw = inp.value.trim();
            if (raw === '') return;
            const val = parseGameNumber(raw);
            if (prevMode === 'daily' && newMode === 'total') {
                runningTotal += val;
                inp.value = formatGameNumber(runningTotal);
            } else if (prevMode === 'total' && newMode === 'daily') {
                const gained = Math.max(0, val - runningTotal);
                runningTotal = Math.max(runningTotal, val);
                inp.value = formatGameNumber(gained);
            }
        });
        onDetailInputChanged();
    } else {
        recalculateDetailFromInputs();
    }
}

/**
 * 目標詳細ページの項目別編集状態＆編集前の値スナップショット管理
 * チェック（✓）ボタンを押したときだけ確定保存し、他の場所をクリックした場合は編集前の値へ元に戻す
 */
export function toggleDetailFieldEdit(field, isEditing, commitSave = false) {
    const map = {
        title: { disp: 'detailTitleDisplayRow', edit: 'detailTitleEditRow', input: 'detailTitleInput' },
        period: { disp: 'detailPeriodDisplayRow', edit: 'detailPeriodEditRow', input: null },
        target: { disp: 'detailTargetDisplayRow', edit: 'detailTargetEditRow', input: 'detailTargetInput' },
        base: { disp: 'detailBaseDisplayRow', edit: 'detailBaseEditRow', input: 'detailBaseAmountInput' }
    };
    const cfg = map[field];
    if (!cfg) return;

    const dispEl = document.getElementById(cfg.disp);
    const editEl = document.getElementById(cfg.edit);
    if (!dispEl || !editEl) return;

    if (isEditing) {
        ['title', 'period', 'target', 'base'].forEach(other => {
            if (other !== field && state.detailFieldBackup[other] !== undefined) {
                cancelDetailFieldEdit(other);
            }
        });

        if (field === 'title') {
            state.detailFieldBackup.title = document.getElementById('detailTitleInput').value;
        } else if (field === 'period') {
            state.detailFieldBackup.period = {
                start: document.getElementById('detailStartDateInput').value,
                end: document.getElementById('detailEndDateInput').value
            };
        } else if (field === 'target') {
            state.detailFieldBackup.target = document.getElementById('detailTargetInput').value;
        } else if (field === 'base') {
            state.detailFieldBackup.base = document.getElementById('detailBaseAmountInput').value;
        }

        dispEl.classList.add('hidden');
        editEl.classList.remove('hidden');
        if (cfg.input) {
            const inp = document.getElementById(cfg.input);
            if (inp) {
                inp.focus();
                inp.select();
            }
        }
    } else {
        editEl.classList.add('hidden');
        dispEl.classList.remove('hidden');
        delete state.detailFieldBackup[field];
        if (commitSave) {
            if (field === 'period') {
                rebuildDetailDateListPreserveLogs();
            } else {
                recalculateDetailFromInputs();
                saveDetailLogsToLocal(true);
            }
        }
    }
}

export function cancelDetailFieldEdit(field) {
    const map = {
        title: { disp: 'detailTitleDisplayRow', edit: 'detailTitleEditRow' },
        period: { disp: 'detailPeriodDisplayRow', edit: 'detailPeriodEditRow' },
        target: { disp: 'detailTargetDisplayRow', edit: 'detailTargetEditRow' },
        base: { disp: 'detailBaseDisplayRow', edit: 'detailBaseEditRow' }
    };
    const cfg = map[field];
    if (!cfg) return;

    const dispEl = document.getElementById(cfg.disp);
    const editEl = document.getElementById(cfg.edit);
    if (!dispEl || !editEl) return;

    if (state.detailFieldBackup[field] !== undefined) {
        if (field === 'title') {
            document.getElementById('detailTitleInput').value = state.detailFieldBackup.title;
        } else if (field === 'period') {
            document.getElementById('detailStartDateInput').value = state.detailFieldBackup.period.start;
            document.getElementById('detailEndDateInput').value = state.detailFieldBackup.period.end;
            document.getElementById('detailStartDateDisplay').textContent = formatJapaneseDate(state.detailFieldBackup.period.start);
            document.getElementById('detailEndDateDisplay').textContent = formatJapaneseDate(state.detailFieldBackup.period.end);
        } else if (field === 'target') {
            document.getElementById('detailTargetInput').value = state.detailFieldBackup.target;
        } else if (field === 'base') {
            document.getElementById('detailBaseAmountInput').value = state.detailFieldBackup.base;
        }
        delete state.detailFieldBackup[field];
    }

    editEl.classList.add('hidden');
    dispEl.classList.remove('hidden');
    recalculateDetailFromInputs();
}

export function handleDetailFieldBlur(field, event) {
    const nextFocused = event ? event.relatedTarget : null;
    if (nextFocused && nextFocused.getAttribute('data-confirm-btn') === field) {
        return;
    }
    setTimeout(() => {
        if (state.detailFieldBackup[field] !== undefined) {
            cancelDetailFieldEdit(field);
        }
    }, 120);
}

export function openGoalDetail(index) {
    const row = state.goalRows[index];
    if (!row) return;

    state.activeDetailRowIndex = index;
    const homeView = document.getElementById('homeView');
    const detailView = document.getElementById('detailView');

    const name = row[0] || `もくひょう #${index + 1}`;
    const target = parseGameNumber(row[1]);
    const current = parseGameNumber(row[2]);
    const endDate = normalizeDateStr(row[3]) || formatDateForInput(new Date());

    let startDate = formatDateForInput(new Date());
    let baseAmount = current;
    let rawBaseInput = formatGameNumber(baseAmount);
    let rawTargetInput = formatGameNumber(target);
    let recordMode = 'daily';
    let logs = {};

    if (row[6]) {
        try {
            const parsed = JSON.parse(String(row[6]));
            if (parsed && typeof parsed === 'object') {
                const normStart = normalizeDateStr(parsed.startDate);
                if (normStart) startDate = normStart;
                if (parsed.baseAmount !== undefined && String(parsed.baseAmount).trim() !== '') baseAmount = parseGameNumber(parsed.baseAmount);
                if (parsed.rawBaseInput) rawBaseInput = String(parsed.rawBaseInput);
                else rawBaseInput = formatGameNumber(baseAmount);
                if (parsed.rawTargetInput) rawTargetInput = String(parsed.rawTargetInput);
                else rawTargetInput = formatGameNumber(target);
                if (parsed.recordMode === 'total' || parsed.recordMode === 'daily') recordMode = parsed.recordMode;
                if (parsed.logs && typeof parsed.logs === 'object') logs = parsed.logs;
            }
        } catch (e) {}
    }

    if (startDate > endDate) startDate = endDate;

    document.getElementById('detailTitleInput').value = name;
    document.getElementById('detailTargetInput').value = rawTargetInput;
    document.getElementById('detailBaseAmountInput').value = rawBaseInput;
    document.getElementById('detailStartDateInput').value = startDate;
    document.getElementById('detailEndDateInput').value = endDate;
    document.getElementById('detailStartDateDisplay').textContent = formatJapaneseDate(startDate);
    document.getElementById('detailEndDateDisplay').textContent = formatJapaneseDate(endDate);

    document.getElementById('detailTitleText').textContent = name;
    document.getElementById('detailTargetText').textContent = formatGameNumber(target);
    document.getElementById('detailBaseText').textContent = formatGameNumber(baseAmount);
    document.getElementById('detailPeriodText').textContent = `${formatJapaneseDate(startDate)} 〜 ${formatJapaneseDate(endDate)}`;
    ['title', 'period', 'target', 'base'].forEach(field => toggleDetailFieldEdit(field, false, false));

    setDetailRecordMode(recordMode, true);
    renderDetailDateRows(startDate, endDate, logs);

    homeView.classList.add('hidden');
    detailView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    recalculateDetailFromInputs();
}

export function renderDetailDateRows(startStr, endStr, logs = {}) {
    const listEl = document.getElementById('detailDateList');
    if (!listEl) return;

    const dates = buildDateRangeArray(startStr, endStr);
    const todayStr = formatDateForInput(new Date());
    const isKanji = state.scriptMode === 'kanji';
    const dowNames = isKanji ? ['日', '月', '火', '水', '木', '金', '土'] : ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'];
    const recordMode = document.getElementById('detailRecordModeInput') ? document.getElementById('detailRecordModeInput').value : 'daily';

    if (dates.length === 0) {
        listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">${isKanji ? '期間が設定されていません' : 'きかんが せっていされていません'}</div>`;
        return;
    }

    listEl.innerHTML = dates.map((dStr, idx) => {
        const dObj = new Date(dStr + 'T00:00:00');
        const dow = dowNames[dObj.getDay()];
        const isToday = dStr === todayStr;
        const val = logs[dStr] !== undefined && logs[dStr] !== null ? String(logs[dStr]) : '';
        const fDate = formatJapaneseDate(dStr);

        return `
            <div class="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${isToday ? 'bg-amber-400/10' : 'bg-black/40'} hover:bg-white/5 transition-colors">
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span class="text-xs font-bold px-1.5 py-0.5 rounded-xs ${isToday ? 'bg-amber-400 text-black' : 'bg-white/10 text-slate-300'}">
                            Day ${idx + 1}
                        </span>
                        <span class="text-sm font-bold text-white">${fDate} (${dow})</span>
                        ${isToday ? `<span class="text-[10px] font-bold text-amber-300 border border-amber-400 px-1.5 py-0.2 rounded-xs">${isKanji ? '今日' : 'きょう'}</span>` : ''}
                        <span id="day-calc-gained-${dStr}" class="hidden text-[11px] font-bold text-cyan-300"></span>
                    </div>
                    <div id="day-pace-${dStr}" class="text-xs text-slate-300 mt-1 leading-relaxed"></div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
                    <div class="flex items-center space-x-1.5 flex-1 sm:flex-initial min-w-0">
                        <span id="day-mode-tag-${dStr}" class="text-[11px] font-bold shrink-0 ${recordMode === 'total' ? 'text-cyan-300' : 'text-amber-300'}">
                            ${recordMode === 'total' ? (isKanji ? '総所持' : 'そうしょじ') : '+'}
                        </span>
                        <input type="text" data-date="${dStr}" value="${escapeHtml(val)}"
                            inputmode="text" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false"
                            placeholder="${recordMode === 'total' ? t('totalInputPlaceholder') : t('inputPlaceholder')}"
                            class="ime-halfwidth detail-day-input flex-1 sm:flex-initial w-full sm:w-32 min-w-0 px-2.5 sm:px-3 py-2 rounded-md border-2 border-white/50 bg-black text-slate-400 text-right text-base sm:text-sm font-bold placeholder:font-normal placeholder:text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors">
                    </div>
                    <div class="flex items-center space-x-1.5 shrink-0">
                        <button type="button" id="confirm-btn-${dStr}" data-action="confirm-day" data-date="${dStr}"
                            class="px-3 py-2 rounded-md bg-emerald-400 hover:bg-emerald-300 text-black border border-white text-xs font-bold transition-colors flex items-center justify-center tap-bounce"
                            title="${isKanji ? 'この日の記録を確定して保存' : 'このひの きろくを かくていして ほぞん'}">
                            <i class="fa-solid fa-check"></i>
                        </button>
                        <button type="button" id="clear-btn-${dStr}" data-action="clear-day" data-date="${dStr}"
                            class="opacity-0 pointer-events-none px-2.5 py-2 rounded-md bg-black hover:bg-rose-700 text-white border border-white text-[11px] sm:text-xs font-bold transition-all flex items-center tap-bounce whitespace-nowrap">
                            <span>${t('resetDayBtn')}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

export function rebuildDetailDateListPreserveLogs() {
    const startStr = document.getElementById('detailStartDateInput').value;
    const endStr = document.getElementById('detailEndDateInput').value;
    document.getElementById('detailStartDateDisplay').textContent = formatJapaneseDate(startStr);
    document.getElementById('detailEndDateDisplay').textContent = formatJapaneseDate(endStr);

    const currentLogs = {};
    document.querySelectorAll('.detail-day-input').forEach(inp => {
        const d = inp.getAttribute('data-date');
        if (inp.value.trim() !== '') currentLogs[d] = inp.value.trim();
    });

    renderDetailDateRows(startStr, endStr, currentLogs);
    onDetailInputChanged();
    saveDetailLogsToLocal(true);
}

export function onDetailInputChanged() {
    recalculateDetailFromInputs();
    state.hasUnsavedDetailChanges = true;
    const isKanji = state.scriptMode === 'kanji';
    const statusEl = document.getElementById('detailAutoSaveStatus');
    if (statusEl) {
        statusEl.className = 'px-3 py-1.5 rounded-md bg-black text-amber-300 border-2 border-amber-400 text-xs font-bold flex items-center space-x-1.5';
        statusEl.innerHTML = isKanji ? '<span>● 未保存（✓で確定）</span>' : '<span>● みほぞん（✓でかくてい）</span>';
    }
}

export function confirmDayInput(dateStr) {
    const input = document.querySelector(`.detail-day-input[data-date="${dateStr}"]`);
    if (input) { enforceGameNumericInput(input); input.blur(); }
    saveDetailLogsToLocal(false);
}

export function clearDayInput(dateStr) {
    const input = document.querySelector(`.detail-day-input[data-date="${dateStr}"]`);
    if (input) { input.value = ''; onDetailInputChanged(); saveDetailLogsToLocal(true); }
}

export function recalculateDetailFromInputs() {
    if (state.activeDetailRowIndex === null) return null;
    const row = state.goalRows[state.activeDetailRowIndex];
    if (!row) return null;

    const name = document.getElementById('detailTitleInput').value.trim() || row[0] || `もくひょう #${state.activeDetailRowIndex + 1}`;
    const target = Math.max(0, parseGameNumber(document.getElementById('detailTargetInput').value));
    const startDateStr = document.getElementById('detailStartDateInput').value || formatDateForInput(new Date());
    const endDateStr = document.getElementById('detailEndDateInput').value || normalizeDateStr(row[3]) || formatDateForInput(new Date());
    const baseAmount = parseGameNumber(document.getElementById('detailBaseAmountInput').value);
    const recordMode = document.getElementById('detailRecordModeInput') ? document.getElementById('detailRecordModeInput').value : 'daily';

    const logs = {};
    const numericLogs = {};
    let loggedTotal = 0;
    let loggedDaysCount = 0;
    let prevRecordedTotal = baseAmount;
    const isKanji = state.scriptMode === 'kanji';
    const uPiece = t('unitPiece');

    const dayInputs = document.querySelectorAll('.detail-day-input');
    dayInputs.forEach(input => {
        const d = input.getAttribute('data-date');
        const clearBtn = document.getElementById(`clear-btn-${d}`);
        const modeTagEl = document.getElementById(`day-mode-tag-${d}`);
        const calcGainedEl = document.getElementById(`day-calc-gained-${d}`);
        const rawStr = input.value.trim();

        if (modeTagEl) {
            modeTagEl.textContent = recordMode === 'total' ? (isKanji ? '総所持' : 'そうしょじ') : '+';
            modeTagEl.className = `text-[11px] font-bold ${recordMode === 'total' ? 'text-cyan-300' : 'text-amber-300'}`;
        }
        input.placeholder = recordMode === 'total' ? t('totalInputPlaceholder') : t('inputPlaceholder');

        if (rawStr !== '') {
            const inputVal = parseGameNumber(rawStr);
            logs[d] = rawStr;
            loggedDaysCount++;

            let dayGained = 0;
            if (recordMode === 'total') {
                dayGained = Math.max(0, inputVal - prevRecordedTotal);
                if (calcGainedEl) {
                    calcGainedEl.classList.remove('hidden');
                    calcGainedEl.textContent = isKanji ? `前日比 +${formatGameNumber(dayGained)} ${uPiece}` : `ぜんじつひ +${formatGameNumber(dayGained)} ${uPiece}`;
                }
                prevRecordedTotal = inputVal;
            } else {
                dayGained = inputVal;
                if (calcGainedEl) calcGainedEl.classList.add('hidden');
            }

            numericLogs[d] = dayGained;
            loggedTotal += dayGained;

            const activeBorder = recordMode === 'total' ? 'border-cyan-400 text-cyan-200' : 'border-amber-400 text-amber-300';
            input.className = `detail-day-input flex-1 sm:flex-initial w-full sm:w-32 min-w-0 px-2.5 sm:px-3 py-2 rounded-md border-2 ${activeBorder} bg-black text-right text-base sm:text-sm font-bold placeholder:font-normal placeholder:text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors`;
            if (clearBtn) clearBtn.className = 'opacity-100 pointer-events-auto px-2 py-2 rounded-md bg-black hover:bg-rose-700 text-white border border-white text-[11px] sm:text-xs font-bold transition-all flex items-center tap-bounce whitespace-nowrap';
        } else {
            if (calcGainedEl) calcGainedEl.classList.add('hidden');
            input.className = 'detail-day-input flex-1 sm:flex-initial w-full sm:w-32 min-w-0 px-2.5 sm:px-3 py-2 rounded-md border-2 border-white/50 bg-black text-slate-400 text-right text-base sm:text-sm font-bold placeholder:font-normal placeholder:text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors';
            if (clearBtn) clearBtn.className = 'opacity-0 pointer-events-none px-2 py-2 rounded-md bg-black hover:bg-rose-700 text-white border border-white text-[11px] sm:text-xs font-bold transition-all flex items-center tap-bounce whitespace-nowrap';
        }
    });

    const totalCurrent = baseAmount + loggedTotal;
    const remaining = Math.max(0, target - totalCurrent);
    const pct = target > 0 ? Math.min(100, (totalCurrent / target) * 100) : 0;
    const uPerDay = t('unitPiecePerDay');

    const hasLoggedAnyDay = loggedDaysCount > 0;
    const totalDaysCount = Math.max(1, dayInputs.length);
    const initialRemainingGoal = Math.max(0, target - baseAmount);
    const plannedDailyAvg = initialRemainingGoal / totalDaysCount;
    const expectedForLoggedDays = plannedDailyAvg * loggedDaysCount;
    const loggedPacePct = !hasLoggedAnyDay ? 0 : (totalCurrent >= target || expectedForLoggedDays <= 0) ? 100 : (loggedTotal / expectedForLoggedDays) * 100;

    const rankBadge = document.getElementById('detailRankBadge');
    if (rankBadge) {
        const rankInfo = getRankBadgeInfo(loggedPacePct, hasLoggedAnyDay);
        rankBadge.textContent = rankInfo.label;
        rankBadge.className = `inline-block px-2 py-0.5 text-xs font-bold border ${rankInfo.badgeClass}`;
    }

    document.getElementById('detailTitleText').textContent = name;
    document.getElementById('detailTargetText').textContent = formatGameNumber(target);
    document.getElementById('detailBaseText').textContent = formatGameNumber(baseAmount);
    document.getElementById('detailPeriodText').textContent = `${formatJapaneseDate(startDateStr)} 〜 ${formatJapaneseDate(endDateStr)}`;

    document.getElementById('detailCurrentTotal').textContent = formatGameNumber(totalCurrent);
    document.getElementById('detailRemainingTotal').textContent = formatGameNumber(remaining);
    const detailProgTheme = getProgressColorTheme(pct);
    const detailPctEl = document.getElementById('detailProgressPercent');
    const detailBarEl = document.getElementById('detailProgressBar');
    detailPctEl.textContent = `${pct.toFixed(1)}%`;
    detailPctEl.className = `font-bold ${detailProgTheme.textClass}`;
    detailBarEl.className = `${detailProgTheme.barClass} h-full transition-all duration-300`;
    detailBarEl.style.width = `${pct}%`;

    const totalDays = dayInputs.length;
    let runningCollected = baseAmount;
    let latestRemainingDays = totalDays;
    let latestRemainingGoal = remaining;
    // 「総所持数から逆算」モード用：直前の日（Day 1なら最初の所持数）が確定しているか追跡
    let hasPrevDayBaseline = true;

    dayInputs.forEach((input, idx) => {
        const d = input.getAttribute('data-date');
        const paceEl = document.getElementById(`day-pace-${d}`);
        const daysLeftIncludingToday = Math.max(1, totalDays - idx);
        const daysLeftAfterToday = totalDays - idx - 1;
        const neededBeforeToday = Math.max(0, target - runningCollected);
        const quotaForThisDay = neededBeforeToday === 0 ? 0 : Math.ceil(neededBeforeToday / daysLeftIncludingToday);

        if (numericLogs[d] !== undefined) {
            const gained = numericLogs[d];
            runningCollected += gained;
            hasPrevDayBaseline = true;
            const neededAfterToday = Math.max(0, target - runningCollected);
            const nextDailyAvg = daysLeftAfterToday > 0 ? (neededAfterToday === 0 ? 0 : Math.ceil(neededAfterToday / daysLeftAfterToday)) : neededAfterToday;

            latestRemainingDays = daysLeftAfterToday;
            latestRemainingGoal = neededAfterToday;

            if (paceEl) {
                const diffFromQuota = gained - quotaForThisDay;
                if (neededAfterToday === 0) {
                    paceEl.innerHTML = isKanji ? `<span class="text-emerald-300 font-bold">★ 目標達成！</span>` : `<span class="text-emerald-300 font-bold">★ もくひょう たっせい！</span>`;
                } else if (daysLeftAfterToday === 0) {
                    paceEl.innerHTML = isKanji ? `<span class="text-amber-300 font-bold">最終日 / あと ${formatGameNumber(neededAfterToday)} ${uPiece}</span>` : `<span class="text-amber-300 font-bold">さいしゅうび / あと ${formatGameNumber(neededAfterToday)} ${uPiece}</span>`;
                } else if (quotaForThisDay > 0 && gained >= quotaForThisDay * 1.5) {
                    paceEl.innerHTML = isKanji
                        ? `<span class="text-emerald-300 font-bold">大幅超過 (+${formatGameNumber(diffFromQuota)})</span> → 翌日から平均 <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`
                        : `<span class="text-emerald-300 font-bold">おおはば ちょうか (+${formatGameNumber(diffFromQuota)})</span> → つぎのひから へいきん <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`;
                } else if (diffFromQuota > 0) {
                    paceEl.innerHTML = isKanji
                        ? `<span class="text-cyan-300 font-bold">順調！ (+${formatGameNumber(diffFromQuota)})</span> → 翌日から平均 <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`
                        : `<span class="text-cyan-300 font-bold">じゅんちょう！ (+${formatGameNumber(diffFromQuota)})</span> → つぎのひから へいきん <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`;
                } else if (diffFromQuota < 0) {
                    paceEl.innerHTML = isKanji
                        ? `<span class="text-rose-300 font-bold">不足 (${formatGameNumber(diffFromQuota)})</span> → 翌日から平均 <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`
                        : `<span class="text-rose-300 font-bold">ふそく (${formatGameNumber(diffFromQuota)})</span> → つぎのひから へいきん <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`;
                } else {
                    paceEl.innerHTML = isKanji
                        ? `<span class="text-cyan-300 font-bold">順調！</span> → 翌日から平均 <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`
                        : `<span class="text-cyan-300 font-bold">じゅんちょう！</span> → つぎのひから へいきん <strong class="text-amber-300">${formatGameNumber(nextDailyAvg)}</strong> ${uPerDay}`;
                }
            }
        } else if (paceEl) {
            if (neededBeforeToday === 0) {
                paceEl.innerHTML = isKanji ? `<span class="text-emerald-300 font-bold">★ 達成済み</span>` : `<span class="text-emerald-300 font-bold">★ たっせいずみ</span>`;
            } else if (recordMode === 'total') {
                if (hasPrevDayBaseline) {
                    const targetTotalForThisDay = runningCollected + quotaForThisDay;
                    paceEl.innerHTML = isKanji
                        ? `この日の目安総所持数: <strong class="text-cyan-300">${formatGameNumber(targetTotalForThisDay)}</strong> ${uPiece} <span class="text-slate-400">(+${formatGameNumber(quotaForThisDay)})</span>`
                        : `このひの めやすそうしょじすう: <strong class="text-cyan-300">${formatGameNumber(targetTotalForThisDay)}</strong> ${uPiece} <span class="text-slate-400">(+${formatGameNumber(quotaForThisDay)})</span>`;
                } else {
                    paceEl.innerHTML = isKanji
                        ? `<span class="text-slate-400">※ 前日の総所持数が未入力のため目安は非表示</span>`
                        : `<span class="text-slate-400">※ まえのひの そうしょじすうが みにゅうりょくのため ひひょうじ</span>`;
                }
            } else {
                paceEl.innerHTML = isKanji
                    ? `この日の目安: <strong class="text-amber-200">${formatGameNumber(quotaForThisDay)}</strong> ${uPerDay}`
                    : `このひの めやす: <strong class="text-amber-200">${formatGameNumber(quotaForThisDay)}</strong> ${uPerDay}`;
            }
            // この日が未入力なので、翌日以降は前日の基準値が未確定になる
            hasPrevDayBaseline = false;
        }
    });

    const effectiveDays = Math.max(1, latestRemainingDays);
    const dailyQuota = latestRemainingGoal === 0 ? 0 : Math.ceil(latestRemainingGoal / effectiveDays);
    document.getElementById('detailDailyQuota').textContent = formatGameNumber(dailyQuota);

    const initialDailyQuota = totalDays > 0 ? Math.ceil(Math.max(0, target - baseAmount) / totalDays) : 0;
    const deltaBadgeEl = document.getElementById('detailQuotaDeltaBadge');
    if (deltaBadgeEl) {
        const delta = dailyQuota - initialDailyQuota;
        if (loggedTotal === 0 || delta === 0) deltaBadgeEl.textContent = '';
        else if (delta < 0) {
            deltaBadgeEl.className = 'block text-xs text-emerald-300 font-bold mt-1';
            deltaBadgeEl.textContent = isKanji ? `▼ 当初より ${formatGameNumber(Math.abs(delta))} 軽減中` : `▼ とうしょより ${formatGameNumber(Math.abs(delta))} けいげんちゅう`;
        } else {
            deltaBadgeEl.className = 'block text-xs text-rose-300 font-bold mt-1';
            deltaBadgeEl.textContent = isKanji ? `▲ 当初より ${formatGameNumber(delta)} 増加中` : `▲ とうしょより ${formatGameNumber(delta)} ぞうかちゅう`;
        }
    }

    const todayStr = formatDateForInput(new Date());
    const endObj = new Date(endDateStr + 'T00:00:00');
    const todayObj = new Date(todayStr + 'T00:00:00');
    let diffDays = Math.floor((endObj - todayObj) / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays < 1) diffDays = 1;

    return {
        name, totalCurrent, target, remaining, diffDays, dailyQuota,
        startDate: startDateStr, endDate: endDateStr, baseAmount, recordMode,
        rawBaseInput: document.getElementById('detailBaseAmountInput').value.trim(),
        rawTargetInput: document.getElementById('detailTargetInput').value.trim(),
        logs
    };
}

/**
 * 詳細画面の日別ログを localStorage へ保存
 */
export function saveDetailLogsToLocal(isAuto = false) {
    if (state.activeDetailRowIndex === null) return;
    const stats = recalculateDetailFromInputs();
    if (!stats) return;

    const isKanji = state.scriptMode === 'kanji';
    const statusEl = document.getElementById('detailAutoSaveStatus');

    const pct = stats.target > 0 ? Math.min(100, (stats.totalCurrent / stats.target) * 100) : 0;
    const metaJson = JSON.stringify({
        startDate: stats.startDate,
        baseAmount: stats.baseAmount,
        rawTargetInput: stats.rawTargetInput,
        rawBaseInput: stats.rawBaseInput,
        recordMode: stats.recordMode,
        logs: stats.logs
    });

    const rowValues = [stats.name, stats.target, stats.totalCurrent, stats.endDate, stats.dailyQuota, `${pct.toFixed(1)}%`, metaJson];
    state.goalRows[state.activeDetailRowIndex] = rowValues;

    if (saveGoalsToLocalStorage()) {
        state.hasUnsavedDetailChanges = false;
        if (statusEl) {
            statusEl.className = 'px-3 py-1.5 rounded-md bg-black text-emerald-300 border-2 border-emerald-400 text-xs font-bold flex items-center space-x-1.5';
            statusEl.innerHTML = isKanji ? '<span>● 保存済み</span>' : '<span>● ほぞんずみ</span>';
        }
        if (!isAuto) {
            showToast(isKanji ? '記録を確定して保存しました！' : 'きろくを かくていして ほぞんしました！', 'success');
        }
    } else if (statusEl) {
        statusEl.className = 'px-3 py-1.5 rounded-md bg-black text-rose-400 border-2 border-rose-500 text-xs font-bold flex items-center space-x-1.5';
        statusEl.innerHTML = isKanji ? '<span>● 保存失敗</span>' : '<span>● ほぞんしっぱい</span>';
    }
}

export function closeGoalDetail() {
    ['title', 'period', 'target', 'base'].forEach(f => {
        if (state.detailFieldBackup[f] !== undefined) cancelDetailFieldEdit(f);
    });
    if (state.hasUnsavedDetailChanges) saveDetailLogsToLocal(true);
    state.activeDetailRowIndex = null;
    state.hasUnsavedDetailChanges = false;
    document.getElementById('detailView').classList.add('hidden');
    document.getElementById('homeView').classList.remove('hidden');
    if (onCloseDetailCallback) onCloseDetailCallback();
}

export function editCurrentDetailGoal() {
    if (state.activeDetailRowIndex === null) return;
    const idx = state.activeDetailRowIndex;
    closeGoalDetail();
    if (onEditGoalCallback) onEditGoalCallback(idx);
}

export function setupDetailDelegation() {
    document.addEventListener('mousedown', (event) => {
        if (state.detailFieldBackup.period !== undefined) {
            const editRow = document.getElementById('detailPeriodEditRow');
            const calModal = document.getElementById('calendarModal');
            const clickedInsideEdit = editRow && editRow.contains(event.target);
            const clickedInsideCal = calModal && !calModal.classList.contains('hidden') && calModal.contains(event.target);
            if (!clickedInsideEdit && !clickedInsideCal) {
                cancelDetailFieldEdit('period');
            }
        }
    });

    const listEl = document.getElementById('detailDateList');
    if (listEl) {
        listEl.addEventListener('focusin', (event) => {
            if (event.target.classList.contains('detail-day-input')) {
                activateHalfWidthInput(event.target);
            }
        });
        listEl.addEventListener('input', (event) => {
            if (event.target.classList.contains('detail-day-input')) {
                enforceGameNumericInput(event.target, event);
                onDetailInputChanged();
            }
        });
        listEl.addEventListener('compositionend', (event) => {
            if (event.target.classList.contains('detail-day-input')) {
                enforceGameNumericInput(event.target);
                onDetailInputChanged();
            }
        });
        listEl.addEventListener('keydown', (event) => {
            if (event.target.classList.contains('detail-day-input') && event.key === 'Enter') {
                event.preventDefault();
                confirmDayInput(event.target.getAttribute('data-date'));
            }
        });
        listEl.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-action]');
            if (!btn) return;
            const action = btn.getAttribute('data-action');
            const dateStr = btn.getAttribute('data-date');
            if (action === 'confirm-day') confirmDayInput(dateStr);
            else if (action === 'clear-day') clearDayInput(dateStr);
        });
    }
}

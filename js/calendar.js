/**
 * カスタムカレンダーモーダル
 */
import { state } from './state.js';
import { formatDateForInput, formatJapaneseDate } from './utils.js';
import { t } from './i18n.js';

let onCalendarHomeUpdate = null;

export function setCalendarHomeUpdateCallback(cb) {
    onCalendarHomeUpdate = cb;
}

export function openCalendarModal(target) {
    state.activeCalendarTarget = target;
    const modal = document.getElementById('calendarModal');
    const titleEl = document.getElementById('calendarModalTitle');
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');

    let currentVal = '';
    if (target === 'start') { titleEl.textContent = t('calStartTitle'); currentVal = startDateInput.value; }
    else if (target === 'end') { titleEl.textContent = t('calEndTitle'); currentVal = endDateInput.value; }
    else if (target === 'detailStart') { titleEl.textContent = t('calStartTitle'); currentVal = document.getElementById('detailStartDateInput').value; }
    else if (target === 'detailEnd') { titleEl.textContent = t('calEndTitle'); currentVal = document.getElementById('detailEndDateInput').value; }

    const baseDate = currentVal ? new Date(currentVal + 'T00:00:00') : new Date();
    state.calendarViewYear = baseDate.getFullYear();
    state.calendarViewMonth = baseDate.getMonth();

    renderCalendarGrid();
    modal.classList.remove('hidden');
}

export function closeCalendarModal() {
    document.getElementById('calendarModal').classList.add('hidden');
    state.activeCalendarTarget = null;
}

export function changeCalendarMonth(delta) {
    state.calendarViewMonth += delta;
    if (state.calendarViewMonth < 0) { state.calendarViewMonth = 11; state.calendarViewYear--; }
    else if (state.calendarViewMonth > 11) { state.calendarViewMonth = 0; state.calendarViewYear++; }
    renderCalendarGrid();
}

export function renderCalendarGrid() {
    const monthLabel = document.getElementById('calendarMonthLabel');
    const grid = document.getElementById('calendarDaysGrid');
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    monthLabel.textContent = `${state.calendarViewYear}/${state.calendarViewMonth + 1}`;

    let selectedStr = '';
    if (state.activeCalendarTarget === 'start') selectedStr = startDateInput.value;
    else if (state.activeCalendarTarget === 'end') selectedStr = endDateInput.value;
    else if (state.activeCalendarTarget === 'detailStart') selectedStr = document.getElementById('detailStartDateInput').value;
    else if (state.activeCalendarTarget === 'detailEnd') selectedStr = document.getElementById('detailEndDateInput').value;

    const todayStr = formatDateForInput(new Date());
    const firstDay = new Date(state.calendarViewYear, state.calendarViewMonth, 1).getDay();
    const daysInMonth = new Date(state.calendarViewYear, state.calendarViewMonth + 1, 0).getDate();

    let html = '';
    for (let i = 0; i < firstDay; i++) html += `<div class="p-2"></div>`;

    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${state.calendarViewYear}-${String(state.calendarViewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isSelected = dateStr === selectedStr;
        const isToday = dateStr === todayStr;

        let btnClass = 'p-2 rounded-md font-bold transition-colors tap-bounce ';
        if (isSelected) btnClass += 'bg-amber-400 text-black border-2 border-white shadow-md';
        else if (isToday) btnClass += 'bg-black text-emerald-300 border border-emerald-400 hover:bg-white hover:text-black';
        else btnClass += 'bg-black/60 text-white border border-white/20 hover:bg-amber-400 hover:text-black';

        html += `<button type="button" data-cal-date="${dateStr}" class="${btnClass}">${d}</button>`;
    }
    grid.innerHTML = html;
}

export function selectCalendarDate(dateStr) {
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');

    if (state.activeCalendarTarget === 'start') {
        startDateInput.value = dateStr;
        if (endDateInput.value && endDateInput.value < dateStr) endDateInput.value = dateStr;
        if (onCalendarHomeUpdate) onCalendarHomeUpdate();
        if (!endDateInput.value) {
            openCalendarModal('end');
            return;
        }
    } else if (state.activeCalendarTarget === 'end') {
        endDateInput.value = dateStr;
        if (startDateInput.value && startDateInput.value > dateStr) startDateInput.value = dateStr;
        if (onCalendarHomeUpdate) onCalendarHomeUpdate();
    } else if (state.activeCalendarTarget === 'detailStart') {
        const dStartInp = document.getElementById('detailStartDateInput');
        const dEndInp = document.getElementById('detailEndDateInput');
        dStartInp.value = dateStr;
        if (dEndInp.value && dEndInp.value < dateStr) dEndInp.value = dateStr;
        document.getElementById('detailStartDateDisplay').textContent = formatJapaneseDate(dStartInp.value);
        document.getElementById('detailEndDateDisplay').textContent = formatJapaneseDate(dEndInp.value);
    } else if (state.activeCalendarTarget === 'detailEnd') {
        const dStartInp = document.getElementById('detailStartDateInput');
        const dEndInp = document.getElementById('detailEndDateInput');
        dEndInp.value = dateStr;
        if (dStartInp.value && dStartInp.value > dateStr) dStartInp.value = dateStr;
        document.getElementById('detailStartDateDisplay').textContent = formatJapaneseDate(dStartInp.value);
        document.getElementById('detailEndDateDisplay').textContent = formatJapaneseDate(dEndInp.value);
    }
    closeCalendarModal();
}

export function selectCalendarToday() {
    selectCalendarDate(formatDateForInput(new Date()));
}

export function clearCalendarSelection() {
    const startDateInput = document.getElementById('startDateInput');
    const endDateInput = document.getElementById('endDateInput');
    if (state.activeCalendarTarget === 'start') {
        startDateInput.value = '';
        if (onCalendarHomeUpdate) onCalendarHomeUpdate();
    } else if (state.activeCalendarTarget === 'end') {
        endDateInput.value = '';
        if (onCalendarHomeUpdate) onCalendarHomeUpdate();
    }
    closeCalendarModal();
}

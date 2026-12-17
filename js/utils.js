/**
 * 数値単位変換・日付処理・IME制御・表示用ユーティリティ
 */
import { state } from './state.js';

export const GAME_UNIT_NAMES = [
    '', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No',
    'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod',
    'Vg', 'Uvg', 'Dvg', 'Tvg', 'Qavg', 'Qivg', 'Sxvg', 'Spvg', 'Ocvg', 'Novg', 'Tg'
];

let onAutoUnitModeCallback = null;

export function setOnAutoUnitMode(cb) {
    onAutoUnitModeCallback = cb;
}

export function parseGameNumber(raw) {
    if (raw === null || raw === undefined) return 0;
    if (typeof raw === 'number') return isFinite(raw) ? raw : 0;

    const cleaned = String(raw)
        .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
        .replace(/[Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
        .replace(/[．。・]/g, '.')
        .replace(/,/g, '')
        .trim();

    if (!cleaned) return 0;

    const match = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*([a-zA-Z]*)$/);
    if (!match) {
        const fallback = Number(cleaned);
        return isFinite(fallback) ? fallback : 0;
    }

    const num = parseFloat(match[1]);
    const suffix = match[2];
    if (!isFinite(num)) return 0;
    if (!suffix) return num;

    const suffixLower = suffix.toLowerCase();
    const stdIdx = GAME_UNIT_NAMES.findIndex(u => u && u.toLowerCase() === suffixLower);
    if (stdIdx > 0) return num * Math.pow(1000, stdIdx);

    if (/^[a-z]{2}$/.test(suffixLower)) {
        const c1 = suffixLower.charCodeAt(0) - 97;
        const c2 = suffixLower.charCodeAt(1) - 97;
        const aaOrder = c1 * 26 + c2;
        return num * Math.pow(1000, 12 + aaOrder);
    }
    return num;
}

export function formatGameNumber(val) {
    const num = Number(val);
    if (!isFinite(num) || num === 0) return '0';
    const abs = Math.abs(num);

    if (state.unitDisplayMode === 'raw' && abs < 1e21) return Math.round(num).toLocaleString('ja-JP');
    if (abs < 1000) return Number.isInteger(num) ? num.toLocaleString('ja-JP') : num.toFixed(2).replace(/\.?0+$/, '');

    const tier = Math.floor(Math.log10(abs) / 3);
    if (tier < GAME_UNIT_NAMES.length) {
        const scaled = num / Math.pow(1000, tier);
        const formatted = Math.abs(scaled) >= 100 ? scaled.toFixed(1).replace(/\.0$/, '') : scaled.toFixed(2).replace(/\.?0+$/, '');
        return `${formatted}${GAME_UNIT_NAMES[tier]}`;
    }

    const aaOrder = tier - 12;
    if (aaOrder >= 0 && aaOrder < 26 * 26) {
        const c1 = String.fromCharCode(97 + Math.floor(aaOrder / 26));
        const c2 = String.fromCharCode(97 + (aaOrder % 26));
        const scaled = num / Math.pow(1000, tier);
        const formatted = Math.abs(scaled) >= 100 ? scaled.toFixed(1).replace(/\.0$/, '') : scaled.toFixed(2).replace(/\.?0+$/, '');
        return `${formatted}${c1}${c2}`;
    }
    return num.toExponential(2);
}

export function activateFullWidthInput(el) {
    if (!el) return;
    el.setAttribute('lang', 'ja');
    el.setAttribute('inputmode', 'text');
    el.style.imeMode = 'active';
}

export function activateHalfWidthInput(el) {
    if (!el) return;
    el.setAttribute('inputmode', 'text');
    el.setAttribute('lang', 'en');
    el.style.imeMode = 'disabled';
    enforceGameNumericInput(el);
    try { el.select(); } catch (e) {}
}

export function enforceGameNumericInput(el, event = null) {
    if (!el) return;
    if (event && event.isComposing) {
        setTimeout(() => enforceGameNumericInput(el, null), 10);
        return;
    }

    const orig = el.value;
    const converted = orig
        .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
        .replace(/[Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
        .replace(/[．。・]/g, '.')
        .replace(/[^0-9.a-zA-Z]/g, '');
    if (orig !== converted) {
        const pos = el.selectionStart;
        el.value = converted;
        if (typeof pos === 'number') {
            const nextPos = Math.min(pos, converted.length);
            try { el.setSelectionRange(nextPos, nextPos); } catch (e) {}
        }
    }

    // 単位（アルファベット）が入力されたら自動で Sx/Sp モードへ切り替える
    if (/[a-zA-Z]/.test(el.value) && state.unitDisplayMode !== 'auto') {
        state.unitDisplayMode = 'auto';
        if (onAutoUnitModeCallback) onAutoUnitModeCallback();
    }
}

export function updateSyncBadge(statusType, text) {
    const dot = document.getElementById('syncDot');
    const label = document.getElementById('syncStatusText');
    if (!dot || !label) return;
    label.textContent = text;
    if (statusType === 'syncing') dot.className = 'w-2 h-2 mr-1.5 bg-amber-400 rounded-none animate-ping';
    else if (statusType === 'error') dot.className = 'w-2 h-2 mr-1.5 bg-rose-500 rounded-none';
    else dot.className = 'w-2 h-2 mr-1.5 bg-emerald-400 rounded-none animate-pulse';
}

export function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function formatDateForInput(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function normalizeDateStr(raw) {
    if (!raw) return null;
    const s = String(raw).trim();
    const match = s.match(/(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
    if (match) return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    const parsed = new Date(s);
    if (!isNaN(parsed.getTime())) return formatDateForInput(parsed);
    return null;
}

export function formatJapaneseDate(dateStr) {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return dateStr;
    return `${Number(parts[0])}/${Number(parts[1])}/${Number(parts[2])}`;
}

export function buildDateRangeArray(startStr, endStr) {
    const start = new Date(startStr + 'T00:00:00');
    const end = new Date(endStr + 'T00:00:00');
    const list = [];
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return list;

    const cur = new Date(start);
    let safety = 0;
    while (cur <= end && safety < 730) {
        list.push(formatDateForInput(cur));
        cur.setDate(cur.getDate() + 1);
        safety++;
    }
    return list;
}

export function getRankBadgeInfo(pct, hasLogged = true) {
    if (!hasLogged) {
        return { label: 'ランク なし', badgeClass: 'bg-slate-900 text-slate-400 border-slate-500' };
    }
    if (pct >= 100) {
        return { label: '★ ランク S', badgeClass: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-black border-white shadow-[0_0_10px_rgba(250,204,21,0.65)]' };
    } else if (pct >= 70) {
        return { label: '◆ ランク A', badgeClass: 'bg-emerald-400 text-black border-white shadow-[0_0_8px_rgba(52,211,153,0.45)]' };
    } else if (pct >= 30) {
        return { label: '▲ ランク B', badgeClass: 'bg-sky-400 text-black border-white' };
    }
    return { label: '● ランク C', badgeClass: 'bg-rose-950/90 text-rose-300 border-rose-400' };
}

export function getProgressColorTheme(pct) {
    if (pct >= 100) {
        return {
            barClass: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 shadow-[0_0_10px_rgba(250,204,21,0.7)]',
            textClass: 'text-amber-300'
        };
    } else if (pct >= 70) {
        return {
            barClass: 'bg-emerald-400',
            textClass: 'text-emerald-300'
        };
    } else if (pct >= 30) {
        return {
            barClass: 'bg-sky-400',
            textClass: 'text-sky-300'
        };
    }
    return {
        barClass: 'bg-rose-400',
        textClass: 'text-rose-300'
    };
}

export function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    let borderClass = 'border-white text-white';
    if (type === 'success') borderClass = 'border-emerald-400 text-emerald-200';
    else if (type === 'error') borderClass = 'border-rose-400 text-rose-200';
    else borderClass = 'border-amber-400 text-amber-200';

    toast.className = `pointer-events-auto bg-[#060913] border-2 ${borderClass} rounded-md px-4 py-3 text-xs font-bold shadow-xl transition-all duration-300`;
    toast.textContent = `▶ ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

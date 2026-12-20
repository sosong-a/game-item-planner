/**
 * 漢字／ひらがな表記辞書・表示モード切替
 */
import { state, SCRIPT_MODE_STORAGE_KEY } from './state.js';
import { showToast, updateSyncBadge } from './utils.js';

let refreshViewsCallback = null;

export function setI18nRefreshCallback(cb) {
    refreshViewsCallback = cb;
}

export const i18nDict = {
    hiragana: {
        appTitle: 'アイテムしゅうしゅう すすみぐあい',
        appSubtitle: '▶ 1にちの もくひょうすうを けいさんして ブラウザに きろくします',
        toggleScriptBtn: '漢字にする',
        unitBtnAuto: '単位: じどう(Sx/Sp)',
        unitBtnRaw: '単位: つうじょうすうち',
        unitInputHint: '※ K, M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc... や aa, ab などのたんいも にゅうりょくできます',
        formTitle: 'もくひょうせってい',
        editBadge: 'へんしゅうモード',
        labelItemName: '◆ もくひょう・アイテムめい（にんい）',
        placeholderItemName: 'れい: イベントメダル（くうらんOK）',
        labelTargetAmount: '◆ もくひょうすう',
        placeholderTargetAmount: 'れい: 5000 / 1.5Sx',
        labelCurrentAmount: '◆ いまの しょじすう',
        placeholderCurrentAmount: 'れい: 1200 / 500Qi',
        labelStartDate: '◆ かいしび',
        labelEndDate: '◆ しゅうりょうび',
        openCalendar: 'カレンダーを ひらく',
        resRemainingLabel: 'のこりひつよう',
        unitPiece: 'こ',
        resDaysPrefix: 'のこり',
        unitDay: 'にち',
        resDailyHeader: '【 1にちあたりの へいきんノルマ 】',
        unitPiecePerDay: 'こ / にち',
        resProgressLabel: 'たっせいりつ',
        saveBtn: 'きろくを ほぞんする',
        updateBtn: 'きろくを こうしんする',
        cancelBtn: 'やめる',
        storageSettingsTitle: '▶ データかんり（バックアップ・ふくげん）',
        storageDesc: 'きろくは このブラウザの localStorage に じどうほぞんされます。べつのたんまつへ うつすときは バックアップを つかってください。',
        exportBtn: 'JSONでほぞん',
        importBtn: 'JSONからよみこみ',
        openLabel: 'ひらく',
        listTitle: 'きろくされた もくひょういちらん',
        syncWaiting: 'ローカルほぞん じゅんびOK',
        selectAllLabel: 'すべて えらぶ',
        deleteSelectedLabel: 'えらんだものを けす',
        deleteAllLabel: 'すべて けす',
        quickJumpLabel: '▶ クイックいどう:',
        footerHint: '▶ もくひょうを えらぶと ひべつの かくとくきろく がめんへ すすみます',
        backToListBtn: '◀ いちらんへ もどる',
        editGoalBtn: '◆ もくひょうすう・きかんを へんこう',
        detailBadge: 'もくひょう しょうさい',
        rankCriteriaHint: '（S:100% / A:70%〜 / B:30%〜 / C:0%〜）',
        detailPeriodLabel: '◆ きかん:',
        detailDailyLabel: '1にちの もくひょうめやす',
        detailTargetLabel: 'もくひょうすう',
        detailInitialLabel: 'さいしょの しょじすう',
        detailCurrentLabel: 'いまの ごうけい',
        detailRemainingLabel: 'あと ひつよう',
        detailProgressLabel: 'ぜんたいの たっせいど',
        dailyListTitle: 'ひべつ かくとくきろく',
        dailyListDesc: 'すうじを いれたあと、みぎの「✓」ボタン（または うえの ほぞんボタン）で かくてい・きろくします',
        saveDetailBtn: 'きろくを ほぞん',
        labelRecordMode: '◆ まいにちの きろくモード（あとで へんこうか）',
        modeDailyTitle: 'かくとくすうを にゅうりょく',
        modeDailyDesc: 'まいにち かせいだぶんを にゅうりょく',
        modeTotalTitle: 'そうしょじすうから ぎゃくさん',
        modeTotalDesc: 'ぜんじつの しょじすうから じどうけいさん',
        detailModeSwitchLabel: 'きろくモード:',
        totalInputPlaceholder: 'そうしょじすう',
        deleteModalTitle: 'きろくを けす',
        deleteModalConfirm: 'の きろくを けして よろしいですか？',
        deleteModalWarn: '※けした きろくは もとには もどりません。',
        noBtn: 'いいえ',
        yesDeleteBtn: 'はい（けす）',
        closeBtn: 'とじる',
        prevMonthBtn: '◀ まえのつき',
        nextMonthBtn: 'つぎのつき ▶',
        dowSun: 'にち',
        dowMon: 'げつ',
        dowTue: 'か',
        dowWed: 'すい',
        dowThu: 'もく',
        dowFri: 'きん',
        dowSat: 'ど',
        selectTodayBtn: 'きょうを えらぶ',
        clearBtn: 'クリア',
        calStartTitle: 'かいしびを えらぶ',
        calEndTitle: 'しゅうりょうびを えらぶ',
        emptyListLine1: 'まだ もくひょうが きろくされていません。',
        emptyListLine2: 'ひだりの「もくひょうせってい」から ほぞんしてください！',
        cardPeriodPrefix: 'きかん:',
        cardDailyQuotaLabel: '1にちノルマ:',
        cardRemainingPrefix: 'のこり',
        cardOpenDetailBtn: 'ひべつきろくを ひらく →',
        resetDayBtn: 'とりけし',
        inputPlaceholder: 'み入力'
    },
    kanji: {
        appTitle: 'アイテム収集 進捗管理',
        appSubtitle: '▶ 1日の目標数を計算してブラウザに記録します',
        toggleScriptBtn: 'ひらがなにする',
        unitBtnAuto: '単位: 自動(Sx/Sp)',
        unitBtnRaw: '単位: 通常数値',
        unitInputHint: '※ K, M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc... や aa, ab などの単位も入力できます',
        formTitle: '目標設定',
        editBadge: '編集モード',
        labelItemName: '◆ 目標・アイテム名（任意）',
        placeholderItemName: '例: イベントメダル（空欄OK）',
        labelTargetAmount: '◆ 目標数',
        placeholderTargetAmount: '例: 5000 / 1.5Sx',
        labelCurrentAmount: '◆ 現在の所持数',
        placeholderCurrentAmount: '例: 1200 / 500Qi',
        labelStartDate: '◆ 開始日',
        labelEndDate: '◆ 終了日',
        openCalendar: 'カレンダーを開く',
        resRemainingLabel: '残り必要',
        unitPiece: '個',
        resDaysPrefix: '残り',
        unitDay: '日',
        resDailyHeader: '【 1日あたりの平均ノルマ 】',
        unitPiecePerDay: '個 / 日',
        resProgressLabel: '達成率',
        saveBtn: '記録を保存する',
        updateBtn: '記録を更新する',
        cancelBtn: 'キャンセル',
        storageSettingsTitle: '▶ データ管理（バックアップ・復元）',
        storageDesc: '記録はこのブラウザの localStorage に自動保存されます。別端末へ移行する際はバックアップ機能をご利用ください。',
        exportBtn: 'JSONで保存',
        importBtn: 'JSONから読込',
        openLabel: '開く',
        listTitle: '記録された目標一覧',
        syncWaiting: 'ローカル保存 準備OK',
        selectAllLabel: 'すべて選択',
        deleteSelectedLabel: '選択項目を削除',
        deleteAllLabel: 'すべて削除',
        quickJumpLabel: '▶ クイック移動:',
        footerHint: '▶ 目標を選択すると日別の獲得記録画面へ進みます',
        backToListBtn: '◀ 一覧へ戻る',
        editGoalBtn: '◆ 目標数・期間を変更',
        detailBadge: '目標詳細',
        rankCriteriaHint: '（S:100% / A:70%〜 / B:30%〜 / C:0%〜）',
        detailPeriodLabel: '◆ 期間:',
        detailDailyLabel: '1日の目標目安',
        detailTargetLabel: '目標数',
        detailInitialLabel: '最初の所持数',
        detailCurrentLabel: '現在の合計',
        detailRemainingLabel: 'あと必要',
        detailProgressLabel: '全体の達成度',
        dailyListTitle: '日別獲得記録',
        dailyListDesc: '数字を入力したあと、右の「✓」ボタン（または上の保存ボタン）で確定・記録します',
        saveDetailBtn: '記録を保存',
        labelRecordMode: '◆ 毎日の記録モード（後で変更可）',
        modeDailyTitle: '獲得数を入力',
        modeDailyDesc: '毎日稼いだ分を入力',
        modeTotalTitle: '総所持数から逆算',
        modeTotalDesc: '前日の所持数から自動計算',
        detailModeSwitchLabel: '記録モード:',
        totalInputPlaceholder: '総所持数',
        deleteModalTitle: '記録を削除',
        deleteModalConfirm: 'の記録を削除してよろしいですか？',
        deleteModalWarn: '※削除した記録は元には戻りません。',
        noBtn: 'いいえ',
        yesDeleteBtn: 'はい（削除）',
        closeBtn: '閉じる',
        prevMonthBtn: '◀ 前月',
        nextMonthBtn: '次月 ▶',
        dowSun: '日',
        dowMon: '月',
        dowTue: '火',
        dowWed: '水',
        dowThu: '木',
        dowFri: '金',
        dowSat: '土',
        selectTodayBtn: '今日を選ぶ',
        clearBtn: 'クリア',
        calStartTitle: '開始日を選ぶ',
        calEndTitle: '終了日を選ぶ',
        emptyListLine1: 'まだ目標が記録されていません。',
        emptyListLine2: '左の「目標設定」から保存してください！',
        cardPeriodPrefix: '期間:',
        cardDailyQuotaLabel: '1日ノルマ:',
        cardRemainingPrefix: '残り',
        cardOpenDetailBtn: '日別記録を開く →',
        resetDayBtn: '取消',
        inputPlaceholder: '未入力'
    }
};

export function t(key) {
    const pack = i18nDict[state.scriptMode] || i18nDict.kanji;
    return pack[key] !== undefined ? pack[key] : (i18nDict.kanji[key] || key);
}

export function applyScriptMode() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (key) el.textContent = t(key);
    });
    const toggleBtn = document.getElementById('scriptToggleBtn');
    if (toggleBtn) toggleBtn.textContent = t('toggleScriptBtn');

    const unitBtn = document.getElementById('unitModeToggleBtn');
    if (unitBtn) unitBtn.textContent = state.unitDisplayMode === 'auto' ? t('unitBtnAuto') : t('unitBtnRaw');

    const itemInp = document.getElementById('itemNameInput');
    if (itemInp) itemInp.placeholder = t('placeholderItemName');
    const targetInp = document.getElementById('targetAmountInput');
    if (targetInp) targetInp.placeholder = t('placeholderTargetAmount');
    const currInp = document.getElementById('currentAmountInput');
    if (currInp) currInp.placeholder = t('placeholderCurrentAmount');

    const editIdx = document.getElementById('editRowIndex');
    const submitText = document.getElementById('submitBtnText');
    if (submitText) {
        submitText.textContent = (editIdx && editIdx.value !== '') ? t('updateBtn') : t('saveBtn');
    }

    updateSyncBadge('ok', state.scriptMode === 'kanji' ? 'ローカル保存 ON' : 'ローカルほぞん ON');
    if (refreshViewsCallback) refreshViewsCallback();
}

export function toggleScriptMode() {
    state.scriptMode = state.scriptMode === 'hiragana' ? 'kanji' : 'hiragana';
    localStorage.setItem(SCRIPT_MODE_STORAGE_KEY, state.scriptMode);
    applyScriptMode();
}

export function hasUnitInActiveValues() {
    const unitPattern = /[a-zA-Z]/;

    // 入力フォーム・詳細フォーム内の値をチェック
    const fieldIds = ['targetAmountInput', 'currentAmountInput', 'detailTargetInput', 'detailBaseAmountInput'];
    for (const id of fieldIds) {
        const el = document.getElementById(id);
        if (el && unitPattern.test(el.value)) return true;
    }

    // 詳細画面の日別入力欄をチェック
    const dayInputs = document.querySelectorAll('.detail-day-input');
    for (const inp of dayInputs) {
        if (unitPattern.test(inp.value)) return true;
    }

    // 保存済みの目標データをチェック
    for (const row of state.goalRows) {
        if (!row) continue;
        if (unitPattern.test(String(row[1] || '')) || unitPattern.test(String(row[2] || ''))) return true;
        if (row[6]) {
            try {
                const meta = JSON.parse(String(row[6]));
                if (meta) {
                    if (unitPattern.test(String(meta.rawTargetInput || '')) || unitPattern.test(String(meta.rawBaseInput || ''))) {
                        return true;
                    }
                    if (meta.logs && typeof meta.logs === 'object') {
                        for (const val of Object.values(meta.logs)) {
                            if (unitPattern.test(String(val || ''))) return true;
                        }
                    }
                }
            } catch (e) {}
        }
    }
    return false;
}

export function toggleUnitDisplayMode() {
    if (state.unitDisplayMode === 'auto') {
        if (hasUnitInActiveValues()) {
            const isKanji = state.scriptMode === 'kanji';
            showToast(
                isKanji
                    ? 'アルファベット単位がついている状態で通常数値には切り替えられません'
                    : 'アルファベットたんいが ついている じょうたいで つうじょうすうちには きりかえられません',
                'error'
            );
            return;
        }
        state.unitDisplayMode = 'raw';
    } else {
        state.unitDisplayMode = 'auto';
    }
    applyScriptMode();
}

# game-item-planner

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-%E5%85%AC%E9%96%8B%E4%B8%AD-brightgreen?logo=githubpages&logoColor=white)](https://sosong-a.github.io/game-item-planner/)
[![Check HTML & JS](https://github.com/sosong-a/game-item-planner/actions/workflows/check.yml/badge.svg)](https://github.com/sosong-a/game-item-planner/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/github/license/sosong-a/game-item-planner)](./LICENSE)
[![Last Commit](https://img.shields.io/github/last-commit/sosong-a/game-item-planner)](https://github.com/sosong-a/game-item-planner/commits/main)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-CDN-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**アイテム収集 進捗管理（Game Item Quota Calculator）**

ゲームのイベントや周回で集めたいアイテムの「1日あたりの目標数（ノルマ）」を計算し、日別の獲得記録をブラウザに保存できる Web アプリです。

## 公開ページ

GitHub Pages で公開しています。

- https://sosong-a.github.io/game-item-planner/

## 主な機能

- **目標設定とノルマ自動計算**
  - アイテム名（任意）・目標数・現在の所持数・開始日／終了日を設定すると、残り必要数・残り日数・1日あたりの平均ノルマ・達成率を計算します。
  - カレンダーから開始日・終了日を選択できます。
- **日別の獲得記録とランク表示**
  - 「獲得数を入力」モードと「総所持数から逆算」モードを切り替えて記録できます。
  - 達成ペースに応じたランク表示（S: 100% / A: 70%〜 / B: 30%〜 / C: 0%〜）に対応しています。
- **大きな単位の数値に対応**
  - 通常数値と単位表示（`K`, `M`, `B`, `T`, `Qa`, `Qi`, `Sx`, `Sp`, `Oc`, `No`, `Dc` ... や `aa`, `ab` など）の自動表示を切り替えられます。
- **漢字 / ひらがな表示の切り替え**
  - 画面内の表示をワンクリックで切り替えられます。
- **複数目標の管理**
  - 一覧表示、クイック移動、編集、個別／選択／一括削除に対応しています。
- **データ保存・バックアップ**
  - 記録はこのブラウザの `localStorage` に自動保存されます。
  - 別の端末・ブラウザへ移したいときは、JSON ファイルでのバックアップ（エクスポート）と復元（インポート）を使えます。

## 動作確認の方法（VS Code Live Server）

このアプリは ES Modules（`<script type="module">`）構成になっているため、HTML ファイルを直接ダブルクリック（`file://`）しても動作しません。ローカル HTTP サーバー経由で開いてください。

1. VS Code でこのフォルダを開く
2. 拡張機能 **Live Server** をインストール（初回のみ）
3. `index.html` を右クリック → **Open with Live Server**（または画面右下の **Go Live**）をクリック

## ファイル構成と役割（Gemini での修正ガイド）

ファイルを分割しているため、修正したい内容に関係するファイルだけを AI（Gemini など）に渡して修正できます。

| ファイル | 役割 |
| :--- | :--- |
| `index.html` | 画面の骨組み（HTML）とファイル構成ガイド |
| `css/style.css` | RPG ウィンドウ風デザインなどのカスタム CSS |
| `js/state.js` | アプリ全体で共有するデータ・状態（目標リスト、表示モードなど） |
| `js/storage.js` | `localStorage` への保存・読込、JSON バックアップの入出力 |
| `js/utils.js` | ゲーム単位変換（`K/M/B/T/Qa/Qi/Sx/Sp/aa...`）、日付処理、IME 制御、ランク・色判定、トースト通知 |
| `js/i18n.js` | 漢字／ひらがなの文言辞書と表示モード切り替え |
| `js/calendar.js` | カレンダーモーダルの表示・月移動・日付選択 |
| `js/home-view.js` | ホーム画面（ノルマ計算、目標設定フォーム、一覧カード表示、削除モーダル） |
| `js/detail-view.js` | 詳細画面（日別記録リスト、インライン編集、進捗再計算、自動保存） |
| `js/main.js` | 起動時の初期化、各ボタン・入力欄へのイベント登録（`addEventListener`） |

### どのファイルを渡せばいいか迷ったとき

1. まず **`index.html`** を Gemini に貼り、やりたいこと（例：「〇〇のボタンを追加したい」「計算方法を変えたい」）を伝えて、**「どのファイルを追加で渡せばいいか教えて」** と聞いてください。
2. 案内されたファイル（1〜2個）を追加で渡して修正してもらい、VS Code に貼り戻して Live Server で動作を確認します。

## 使っている技術

- HTML / CSS / JavaScript（ビルド不要・ES Modules 構成）
- [Tailwind CSS](https://tailwindcss.com/)（CDN）
- [Google Fonts](https://fonts.google.com/)（DotGothic16 / Inter / Noto Sans JP）
- [Font Awesome](https://fontawesome.com/) 6.4.0

## 更新のしかた

1. 上記のガイドに沿って対象ファイルを修正し、Live Server で動作を確認します。
2. 変更をコミットして `main` ブランチへ反映します（GitHub 上で対象ファイルを直接編集して **Commit changes** しても反映できます）。
3. しばらくすると GitHub Pages の公開ページに自動で反映されます。

> [!TIP]
> ブラウザの `localStorage` にデータが保存されるため、別の端末やブラウザではデータは共有されません。大切な記録がある場合は、アプリ内の「JSONで保存」からバックアップを取っておくと安心です。

## ライセンス

[MIT License](./LICENSE) © 2026 sosong-a

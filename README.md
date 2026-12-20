# game-item-planner

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-%E5%85%AC%E9%96%8B%E4%B8%AD-brightgreen?logo=githubpages&logoColor=white)](https://sosong-a.github.io/game-item-planner/)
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

## ファイル構成

```text
.
├── index.html   # アプリ本体（HTML / CSS / JavaScript の単一ファイル構成）
├── LICENSE      # MIT License
└── README.md    # このファイル
```

Gemini Canvas でそのままプレビュー・編集しやすいように、あえて `index.html` の 1 ファイル構成にしています。

## 使っている技術

- HTML / CSS / JavaScript（ビルド不要の単一ファイル）
- [Tailwind CSS](https://tailwindcss.com/)（CDN）
- [Google Fonts](https://fonts.google.com/)（DotGothic16 / Inter / Noto Sans JP）
- [Font Awesome](https://fontawesome.com/) 6.4.0

## 更新のしかた（Gemini Canvas から反映する場合）

1. Gemini Canvas でアプリの HTML コードをコピーします。
2. GitHub でこのリポジトリの `index.html` を開き、編集（鉛筆アイコン）をクリックします。
3. 中身を貼り付けて置き換え、変更内容のメモを書いて **Commit changes** を押します。
4. しばらくすると GitHub Pages の公開ページに自動で反映されます。

> [!TIP]
> ブラウザの `localStorage` にデータが保存されるため、別の端末やブラウザではデータは共有されません。大切な記録がある場合は、アプリ内の「JSONで保存」からバックアップを取っておくと安心です。

## ライセンス

[MIT License](./LICENSE) © 2026 sosong-a

# 還原度報告 — angular-material

原站：Angular Material UI component library
驗證時間：2026-10-07T20:12:07.939Z
比對基準：2026-09-05 的 capture（已凍結）　距今 32 天

> ⚠️ 基準已 32 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug angular-material --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：2/2
- **排版**：3/3（6 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：3/3

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FAF9FD | #FAF9FD | 0 | 完全一致 |
| 頁面文字色 | #1A1B1F | #1A1B1F | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #D7E3FF | primaryContainer | 0 | 完全一致 |
| #FAF9FD | neutral | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 56px/w500/lh1 | 56px/w500/lh1 | 0% | 0 | ✓ |
| h2 | 20px/w300/lh1.4 | 32px/w400/lh1.25 | 60% | -0.15 | ✗ |
| h3 | 20px/w300/lh1.4 | 28px/w400/lh1.29 | 40% | -0.11 | ✗ |
| h4 | 20px/w300/lh1.4 | 24px/w400/lh1.33 | 20% | -0.07 | ✗ |
| h5 | 20px/w300/lh1.4 | 22px/w400/lh1.27 | 10% | -0.13 | ✗ |
| h6 | 20px/w300/lh1.4 | 16px/w500/lh1.5 | -20% | 0.1 | ✗ |
| body-md | 16px/w400/lh1.75 | 16px/w400/lh1.75 | 0% | 0 | ✓ |
| ui-label | 14px/w500/lhnull | 14px/w500/lh1.43 | 0% | — | ✓ |
| code | 14px/w500/lhnull | 14px/w400/lh1.5 | 0% | — | ✗ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/angular-material/viewport.png`
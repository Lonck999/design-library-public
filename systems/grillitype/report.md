# 還原度報告 — grillitype

原站：Welcome to Grilli Type – Independent Swiss Type Foundry
驗證時間：2026-10-07T20:12:41.044Z
比對基準：2026-08-29 的 capture（已凍結）　距今 39 天

> ⚠️ 基準已 39 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug grillitype --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：2/2
- **排版**：4/4（3 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：2/2

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #000000 | #000000 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #F9F9F9 | surface | 0 | 完全一致 |
| #FFFFFF | neutral | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 16px/w400/lh1.75 | 16px/w400/lh1.75 | 0% | 0 | ✓ |
| h2 | 16px/w400/lh1.38 | 16px/w400/lh1.38 | 0% | 0 | ✓ |
| h3 | 16px/w400/lh1.75 | 16px/w400/lh1.38 | 0% | -0.37 | ✗ |
| h4 | 16px/w400/lh1.75 | 20px/w400/lh1.4 | 25% | -0.35 | ✗ |
| body-md | 16px/w400/lh1.38 | 16px/w400/lh1.38 | 0% | 0 | ✓ |
| body-sm | 16px/w400/lh1.38 | 12px/w400/lh1.4 | -25% | 0.03 | ✗ |
| ui-label | 16px/w400/lhnull | 16px/w400/lh1.2 | 0% | — | ✓ |

## 特徵 CSS 覆蓋

- ✓ hover/focus 狀態
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/grillitype/viewport.png`
# 還原度報告 — cloudscape

原站：Cloudscape Demos - Table view
驗證時間：2026-10-07T20:12:22.545Z
比對基準：2026-09-07 的 capture（已凍結）　距今 30 天

> ⚠️ 基準已 30 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug cloudscape --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：4/4（1 項為第三方元件，不適用）
- **排版**：5/5（2 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：3/3

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FCFCFD | #FFFFFF | 0.79 | 完全一致 |
| 頁面文字色 | #0F141A | #0F141A | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FCFCFD | background | 0.79 | 完全一致 |
| #FFFFFF | background | 0 | 完全一致 |
| #161D26 | text | 3.28 | 可接受 |
| #006CE0 | primary | 0 | 完全一致 |
| #0F1B2A | — | — | 不適用 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 24px/w700/lh1.25 | 24px/w700/lh1.25 | 0% | 0 | ✓ |
| h2 | 18px/w700/lh1.22 | 18px/w700/lh1.22 | 0% | 0 | ✓ |
| h3 | 18px/w700/lh1.22 | 16px/w700/lh1.25 | -11.1% | 0.03 | ✗ |
| ui-label | 14px/w700/lh1.43 | 14px/w700/lh1.43 | 0% | 0 | ✓ |
| column-header | 14px/w400/lh1.43 | 14px/w700/lh1.43 | 0% | 0 | ✓ |
| code | 14px/w400/lh1.43 | 12px/w400/lh1.33 | -14.3% | -0.1 | ✗ |
| link | 14px/w400/lh1.43 | 14px/w400/lh1.43 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/cloudscape/viewport.png`
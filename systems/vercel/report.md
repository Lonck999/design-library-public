# 還原度報告 — vercel

原站：Agentic Infrastructure - Vercel
驗證時間：2026-10-07T20:13:59.248Z
比對基準：2026-08-29 的 capture（已凍結）　距今 39 天

> ⚠️ 基準已 39 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug vercel --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：2/2
- **排版**：4/4（3 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：3/3

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FAFAFA | #FFFFFF | 1 | 肉眼難辨 |
| 頁面文字色 | #171717 | #171717 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | neutral | 0 | 完全一致 |
| #171717 | primary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 64px/w400/lh1 | 64px/w400/lh1 | 0% | 0 | ✓ |
| h2 | 56px/w450/lh1 | 56px/w450/lh1 | 0% | 0 | ✓ |
| body-md | 14px/w400/lh1.43 | 14px/w400/lh1.43 | 0% | 0 | ✓ |
| body-lg | 14px/w400/lh1.43 | 16px/w400/lh1.5 | 14.3% | 0.07 | ✗ |
| body-sm | 14px/w400/lh1.43 | 12px/w400/lh1.33 | -14.3% | -0.1 | ✗ |
| ui-label | 16px/w500/lh1.5 | 16px/w500/lh1.5 | 0% | 0 | ✓ |
| code | 14px/w400/lh1.43 | 14px/w400/lh1.43 | 0% | 0 | ✗ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/vercel/viewport.png`
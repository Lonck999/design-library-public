# 還原度報告 — supabase

原站：Supabase | The Postgres Development Platform
驗證時間：2026-10-07T20:13:44.638Z
比對基準：2026-08-29 的 capture（已凍結）　距今 39 天

> ⚠️ 基準已 39 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug supabase --style <風格> --dry-run`

## 分數

- **色彩基準**：n/a
- **原站主色覆蓋**：5/5
- **排版**：7/7（3 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：5/5

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FDFDFD | #131413 | 91.15 | 不適用 |
| 頁面文字色 | #030303 | #EDEFEE | 91.84 | 不適用 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | ink | 3.59 | 可接受 |
| #F8F3EF | ink | 3.58 | 可接受 |
| #FDFDFD | ink | 3.22 | 可接受 |
| #72E3AD | brandLight | 0 | 完全一致 |
| #FDFDFD | ink | 3.22 | 可接受 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 46px/w500/lh1 | 46px/w500/lh1 | 0% | 0 | ✓ |
| h2 | 34px/w600/lh1.2 | 34px/w600/lh1.2 | 0% | 0 | ✓ |
| h3 | 34px/w600/lh1.11 | 24px/w600/lh1.25 | -29.4% | 0.14 | ✗ |
| h4 | 14px/w500/lh1.43 | 14px/w500/lh1.43 | 0% | 0 | ✓ |
| body-lg | 15px/w450/lh1.5 | 18px/w400/lh1.55 | 20% | 0.05 | ✗ |
| body | 16px/w450/lh1.5 | 16px/w450/lh1.5 | 0% | 0 | ✓ |
| body-copy | 15px/w450/lh1.5 | 15px/w450/lh1.5 | 0% | 0 | ✓ |
| body-sm | 15px/w450/lh1.5 | 12px/w450/lh1.33 | -20% | -0.17 | ✗ |
| ui-label | 14px/w450/lhnull | 14px/w450/lh1.5 | 0% | — | ✓ |
| code | 13px/w500/lh1.7 | 13px/w500/lh1.7 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 漸層
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/supabase/viewport.png`
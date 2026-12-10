# 還原度報告 — supaste

原站：Supaste — Clipboard History Manager for Mac
驗證時間：2026-10-07T20:13:46.816Z
比對基準：2026-09-03 的 capture（已凍結）　距今 34 天

> ⚠️ 基準已 34 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug supaste --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：4/4（5 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：5/5

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #F7F7F7 | 1.6 | 肉眼難辨 |
| 頁面文字色 | #000000 | #000000 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | surface | 0 | 完全一致 |
| #FFFFFF | surface | 0 | 完全一致 |
| #000000 | surfaceDark | 0 | 完全一致 |
| #FFFFFF | surface | 0 | 完全一致 |
| #0080FF | primary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| display | 60px/w700/lh1 | 80px/w700/lh1 | 33.3% | 0 | ✗ |
| displaySerif | 60px/w700/lh1 | 80px/w400/lh1 | 33.3% | 0 | ✗ |
| h2 | 60px/w700/lh1 | 60px/w700/lh1 | 0% | 0 | ✓ |
| h3 | 50px/w700/lh1 | 50px/w700/lh1 | 0% | 0 | ✓ |
| h4 | 30px/w700/lh1 | 30px/w700/lh1 | 0% | 0 | ✓ |
| sectionLabel | 16px/w600/lh1 | 20px/w600/lh1 | 25% | 0 | ✗ |
| body | 16px/w400/lh1.4 | 16px/w400/lh1.4 | 0% | 0 | ✓ |
| ui-label | 12px/w400/lhnull | 14px/w500/lh1.2 | 16.7% | — | ✗ |
| ui-small | 12px/w400/lhnull | 12px/w400/lh1.6 | 0% | — | ✗ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 漸層

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/supaste/viewport.png`
# 還原度報告 — neumorphism-io

原站：Neumorphism CSS shadow generator
驗證時間：2026-10-07T20:13:11.709Z
比對基準：2026-08-28 的 capture（已凍結）　距今 40 天

> ⚠️ 基準已 40 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug neumorphism-io --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：6/6（1 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：4/4

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #E0E0E0 | #E0E0E0 | 0 | 完全一致 |
| 頁面文字色 | #001F3F | #001F3F | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #001F3F | primary | 0 | 完全一致 |
| #111827 | codeBg | 0 | 完全一致 |
| #FFFFFF | highlight | 0 | 完全一致 |
| #3B843C | secondary | 0 | 完全一致 |
| #EFEFEF | surfaceAlt | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 35px/w700/lh1.5 | 35px/w700/lh1.5 | 0% | 0 | ✓ |
| h2 | 16px/w400/lh1.5 | 16px/w400/lh1.5 | 0% | 0 | ✓ |
| h3 | 14px/w600/lh1.71 | 14px/w600/lh1.71 | 0% | 0 | ✓ |
| body | 16px/w400/lh1.5 | 16px/w400/lh1.63 | 0% | 0.13 | ✓ |
| ui-label | 16px/w600/lh1.5 | 16px/w600/lh1.5 | 0% | 0 | ✓ |
| ui-small | 12px/w400/lh1.33 | 12px/w400/lh1.33 | 0% | 0 | ✗ |
| code | 10px/w400/lh1.5 | 10px/w400/lh1.5 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/neumorphism-io/viewport.png`
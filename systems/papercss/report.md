# 還原度報告 — papercss

原站：PaperCSS • the less formal CSS framework
驗證時間：2026-10-07T20:13:23.947Z
比對基準：2026-09-03 的 capture（已凍結）　距今 34 天

> ⚠️ 基準已 34 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug papercss --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：1/1
- **排版**：6/6（1 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：6/6

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #41403E | #41403E | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | neutral | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 80px/w400/lh1.15 | 80px/w400/lh1.15 | 0% | 0 | ✓ |
| h2 | 60px/w400/lh1.15 | 60px/w400/lh1.15 | 0% | 0 | ✓ |
| h3 | 40px/w400/lh1.15 | 40px/w400/lh1.15 | 0% | 0 | ✓ |
| h4 | 30px/w400/lh1.15 | 30px/w400/lh1.15 | 0% | 0 | ✓ |
| body-md | 20px/w400/lh1.15 | 20px/w400/lh1.15 | 0% | 0 | ✓ |
| ui-label | 20px/w400/lh1.15 | 16px/w400/lh1 | -20% | -0.15 | ✗ |
| code | 16px/w400/lh1.5 | 16px/w400/lh1.5 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 漸層
- ✓ body 背景圖層
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/papercss/viewport.png`
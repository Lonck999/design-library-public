# 還原度報告 — beercss

原站：Beer CSS - Build material design in record time, without stress for devs
驗證時間：2026-10-07T20:12:14.152Z
比對基準：2026-09-04 的 capture（已凍結）　距今 33 天

> ⚠️ 基準已 33 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug beercss --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：3/3
- **排版**：7/7（2 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：4/4

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #141316 | #1C1B1E | 2.42 | 可接受 |
| 頁面文字色 | #E6E1E6 | #E6E1E6 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #141316 | neutral | 0 | 完全一致 |
| #FFF176 | swatchYellow | 0 | 完全一致 |
| #CFBCFF | primary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 57px/w400/lhnull | 57px/w400/lh1.2 | 0% | — | ✓ |
| h2 | 45px/w400/lhnull | 45px/w400/lh1.2 | 0% | — | ✓ |
| h3 | 36px/w400/lhnull | 36px/w400/lh1.2 | 0% | — | ✓ |
| h4 | 36px/w400/lhnull | 32px/w400/lh1.2 | -11.1% | — | ✗ |
| h5 | 24px/w400/lhnull | 28px/w400/lh1.2 | 16.7% | — | ✗ |
| h6 | 24px/w400/lhnull | 24px/w400/lh1.2 | 0% | — | ✓ |
| body-md | 14px/w400/lh1.71 | 14px/w400/lh1.71 | 0% | 0 | ✓ |
| ui-label | 14px/w500/lhnull | 14px/w500/lh1.2 | 0% | — | ✓ |
| code | 14px/w400/lh1.71 | 14px/w400/lh1.71 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/beercss/viewport.png`
# 還原度報告 — animista

原站：Animista - On-Demand CSS Animations Library
驗證時間：2026-10-07T20:12:09.982Z
比對基準：2026-09-23 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 14 天


## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：5/5（3 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：4/4

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #3E3E3E | #3E3E3E | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #DFDFDF | surface | 0 | 完全一致 |
| #FFFFFF | background | 0 | 完全一致 |
| #3E3E3E | secondary | 0 | 完全一致 |
| #EBEBEB | tertiary | 0 | 完全一致 |
| #FF6060 | primary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 12px/w400/lh1.2 | 18px/w700/lh1.2 | 50% | 0 | ✗ |
| h2 | 12px/w400/lh1.2 | 14px/w700/lh1.2 | 16.7% | 0 | ✗ |
| h3 | 12px/w400/lh1.2 | 12px/w700/lh1.2 | 0% | 0 | ✓ |
| p | 14px/w100/lh1.5 | 14px/w300/lh1.5 | 0% | 0 | ✓ |
| a | 14px/w400/lh2 | 14px/w300/lh1.5 | 0% | -0.5 | ✗ |
| li | 14px/w100/lh1.5 | 14px/w300/lh1.5 | 0% | 0 | ✓ |
| button | 12px/w100/lhnull | 12px/w700/lh1.2 | 0% | — | ✓ |
| body | 14px/w100/lh1.5 | 14px/w300/lh1.5 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/animista/viewport.png`
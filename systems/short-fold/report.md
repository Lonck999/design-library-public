# 還原度報告 — short-fold

原站：Apple Vision Pro - Apple
驗證時間：2026-11-24T19:44:27.148Z
比對基準：2026-11-24 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 0 天


## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：4/4（1 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：2/3

## 需要修正


- 特徵 CSS 缺少「互動位移 transform」——原站有，DESIGN.md 沒寫

## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #1D1D1F | #1D1D1F | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #F5F5F7 | tertiary | 0 | 完全一致 |
| #FAFAFC | navSurface | 0 | 完全一致 |
| #FAFAFC | navSurface | 0 | 完全一致 |
| #1D1D1F | primary | 0 | 完全一致 |
| #0071E3 | secondary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 56px/w600/lh1.07 | 56px/w600/lh1.07 | 0% | 0 | ✓ |
| h2 | 56px/w600/lh1.07 | 56px/w600/lh1.07 | 0% | 0 | ✓ |
| h3 | 32px/w700/lh1.13 | 32px/w700/lh1.13 | 0% | 0 | ✓ |
| body | 17px/w400/lh1.47 | 17px/w400/lh1.47 | 0% | 0 | ✓ |
| button | 17px/w400/lh1.47 | 17px/w400/lh1.18 | 0% | -0.29 | ✗ |

## 特徵 CSS 覆蓋

- ✓ hover/focus 狀態
- ✗ 互動位移 transform
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/short-fold/viewport.png`
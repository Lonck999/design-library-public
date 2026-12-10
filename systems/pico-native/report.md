# 還原度報告 — pico-native

原站：Pico CSS • Minimal CSS Framework for semantic HTML
驗證時間：2026-10-13T19:41:36.826Z
比對基準：2026-10-13 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 0 天


## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：9/9
- **圓角**：通過
- **特徵CSS**：3/4

## 需要修正


- 特徵 CSS「box-shadow」有寫但在探針頁沒生效——選擇器可能對不上

## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #13171F | #13171F | 0 | 完全一致 |
| 頁面文字色 | #C2C7D0 | #C2C7D0 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #13171F | background | 0 | 完全一致 |
| #FFFFFF | onPrimary | 0 | 完全一致 |
| #1C212C | surfaceLift | 0 | 完全一致 |
| #0172AD | primaryBg | 0 | 完全一致 |
| #EFF1F4 | contrastBg | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 50px/w700/lh1.06 | 50px/w700/lh1.06 | 0% | 0 | ✓ |
| h2 | 40px/w700/lh1.13 | 40px/w700/lh1.13 | 0% | 0.01 | ✓ |
| h3 | 25px/w700/lh1.2 | 25px/w700/lh1.2 | 0% | 0 | ✓ |
| p | 20px/w400/lh1.5 | 20px/w400/lh1.5 | 0% | 0 | ✓ |
| a | 17.5px/w400/lh1.5 | 17.5px/w400/lh1.5 | 0% | 0 | ✓ |
| li | 20px/w400/lh1.5 | 20px/w400/lh1.5 | 0% | 0 | ✓ |
| button | 20px/w400/lhnull | 20px/w400/lh1.5 | 0% | — | ✓ |
| code | 16px/w400/lh1.5 | 16px/w400/lh1.5 | 0% | 0 | ✓ |
| body | 20px/w400/lh1.5 | 20px/w400/lh1.5 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/pico-native/viewport.png`
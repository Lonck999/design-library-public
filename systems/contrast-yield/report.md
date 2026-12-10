# 還原度報告 — contrast-yield

原站：USWDS: The United States Web Design System | U.S. Web Design System (USWDS)
驗證時間：2026-10-07T20:20:56.294Z
比對基準：2026-09-28 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 9 天


## 分數

- **色彩基準**：1/2
- **原站主色覆蓋**：5/5
- **排版**：7/7（1 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：3/3

## 需要修正


- 色彩「頁面文字色」ΔE=5.84（明顯偏移）：原 #000000 → 重現 #1B1B1B

## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FCFCFC | #FCFCFC | 0 | 完全一致 |
| 頁面文字色 | #000000 | #1B1B1B | 5.84 | 明顯偏移 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #F0F0F0 | surfaceLift | 0 | 完全一致 |
| #252F3E | bandAlt | 0 | 完全一致 |
| #FFFFFF | surface | 0 | 完全一致 |
| #1B1B1B | text | 0 | 完全一致 |
| #0050D8 | secondary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 36px/w200/lh1.3 | 36px/w700/lh1.3 | 0% | 0 | ✓ |
| h2 | 20px/w700/lh1.2 | 24px/w700/lh1.2 | 20% | 0 | ✗ |
| h3 | 20px/w700/lh1.2 | 20px/w700/lh1.2 | 0% | 0 | ✓ |
| p | 16px/w400/lh1.6 | 16px/w400/lh1.6 | 0% | 0 | ✓ |
| a | 16px/w400/lh1.6 | 16px/w400/lh1.6 | 0% | 0 | ✓ |
| li | 15.04px/w400/lh1.4 | 15px/w400/lh1.4 | -0.3% | 0 | ✓ |
| button | 16px/w700/lhnull | 16px/w700/lh1.2 | 0% | — | ✓ |
| body | 16px/w400/lh1.6 | 16px/w400/lh1.6 | 0% | 0 | ✓ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/contrast-yield/viewport.png`
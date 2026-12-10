# 還原度報告 — ionicons

原站：Ionicons: Premium Open Source Icon Pack for Ionic Framework
驗證時間：2026-11-07T19:29:00.442Z
比對基準：2026-11-07 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 0 天


## 分數

- **色彩基準**：1/1
- **原站主色覆蓋**：3/3
- **排版**：6/6
- **圓角**：通過
- **特徵CSS**：2/3

## 需要修正


- 特徵 CSS 缺少「互動位移 transform」——原站有，DESIGN.md 沒寫

## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | — | #FFFFFF | — | n/a |
| 頁面文字色 | #272A2F | #272A2F | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | background | 0 | 完全一致 |
| #F6F7F9 | surfaceAlt | 0 | 完全一致 |
| #ECF0F6 | secondary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 48px/w700/lh1.13 | 48px/w700/lh1.13 | 0% | 0 | ✓ |
| h4 | 16px/w600/lh1 | 16px/w600/lh1 | 0% | 0 | ✓ |
| p | 18px/w400/lh1.78 | 18px/w400/lh1.78 | 0% | 0 | ✓ |
| body | 16px/w400/lhnull | 16px/w400/lh1.5 | 0% | — | ✓ |
| li | 13px/w600/lhnull | 13px/w600/lh1.5 | 0% | — | ✓ |
| button | 13px/w600/lhnull | 13px/w600/lh1 | 0% | — | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✗ 互動位移 transform

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/ionicons/viewport.png`
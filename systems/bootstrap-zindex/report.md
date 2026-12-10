# 還原度報告 — bootstrap-zindex

原站：Input group · Bootstrap v6.0
驗證時間：2026-11-12T19:51:30.707Z
比對基準：2026-11-12 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 0 天


## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：5/5
- **排版**：3/3（1 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：4/4

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #171A1D | #171A1D | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | background | 0 | 完全一致 |
| #F6F7F8 | surfaceAlt | 0 | 完全一致 |
| #FAFAFA | surfaceAlt | 0.89 | 完全一致 |
| #F1F2F3 | secondary | 0 | 完全一致 |
| #C9EAFF | selected | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 28px/w500/lh1.25 | 32px/w600/lh1.2 | 14.3% | -0.05 | ✗ |
| body | 16px/w400/lh1.5 | 16px/w400/lh1.5 | 0% | 0 | ✓ |
| small | 14px/w400/lh1.5 | 14px/w400/lh1.5 | 0% | 0 | ✓ |
| button | 16px/w500/lhnull | 16px/w400/lh1.5 | 0% | — | ✓ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/bootstrap-zindex/viewport.png`
# 還原度報告 — oatly

原站：the Original Oat Drink Company | Oatly
驗證時間：2026-10-07T20:13:15.640Z
比對基準：2026-08-29 的 capture（已凍結）　距今 39 天

> ⚠️ 基準已 39 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。
> 要看原站現況：`node scripts/capture.mjs <url> --slug oatly --style <風格> --dry-run`

## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：3/3
- **排版**：2/2（5 項原站無對應樣本，無法驗證）
- **圓角**：通過
- **特徵CSS**：5/5

## 需要修正

無。


## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #F6F5ED | 4.42 | 可接受 |
| 頁面文字色 | #000000 | #000000 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFEF6 | background | 0 | 完全一致 |
| #FFFFFF | surface | 0 | 完全一致 |
| #FDCF85 | tertiary | 0 | 完全一致 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| display | 29.8947px/w400/lh1 | 48px/w400/lh1 | 60.6% | 0 | ✗ |
| h1 | 29.8947px/w400/lh1 | 30px/w400/lh1 | 0.4% | 0 | ✓ |
| h2 | 29.8947px/w400/lh1 | 24px/w400/lh1.1 | -19.7% | 0.1 | ✗ |
| h3 | 16px/w400/lh1.2 | 20px/w400/lh1.2 | 25% | 0 | ✗ |
| body | 16px/w400/lh1.3 | 16px/w400/lh1.4 | 0% | 0.1 | ✓ |
| small | 16px/w400/lh1.2 | 14px/w400/lh1.4 | -12.5% | 0.2 | ✗ |
| body-xs | 16px/w400/lh1.2 | 12px/w400/lh1.3 | -25% | 0.1 | ✗ |

## 特徵 CSS 覆蓋

- ✓ inset 陰影
- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 互動位移 transform
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/oatly/viewport.png`
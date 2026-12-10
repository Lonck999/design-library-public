# 還原度報告 — spectrum-popover

原站：components-popover--docs
驗證時間：2026-11-08T19:43:51.857Z
比對基準：2026-11-08 的 capture（⚠ 未凍結，可能被重抓覆蓋）　距今 0 天


## 分數

- **色彩基準**：2/2
- **原站主色覆蓋**：4/4（1 項為第三方元件，不適用）
- **排版**：3/3
- **圓角**：通過
- **特徵CSS**：2/3

## 需要修正


- 特徵 CSS「box-shadow」有寫但在探針頁沒生效——選擇器可能對不上

## 色彩

| 項目 | 原站 | 重現 | ΔE | 判定 |
|---|---|---|---|---|
| 頁面底色 | #FFFFFF | #FFFFFF | 0 | 完全一致 |
| 頁面文字色 | #292929 | #292929 | 0 | 完全一致 |

## 原站主色覆蓋

| 原站色 | 最近的 token | ΔE | 判定 |
|---|---|---|---|
| #FFFFFF | background | 0 | 完全一致 |
| #FFFFFF | background | 0 | 完全一致 |
| #F8F8F8 | surfaceAlt | 0 | 完全一致 |
| #292929 | text | 0 | 完全一致 |
| #079355 | — | — | 不適用 |

## 排版

| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |
|---|---|---|---|---|---|
| h1 | 18px/w700/lh1.3 | 18px/w700/lh1.3 | 0% | 0 | ✓ |
| body | 14px/w400/lhnull | 14px/w400/lh1.3 | 0% | — | ✓ |
| button | 13.3333px/w400/lhnull | 14px/w400/lh1.3 | 5% | — | ✓ |

## 特徵 CSS 覆蓋

- ✓ box-shadow
- ✓ hover/focus 狀態
- ✓ 元件邊框

## 目視對照

- 重現：`probe.png`
- 原站：`../../captures/spectrum-popover/viewport.png`
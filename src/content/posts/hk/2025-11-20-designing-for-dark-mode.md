---
title: "深色模式設計 — 字體、色彩同層次"
date: 2025-11-20
lang: zh-yue
image: "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?w=1200"
category: "Design"
subcategory: "Typography"
tags: ["design", "dark-mode", "typography", "ui"]
featured: true
---

深色模式唔係單純將白色背景轉做黑色咁簡單。

## 點解深色模式會更「攰」

人眼喺暗背景上面睇淺色字嗰陣，瞳孔會放大，景深亦會變淺。所以啲字唔可以太幼、亦唔可以太白。

## 核心原則

1. **唔好用純黑**：`#000` 太拮眼，用 `#0a0a0c` 會好啲
2. **文字唔好用純白**：`#f5f5f7` 睇落比 `#fff` 舒服好多
3. **字重適當調高**：SF Pro 喺深色模式下應該用 Medium 代替 Regular
4. **陰影變邊框**：深色底下 `box-shadow` 幾乎睇唔見，改用 `border` 或者 glow

## 色彩系統

飽和度要調低 10-15%。同一隻色喺暗背景上面，肉眼感覺到嘅飽和度會更高。

## 總結

深色模式最難處理嘅唔係顏色，而係光。

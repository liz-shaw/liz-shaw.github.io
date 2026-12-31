---
title: "Search Trees"
description: "Ordering and lookup in binary search trees."
slug: search-trees
language: en
created: '2026-12-31'
updated: '2026-12-31'
example: true
tags: [algorithms]
order: 1
---

## Ordering Invariant

For distinct keys, each key in a node’s left subtree is smaller than the node’s key and each key in its right subtree is larger.

## Lookup

Compare the target with the current key and follow the corresponding branch. The cost depends on the height of the tree.

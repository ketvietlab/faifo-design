---
title: "Elevation and layers"
description: "Three token tiers, one layer scale and scheme-aware shadows."
group: "Foundations"
order: 5
---

{{readme:Token tiers and the layer scale}}

## Elevation and layer tokens

{{tokens:Elevation}}

## Motion

Motion is short and purposeful: `--faifo-duration-fast` (100ms), `-normal` (160ms) and `-slow`
(240ms) with `--faifo-ease-default`. `--faifo-motion-fast` and `--faifo-motion-normal` combine a
duration with the easing. Under `prefers-reduced-motion: reduce` the three durations collapse, so
every transition that reads them stops animating.

{{tokens:Motion}}

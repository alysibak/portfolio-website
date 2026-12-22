---
title: "62 cars with the wrong fuel, caught with physics"
summary: "Every record looked fine. A gallon of gasoline said otherwise."
date: 2026-09-24
project: carinfo
draft: false
---

CarInfo uses a car's fuel type to work out what it costs to run. When that
label is wrong, nothing breaks. The page loads, every field is filled in, and the
cost is simply wrong.

## The check

Burning a gallon of gasoline gives off about 8,887 grams of CO₂, whatever car
burns it. The EPA publishes both numbers needed to test that: grams of CO₂ per
mile, and miles per gallon. Multiply them, and every gasoline car should land
close to 8,887.

```ts
const ratio = (co2 * mpg) / (fuel === 'diesel' ? 10_180 : 8_887);
```

The 2013 to 2015 Honda Civic Natural Gas came in at 0.76. CarInfo had it down
as gasoline. It runs on compressed natural gas, and so did 53 other vehicles
labelled gasoline, one of them listed only as "1999 Honda Civic".

## The other eight

The BMW i3 with the range extender was wrong the other way: labelled electric,
with a gas engine on board. My rule for spotting those started at 1.0 litre,
and the i3's generator is 0.6. Its 31 MPG on gas was shown as 31 MPGe, when the
EPA says 100, and its electricity cost came out about three times too high.

## The fix

Natural gas became its own fuel type, and a car with a combustion engine can no
longer be labelled electric. Then I worked out every record's fuel type again
from the EPA's file. 532 records disagreed with it, and rules based on model
names had been quietly covering for 470 of them.

## What stayed

The check is now part of
[CarInfo's data validator](https://github.com/alysibak/carinfo/blob/main/server/scripts/validate-data.ts),
which runs on every push. A gasoline or diesel car that scores under 0.85 fails
the run, so this can't quietly come back.

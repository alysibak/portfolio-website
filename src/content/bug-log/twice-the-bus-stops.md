---
title: "Twice the bus stops"
summary: "Ottawa went from 5,772 stops to 11,459, and every check passed."
date: 2026-12-19
project: neighbourhood-today
draft: false
---

Neighbourhood Today maps the transit stops of six cities. In December a fresh
build came out with 11,459 of them in Ottawa. The live site had 5,772. The build
passed every check.

## The cause

OC Transpo publishes its schedule as a set of files. That week the set held two
schedules: the one that was running, and the next one, with its stops listed
again under new IDs. My code counted every stop that some trip calls at. Both
schedules had trips, so most stops counted twice.

## Why nothing caught it

Each refresh is compared with the copy that's live, and a layer that loses more
than half its rows [is held back](/projects/neighbourhood-today#try). That
protects the map when a city's data portal has a bad morning. But it only looks
for losses. A count that doubles walks straight past it.

## The first fix

A schedule also says which days each trip runs, so I kept only the trips running
in the week ahead. The next build said 9,659.

That was the week one schedule handed over to the other. The old one had a
single day left in it, a Saturday, and one day was enough to bring most of its
stops back.

## The second fix

When one schedule hands over to another inside that week, only the one that runs
on more of its days counts now.

That matters after the changeover too. Going from two copies back to one keeps
50.5% of the rows, and the check holds back anything under 50%. A slightly
different count, and the good refresh would have been held back for looking like
a loss.

## What stayed

Reading the schedule now has a test for each case: an ordinary week, a
changeover, a one-day holiday service, and a schedule published before it
starts. The doubled count never reached the live map.

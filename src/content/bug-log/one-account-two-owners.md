---
title: "One account, two owners"
summary: "Sign in with Google, and whoever had used your email first still held a key."
date: 2026-12-02
project: mizan
draft: false
---

Mizan doesn't make you confirm your email before you start. That keeps sign-up
quick, and it also means anyone can make an account with an address that isn't
theirs. All that gets them is an empty account. Then I added Continue with
Google.

## The hole

Before the fix, this could happen. A stranger signs up with your email and a
password of their own. Weeks later you find Mizan and press Continue with
Google. Google confirms the address is yours, Mizan sees an account that already
uses it, and links the two. You're in, and you write down your savings, your
gold and what you owe.

The stranger's password still works. So do their open session, their recovery
code and their private calendar link. Between them, those open everything you
just wrote down.

Nothing looks wrong from either side, because every sign-in is a valid one. The
name for this is account pre-hijacking, and it takes two features that are each
fine on their own.

## The fix

The old code asked whether the address matched. The new code asks whether anyone
ever proved it was theirs.

```ts
if (account.googleSub || demo) return "refuse";
if (account.emailVerifiedAt) return "link";
return account.totpSecret ? "code" : "claim";
```

If the address was confirmed, it's the same person, so the account is linked as
before. If it never was, Google has just shown whose it is, and the account is
claimed. The password, the recovery code, every session, any emailed link and
the calendar link all stop working, and Settings says so.

## The trap in the fix

Claiming every unconfirmed account would have opened a second hole. Suppose the
account has two-step sign-in. Anyone who got into your Google account could then
wipe your password and your code without ever knowing the code. So that case
asks for the code first, and changes nothing.

## The accounts it missed

The fix ran at the moment of linking, so an account linked before it would have
kept its old password. Closing that took a second change, three weeks later.
Links now carry a date, and one with a password but no date is claimed the next
time its owner signs in with Google.

## What stayed

Each decision is [a small function](https://github.com/alysibak/mizan/blob/master/src/lib/google.ts)
with a test for every answer it can give. Google sign-in is optional and switched
off on the live site, so the code is the place to see it.

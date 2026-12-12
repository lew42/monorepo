A marketplace is hard enough. A marketplace with its own money is harder, and most people who try it skip the order of the steps. Here is the order I would take, one phase at a time, with the legal line drawn before any money moves.

## Phase 1: closed-loop credits

Users deposit dollars and get **copper coins**. One copper is one cent, always.

There is no cash-out, and users cannot send coins to each other. That one rule is what keeps this out of money-transmitter territory in the US, where each state licenses that business. Money that only goes in, gets spent inside one shop, and never comes back out is a store credit, not a payment system. Calling the thing a coin instead of a penny does not change the law. The closed loop does.

Three things to check before you launch, because they are not covered by the closed loop:

- **Unclaimed property.** Some states treat leftover balances as abandoned money that must be handed to the state after a few years.
- **Gift card rules.** Many states have their own laws on prepaid balances, expiry dates and fees.
- **Refunds and chargebacks.** A card dispute on a deposit has to unwind the coins it bought.

This is the plain-English version, not legal advice. Get a lawyer to read the terms before the first deposit.

## Denominations: keep it decimal

Three coins, and every step up is a clean multiple:

| Coin | Worth | Copper |
|---|---|---|
| copper | 1 cent | 1 |
| silver | $1 | 100 |
| gold | $100 | 10,000 |

Decimal means a price in coins is just a whole number, and nobody does arithmetic in their head. You could make gold $10 instead, but then silver and copper have no obvious relationship to it. The ladder 1, 100, 10,000 is the one I would keep.

## Phase 2: spend sinks

Money in a closed loop only has value if there is somewhere to spend it. The first sink is a merch shop: things people want, priced in coins.

Coins come in through activity. Use the product, finish a challenge, help someone, and the system pays out a few coppers. In-game rewards work the same way. The rule of thumb is that earning should feel like a small bonus, and buying should feel like the thing you actually came for.

## Phase 3: a platform for other builders

Now third-party developers build apps and games on the coin. This is the model WeChat Mini Programs proved in China, where small apps run inside one super-app and pay through its wallet. Facebook's developer platform works the same way with its own payments. Discord's app store takes a different route: it sells apps through subscriptions, with no currency of its own.

The point is volume. A single penny from one user means nothing. A penny from a million users, spread across a thousand small apps, is real income for the people who built them.

## Phase 4: cash out for sellers

Paying a seller real money means moving money between users. That is the exact thing Phase 1 avoided, so do not do it yourself. You have three real options:

1. **Use a licensed partner.** Stripe Connect handles onboarding, identity checks and payouts. You never touch the money directly.
2. **Get licensed.** Expensive and slow, but it is the only path if you want to hold money for users.
3. **Copy the working model.** Roblox DevEx lets creators turn earned currency into cash once they reach a threshold, with the payout handled under its own rules.

Roblox is the one to study. It runs a real in-game currency that creators can cash out, and it has run that for years.

## Why there is no universal web currency

If coins work this well, why doesn't the web already have one? Several reasons, and each one has killed an attempt:

- **Regulators.** Facebook's Libra, later Diem, was pushed back hard by regulators and shut down in 2022. A global currency from a company with a billion users was the most threatening version of this idea, and it did not survive.
- **Chicken and egg.** A currency is worth something only when people accept it, and people accept it only when it is worth something. Brave's Basic Attention Token and Flattr both struggled with this.
- **Fraud, laundering and bots.** Any money that can be sent is money that can be stolen, faked, or pushed through a bot farm. The more open it is, the more policing it needs.
- **The existing rails are good enough.** PayPal, Apple Pay and Stripe already make paying a stranger easy. A new currency has to be clearly better, not just different.

## A side note on crypto

Crypto tokens and platform credits look alike from far away. They are not the same thing. A speculative token is an asset people buy hoping its price rises. A platform credit is a unit of account inside one shop, priced in cents, that nobody is meant to invest in. Phase 1 above is the second kind. Mixing the two is how a simple store credit turns into a securities problem.

## The order, in short

1. Closed-loop credits, one copper is one cent, no cash-out.
2. A merch shop and earning rewards, so the coins have uses.
3. A platform for other builders, so the coins reach more people.
4. Cash-out through a licensed partner, only once the first three work.

Skip the order and you end up holding money you are not allowed to hold.

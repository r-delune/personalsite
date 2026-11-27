---
title: Wagerr oracle node
slug: wagerr
summary: Turning live sports betting data into compact transactions on the Wagerr blockchain.
kind: Blockchain · Python
status: 2018 – 2019
group: before
order: 70
role: Built at Techsquad
stack: [Python, Wagerr blockchain]
---

Wagerr is a blockchain for peer-to-peer sports betting. For a bet to be placed and settled, the chain needs to be told what is happening in the real world, and that is the job of an oracle node.

I built one in Python while working at Techsquad. It scraped sports betting data from outside sources, encoded the bet information as concise binary data, and wrote it to the chain as transactions.

Every byte written on chain has a cost, so optimisation was the heart of the work. Most of my time went into packing each message as tightly as possible while keeping it correct.

The code is private.

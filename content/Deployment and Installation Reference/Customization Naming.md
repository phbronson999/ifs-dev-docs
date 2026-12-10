---
title: Customization Naming
publish: true
tags:
  - ifs-general
  - ifs-general/convention
aliases:
  - prefix everything you add
  - customization prefix
  - -Cust suffix
related:
  - '[[Projection File Structure]]'
  - '[[Client File Structure]]'
  - '[[Entity (Base Server)]]'
---

# Customization Naming

These conventions apply to every file type you customize: base server models, PL/SQL, projections, fragments, and clients.

## The `-Cust` Suffix

A customization file's name ends in `-Cust`, matching `layer Cust;` in its header. When you customize an IFS file, keep the Core file's name: `CustomerOrderHandling-Cust.projection` customizes `CustomerOrderHandling.projection`, and `CustomerOrder-Cust.client` customizes `CustomerOrder.client`. This is the most common case.

## Prefix Everything You Add

Give everything you add a short prefix, in every layer:

- **Base server:** new entities, enumerations, and utilities, and attributes and associations added to Core entities
- **Projections and fragments:** new projections and fragments, and attributes, references, actions, and other items added to Core objects in a `-Cust` file
- **Clients:** new clients, pages, commands, and other client items

Inside something that's entirely yours, such as a new entity or projection, the model's name gets the prefix, but its own attributes and other items don't need one. When in doubt, add the prefix.

IFS's documentation suggests `C` (`CCountry`). Any consistent prefix works, such as an abbreviation of your company name (`AcCountry` for Acme).

## Why

The prefix keeps your additions visually separate from IFS code, and protects them from clashing with names IFS adds later. If you add an attribute called `Country` to a Core entity and a later IFS release adds its own `Country` with a different meaning, you'll have to rename yours, and everything that uses it, during the upgrade.

## See Also

- [[Projection File Structure]] — projection header and customization files
- [[Client File Structure]] — client header and customization files
- [[Entity (Base Server)]] — adding attributes and associations to Core entities

---
title: Attribute Control Flags
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - attribute flags
  - AMIUL
  - KMI-L
  - flag string
  - control flags
related:
  - '[[Entity (Base Server)]]'
---

# Attribute Control Flags

Every attribute in a base server entity declaration ends with a **flag string**: an abbreviated description of the attribute's most important properties. The flags are position-based. All five positions are always written, with `-` for "not set".

> [!abstract] Flag String Format
> ```marble
> Position:  1    2    3    4    5
> Example:   A    M    I    U    L
>            │    │    │    │    └─ List of values (LOV)
>            │    │    │    └───── Update allowed
>            │    │    └────────── Insert allowed
>            │    └─────────────── Mandatory
>            └──────────────────── Attribute type
> ```
> Add `/DERIVED` after the flags if the attribute is not stored in the database.

---

## Flag Meanings

| Position | Meaning | Values |
|----------|---------|--------|
| 1 | Attribute type | `P` = parent key · `K` = key · `A` = attribute (public or private) |
| 2 | Mandatory | `M` = mandatory · `-` = not mandatory |
| 3 | Insert allowed | `I` = insert allowed · `-` = insert not allowed |
| 4 | Update allowed | `U` = update allowed · `N` = update allowed only if the value is null · `-` = update not allowed |
| 5 | List of values | `L` = included in the LOV · `-` = not included in the LOV |

---

## Common Patterns

| Flag string | Typical use case |
|-------------|-----------------|
| `PMI-L` | **Parent key**: a key column that comes from the parent entity. Mandatory, set on insert, never updated. |
| `PMI--` | **Parent key**, not in the LOV. |
| `KMI-L` | **Key**: mandatory, set on insert, never updated. |
| `KMI--` | **Key**, not in the LOV. Common for the extra keys of a composite key. |
| `K-I-L` | **Key** that can be set on insert but isn't mandatory. |
| `K----` | **Server-set key**: never entered by the user, e.g. a sequence or `IDENTITY` key. |
| `K---L` | **Server-set key**, in the LOV. |
| `AMIUL` | **Mandatory editable**: must be filled in, can be changed later, shown in the LOV. |
| `A-IUL` | **Optional editable**, shown in the LOV. |
| `A-IU-` | **Optional editable**, not shown in the LOV. |
| `AMI--` | **Set once**: mandatory on insert, can't be changed afterwards. |
| `AMI-L` | **Set once**, in the LOV. |
| `A-I--` | **Optional, set once**: can be given on insert, can't be changed afterwards. |
| `A-IN-` | **Fill in once**: optional, and can only be updated while it's still empty. |
| `A----` | **Read-only**: the value is set programmatically by the server. |
| `A----/DERIVED` | **Not stored**: read-only, with its value coming from an association or SQL expression. See [[Entity (Base Server)]]. |

---

## Reading the Flags in Code

```marble
parentkey  OrderNo    TEXT(12)     PMI-L;
--                                 P = parent key
--                                  M = mandatory
--                                   I = insert allowed
--                                    - = update not allowed
--                                     L = in the LOV

key        LineNo     NUMBER(10)   KMI-L;
--                                 K = key

public     Quantity   NUMBER       AMIUL;
--                                 A = attribute
--                                  M = mandatory
--                                   I = insert allowed
--                                    U = update allowed
--                                     L = in the LOV

public     Note       TEXT(2000)   A-IU-;
--                                 A = attribute
--                                  - = not mandatory
--                                   I = insert allowed
--                                    U = update allowed
--                                     - = not in the LOV
```

---

## Flags Are Enforced Everywhere

Flags declared on the base server entity are enforced wherever the entity is used. The generated PL/SQL checks them on every insert and update, whether the call comes from a projection, another PL/SQL package, or a data load.

Some of this metadata also reaches the projection and client automatically, with no extra work. For example, if an attribute is mandatory (`M`), the client shows the field in red when creating a record and won't save until it has a value, before the request reaches the server. If a call skips the client, the PL/SQL check still rejects it with the same error.

---

## See Also

- [[Entity (Base Server)]] — where attribute flags are declared

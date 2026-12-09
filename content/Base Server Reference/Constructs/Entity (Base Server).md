---
title: Entity (Base Server)
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - entity definition
  - entity model
  - Logical Unit
  - LU
related:
  - '[[Attribute Control Flags]]'
  - '[[Enumeration (Base Server)]]'
  - '[[Utility (Base Server)]]'
  - '[[Overview Diagram]]'
  - '[[Entity (Base Server)]]'
---

# Entity (Base Server)

An ==entity== is the fundamental business object in IFS Cloud. It maps to an Oracle database table and generates:
- A **table** (`<ENTITY_NAME>_TAB`)
- A **view** (`<ENTITY_NAME>`, in uppercase snake_case)
- A PL/SQL **API package** (`<Entity_Name>_API`)
- An **entity service**: a projection named `<EntityName>Entity` (API class *StandardEntity*, category *Integration*) with its own `_SVC` package. It's listed in API Explorer but inactive by default, so it has to be activated there before it can be used. Set `ExposeEntityAsService "false"` to leave it out entirely. See [[Code Generation Properties]].

The entity model file (`.entity`) is edited in IFS Developer Studio. It is displayed in a text-like editor but **stored as XML**.

> [!abstract] Syntax Skeleton
> ```marble
> [@Final]
> entityname  <EntityName>;
> component   <COMPONENT>;
> [layer      <Ext|Cust>;]
> [basedOn <Entity>; | extends <Entity>; | permits { permit <COMPONENT>/<Entity>; }]
> [basedOnEntities { includeBasedOnAttributes <COMPONENT>/<Entity>; }]
> [description "<text>";]
> [validity   <ActiveHiddenBlocked|ActiveBlocked|ActiveHidden|DateInterval>;]
>
> [codegenproperties {
>    <Property> "<value>";
> }]
>
> attributes {
>    [parentkey <Name>  <Datatype>[(<size|type>)]            <Flags>;]
>    key        <Name>  <Datatype>[(<size|type>)]            <Flags>;
>    public     <Name>  <Datatype>[(<size|type>)][/<FORMAT>] <Flags>[/DERIVED];
>    private    <Name>  <Datatype>[(<size|type>)][/<FORMAT>] <Flags>[/DERIVED];
> }
>
> [searchDomains {
>    domain <SearchDomain>;
> }]
>
> [associations {
>    parent    <RefName>  <ToEntity>(<FK_Columns>)[/<DeleteBehavior>];
>    reference <RefName>  <ToEntity>(<FK_Columns>)[/<DeleteBehavior>] {
>       <Property> "<value>";
>       use <Attribute> [as <Alias>];
>    }
> }]
>
> [states {
>    startstate { always transitionTo <FirstState>; }
>    state <StateName> {
>       on <Event> [<Condition>] transitionTo <NextState>;
>    }
>    endstate <StateName> { }
> }]
>
> [objectConnections {
>    service <ServiceName>;
> }]
> ```

---

## Header Keywords

| Keyword       | Required  | Description                                                                                                       |
| ------------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| `@Final`      | No        | Prevents other entities from extending this one. Place before `entityname`.                                       |
| `entityname`  | Yes       | The LU name. Must match the filename without `.entity`. PascalCase.                                               |
| `component`   | Yes       | The IFS component that owns this LU (e.g., `SHPORD`, `CONFIG`).                                                   |
| `layer`       | Cust only | `Ext` or `Cust` for customization files. Omit for Core.                                                           |
| `basedOn`     | No        | Bases this entity on another. Inheritance is very limited, so most logic still has to be written by hand. Use at most one of `basedOn`, `extends`, `permits`. |
| `extends`     | No        | Makes this entity the child in a one-level parent/child hierarchy. |
| `permits`     | No        | A block of `permit <COMPONENT>/<Entity>;` lines naming the child entities allowed under this one. The child's API delegates common logic to this entity's API. |
| `basedOnEntities` | No    | A block of `includeBasedOnAttributes <COMPONENT>/<Entity>;` lines. |
| `description` | No        | Only used by Business Object functionality. |
| `validity`    | No        | Lets records be retired instead of deleted. See [[#Validity]]. |

### Validity

| Value | Behavior |
|-------|----------|
| `ActiveHiddenBlocked` | Records are Active, Hidden, or Blocked. Clients can hide Hidden records, and referencing a Blocked record raises an error. |
| `ActiveBlocked` | Active or Blocked. Referencing a Blocked record raises an error. |
| `ActiveHidden` | Active or Hidden. Clients can hide Hidden records. |
| `DateInterval` | No states. Each record is valid between two dates, and referencing it outside that range raises an error. Takes a block naming the columns: `validity DateInterval { FromColumn "VALID_FROM"; ToColumn "VALID_TO"; }` |

---

## `attributes` Block

Every attribute in the entity maps to a column in the generated view and table. Attribute names start with a capital letter, contain only letters and digits, are unique across attributes and associations, and are at most 26 characters in database form (`ORDER_NO`).

```marble
attributes {
   parentkey  CountryCode TEXT(2)     PMI-L;
   key        ActorId    NUMBER(10)   KMI-L;
   public     FirstName  TEXT(100)    AMIUL;
   public     LastName   TEXT(100)    A-IUL;
   public     BirthDate  DATE         A-IUL;
   public     IsActive   TEXT(1)      A-IU-;
   private    InternalRef NUMBER(10)  A-I--;
}
```

### Attribute Visibility

| Keyword | Generated as | Description |
|---------|-------------|-------------|
| `parentkey` | Part of a composite key from a parent entity | Key column that comes from a parent association. |
| `key` | Primary key column | Must be unique and non-null. Usually a `NUMBER(10)` sequence. |
| `public` | Regular column, exposed via the API | The most common type. Accessible from projections. |
| `private` | Column that exists but is not exposed by default | Internal use; requires explicit API exposure. |

### Attribute Data Types

Listed from most to least used in IFS Cloud 25.1.16 core.

| Type | Usage |
|------|-------|
| `TEXT(n)` | String up to `n` characters (`VARCHAR2`). |
| `NUMBER` / `NUMBER(n)` | Number. |
| `ENUMERATION(<Name>)` | A value from an enumeration. See [[Enumeration (Base Server)]]. |
| `DATE` | Date. |
| `TIMESTAMP` | Date and time. See `TimestampTZRef` in [[Code Generation Properties]] for time zones. |
| `BOOLEAN` | Stored as `'TRUE'` or `'FALSE'`. |
| `INTEGER` | Whole number. |
| `LOOKUP(<Name>)` | A value from a lookup. See [[Lookup (Base Server)]]. |
| `LONG_TEXT` | Long text (`CLOB`). |
| `BINARY` | Binary data (`BLOB`). |
| `TIME` | Time of day. |
| `ALPHA(n)` | Alphanumeric text up to `n` characters. Seen on keys, e.g. `key Identity ALPHA(100) K----;`. |
| `IDENTITY` | Identity value, no size. Seen on keys, e.g. `key Key IDENTITY K----;`. |

### Formats

An optional format after the type, written `/<FORMAT>`:

| Format | Usage |
|--------|-------|
| `/UPPERCASE` | Text is stored in uppercase. By far the most common format. |
| `/LOWERCASE` | Text is stored in lowercase. |
| `/LIST` | The attribute holds several values instead of one (enumerations and lookups). |
| `/PERCENTAGE` | The number is a percentage. |
| `/DECIMAL` | Decimal number. |
| `/CURRENCY`, `/IFSCURRENCY` | Currency amount. |
| `/UNFORMATTED` | The number is shown without formatting, e.g. `NUMBER/UNFORMATTED`. |
| `/INVISIBLE` | The value is hidden, e.g. a password column whose view value is `DbSqlImplementation "'************'"`. |

```marble
public  Contract  TEXT(5)/UPPERCASE          AMI--;
public  Colors    LOOKUP(ProductColor)/LIST  A-IU-;
```

### Attribute Control Flags

The flag string (e.g., `AMIUL`, `KMI-L`) controls read/write behavior. See [[Attribute Control Flags]] for the full reference.

| Common pattern | Meaning |
|----------------|---------|
| `PMI-L` | Parent key — Mandatory, Insert, not Updateable, LOV |
| `KMI-L` | Key — Mandatory, Insert, not Updateable, LOV |
| `AMIUL` | Attribute — Mandatory, Insert, Update, LOV (fully editable required field) |
| `A-IUL` | Attribute — optional, Insert, Update, LOV (fully editable optional field) |
| `A----` | Attribute (read-only — the value is set programmatically by the server) |

Add `/DERIVED` after the flags for a read-only attribute that isn't stored in the table. Its value comes from either:

- an association's `use` (see [[#Association Properties]]), or
- a SQL expression in the attribute's `DbSqlImplementation` property.

```marble
public  IssueDate  TIMESTAMP  A----/DERIVED;   -- filled by: use DateTimeCreated as IssueDate;

public  DepartmentNames  TEXT(2000)  A----/DERIVED {
   DbSqlImplementation "Example_API.Get_Department_Names(department_list)";
}
```

---

## `searchDomains` Block

Connects the entity to one or more search domains, which must exist in the project:

```marble
searchDomains {
   domain Movie;
}
```

---

## `associations` Block

Associations define foreign key relationships to other entities.

```marble
associations {
   parent    CountryRef     IsoCountry(CountryCode)/CASCADE;
   reference AgencyRef      Agency(AgencyId)/NOCHECK;
   reference DirectorRef    Actor(ActorId)/CUSTOM=(Validate_Dir__,);
   reference GenreRef       MovieGenre(GenreCode)/CUSTOMLIST=(Check_Genre,Remove_Genre);
}
```

### Association Types

| Keyword | Description |
|---------|-------------|
| `parent` | Mandatory FK to a parent entity. Cascade behavior controls what happens when the parent is deleted. |
| `reference` | Optional FK to another entity. Used for lookups and LOV dropdowns in the projection/client layer. |
| `viewreference` | Reference to a view rather than a full entity. |

### Association Properties

An association ends with `;`. To set properties, replace the `;` with a `{ }` block:

```marble
reference IssueTransRef  InventoryTransactionHist(IssueTransactionId)/NOCHECK {
   DbReferenceKeys "IssueTransactionId->TransactionId";
   DynamicComponentReference "INVENT";
   use DateTimeCreated as IssueDate;
}
```

| Property | Description |
|----------|-------------|
| `DbReferenceKeys "<Attribute>-><Key>"` | Maps an attribute in this entity to a key of the referenced entity when the names differ. |
| `DynamicComponentReference "<COMPONENT>"` | The referenced entity belongs to a component that may not be installed. |
| `DbCheckImplementation "<value>"` | Controls how the generated code checks that the referenced record exists (values below). |
| `use <Attribute> [as <Alias>] [labelText "<label>"];` | Brings an attribute of the referenced entity into this entity. `as` gives it a different name, and `labelText` a different label. The attribute must either be declared in `attributes` with `/DERIVED`, or be used as a key of another association (`<Attribute> in <RefName>`, below). Otherwise you get a warning. |

To key another association on a `use` attribute, write `<Attribute> in <RefName>`:

```marble
reference DirectorRef  Actor(DirectorId) {
   use AgencyId;
}
reference AgencyRef    Agency(AgencyId in DirectorRef);
```

The key must come from a `use` **without** an alias. If the attribute is also aliased for a `/DERIVED` attribute, add a second, unaliased `use` for the key. The generator builds the view's joins from the original column names, and the aliased name doesn't exist until the view does.

`DbCheckImplementation` values:

| Value | Description |
|-------|-------------|
| `none` | No existence check is generated. |
| `custom` | You write the check yourself in the `.plsql`. |
| `check-validity` | Checks that the record exists and is valid. |
| `skip-validity` | Checks that the record exists, without the validity check. |
| `wildcard=<char>` | Also accepts `<char>` (e.g. `*`, `%`, `0`) without a matching record. Can be combined, e.g. `skip-validity:wildcard=0`. |

### Delete Behavior Suffixes

The suffix controls what happens when the referenced record is deleted. With no suffix, the delete is **restricted**: it's blocked while records here still point to it.

| Suffix | Description |
|--------|-------------|
| `/CASCADE` | Deletes these records along with the parent. Only for `parent` associations, and only one per entity. |
| `/NOCHECK` | Turns off the pre-delete checks. |
| `/CUSTOM=(<CheckMethod>,[<DeleteMethod>])` | Calls your check method, and optionally your delete method, in this entity. The keys are passed as one `^`-separated string. |
| `/CUSTOMLIST=(<CheckMethod>,[<DeleteMethod>])` | Same as `/CUSTOM`, but each key is passed as its own parameter. |

---

## `states` Block

The state machine controls the lifecycle of the entity's records.

```marble
states {
   startstate {
      always transitionTo Active;        -- first created record always goes to Active
   }

   state Active {
      on Suspend transitionTo Suspended;
      on Retire  transitionTo Retired;
   }

   state Suspended {
      on Resume  transitionTo Active;
      on Retire  transitionTo Retired;
   }

   superstate Released {                 -- superstate wraps multiple sub-states
      substate Printed  { }
      substate Invoiced { }
      on Cancel transitionTo Cancelled;  -- transition applies to all sub-states
   }

   endstate Retired  { }                 -- end states cannot be left
   endstate Cancelled { }
}
```

### State Keywords

| Keyword | Description |
|---------|-------------|
| `startstate` | The pseudo-state at creation time. Use `always transitionTo <State>` to set the initial state. |
| `state` | A regular state. Uses `on <Event> transitionTo <State>` for transitions. |
| `superstate` | A parent state that contains `substate` blocks. Transitions on the superstate apply to all sub-states. |
| `substate` | A state nested inside a `superstate`. |
| `endstate` | A terminal state. Records in an end state cannot be transitioned further. |

Transitions and actions:

| Form | Description |
|------|-------------|
| `on <Event> transitionTo <State>;` | Moves to `<State>` when the event fires. |
| `on <Event> [<Condition>] transitionTo <State>;` | Only moves if the condition is true, e.g. `[HasFunds AND HasProducer]`. |
| `always transitionTo <State>;` | In `startstate`: the initial state. Use several guarded transitions if there's more than one. |
| `onEntry do <Action>;` | Runs when the state is entered. |
| `onExit [<Condition>] do <Action>;` | Runs when the state is left, optionally only if the condition is true. |

> [!tip] State Field in the Database
> The state is stored as a `VARCHAR2` column named `ROWSTATE` in the database table. The PL/SQL API generates `Finite_State_Machine___` and transition procedures automatically from the model.

---

## `objectConnections` Block

Lists the Object Connection services the entity is connected to:

```marble
objectConnections {
   service <ServiceName>;
}
```

---

## `codegenproperties` Block

Optional hints to the code generator. They can be set on the entity (the top-level `codegenproperties { }` block), on an attribute, or on an association (a `{ }` block in place of the closing `;`).

```marble
codegenproperties {
   DbImplementation "lookup";
}

attributes {
   public  DefaultQty  NUMBER  A-IU- {
      DbTableColumnDefaultValue "1";
   }
}
```

See [[Code Generation Properties]] for every property, its values, and which ones depend on each other.

---

## Example — Complete Entity

```marble
entityname  Movie;
component   EXAMPLE;
layer       Cust;
description "Motion picture entity";

attributes {
   parentkey StudioId       NUMBER(10)    PMI-L;
   key       MovieId        NUMBER(10)    KMI-L;
   public    Title          TEXT(200)     AMIUL;
   public    ReleaseDate    DATE          A-IUL;
   public    DirectorId     NUMBER(10)    A-IUL;
   public    GenreCode      TEXT(20)      A-IUL;
   public    DistributorNo  TEXT(20)      A-IUL;
   public    Duration       NUMBER(5)     A-IU-;
   public    Budget         NUMBER(15,2)  A-IU-;
   public    BoxOffice      NUMBER(15,2)  A-IU-;
   public    Synopsis       TEXT(2000)    A-IU-;
   public    IsReleased     TEXT(1)       A-IU-;
   public    DirectorFirstName TEXT(100)  A----/DERIVED;   -- filled by DirectorRef's use
   public    DirectorLastName  TEXT(100)  A----/DERIVED;
   public    DirectorAgencyId  NUMBER(10) A----/DERIVED;
}

associations {
   parent    StudioRef      Studio(StudioId)/CASCADE;
   reference DirectorRef    Actor(DirectorId)/CUSTOM=(Validate_Director__,) {
      DbReferenceKeys "DirectorId->ActorId";     -- DirectorId here matches ActorId on Actor
      use FirstName as DirectorFirstName;        -- declared above as /DERIVED
      use LastName  as DirectorLastName;
      use AgencyId  as DirectorAgencyId;         -- aliased for the /DERIVED attribute...
      use AgencyId;                              -- ...so an unaliased use is needed for AgencyRef's key
   }
   reference AgencyRef      Agency(AgencyId in DirectorRef)/NOCHECK;   -- the director's agency
   reference GenreRef       MovieGenre(GenreCode)/CUSTOMLIST=(Check_Genre,Remove_Genre) {
      DbCheckImplementation "wildcard=*";        -- '*' is accepted as "any genre"
   }
   reference DistributorRef Distributor(DistributorNo)/NOCHECK {
      DynamicComponentReference "DISTRB";        -- Distributor lives in an optional component
   }
}

states {
   startstate { always transitionTo PreProduction; }
   state PreProduction { on StartProduction transitionTo InProduction; }
   state InProduction  { on Finish transitionTo PostProduction; }
   state PostProduction {
      on Approve transitionTo Released;
      on Reject  transitionTo InProduction;
   }
   endstate Released  { }
   endstate Archived  { }
}
```

---

## What Gets Generated

When you build the entity, Developer Studio generates:

| Generated file | Content |
|---------------|---------|
| `<EntityName>.plsql` | The `<EntityName>_API` package specification and skeleton body |
| `<ENTITY_NAME>.views` | The `<ENTITY_NAME>` Oracle view definition |
| `<EntityName>.storage` | The `<ENTITY_NAME_TAB>` table DDL |

You hand-code the business logic inside the generated `.plsql` skeleton. The generated code establishes the contract; your code implements it.

---

## Patterns & Tips

> [!tip] Keys Can Be Composite and Any Type
> An entity can have several `key` attributes, and keys can be any type: `TEXT(20)/UPPERCASE`, `ENUMERATION(...)`, `NUMBER`, `IDENTITY`. A key filled in by the server, such as a sequence number, uses `K----` or `K---L`, so the user never enters it. See [[Attribute Control Flags]].

> [!tip] Prefix What You Add
> Prefix new entities, and attributes and associations you add to Core entities, so they can't clash with names IFS adds later. See [[Customization Naming]].

> [!tip] Booleans
> Core uses `ENUMERATION(FndBoolean)` more often than the `BOOLEAN` type. Both store `'TRUE'` / `'FALSE'`. IFS doesn't document when to use which.

> [!note] Difference from Projection Entity
> The base server `entity` (`.entity` file) is the **source of truth** for the Logical Unit. The projection `entity` (inside a `.projection` file) is a **client-facing view** of that LU — it exposes only the attributes the Aurena UI needs and adds computed attributes, references for LOVs, and inline actions. They are different things with the same keyword.

---

## See Also

- [[Attribute Control Flags]] — full reference for AMIUL, KMI-L, A-IUL etc.
- [[Code Generation Properties]] — every `codegenproperties` option
- [[Overview Diagram]] — visual diagram of entity relationships
- [[Enumeration (Base Server)]] — fixed-value types used as attribute types
- [[Entity (Base Server)]] (projection) — the Aurena/projection-layer counterpart

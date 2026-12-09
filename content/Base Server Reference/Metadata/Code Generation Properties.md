---
title: Code Generation Properties
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - codegenproperties
  - code generation properties
  - codegen properties
related:
  - '[[Entity (Base Server)]]'
  - '[[Lookup (Base Server)]]'
  - '[[Enumeration (Base Server)]]'
  - '[[Attribute Control Flags]]'
---

# Code Generation Properties

==Code generation properties== are hints to the code generator. They change what gets generated for an entity: table and view names, caching, security, translations, how references are checked, and more. Most entities need none or only a few.

> [!info] Official Reference
> IFS lists every property at [developer.ifs.com — Code Generation Properties](https://developer.ifs.com/assets/pages/devstudioreference/generated/base/server/020_entity_syntax/200_properties/default.htm). Each property links to a page with its values and an example. The descriptions below summarize those pages.

> [!abstract] Syntax
> ```marble
> -- Entity level
> codegenproperties {
>    <Property> "<value>";
> }
>
> attributes {
>    public <Name> <Datatype> <Flags>;              -- no properties
>    public <Name> <Datatype> <Flags> {             -- attribute level
>       <Property> "<value>";
>    }
> }
>
> associations {
>    reference <RefName> <ToEntity>(<Keys>);        -- no properties
>    reference <RefName> <ToEntity>(<Keys>) {       -- association level
>       <Property> "<value>";
>    }
> }
> ```
> Every value is a quoted string, even numbers and booleans (`"true"`, `"100"`). A value that is SQL text keeps its own inner quotes: `DbTableColumnDefaultValue "'FALSE'";`.

In the `.entity` XML, each property is stored as an UPPER_SNAKE element under `<CODE_GENERATION_PROPERTIES>`, e.g. `DbCheckImplementation` → `<DB_CHECK_IMPLEMENTATION>`.

**Usage** in the tables below is how often each property appears in the IFS Cloud 25.1.16 core `.entity` files: **Common** (1,000+), **Some** (100–999), **Rare** (1–99), or **None**.

---

## Entity Level

Set in the top-level `codegenproperties { }` block.

| Property | Purpose | Values | Usage |
|----------|---------|--------|-------|
| `DbImplementation` | Adds or removes whole sets of generated code. | `default`, `lookup` (see [[Lookup (Base Server)]]), `read-only`, `micro-cache`, `micro-cache-array`, `install-system-data`, `make-company`, `make-company-abstract`, `abstract` (skip Base methods), `none` (no DB code). Can be combined: `"make-company,micro-cache"`. | Some |
| `DbObjversionStyle` | How the row version (`objversion`) is produced. | `timestamp`, `number`, a custom column name, `none` | Some |
| `DbObjkeyStyle` | How `objkey` is handled. | `default` (GUID generated but disabled), `g-u-i-d`, `none` | Some |
| `DbObjidStyle` | How `objid` is produced. | `rowid`, `objid`, a custom column name | Rare |
| `DbObjstateStyle` | Which column holds the state. | `rowstate`, a custom column name | Rare |
| `DbObjtypeStyle` | The `objtype` condition. | e.g. `rowtype LIKE '%EntityName'` (the default) | Rare |
| `DbSortColumn` | The column the base view is sorted by. Common on lookups. | a column name, `none` | Rare |
| `DbClientInterface` | Limits the generated client methods. Single value only. | `default`, `read-only` (no `New__`/`Modify__`/`Remove__`/`Lock__`), `update-only` (no `New__`/`Remove__`) | Rare |
| `TitleText` | The entity's display title. | text (default: the name split into words) | Common |
| `TimestampTZRef` | Which time zone the entity's timestamp attributes refer to. | `server`, `site(<column or expression>)` | Common |
| `TimestampTZLegacyDataSupport` | Whether the entity can handle legacy timestamp data. | `true`, `false` | Rare |
| `DbViewRowLevelSecurity` | How row-level security is handled for the base view. | `not-required`, `custom-implemented` | Common |
| `DbAttributeSecurity` | Attribute-level security checks. Pair with `DbAttributeSecurityKey` on attributes. | `none`, `hr` | Rare |
| `DbRmcomAccess` | CRM data access check. | e.g. `CustomerInfo(customer_id), BelongToParent` (undocumented) | Some |
| `DbProjectAccess` | Project data access check. | undocumented | None |
| `DynamicComponentReference` | Makes the whole entity depend on a component that may not be installed. | component name | Common |
| `ExposeEntityAsService` | Set to `false` to skip the generated entity service: the `<EntityName>Entity` projection (API class *StandardEntity*) and its `_SVC` package. | `false` | Some |
| `ObjectConnectionService` | Marks the entity as an Object Connection service. | `true` | Rare |
| `GenerateStorageFile` | Whether a Base-layer storage file is generated. | `yes`, `no` | Rare |
| `DbReferenceImplementation` | Whether reference checks read from the table or the view. | `table`, `view` | Rare |
| `DbTableName` | Overrides the table name. | name | Some |
| `DbViewName` | Overrides the view name. | name | Rare |
| `DbServerViewName` | Overrides the server view name. | name | Rare |
| `DbPackageName` | Overrides the generated package name. | name | Rare |
| `DbStatePackageName` | Overrides the package that implements the state machine. | name | Rare |
| `DbSourceName` | Overrides the source file name. | name, no extension | Rare |
| `DbRealTableName` | The physical table name, when it differs from the logical one. | name | None |
| `DbViewWhere` | Adds a `WHERE` condition to the base view's inner select. | SQL condition | None |
| `DbTemplateVersion` | Uses a different code generator template. | `default`, custom template name | None |
| `DbDataSyncCond` | Condition that must be met before data is synchronized. | SQL condition | None |
| `EditionStrategy` | How the entity handles editions. | `none`, `clonetable`, `emptytable`, `datarecord` | None |
| `DigitalSignatureColumn` | The column that links the entity to a digital signature (`DssDocument`). | column name | Rare |
| `DeprecateEntity` | Marks all generated code for the entity as deprecated. | `""` | None |
| `DbStateImplementation` | **Obsolete.** State machine implementation type. | `default`, `custom` | None |

> [!tip] Avoid the Name Overrides
> `DbPackageName`, `DbViewName`, `DbTableName` and the other name overrides exist for reserved words, illegal characters, or Oracle's 30-character limit. Otherwise, leave the generated names alone. Code is much easier to find when the names follow the model.

---

## Attribute Level

Set in a `{ }` block after the attribute's flags.

| Property | Purpose | Values | Usage |
|----------|---------|--------|-------|
| `DbSqlImplementation` | SQL expression that computes the value. **Required** for `/DERIVED` attributes. | SQL expression, e.g. `"Site_API.Get_Company(contract)"` | Common |
| `LabelText` | The attribute's display label. | text (default: the name split into words) | Common |
| `DbTableColumnDeclareType` | Overrides the column type in the table, e.g. to widen a `/LIST` column. | Oracle type, e.g. `"VARCHAR2(2000)"` | Common |
| `DbTableColumnNullable` | Whether the column allows `NULL`. | `true`, `false` (default `false` for keys and `M` attributes) | Common |
| `DbTableColumnDefaultValue` | Column default used when an insert gives no value. | SQL value, e.g. `"'FALSE'"`, `"0"` | Some |
| `DbRowLevelSecurity` | Row-level security strategy. Values can be combined with commas. | `none`, `site`, `company-basic`, `company-views`, `company-gets`, `hr-company`, `hr-employee`, …, `component-active-read`, `custom-gets` (`company-extended` is obsolete) | Common |
| `DbCheckImplementation` | How the value is checked against its enumeration or lookup. Also used on associations. | `default`, `none`, `custom`, `skip-validity`, `wildcard=*`, `wildcard=%`, `wildcard=0`. Combine as `skip-validity:wildcard=*`. Core also uses `check-validity`, which IFS doesn't document. | Common |
| `DynamicComponentReference` | Makes the attribute depend on a component that may not be installed. | component name | Common |
| `CompanyCopyColumnName` | Maps the attribute to a make-company column. Only with `DbImplementation "make-company"`. | `Cx`, `Nx`, `Dx`, or empty to exclude | Common |
| `DbBasicDataTranslation` | Makes the attribute translatable. | `false`, `true`, `company`, `employee`, `custom` | Some |
| `DbBasicDataTranslationKey` | Overrides the translation key. Used with `DbBasicDataTranslation`. | comma-separated columns | Some |
| `DbBasicDataTranslationComponent` | Overrides the translation component. Used with `DbBasicDataTranslation`. | component name or method call | Rare |
| `DbCachedInMicroCache` | Includes the attribute in a custom micro cache. Can't be used with `DbImplementation "micro-cache"` or `"micro-cache-array"`. | `true` | Some |
| `ExcludeGetMethod` | Flags that the attribute has no Get method. Static code analysis only. | `true`, `false` | Some |
| `DbColumnName` | Overrides the column name. | name | Some |
| `DbViewColumnName` | Overrides the view column name. | name | Some |
| `XmlElementName` | Overrides the XML element name. | name | Some |
| `DbGetMethodName` | Overrides the Get method name, e.g. for names over 30 characters. | method name | Rare |
| `DbGetMethodNameDb` | Overrides the `Get_<Name>_Db` method name for enumeration attributes. | method name | Rare |
| `DbAttributeSecurityKey` | The key column for attribute security (`DbAttributeSecurity "hr"`). | e.g. `COMPANY_ID`, `EMP_NO`, `TRANS_DATE` | Rare |
| `DbCheckValidKeyString` | Adds a check that a key value is a valid key string. Keys only. | `true`, `false` | Rare |
| `DbRefPackageName` | The package a referenced value is checked against. | package name | Rare |
| `JavaVariableName` | Overrides the Java variable name. | identifier | Rare |
| `DbColumnType` | Overrides the column's Oracle type in the view. | Oracle type, e.g. `"CLOB"` | None |
| `DbRealColumnName` | The physical column name, when it differs from the logical one. | name | None |
| `DbTableColumnCallType` | Overrides the generated call type. | undocumented | None |
| `ResourceAttributeName` | Maps the attribute to a generic resource column. Only with a resource `DbImplementation`. | column name, or empty | None |
| `DigitalSignatureEnforced` | Requires a digital signature on an attribute that references `DssDocument`. | `default`, `custom` | None |
| `RlsDynamicComponentReference` | The component that `DbRowLevelSecurity` depends on. | component name | None |
| `Description` | Documentation text for the attribute. | text | None |
| `IgnoreKeyValueOnGets` | A numeric key value that Get methods skip. | value | None |
| `CheckValidity` | **Obsolete.** Use `DbCheckImplementation`. | — | Rare |

> [!version] Newer Than 25R1
> `IgnoreKeyValueOnGets` is available from 26R2-EA. It doesn't exist in 25R1.

---

## Association Level

Set in the `{ }` block after a `reference` or `parent`. See [[Entity (Base Server)#Association Properties]] for examples.

| Property | Purpose | Values | Usage |
|----------|---------|--------|-------|
| `DbCheckImplementation` | How the reference is checked. Same values as on attributes. | see above | Common |
| `DynamicComponentReference` | The referenced entity is in a component that may not be installed. | component name | Common |
| `DbReferenceKeys` | Maps this entity's attributes to differently named keys on the referenced entity. | `"A->B,C->D"` | Some |
| `DbRowLevelSecurity` | Row-level security strategy for the reference. | see attributes | Common |
| `DbRefPackageName` | The package the reference points to. | package name | Rare |
| `DbRefViewName` | The view the reference points to. | view name | Rare |
| `DbRefSourceName` | The table or view used for the reference's join in the base view. | name | Rare |
| `DigitalSignatureKeyReference` | Marks the reference to the entity that holds the digital signature. Only one per entity. | `true` | Rare |
| `DbViewWhere` | Adds a `WHERE` condition to the reference's join in the base view. | SQL condition | None |
| `ResourceParent` | Marks the reference as a resource parent. Only with a resource `DbImplementation`. | `true` | None |

---

## Other Levels

| Level | Property | Purpose | Usage |
|-------|----------|---------|-------|
| State | `ClientStateName` | The state name shown in the client. | Some |
| State | `ConstantName` | Overrides the state's generated constant name. | Rare |
| State | `JavaVariableName` | Overrides the Java variable name. | Rare |
| Permit | `DynamicComponentReference` | The permitted entity is in a component that may not be installed. | — |
| Search domain | `DbIndexName` | Overrides the index name. | None |

Enumeration values use some of the same names (`ConstantName`, plus `DbValue`, `ClientValue`, `XmlValue`). See [[Enumeration (Base Server)#Value Properties]].

---

## Properties That Depend on Each Other

| Property | Depends on / conflicts with |
|----------|------------------------------|
| `DbSqlImplementation` | Required for every `/DERIVED` attribute. |
| `CompanyCopyColumnName` | Only works with `DbImplementation "make-company"`, and must be set on every attribute that takes part. |
| `ResourceAttributeName`, `ResourceParent` | Only work with a resource `DbImplementation`. |
| `DbCachedInMicroCache` | Can't be used with `DbImplementation "micro-cache"` or `"micro-cache-array"`. |
| `DbBasicDataTranslationKey`, `DbBasicDataTranslationComponent` | Used with `DbBasicDataTranslation`. |
| `DbAttributeSecurityKey` | Used with `DbAttributeSecurity "hr"`. |
| `RlsDynamicComponentReference` | Used with `DbRowLevelSecurity`. |

---

## See Also

- [[Entity (Base Server)]] — where these blocks go
- [[Lookup (Base Server)]] — built with `DbImplementation "lookup"`
- [[Attribute Control Flags]] — the flags that come before an attribute's `{ }` block

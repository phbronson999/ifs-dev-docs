---
title: OData Endpoints and Debugging
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - OData
  - projection endpoint
  - API Explorer
  - $metadata
  - $openapi
  - $filter
  - $apply
  - $batch
  - odata-debug
  - If-Match
  - X-IFS-Trace-Id
  - Trace_SYS
  - debug console
  - IFS Cloud Web DevTools
related:
  - '[[Projection File Structure]]'
  - '[[PLSVC File]]'
  - '[[Action]]'
  - '[[Function]]'
  - '[[Structure]]'
---

# OData Endpoints and Debugging

Every projection is published as an OData service. The IFS Cloud Web client reads and writes through it, and so can integrations, Postman, or any other HTTP client. This note covers the URLs, how projection constructs show up in them, which OData features IFS supports, and how to see what a call did.

Most of this note comes from the IFS Cloud 25R1 technical documentation (Tailoring Guide > Integration and Extensibility) and 25.1.16 core code. IFS supports a subset of the OData specification, and that subset can change between releases. Details marked *unconfirmed* haven't been checked against IFS documentation or a running system.

---

## URL Structure

```text
https://<server>/<namespace>/ifsapplications/projection/v1/<Projection>.svc/<resource>
```

| Namespace | Used for |
|-----------|----------|
| `main` | Projections with `category Users`. The IFS Cloud Web client calls these. |
| `int` | Projections with `category Integration`. See [[Projection File Structure]]. |
| `b2b` | Projections with `category ExternalB2B`. |
| `mob` | IFS Cloud Mobile |

IFS's Remote Deployment Guide ("How to access IFS Cloud from the Internet") lists the paths a reverse proxy forwards, including:

| Functionality | Path |
|---------------|------|
| Cloud Web | `/main/ifsapplications/*`, `/main/ifsapplications/extensions/*` |
| Cloud Web Workflow | `/main/ifsapplications/projection/engine-rest/*`, `/main/ifsapplications/bpa/*` |
| Integration | `/int/ifsapplications/*` |
| Integration Workflow | `/int/ifsapplications/projection/engine-rest/` |
| Integration SOAP gateway | `/int/soapgateway` |
| Cloud Web B2B | `/b2b/ifsapplications/*`, `/b2b/ifsapplications/extensions/*` |
| IFS Cloud Mobile | `/mob/ifsapplications/*` |
| Authentication | `/auth` |
| User federation (SCIM) | `/ifsapplications/SCIM/v2/` |

### `main` or `int` for an Integration?

IFS's documentation doesn't describe how the two behave differently. What's known:

- **`category Integration` projections are on `int` only:** calling one on `main` returns `MI_METADATA_NOTFOUND` (404), even after an odata restart (observed in 25.1.16). See `category` in [[Projection File Structure]].
- **History:** in IFS Applications 10, `int` existed so that integrations could use basic authentication for APIs that were on `main` ("Include in Application Compatibility Type"). In IFS Cloud, basic authentication still works on both `main` and `int` (see [[#Authentication]]).
- **Rule of thumb from IFS:** use `int` for system-to-system integrations and `main` for integrations that involve user interaction ([IFS Community](https://community.ifs.com/framework-experience-infrastructure-cloud-integration-dev-tools-50/ifs-cloud-rest-api-int-main-47194)).
- **`IEEE754Compatible=true`:** when middleware calls a standard projection on `main`, a request can fail with `401 Unauthorized` while the same call works in Postman. Adding `IEEE754Compatible=true` to the request (e.g. `Content-Type` and `Accept: application/json;IEEE754Compatible=true`) fixed it ([IFS Community](https://community.ifs.com/framework-experience-infrastructure-cloud-integration-dev-tools-50/integration-crosser-using-main-endpoints-instead-of-int-59437)). IFS's Script-A-Rest documentation (Data types) explains the header: because of JavaScript's number precision, the OData provider (FndODataProvider) and the IFS Cloud Web framework send numbers as strings, using the IEEE 754 header. Why it affects authentication isn't documented.
- **Performance:** a community answer says that heavy integration traffic on `main` adds load on top of user traffic, while requests to `int` don't affect end users ([IFS Community](https://community.ifs.com/framework-experience-infrastructure-cloud-integration-dev-tools-50/are-there-any-limits-on-the-number-of-calls-that-can-be-made-to-the-ifs-rest-api-70146)). This is unconfirmed: the 25.1.16 deployment files show a single `ifsapp-odata` container, with nothing that separates `int` traffic, and IFS's Middle Tier overview (checked in 26R2) lists one `odata` container as the OData endpoint.

To list the integration projections on an environment, query `AllProjections.svc`:

```text
/main/ifsapplications/projection/v1/AllProjections.svc/Projections?$format=json&$filter=Categories eq 'Integration'
```

### Authentication

Requests send an OAuth access token as `Authorization: Bearer <access token>`. IFS notes that basic authentication still works on both `main` and `int`, but only for ease of upgrade; it isn't meant for integrations.

---

## Finding an Endpoint: API Explorer

**Solution Manager > Integration > API Explorer** lists every projection (API) on the environment, with its component, category, layer, API class, and whether it's active or deprecated. Expanding a row lists its entity sets, with what each is based on (`Entity` or `Virtual`).

To see the endpoints for one projection:

1. Filter by **API Name**.
2. On the row's **⋮** menu, choose **Documentation > Users > API Doc**.
3. Pick an operation on the left (e.g. *Get entities from ExampleSet*, *Invoke action ...*). The right panel shows the full URL, path and query parameters, the request body schema, and response samples.

The same menu's **Specifications** gives the OpenAPI v2, OpenAPI v3, and OData specifications.

IFS groups APIs into **Standard**, **Premium** (designed and documented for integration, with changes made compatibly), and **Entity Service** APIs. Standard APIs are "atomic": to send a structured message, a middleware splits it into several calls.

> [!tip] Finding a Page's Projection
> The client's Debug Console (or the [[#IFS Cloud Web DevTools]] extension) shows the projection a page uses. Search for that name in API Explorer.

---

## How Projection Constructs Map to OData

| Projection | OData request |
|-----------|---------------|
| `entityset ExampleSet for Example` | `GET .../ExampleHandling.svc/ExampleSet` |
| Entity keys | `GET .../ExampleSet(OrderNo='39')` |
| `array LinesArray(...) to ExampleLine(...)` | `GET .../ExampleSet(OrderNo='39')/LinesArray` |
| Create | `POST .../ExampleSet` with the attributes as a JSON body. Returns `201 Created` with the new record, including its `@odata.etag`. |
| Update | `PATCH .../ExampleSet(OrderNo='39')` with only the changed attributes, plus `If-Match` |
| Update a record in an array | `PATCH .../ExampleSet(OrderNo='39')/LinesArray(OrderNo='39',LineNo='83')` |
| Delete | `DELETE .../ExampleSet(OrderNo='39')`, plus `If-Match`. Returns `204 No Content`. |
| Delete a record in an array | `DELETE .../ExampleSet(OrderNo='39')/LinesArray(OrderNo='39',LineNo='83')`, plus `If-Match` |
| Function (unbound) | `GET .../ExampleHandling.svc/GetExamples()` |
| Action (unbound) | `POST .../ExampleHandling.svc/GetOverdueLines` with the parameters as a JSON body (`{ "DaysToWarn": 1 }`). A collection return comes back in `value`. |
| Action bound to an entity | `POST .../ExampleSet(OrderNo='28')/IfsApp.ExampleHandling.Example_SetInProgress`, plus `If-Match`. Returns `204 No Content` when there's no return value. |
| `reference ...Ref(...) to Other(...)` | Navigation property, e.g. `$expand=CustomerRef` *(unconfirmed)* |

Each returned record carries `@odata.etag`, `luname`, `keyref`, and `Objgrants`, followed by its attributes. Enumeration attributes return their client value (`"Objstate": "Converted"`).

### ETag and `If-Match`

Updates, deletes, and bound actions must send the record's ETag in an `If-Match` header. Get it from `@odata.etag` in a `GET` response, and **remove the backslashes** from the value before using it. Without it, the call fails with:

```json
{ "error": { "code": "ODP_MISSING_PRECONDITION", "message": "A precondition is missing in the request." } }
```

---

## Metadata Documents

From a running system:

```text
.../<Projection>.svc/$metadata                 -- OData metadata (responses reference it in @odata.context)
.../<Projection>.svc/$openapi                  -- OpenAPI 3.0 (default, or ?V3)
.../<Projection>.svc/$openapi?V2               -- OpenAPI 2.0
```

The OpenAPI document can be imported into Postman, Swagger, Power Apps, or Logic Apps.

The build also generates metadata files for each projection (in `build/gen/db/<comp>/database/<comp>/`):

| File | Contains |
|------|----------|
| `<Projection>MiddletierMetaData.json` | What the OData provider serves: entity sets, entities with keys and navigation, actions and functions with the PL/SQL or SQL they run (e.g. an action calls `<Projection>_SVC.Do_<Action>(...)`; a function selects from `TABLE(<Projection>_SVC.Rd_<Function>(...))`), structures, enumerations |
| `<Projection>MiddletierDocMetaData.json` | The same shape, used for API documentation |
| `<Projection>ClientMetaDataForProjection.json` | What the client loads: entity sets, entities (keys, attributes with data type, `required`, `editable`, CRUD), structures, enumerations, actions, functions |

---

## Query Options

| Option | Example | Notes |
|--------|---------|-------|
| `$top` | `?$top=1` | Return only the first *n* records |
| `$skip` | `?$skip=3` | Skip the first *n* records. Combine with `$top` for paging: `?$skip=3&$top=2` returns records 4 and 5. |
| `$filter` | `?$filter=Turnover gt 100` | See [[#`$filter`]] |
| `$orderby` | `?$orderby=OrderNo` | Also works on grouped, aggregated, and computed properties from `$apply` |
| `$count` | `?$count=true` | Include the count of records. Not supported *inside* `$filter`. |
| `$select` | `?$select=OrderNo,Description` | Return only the listed properties, to reduce network load |
| `$apply` | `?$apply=groupby(...)` | Server-side aggregation. See [[#`$apply`]]. |
| `$expand` | | *(Unconfirmed)* |

### `$filter`

IFS supports most of `$filter`. Values are written like this:

| Type | Example |
|------|---------|
| Number | `$filter=Turnover gt 100` |
| Text | `$filter=DocNo eq '888'` |
| Date | `$filter=CreationDate eq 2015-03-20` (`YYYY-MM-DD`, no quotes) |
| Enumeration | `$filter=Objstate eq IfsApp.ExampleHandling.ExampleState'Converted'`. The format is `IfsApp.<Projection>.<EnumName>'<value>'`; the enumeration's name and values are in the API Doc. |

What IFS supports, per its 25R1 documentation:

| Function | Category | Supported |
|----------|----------|-----------|
| `eq`, `ne`, `gt`, `lt`, `ge`, `le` | Comparison operators | Yes |
| `has` | Comparison operator | No |
| `add`, `sub`, `mul`, `div` | Arithmetic operators | Yes |
| `mod` | Arithmetic operator | No |
| `round`, `floor`, `ceiling` | Math functions | No |
| `startswith`, `endswith`, `contains`, etc. | String functions | Yes |
| `any`, `all`, `length`, etc. | Collection functions | No |
| `any`, `all` (lambda expressions) | Lambda operations | No |
| `fractionalseconds`, `totalseconds`, `totaloffsetminutes` | Date/time functions | No |
| `mindatetime`, `maxdatetime` | Date/time constants | No |
| `geodistance`, `geolength`, `geointersects` | Geo functions | No |
| `isof` | Type function | No |
| `$count` inside `$filter` | Aggregation | No |
| `cast` to `Edm.String` from date, time, Boolean, etc. | Type conversion | Partly |
| `cast` to other types | Type conversion | No |
| Arithmetic on date, time, or `DateTimeOffset` properties | Arithmetic | No |
| `duration` literal | Data type | No |
| Filter on actions returning a collection of structures | Structural | No |

### `$apply`

`$apply` aggregates on the server. IFS supports three transformations:

| Transformation | Example | What it does |
|----------------|---------|--------------|
| `aggregate` | `aggregate(Probability with sum as ProbSum)` | `sum`, `average`, `min`, `max`, `countdistinct` (unique non-null values), and `$count` (records in the set or group) |
| `groupby` | `groupby((CustomerRef))` | Groups by one or more properties. Combine with `aggregate` to aggregate per group. |
| `compute` | `compute(ProbSum add AmountSum as Total)` | Adds a calculated property with `add`, `sub`, `mul`, or `div`. Standard precedence; use parentheses to control it. |

Transformations are chained with `/`, and other query options are added after:

```text
?$apply=filter(Probability gt 0)/groupby((CustomerRef),aggregate(Probability with sum as ProbSum,NetAmount with sum as AmountSum))/compute(ProbSum add AmountSum as Total)&$orderby=Total&$skip=3&$top=2
```

Limits, per IFS:

- `aggregate` and `compute` only work on numeric properties.
- `filter(...)` inside `$apply` can only use original properties, before `groupby`, `aggregate`, and `compute`. Filtering on an aggregated or computed alias isn't supported.
- `$orderby` does work on grouped, aggregated, and computed properties.
- Each `compute` result needs a unique alias within the same `compute`.
- A computed result is `null` when an input is `null` or when dividing by zero. A literal division by zero (`compute(a div 0 as P)`) returns `400 REQUEST_ERROR` with `Divide by zero is not allowed.`

---

## Actions and Functions

### Parameter Size Limit

A single action or function parameter is limited to **64 KB**. For files, model a `Stream` attribute (on `BINARY` or `LONG_TEXT` entity attributes) and send the content directly to that attribute's endpoint.

When large content must go through an action, use the temporary LOB entity set:

1. Create a record in the `FndTempLobs` entity set, and read the `OData-EntityID` response header.
2. Send the content to `<OData-EntityID>/BlobData` or `<OData-EntityID>/ClobData`.
3. Call the action with that ID in place of the parameter. The parameter's name gets a `TempLobId` suffix (`ParameterName` becomes `ParameterNameTempLobId`). The action implementation receives the content as a BLOB or CLOB, and the temporary data is cleaned up automatically.

### Structures and Collections

Primitive and structure arrays (`List<...>`) are supported as parameters. Return types have limits:

| Return type | Supported |
|-------------|-----------|
| Action returning a `Structure` with nested structures and `List<Structure(...)>` at any level | Yes |
| Action returning a `Structure` that contains a primitive or enumeration array (`List<Text>`, `List<Number>`) at any level | No |
| Function returning a `Structure` with only primitive attributes | Yes |
| Function returning a `Structure` that contains a structure or array attribute | No |
| `List<Structure(...)>` return, where the structure contains a primitive array | No |

See [[Structure]], [[Action]], and [[Function]].

---

## Batch Requests

`$batch` groups several requests into one HTTP request:

```text
POST https://<server>/<main|b2b|int>/ifsapplications/projection/v1/<Projection>.svc/$batch
Content-Type: multipart/mixed;boundary=abc123
```

- The body holds individual requests and **change sets**, separated by the boundary. Each part has `Content-Type: application/http` and `Content-Transfer-Encoding:binary`.
- A change set is transactional: all its requests succeed, or nothing is committed. A change set can't contain `GET` requests.
- Give a request a `Content-Id` header and later requests can refer to what it created as `$1`, both in the URL (`DELETE $1`) and as its ETag (`If-Match: $1`).
- Parts run sequentially, in order.
- To keep going after a failed part, send `Prefer: odata.continue-on-error` on the batch request.

---

## Debugging a Call

### In the Browser

Open the browser's developer tools and look at the **Network** tab while using the page. Each OData request to `.../projection/v1/<Projection>.svc/...` shows its URL with the query options, the request body, and the JSON response.

### IFS Cloud Web DevTools

IFS publishes a Chrome extension, [IFS Cloud Web DevTools](https://chromewebstore.google.com/detail/ifs-cloud-web-devtools/fhnepndegjceafapejdmimhkaipbdkdo). It shows the structure of the page and lets you preview its records, network calls, and client logs. The data can be exported and attached to a support case.

To use it:

1. Install the extension.
2. In IFS Cloud Web, open the user menu (top right) and choose **Debug > Enable devtools link**.
3. Open the browser's developer tools (F12) and choose the **IFS Cloud** tab.

| Section | Panels |
|---------|--------|
| Logs | Network, Combined Trace Log, Client Logs |
| State | Records, Metadata, View States, Selections |
| Pages | The current page (e.g. `ProjExplorerPage`) |

The same **Debug** menu has **Enable log window** and **Enable debug console**. The debug console shows page information, including the projection name.

### `odata-debug=json`

Add `?odata-debug=json` to a request to get debugging details in the response body. Instead of the plain error, the response wraps the call:

```json
{
  "response": {
    "status": { "code": "500", "info": "Internal Server Error" },
    "headers": { "OData-Version": "4.0", "Content-Type": "application/json" },
    "body": "{\"error\":{\"code\":\"DATABASE_ERROR\", ... }}"
  },
  "ifs-trace": { "authStatus": "...", ... }
}
```

For a client-credentials (integration) user, `ifs-trace` stays empty unless the user has the `DEBUGGER` system privilege. The privilege is granted to a permission set in **Solution Manager > Users and Permissions > Permission Sets**, on the **System Privileges** tab. *(From an [IFS Community thread](https://community.ifs.com/framework-experience-infrastructure-cloud-integration-dev-tools-50/tracing-projection-calls-with-odata-debug-json-not-working-for-integration-users-38553); unconfirmed.)*

### Error Responses

Errors come back as an `error` object. Database errors carry the Oracle error in `details`:

```json
{
  "error": {
    "code": "DATABASE_ERROR",
    "message": "Database error occurred. Contact administrator.",
    "details": [ { "code": 1722, "message": "ORA-01722: invalid number" } ]
  }
}
```

| Code | Cause |
|------|-------|
| `ODP_MISSING_PRECONDITION` | No `If-Match` header. See [[#ETag and `If-Match`]]. |
| `DATABASE_ERROR` | An Oracle error; see `details` |
| `REQUEST_ERROR` | An invalid request, e.g. division by zero in `$apply` |
| `UNEXPECTED` | Unexpected internal server error. When uploading a file, this can mean the `X-IFS-Content-Disposition` header's Base64 filename isn't URL-safe (no `+` or `/`). The OData provider log (`odp-default-log`, under `<ifs_home>\instance\<instance_name>\logs\odata-provider\<endpoint>` on an installed system) has the details. |

### Request Headers

| Header | Direction | Use |
|--------|-----------|-----|
| `X-IFS-Trace-Id` | Request | Five alphanumeric characters, e.g. `1X2y3`. The OData provider switches the database session to a new Oracle SQL trace file. |
| `X-IFS-Client-Id` | Response | Identifies the trace files (ending in `_IFS.trc`) for that trace ID. |
| `X-IFS-Request-Id` | Response | Search for it in the OData provider's log to find the request. |

### Writing Trace Output from Your Code

Use `Trace_SYS` in `.plsql` and `.plsvc` code. It writes through `Log_SYS`, so the output appears in the `odata-debug` trace instead of being lost like `Dbms_Output`.

```sql
Trace_SYS.Message('Releasing ' || example_id_);
Trace_SYS.Field('qty_', qty_);
```

`Log_SYS.Fnd_Trace_` takes an explicit level (`Log_SYS.error_`, `warning_`, `info_`, `trace_`, `debug_`):

```sql
Log_SYS.Fnd_Trace_(Log_SYS.warning_, 'No price found for ' || part_no_);
```

In 25.1.16 core, `Trace_SYS.Message` is used about 3,100 times, `Trace_SYS.Field` about 1,100, and `Log_SYS.Fnd_Trace_` about 500.

---

## Outbound Messages

For integrations where IFS sends messages out, the **IFS Outbound Message Viewer** (a tile on the environment's landing page) documents each outbound service: its methods, message format (XML or JSON), and payload documentation.

---

## See Also

- [[Projection File Structure]] — `category` and the `main` / `int` namespaces
- [[PLSVC File]] — the `_SVC` package that OData calls run
- [[Action]] and [[Function]] — server operations exposed as OData actions and functions
- [[Structure]] — structure parameters and return types

---
title: Java Implementation
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - implementation = "Java"
  - Java projection implementation
  - ActionsImpl
  - FunctionsImpl
  - ProjectionException
related:
  - '[[PLSVC File]]'
  - '[[Action]]'
  - '[[Function]]'
  - '[[LU Dependencies]]'
---

# Java Implementation

Actions and functions are implemented in the projection's [[PLSVC File|.plsvc]] by default. `implementation = "Java";` moves the implementation into a Java class that runs in the middle tier. About 200 core actions and 140 core functions use it.

This note covers only what has been confirmed by building a working Cust projection with Java actions and functions on IFS Cloud 25R1 (25.1.16) with Developer Studio 18. Other releases may differ.

> [!abstract] Syntax
> ```marble
> action <ActionName> Text {
>    initialcheck none;
>    implementation = "Java";
>    ludependencies = <Lu>;          -- after implementation; see LU Dependencies
>    parameter <Param> Text;
> }
>
> function <FunctionName> List<Structure(<StructureName>)> {
>    initialcheck none;
>    implementation = "Java";
>    parameter <Param> Text;
> }
> ```

## Files

| File | Where | Who writes it |
|---|---|---|
| `<Projection>Actions.java`, `<Projection>Functions.java` | `build/gen/projection` | Generated interfaces; regenerated on every build |
| `<Projection>ActionsImpl.java`, `<Projection>FunctionsImpl.java` | `<comp>/source/<comp>/projection/packages/<Projection>/com/ifsworld/projection/` | Skeletons created when the projection is added to the Application Server in Developer Studio. You fill them in. |
| Shared classes | `<comp>/source/<comp>/projection/packages/utils/com/ifsworld/<comp>/projection/util/` | You. The build compiles them into `<comp>-util.jar` (target `compile-and-create-util-jar`), which the projection classes can import. |

## The Implementation Class

The skeleton is a stateless EJB with one method per action or function. The method name is the operation name in camelCase:

```java
@Stateless(name = "CExampleHandlingActions")
@TransactionAttribute(value = TransactionAttributeType.REQUIRED)
public class CExampleHandlingActionsImpl implements CExampleHandlingActions {

   @Override
   public Map<String, Object> runExampleCommand(final Map<String, Object> parameters, final Connection connection) {
      String exampleId = (String) parameters.get("ExampleId");
      BigDecimal value = (BigDecimal) parameters.get("Value");   // Number arrives as BigDecimal
      ...
   }
}
```

- **Parameters** are in the map under their projection names. `Text` arrives as `String`, `Number` as `BigDecimal`. An optional parameter that wasn't passed is `null`.
- **The `Connection`** is a JDBC connection to the IFS database. Read configuration with plain SQL on it, for example from the Cust views.
- **Available without extra jars:** `javax.json`, `java.net.http` and JDBC.
- **Language level:** the build compiles with `-source 8`, so Java 8 syntax only (no `var`). The runtime is Java 11, so Java 11 APIs such as `java.net.http.HttpClient` work.

## Returning a Result

The method returns a map with one entry, keyed by the operation name (PascalCase, as in the projection). The value is an `InputStream` of JSON.

| Return type | JSON | Core example |
|---|---|---|
| `Text` (or another single value) | `{"return": <value>}` | about 50 core uses |
| `List<Structure(...)>` | an array of objects, one per row, keys = structure attribute names | `IamSessionHandlingFunctionsImpl` |

```java
private static Map<String, Object> textResult(String operationName, String text) {
   String json = Json.createObjectBuilder().add("return", text).build().toString();
   Map<String, Object> result = new HashMap<>();
   result.put(operationName, new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));
   return result;
}
```

## Errors

Throw `com.ifsworld.fnd.odp.api.exception.ProjectionException` with a message. The client shows it as an error, the same as an error raised in PL/SQL. About 190 core files import it.

```java
if (exampleId == null) {
   throw new ProjectionException("Select an example first.");
}
```

## Build and Deploy (Developer Studio)

1. **Synchronize Libraries** (right-click the Application Server) before the first build. It fills `lib/jars/{framework,thirdparty,util,fragment}`; without it, the compile fails with missing classes.
2. **Build** (F11). Don't use **Clean** on its own first: it deletes `build/gen/projection`, and the build then can't find the generated interfaces. If that happens, regenerate the projection and build again.
3. **Deploy** uploads the jars into the **database** (`Fnd_Java_Impl_Libs_API.Import_Javaimpl_Lib_File` for the util jar, `Fnd_Java_Implementations_API.Import_Javaimpl_File` for the projection jar). Any middle tier connected to that database can then load them.

The odata container loads the jars from the database **at startup only**, into `/opt/ifs/javaimpl`, and skips jars it already has on disk. After deploying a changed jar, a restart alone keeps running the old version: delete the old jar files from `/opt/ifs/javaimpl` first, then restart the container.

## Running It Locally

> [!experiment] Found by Experiment: Local Middle Tier on 25R1
> Developer Studio's Docker middle tier (Middle Tier Support) uses the compose template `docker-compose22R1.yml`, which doesn't set `RELEASE`. The 25.1 odata and client-services images use `RELEASE` to choose their database configuration, so without it odata fails with "Error Initializing Database Connections". Recreating those two containers with `RELEASE=25.1.16` (a compose override file) made odata start, and the Java projections then ran locally against the development database. Developer Studio regenerates the compose file on every Start Server, so the override has to be applied again each time. This isn't IFS guidance.

IFS's own page for this ("Debugging Projection Java Code" in the 25R1 technical documentation) shows 21R1 screens, Docker Desktop and a local Build Home, and doesn't match Developer Studio 18.

## See Also

- [[PLSVC File]]
- [[Action]]
- [[Function]]
- [[LU Dependencies]]

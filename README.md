# Sewer Inspection frontend

React and shadcn UI for the .NET `SewerInspectionApp` API. Models, API clients, lists, and forms are organized by entity. Resource IDs are 24-character MongoDB ObjectId strings.

## Development

Start the backend in one terminal:

```powershell
dotnet run --project C:/Users/malik/source/repos/SewerInspectionApp/SewerInspectionApp --launch-profile http
```

Start this frontend in another:

```sh
bun install
bun dev
```

Open http://localhost:3000. Register, sign in, select an organization, and manage projects, segments, manholes, and their inspection records. Jetting history is read-only in this UI.

The Bun host forwards `/api` requests to `BACKEND_URL`, which defaults to `http://localhost:5179`. Override it in `.env` when the .NET API runs elsewhere. `HOST` and `PORT` configure the frontend listener. Cookies and API responses pass through the proxy; the browser uses a single origin. The frontend contains no database implementation or database credentials.

## GeoJSON imports

Use **Import segments** or **Import manholes** on the corresponding project tab. Select a `.json` or `.geojson` file containing a `features` array, choose the property used for the external identifier, and check the attributes to retain in `Properties`. `OBJECTID` is preselected when present; no attributes are retained unless checked. Numeric and other non-text attribute values are stored as JSON text in the backend's string dictionary.

Manholes require Point features: `coordinates[0]` maps to `Lattitude` and `coordinates[1]` to `Longitude`, following this application's requested mapping. Imported manholes have no inspection date and start unattempted. Segments require LineString features with at least two 2D or 3D positions. Coordinates, including altitude, are preserved. The mapped identifiers are stored in `Manhole.Number` and `Segment.Number`, separate from the MongoDB `Id`.

Files are limited to 10 MB / 10,000 features. The backend checks current project membership and validates the entire batch before inserting. Invalid features block the batch and are listed by feature number. Identifiers already in the project or repeated within the file are skipped without updating existing data. Unique per-project indexes protect identifiers during concurrent imports. On an interrupted write, retrying safely skips previously inserted identifiers. Selected properties are visible on asset detail pages.

Both import dialogs include an optional **Exclude records** filter. Click **Add exclusion**, choose a property such as `maintenance_status`, and select `ABANDONED` from **Equals**. Add further rules and remove them individually as needed. A record is excluded when it matches **any** rule (OR), and is counted only once even if multiple rules match. The dropdown lists the distinct scalar values present for the chosen property in the uploaded file. Matching records are excluded before geometry and identifier validation. Matches use exact, case-sensitive text, including whitespace; scalar numbers, booleans and null compare as `7`, `true`, and `null`. Missing keys and object/array values do not match. The filter key can be excluded from stored attributes. A live preview shows how many records remain, and the result reports excluded records separately from duplicate numbers. Leaving the filter unset imports normally.

### Segment length

Segment length can be edited in the segment form and is shown in lists and detail pages with exactly two decimal places. The segment import dialog has an optional **Property to use as Segment.Length** dropdown. Leaving it unmapped sets length to `0.00`; mapping a property accepts non-negative JSON numbers or numeric strings and rounds them to two places (midpoints away from zero, so `2.675` becomes `2.68`). Missing or invalid mapped values block the batch unless the feature is excluded. Mapping length does not automatically retain the source attribute in `Properties`.

### Upstream and downstream manholes

Segments have optional `UpstreamManhole` and `DownstreamManhole` text fields. They can be edited or cleared in the segment form, appear in the list and details, and are included in client-side search. During segment import, map each field independently using its optional property dropdown. Text values are trimmed and numeric values become text; unmapped, missing, or null values stay blank. Values are limited to 100 characters. These are manhole numbers, so importing them does not require corresponding manhole documents. Mapping them does not automatically retain their source attributes in `Properties`.

## Production

Publish the .NET project with this frontend's source path:

```powershell
dotnet publish C:/Users/malik/source/repos/SewerInspectionApp/SewerInspectionApp/SewerInspectionApp.csproj -c Release -p:FrontendRoot=C:/Users/malik/sewer-inspection-app -o publish
```

The publish target runs Bun install/build and places the frontend in the published app's `wwwroot`. The .NET app serves both the SPA and API. Supply the backend's MongoDB configuration and HTTPS hosting as appropriate for your environment. Frontend source remains in this repository.

For local single-host use, run `bun run build`, set the backend's `Frontend__DistPath` to this repository's absolute `dist` path, then start .NET and open its URL. API and missing asset paths are excluded from the SPA fallback.

## Project settings

Each project has a **Settings** tab after Segments and Manholes. **Clear Segments** removes all project segments, inspection records, and jetting history. **Clear Manholes** removes all project manholes and their inspection records. Both actions require entering the exact current Project Number. The .NET backend checks membership and compares the supplied confirmation with the current stored number before deleting anything; wrong, missing, or stale numbers are rejected. The project and its other asset type remain in place.

## Organization

- `src/models/`: domain models, editable input types, constants, and resource scopes.
- `src/services/`: typed clients for the .NET workspace endpoints.
- `src/components/`: model-specific lists, forms, and detail pages; shared controls/dialogs live in `forms`, `shared`, and `ui`.
- `src/hooks/`: abortable data loading.
- `src/lib/`: API transport, development proxy, coordinates, and navigation.

## Verification

```sh
bun run typecheck
bun test
bun run build
```

After building the .NET solution and frontend, run the complete live workflow:

```powershell
bun tests/integration/verify-dotnet.ts C:/Users/malik/source/repos/SewerInspectionApp
```

The runner starts .NET and Bun on temporary ports, checks SPA hosting, OpenAPI and origin checks, and runs the .NET `FrontendIntegrationTests` through the proxy. It uses a unique `test_sewer_integration_*` MongoDB database and drops that database afterward. The connection comes from `MongoDB__ConnectionString` or the backend's `appsettings.json`. The application database is not used for fixtures.

If the Debug executable is locked by a running app, build/test .NET with `-c Release`, then set `$env:SEWER_SMOKE_CONFIGURATION = 'Release'` before running the integration command. Restart the main .NET app after changing backend endpoints or models.

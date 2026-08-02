# Deployment

## 1. Replace the GitHub Pages application

Upload the contents of this package to the root of:

`https://frakntoastr.github.io/arcgis-online-live-bridge/`

Keep `.nojekyll` at the repository root.

After deployment, confirm these pages load:

- `/`
- `/scroller.html`
- `/source-popup.html`
- `/target-popup.html`

## 2. ArcGIS Pro popup expressions

In ArcGIS Pro 3.5.3:

1. Replace the Layer A popup expression with `arcade/arcgis_pro_layer_a_source_popup.arcade`.
2. Replace the Layer B popup expression with `arcade/arcgis_pro_layer_b_target_popup.arcade`.
3. Close stale popup windows and reopen them after saving the expressions.

The Pro expressions use client ID `2i8ErWnjyQES93El`.

## 3. ArcGIS Online popup expression

In Map Viewer, replace the test layer popup expression with:

`arcade/arcgis_online_bidirectional_bridge.arcade`

The root app uses client ID `VCn2vYd3kVSac7kV`.

## 4. Authentication

Both applications retain the proven manual approval-code flow using:

`urn:ietf:wg:oauth:2.0:oob`

The sign-in section starts collapsed. Expand it only when a write is required.

## 5. Cache refresh

The package uses `v=2.0.0` query strings. After deployment, perform a hard refresh and close any previously embedded ArcGIS Pro popup pages.

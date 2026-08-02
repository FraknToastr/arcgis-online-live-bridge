# ArcGIS Pro + ArcGIS Online Live Bridge Demo v2.0.0

This package combines the proven ArcGIS Pro Popup Live Bridge with the ArcGIS Online bidirectional popup lab and the v1.4.2 plasma scroller.

## What it demonstrates

- ArcGIS Pro Layer A publishes a message to `DEMO_01`.
- ArcGIS Online sends the selected popup message to the same external app.
- The external app writes a return value to the selected ArcGIS Online popup state.
- The external app can write a Layer B bridge state for the ArcGIS Pro receiver popup.
- The plasma scroller displays the current channel message.
- A fixed heading identifies whether ArcGIS Pro or ArcGIS Online last published the channel message.

## Important files

- `index.html` — combined ArcGIS Online bridge and v1.4.2 plasma scroller.
- `scroller.html` — compatible alias of the combined app.
- `source-popup.html` — compact ArcGIS Pro Layer A publisher.
- `target-popup.html` — compact ArcGIS Pro Layer B receiver.
- `arcade/arcgis_pro_layer_a_source_popup.arcade`
- `arcade/arcgis_pro_layer_b_target_popup.arcade`
- `arcade/arcgis_online_bidirectional_bridge.arcade`
- `DEPLOY.md` — deployment steps.
- `DEMO.md` — demonstration sequence.

## OAuth separation

- ArcGIS Online app: `VCn2vYd3kVSac7kV`
- ArcGIS Pro popup apps: `2i8ErWnjyQES93El`

The ArcGIS Pro Arcade launchers pass the Pro client ID in their URLs. The combined root app defaults to the Online client ID.

## Channel source heading

The existing `updated_by` field carries a source prefix:

- `ArcGIS Pro | <username>`
- `ArcGIS Online | <username>`

No bridge-table schema change is required.

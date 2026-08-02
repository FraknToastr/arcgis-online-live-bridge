# Demonstration sequence

## A. ArcGIS Pro controls the scroller

1. Open the combined app at the GitHub Pages root.
2. Open the ArcGIS Pro Layer A popup.
3. Expand sign-in and authenticate when required.
4. Load the current values.
5. Enter a message, retain **Publish to the live plasma scroller**, confirm and publish.
6. The plasma message changes.
7. The fixed heading changes to:

`ARCGIS PRO IS CONTROLLING THE SCROLLER MESSAGE`

## B. ArcGIS Online controls the scroller and receives a return message

1. Open the configured ArcGIS Online popup.
2. Select **Open the Live Bridge scroller app**.
3. The selected popup text is loaded into the combined app.
4. Expand sign-in and authenticate when required.
5. Confirm and select **Publish to scroller and popup**.
6. The plasma message changes.
7. The fixed heading changes to:

`ARCGIS ONLINE IS CONTROLLING THE SCROLLER MESSAGE`

8. Close and reopen the ArcGIS Online popup to read the returned bridge value.

## C. Send a value back to the ArcGIS Pro Layer B receiver

1. In the combined app control panel, open **Send a value to Layer B**.
2. Leave persistence mode set to **Bridge-table popup state**.
3. Load the default Layer B target.
4. Enter the return value, confirm and apply.
5. The ArcGIS Pro Layer B receiver updates on its next poll.

## D. Visual controls

The control panel retains the v1.4.2 options:

- live bridge table URL;
- channel ID;
- polling interval;
- start/stop and immediate poll;
- local message override;
- scroll speed;
- plasma warp;
- plasma density;
- font size;
- palette;
- direct or bridge Layer B persistence;
- target identity and display-field controls.

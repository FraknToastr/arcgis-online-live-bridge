/*
  ArcGIS Pro + ArcGIS Online Live Bridge Demo v2.0.0

  Public client-side configuration only. Never place a client secret,
  password, long-lived token, or API key in this file.
*/
window.POPUP_BRIDGE_CONFIG = {
  portalUrl: "https://www.arcgis.com",

  // Default client for the combined ArcGIS Online app.
  // ArcGIS Pro Arcade launchers pass the separate Pro client in the URL.
  clientId: "VCn2vYd3kVSac7kV",
  proClientId: "2i8ErWnjyQES93El",
  onlineClientId: "VCn2vYd3kVSac7kV",
  oauthRedirectUri: "urn:ietf:wg:oauth:2.0:oob",

  appRoot: "https://frakntoastr.github.io/arcgis-online-live-bridge/",
  liveTableUrl: "https://services.arcgis.com/BzylpWnjWP0tW4nL/arcgis/rest/services/Popup_Live_Bridge/FeatureServer/0",
  channelId: "DEMO_01",
  pollIntervalMs: 1000,
  scrollerFontSize: 120,

  source: {
    mode: "direct",
    serviceUrl: "https://services.arcgis.com/BzylpWnjWP0tW4nL/arcgis/rest/services/City_Plan_Shape_Private/FeatureServer/0",
    objectId: 1,
    objectIdField: "OBJECTID",
    messageField: "scroller_message",
    layerKey: "City_Plan_Shape_Private",
    featureKey: "",
    featureKeyField: "bridge_key",
    initialValue: ""
  },

  target: {
    mode: "bridge",
    serviceUrl: "https://services.arcgis.com/BzylpWnjWP0tW4nL/arcgis/rest/services/SID_2026_WSL1/FeatureServer/0",
    objectId: 1,
    objectIdField: "OBJECTID",
    displayField: "popup_message",
    layerKey: "SID_2026_ANCHOR_MULTIPATCH",
    featureKey: "F7423684-4AE6-4408-8D05-6F58AD7183C2",
    featureKeyField: "bridge_key"
  },

  liveFields: {
    channelId: "channel_id",
    recordType: "record_type",
    stateId: "state_id",
    layerKey: "layer_key",
    featureKey: "feature_key",
    featureKeyField: "feature_key_field",
    displayField: "display_field",
    message: "message",
    version: "message_version",
    speed: "scroller_speed",
    amplitude: "sine_amplitude",
    frequency: "sine_frequency",
    palette: "palette",
    updatedAt: "updated_at",
    updatedBy: "updated_by"
  }
};

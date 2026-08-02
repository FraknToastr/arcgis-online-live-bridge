/*
  ArcGIS Online Live Bridge — Lab 01

  Public browser configuration only.
  Never add a client secret, password, API key, refresh token, or long-lived token.
*/
window.LAB01_CONFIG = Object.freeze({
  build: "agol-live-bridge-lab01-1.0.2",
  portalUrl: "https://www.arcgis.com",

  // Dedicated ArcGIS Online test OAuth application.
  // Do not replace this with the ArcGIS Pro Live Bridge client ID.
  clientId: "VCn2vYd3kVSac7kV",

  // Proven manual approval-code workflow used by the ArcGIS Pro lab.
  oauthRedirectUri: "urn:ietf:wg:oauth:2.0:oob",

  bridgeTableItemId: "026b2c9779bc40a2b054f49f75ade468",
  bridgeTableId: 0,
  bridgeTableUrl: "https://services.arcgis.com/BzylpWnjWP0tW4nL/arcgis/rest/services/Popup_Live_Bridge/FeatureServer/0",

  sourceLayerItemId: "067917fadfdf4587a4a8cd07569ee865",
  sourceLayerUrl: "https://services.arcgis.com/BzylpWnjWP0tW4nL/arcgis/rest/services/City_Plan_Shape_Private/FeatureServer/0",
  sourceLayerKey: "City_Plan_Shape_Private",
  sourceObjectIdField: "OBJECTID",
  sourceGlobalIdField: "GlobalID",
  sourceFeatureKeyField: "bridge_key",
  sourceMessageField: "scroller_message",

  returnDisplayField: "popup_message",
  maxMessageLength: 2000
});

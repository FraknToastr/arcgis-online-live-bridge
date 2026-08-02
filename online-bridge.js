(() => {
  "use strict";

  const config = BridgeCommon.resolveConfig();
  const app = window.CombinedLiveBridge;
  const el = (id) => document.getElementById(id);
  const CONTEXT_KEY = "combined-live-bridge-online-context";

  if (!app) {
    throw new Error("The plasma scroller did not initialise before the ArcGIS Online bridge.");
  }

  const fields = app.liveFields;

  function cleanGuid(value) {
    const text = String(value || "").trim();
    const match = text.match(/^\{?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\}?$/i);
    return match ? match[1].toUpperCase() : text;
  }

  function readIncomingContext() {
    const params = new URLSearchParams(window.location.search);
    const hasContext = params.has("sourceKey") || params.has("popupText") || params.has("oid");

    if (hasContext) {
      const context = {
        sourceLayerKey: params.get("sourceLayerKey") || config.source.layerKey,
        sourceKey: params.get("sourceKey") || "",
        sourceKeyField: params.get("sourceKeyField") || config.source.featureKeyField,
        oid: params.get("oid") || "",
        oidField: params.get("oidField") || config.source.objectIdField,
        popupText: params.get("popupText") || "",
        sourceField: params.get("sourceField") || config.source.messageField,
        sourceService: params.get("sourceService") || config.source.serviceUrl
      };
      sessionStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
      return context;
    }

    try {
      return JSON.parse(sessionStorage.getItem(CONTEXT_KEY) || "null");
    } catch {
      return null;
    }
  }

  let context = readIncomingContext();

  function validatedContext() {
    if (!context) {
      throw new Error("Open this page from the ArcGIS Online popup to activate the selected-feature return bridge.");
    }
    const layerKey = BridgeCommon.normalizeLayerKey(context.sourceLayerKey);
    const featureKey = BridgeCommon.normalizeFeatureKey(cleanGuid(context.sourceKey));
    if (!layerKey || !featureKey) throw new Error("The ArcGIS Online popup did not supply a usable bridge identity.");
    return {
      ...context,
      sourceLayerKey: layerKey,
      sourceKey: featureKey,
      stateId: BridgeCommon.stateId(layerKey, featureKey)
    };
  }

  function controllerUser() {
    return `ArcGIS Online | ${app.auth.username || "ArcGIS user"}`;
  }

  function updateButton() {
    const message = el("popupBridgeMessage").value.trim();
    let validContext = true;
    try {
      validatedContext();
    } catch {
      validContext = false;
    }
    el("publishPopupBridge").disabled = !(
      validContext &&
      app.auth.accessToken &&
      el("confirmPopupBridge").checked &&
      message
    );
  }

  async function readPopupState() {
    try {
      const ctx = validatedContext();
      BridgeCommon.setStatus("popupBridgeStatus", "Reading the selected popup state…", "info");
      const result = await ArcGISRest.queryState(
        config.liveTableUrl,
        fields.stateId,
        ctx.stateId,
        app.auth.accessToken
      );
      if (!result.feature) {
        BridgeCommon.setStatus("popupBridgeStatus", "No bridge state exists for this selected feature yet.", "warn");
        return;
      }
      const message = String(result.feature.attributes?.[fields.message] ?? "");
      el("popupBridgeMessage").value = message;
      BridgeCommon.setStatus("popupBridgeStatus", "The selected popup state was loaded.", "good");
      updateButton();
    } catch (error) {
      BridgeCommon.setStatus("popupBridgeStatus", error.message, "bad");
    }
  }

  function visualValues() {
    return {
      speed: Math.max(20, Number(el("manualSpeed").value) || 145),
      amplitude: Math.max(0, Number(el("manualAmplitude").value) || 0),
      frequency: Math.max(0.001, Number(el("manualFrequency").value) || 0.018),
      palette: el("manualPalette").value || "neon"
    };
  }

  async function publishPopupBridge() {
    const button = el("publishPopupBridge");
    button.disabled = true;

    try {
      if (!app.auth.accessToken) throw new Error("Open ArcGIS sign-in and complete the sign-in first.");
      if (!el("confirmPopupBridge").checked) throw new Error("Confirm the popup and scroller publication first.");

      const ctx = validatedContext();
      const message = el("popupBridgeMessage").value.trim();
      if (!message) throw new Error("Enter a message.");
      if (message.length > 2000) throw new Error("The message exceeds 2000 characters.");

      const updatedAt = Date.now();
      const updatedBy = controllerUser();
      const stateIdentity = {
        stateId: ctx.stateId,
        layerKey: ctx.sourceLayerKey,
        featureKey: ctx.sourceKey,
        featureKeyField: ctx.sourceKeyField,
        displayField: config.source.messageField
      };

      BridgeCommon.setStatus("popupBridgeStatus", "Writing the popup state and live scroller channel…", "info");

      const currentState = await ArcGISRest.queryState(
        config.liveTableUrl,
        fields.stateId,
        ctx.stateId,
        app.auth.accessToken
      );
      const stateVersion = Number(currentState.feature?.attributes?.[fields.version] || 0) + 1;

      await ArcGISRest.upsertState(
        config.liveTableUrl,
        fields,
        stateIdentity,
        {
          message,
          version: stateVersion,
          updatedAt,
          updatedBy
        },
        app.auth.accessToken
      );

      const live = app.liveSettings();
      const currentChannel = await ArcGISRest.queryChannel(
        live.liveTable,
        fields.channelId,
        live.channelId,
        app.auth.accessToken
      );
      const channelVersion = Number(currentChannel.feature?.attributes?.[fields.version] || 0) + 1;
      const visual = visualValues();

      await ArcGISRest.upsertChannel(
        live.liveTable,
        fields,
        live.channelId,
        {
          message,
          version: channelVersion,
          ...visual,
          updatedAt,
          updatedBy
        },
        app.auth.accessToken
      );

      const verifiedState = await ArcGISRest.queryState(
        config.liveTableUrl,
        fields.stateId,
        ctx.stateId,
        app.auth.accessToken
      );
      const verifiedChannel = await ArcGISRest.queryChannel(
        live.liveTable,
        fields.channelId,
        live.channelId,
        app.auth.accessToken
      );

      const stateMessage = String(verifiedState.feature?.attributes?.[fields.message] ?? "");
      const channelMessage = String(verifiedChannel.feature?.attributes?.[fields.message] ?? "");
      if (stateMessage !== message || channelMessage !== message) {
        throw new Error("Verification did not return the submitted message from both bridge records.");
      }

      app.applyMessage({
        message,
        version: channelVersion,
        ...visual,
        updatedAt,
        updatedBy
      }, "live");

      el("confirmPopupBridge").checked = false;
      BridgeCommon.setStatus(
        "popupBridgeStatus",
        "Verified. ArcGIS Online controls the scroller, and the selected popup can read the returned message after it is reopened.",
        "good"
      );
    } catch (error) {
      BridgeCommon.setStatus("popupBridgeStatus", `Publication failed: ${error.message}`, "bad");
    } finally {
      updateButton();
    }
  }

  function initialise() {
    if (context?.popupText) {
      el("popupBridgeMessage").value = context.popupText;
      BridgeCommon.setStatus("popupBridgeStatus", "ArcGIS Online popup message received. Sign in, confirm and publish.", "good");
    }

    el("popupBridgeMessage").addEventListener("input", updateButton);
    el("confirmPopupBridge").addEventListener("change", updateButton);
    el("readPopupBridge").addEventListener("click", readPopupState);
    el("publishPopupBridge").addEventListener("click", publishPopupBridge);
    app.auth.addEventListener("tokenchange", updateButton);
    updateButton();
  }

  initialise();
})();

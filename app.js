(() => {
  "use strict";

  const config = window.LAB01_CONFIG;
  const TOKEN_KEY = "agol-live-bridge-lab01-token";
  const TX_KEY = "agol-live-bridge-lab01-oauth-transaction";
  const CONTEXT_KEY = "agol-live-bridge-lab01-context";

  const fields = Object.freeze({
    recordType: "record_type",
    stateId: "state_id",
    layerKey: "layer_key",
    featureKey: "feature_key",
    featureKeyField: "feature_key_field",
    displayField: "display_field",
    message: "message",
    version: "message_version",
    updatedAt: "updated_at",
    updatedBy: "updated_by"
  });

  const $ = (id) => document.getElementById(id);

  function setStatus(id, message, tone = "info") {
    const node = $(id);
    node.textContent = message;
    node.className = `status ${tone}`;
  }

  function cleanGuid(value) {
    const text = String(value || "").trim();
    const match = text.match(/^\{?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\}?$/i);
    return match ? match[1].toUpperCase() : text;
  }

  function normaliseLayerKey(value) {
    const key = String(value || "").trim();
    if (!key || !/^[A-Za-z0-9._:-]+$/.test(key) || key.length > 128) {
      throw new Error("The logical layer key is missing or unsafe.");
    }
    return key;
  }

  function normaliseFeatureKey(value) {
    const key = cleanGuid(value);
    if (!key || key.length > 255 || /[<>\u0000-\u001f]/.test(key)) {
      throw new Error("The selected feature key is missing or unsafe.");
    }
    return key;
  }

  function appBaseUrl() {
    return `${window.location.origin}${window.location.pathname}`;
  }

  function readIncomingContext() {
    const params = new URLSearchParams(window.location.search);
    const hasContext = params.has("sourceKey") || params.has("popupText") || params.has("oid");

    if (hasContext) {
      const context = {
        portalUrl: params.get("portal") || config.portalUrl,
        sourceLayerKey: params.get("sourceLayerKey") || config.sourceLayerKey,
        sourceKey: params.get("sourceKey") || "",
        sourceKeyField: params.get("sourceKeyField") || config.sourceFeatureKeyField,
        oid: params.get("oid") || "",
        oidField: params.get("oidField") || config.sourceObjectIdField,
        popupText: params.get("popupText") || "",
        sourceField: params.get("sourceField") || config.sourceMessageField,
        sourceService: params.get("sourceService") || config.sourceLayerUrl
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
    if (!context) throw new Error("No popup context was received. Open this page from the Lab 01 ArcGIS Online popup link.");
    const layerKey = normaliseLayerKey(context.sourceLayerKey);
    const featureKey = normaliseFeatureKey(context.sourceKey);
    return {
      ...context,
      sourceLayerKey: layerKey,
      sourceKey: featureKey,
      stateId: `${layerKey}|${featureKey}`
    };
  }

  function readToken() {
    try {
      const token = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
      if (!token?.accessToken || Number(token.expiresAt || 0) <= Date.now() + 15000) return null;
      return token;
    } catch {
      return null;
    }
  }

  let token = readToken();

  function randomString(length = 64) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  }

  async function pkceChallenge(verifier) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
  }

  async function prepareSignIn() {
    try {
      if (!window.isSecureContext || window.location.protocol !== "https:") {
        throw new Error("OAuth requires this lab to run from its deployed HTTPS GitHub Pages address.");
      }
      validatedContext();

      const verifier = randomString(72);
      const challenge = await pkceChallenge(verifier);
      const state = randomString(48);
      const transaction = {
        verifier,
        state,
        clientId: config.clientId,
        portalUrl: config.portalUrl,
        redirectUri: config.oauthRedirectUri,
        createdAt: Date.now()
      };

      localStorage.setItem(TX_KEY, JSON.stringify(transaction));

      const query = new URLSearchParams({
        client_id: config.clientId,
        response_type: "code",
        redirect_uri: config.oauthRedirectUri,
        state,
        code_challenge: challenge,
        code_challenge_method: "S256"
      });

      const signInUrl = `${config.portalUrl}/sharing/rest/oauth2/authorize?${query}`;
      const link = $("openSignInLink");
      link.href = signInUrl;
      link.classList.remove("hidden");
      $("authorizationResult").value = "";
      setStatus(
        "authStatus",
        "Sign-in prepared. Open ArcGIS sign-in in the new tab, then paste the approval-page URL or authorization code here.",
        "info"
      );
    } catch (error) {
      setStatus("authStatus", error.message, "bad");
    }
  }

  function extractAuthorizationResult(rawValue) {
    const raw = String(rawValue || "").trim();
    if (!raw) {
      throw new Error("Paste the ArcGIS approval-page URL or authorization code.");
    }

    let code = "";
    let returnedState = "";

    try {
      const url = new URL(raw);
      code = url.searchParams.get("code") || "";
      returnedState = url.searchParams.get("state") || "";
    } catch {
      const codeMatch = raw.match(/(?:^|[?&#\s])code=([^&#\s]+)/i);
      const stateMatch = raw.match(/(?:^|[?&#\s])state=([^&#\s]+)/i);
      code = codeMatch ? decodeURIComponent(codeMatch[1]) : raw;
      returnedState = stateMatch ? decodeURIComponent(stateMatch[1]) : "";
    }

    code = String(code || "").trim();
    if (!code) {
      throw new Error("No authorization code was found.");
    }

    return { code, returnedState };
  }

  async function completeSignIn() {
    try {
      const tx = JSON.parse(localStorage.getItem(TX_KEY) || "null");
      if (!tx) {
        throw new Error("No prepared PKCE transaction exists. Start with step 1.");
      }
      if (Date.now() - Number(tx.createdAt || 0) > 15 * 60 * 1000) {
        localStorage.removeItem(TX_KEY);
        throw new Error("The prepared sign-in is more than 15 minutes old. Prepare a new sign-in.");
      }

      const { code, returnedState } = extractAuthorizationResult(
        $("authorizationResult").value
      );

      if (returnedState && returnedState !== tx.state) {
        throw new Error("The returned OAuth state does not match the prepared transaction.");
      }

      const body = new URLSearchParams({
        client_id: tx.clientId,
        grant_type: "authorization_code",
        code,
        redirect_uri: tx.redirectUri,
        code_verifier: tx.verifier,
        f: "json"
      });

      const response = await fetch(`${tx.portalUrl}/sharing/rest/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body,
        cache: "no-store"
      });

      const data = await response.json();
      if (!response.ok || data.error || !data.access_token) {
        throw new Error(
          data.error?.error_description ||
          data.error?.message ||
          `Token exchange failed with HTTP ${response.status}.`
        );
      }

      token = {
        accessToken: data.access_token,
        username: data.username || "",
        expiresAt: Date.now() + Number(data.expires_in || 0) * 1000
      };

      sessionStorage.setItem(TOKEN_KEY, JSON.stringify(token));
      localStorage.removeItem(TX_KEY);
      $("authorizationResult").value = "";
      $("openSignInLink").classList.add("hidden");
      renderAuth();
      setStatus(
        "authStatus",
        `Authenticated as ${token.username || "ArcGIS user"}.`,
        "good"
      );
    } catch (error) {
      setStatus("authStatus", `Sign-in failed: ${error.message}`, "bad");
    }
  }

  function signOut() {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TX_KEY);
    $("authorizationResult").value = "";
    $("openSignInLink").classList.add("hidden");
    renderAuth();
    setStatus("writeStatus", "Session token removed. No ArcGIS records were changed.", "info");
  }

  function renderAuth() {
    if (token) {
      const minutes = Math.max(0, Math.floor((token.expiresAt - Date.now()) / 60000));
      setStatus("authStatus", `Signed in as ${token.username || "ArcGIS user"}. Approximately ${minutes} minutes remain.`, "good");
    } else {
      setStatus("authStatus", "Not signed in. Sign in before writing to the private bridge table.", "info");
    }
    $("writeButton").disabled = !(token && $("confirmWrite").checked && $("returnMessage").value.trim());
  }

  function sqlString(value) {
    return `'${String(value).replaceAll("'", "''")}'`;
  }

  async function arcgisRequest(url, values = null, useToken = true) {
    const form = new URLSearchParams({ f: "json" });
    if (values) {
      for (const [key, value] of Object.entries(values)) {
        if (value !== undefined && value !== null) form.set(key, String(value));
      }
    }
    if (useToken && token?.accessToken) form.set("token", token.accessToken);

    const response = await fetch(url, {
      method: values ? "POST" : "GET",
      headers: values ? { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" } : undefined,
      body: values ? form : undefined,
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok || data.error) {
      throw new Error(data.error?.details?.join(" ") || data.error?.message || `ArcGIS request failed with HTTP ${response.status}.`);
    }
    return data;
  }

  let metadataCache = null;

  async function metadata() {
    if (!metadataCache) {
      const url = new URL(config.bridgeTableUrl);
      url.searchParams.set("f", "json");
      if (token?.accessToken) url.searchParams.set("token", token.accessToken);
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error?.message || "Bridge-table metadata could not be read.");
      metadataCache = data;
    }
    return metadataCache;
  }

  function requireFields(info) {
    const available = new Set((info.fields || []).map((item) => item.name));
    const required = Object.values(fields);
    const missing = required.filter((name) => !available.has(name));
    if (missing.length) throw new Error(`Bridge table is missing required fields: ${missing.join(", ")}`);
    if (!info.objectIdField) throw new Error("Bridge table metadata did not report an Object ID field.");
  }

  async function queryState(stateId) {
    const data = await arcgisRequest(`${config.bridgeTableUrl}/query`, {
      where: `${fields.recordType} = 'feature_state' AND ${fields.stateId} = ${sqlString(stateId)}`,
      outFields: "*",
      returnGeometry: "false",
      resultRecordCount: "2"
    });
    const matches = data.features || [];
    if (matches.length > 1) throw new Error(`Duplicate bridge state detected for ${stateId}. Stop the lab and resolve the duplicate rows.`);
    return matches[0] || null;
  }

  function renderVerified(feature, operation = "read") {
    if (!feature) {
      $("verifiedMessage").textContent = "No bridge state exists yet.";
      $("verifiedVersion").textContent = "—";
      $("verifiedBy").textContent = "—";
      $("verifiedAt").textContent = "—";
      $("verifiedOperation").textContent = operation;
      return;
    }
    const a = feature.attributes || {};
    $("verifiedMessage").textContent = a[fields.message] ?? "";
    $("verifiedVersion").textContent = String(a[fields.version] ?? 0);
    $("verifiedBy").textContent = a[fields.updatedBy] || "—";
    const rawDate = Number(a[fields.updatedAt]);
    $("verifiedAt").textContent = Number.isFinite(rawDate) ? new Date(rawDate).toLocaleString() : "—";
    $("verifiedOperation").textContent = operation;
  }

  async function readCurrentState() {
    try {
      const ctx = validatedContext();
      setStatus("writeStatus", "Reading the current bridge state…", "info");
      const current = await queryState(ctx.stateId);
      renderVerified(current, "read");
      setStatus("writeStatus", current ? "Current bridge state loaded." : "No bridge state exists for this selected feature yet.", current ? "good" : "warn");
      $("diagnostics").textContent = JSON.stringify({ stateId: ctx.stateId, feature: current }, null, 2);
    } catch (error) {
      setStatus("writeStatus", error.message, "bad");
    }
  }

  async function writeReturnMessage() {
    try {
      if (!token) throw new Error("Sign in before writing to the bridge table.");
      if (!$("confirmWrite").checked) throw new Error("Confirm the disposable Lab 01 write first.");
      const message = $("returnMessage").value.trim();
      if (!message) throw new Error("Enter a return message.");
      if (message.length > config.maxMessageLength) throw new Error(`Message exceeds ${config.maxMessageLength} characters.`);

      const ctx = validatedContext();
      const info = await metadata();
      requireFields(info);
      const current = await queryState(ctx.stateId);
      const currentVersion = Number(current?.attributes?.[fields.version] || 0);
      const attributes = {
        [fields.recordType]: "feature_state",
        [fields.stateId]: ctx.stateId,
        [fields.layerKey]: ctx.sourceLayerKey,
        [fields.featureKey]: ctx.sourceKey,
        [fields.featureKeyField]: ctx.sourceKeyField,
        [fields.displayField]: config.returnDisplayField,
        [fields.message]: message,
        [fields.version]: currentVersion + 1,
        [fields.updatedAt]: Date.now(),
        [fields.updatedBy]: token.username || "ArcGIS user"
      };

      setStatus("writeStatus", "Writing the return message…", "info");
      let operation;
      let editResult;

      if (current) {
        operation = "update";
        const oid = current.attributes?.[info.objectIdField];
        if (oid === null || oid === undefined) throw new Error("Existing bridge state has no Object ID.");
        attributes[info.objectIdField] = oid;
        editResult = await arcgisRequest(`${config.bridgeTableUrl}/updateFeatures`, {
          features: JSON.stringify([{ attributes }]),
          rollbackOnFailure: "true"
        });
        const result = editResult.updateResults?.[0];
        if (!result?.success) throw new Error(result?.error?.description || result?.error?.message || "Update failed.");
      } else {
        operation = "add";
        editResult = await arcgisRequest(`${config.bridgeTableUrl}/addFeatures`, {
          features: JSON.stringify([{ attributes }]),
          rollbackOnFailure: "true"
        });
        const result = editResult.addResults?.[0];
        if (!result?.success) throw new Error(result?.error?.description || result?.error?.message || "Add failed.");
      }

      const verified = await queryState(ctx.stateId);
      if (!verified) throw new Error("The write returned success, but the bridge row could not be re-queried.");
      const verifiedMessage = String(verified.attributes?.[fields.message] ?? "");
      const verifiedVersion = Number(verified.attributes?.[fields.version] ?? 0);
      if (verifiedMessage !== message || verifiedVersion !== currentVersion + 1) {
        throw new Error("The re-queried bridge state does not match the submitted message and version.");
      }

      renderVerified(verified, operation);
      setStatus("writeStatus", `Verified ${operation}. Close and reopen the ArcGIS Online popup to read the returned message.`, "good");
      $("diagnostics").textContent = JSON.stringify({ context: ctx, operation, editResult, verified }, null, 2);
    } catch (error) {
      setStatus("writeStatus", error.message, "bad");
    }
  }

  function renderContext() {
    $("buildLabel").textContent = config.build;
    $("currentPage").textContent = window.location.href;
    $("redirectUri").textContent = config.oauthRedirectUri;
    $("clientId").textContent = config.clientId;

    try {
      const ctx = validatedContext();
      $("popupText").textContent = ctx.popupText || "(blank popup text)";
      $("objectId").textContent = ctx.oid || "—";
      $("featureKeyField").textContent = ctx.sourceKeyField;
      $("featureKey").textContent = ctx.sourceKey;
      $("stateId").textContent = ctx.stateId;
      setStatus("contextStatus", "Popup context received and validated.", "good");
    } catch (error) {
      setStatus("contextStatus", error.message, "bad");
    }
  }

  function updateWriteButton() {
    $("messageCount").textContent = String($("returnMessage").value.length);
    $("writeButton").disabled = !(token && $("confirmWrite").checked && $("returnMessage").value.trim());
  }

  async function initialise() {
    renderContext();
    renderAuth();
    $("prepareSignInButton").addEventListener("click", prepareSignIn);
    $("completeSignInButton").addEventListener("click", completeSignIn);
    $("signOutButton").addEventListener("click", signOut);
    $("readButton").addEventListener("click", readCurrentState);
    $("writeButton").addEventListener("click", writeReturnMessage);
    $("returnMessage").addEventListener("input", updateWriteButton);
    $("confirmWrite").addEventListener("change", updateWriteButton);
    updateWriteButton();
  }

  initialise();
})();

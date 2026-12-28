(function (global) {
  "use strict";

  /* =========================================================================
     CONSTANTES Y UTILIDADES BASE
     ========================================================================= */
  var STORAGE_KEY = "vektor_state_v1";
  var SUPABASE_SDK_VERSION = "2.121.0";
  var SUPABASE_SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@" + SUPABASE_SDK_VERSION + "/dist/umd/supabase.min.js";
  var SUPABASE_DEFAULT_CONFIG = {
    url: "https://zuoktrznykiziwrbuvew.supabase.co",
    publishableKey: "sb_publishable_wpwDHk7M2_IpRaA7gYxyPA_ttMxBKL6"
  };
  var SUPABASE_STATE_TABLE = "vektor_states";
  var GEMINI_PROMPT_TEMPLATE = [
    "Analiza esta comida (foto o descripción) con criterio nutricional realista y enfoque en control de colesterol LDL.",
    "Devuelve ÚNICAMENTE un bloque JSON válido con estas claves exactas (números sin unidades):",
    "{",
    '  "name": "Nombre corto y claro del plato",',
    '  "kcal": 520,',
    '  "protein": 34,',
    '  "carbs": 48,',
    '  "fiber": 8,',
    '  "satFat": 4.5,',
    '  "ldlTip": "Consejo breve y práctico para optimizar fibra soluble o grasa saturada en esta comida"',
    "}"
  ].join("\n");

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function num(val, fallback) {
    var n = parseFloat(val);
    return isFinite(n) ? n : (fallback || 0);
  }

  function r1(n) {
    return Math.round(num(n, 0) * 10) / 10;
  }

  function roundToStep(val, step) {
    var s = step || 2.5;
    return Math.round(num(val, 0) / s) * s;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function getTodayStr() {
    var d = new Date();
    return formatDateISO(d);
  }

  function formatDateISO(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function parseDateISO(str) {
    if (!str) return new Date();
    var parts = String(str).split("-");
    if (parts.length !== 3) return new Date();
    return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 12, 0, 0);
  }

  function formatDateShort(str) {
    if (!str) return "";
    var d = parseDateISO(str);
    var months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return d.getDate() + " " + months[d.getMonth()];
  }

  function getWeekBounds(refDate) {
    var d = refDate ? new Date(refDate.getTime()) : new Date();
    d.setHours(12, 0, 0, 0);
    var day = d.getDay(); // 0=Dom..6=Sab
    var diffToMon = day === 0 ? -6 : 1 - day;
    var monday = new Date(d.getTime());
    monday.setDate(d.getDate() + diffToMon);
    var sunday = new Date(monday.getTime());
    sunday.setDate(monday.getDate() + 6);
    return {
      start: formatDateISO(monday),
      end: formatDateISO(sunday),
      label: formatDateShort(formatDateISO(monday)) + " – " + formatDateShort(formatDateISO(sunday))
    };
  }

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  /* =========================================================================
     MÓDULO DE AUDIO WEB (PITIDO SUAVE iOS-SAFE)
     ========================================================================= */
  var audioCtx = null;

  function unlockAudio() {
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    } catch (e) {
      // Silencio seguro si el navegador restringe Web Audio
    }
  }

  function playGentleChime() {
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      var now = audioCtx.currentTime;
      var notes = [
        { freq: 783.99, start: 0, dur: 0.18 },
        { freq: 1046.5, start: 0.16, dur: 0.28 }
      ];
      notes.forEach(function (n) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.exponentialRampToValueAtTime(0.14, now + n.start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
      if (navigator.vibrate) {
        navigator.vibrate([120, 60, 120]);
      }
    } catch (e) {
      // Ignorar si no está disponible
    }
  }

  /* =========================================================================
     MÓDULO DESACOPLADO DE SINCRONIZACIÓN SUPABASE (AUTH + POSTGRES RLS)
     ========================================================================= */
  var SupabaseSync = (function () {
    var status = "local"; // local | syncing | synced | offline | error
    var statusDetail = "100% local en este dispositivo";
    var client = null;
    var currentUser = null;
    var authBusy = false;
    var lastSyncedAt = null;
    var pendingPush = false;
    var sdkLoadingPromise = null;
    var initPromise = null;
    var pushTimer = null;
    var onStatusChange = null;
    var onAuthChange = null;
    var authSubscriptionAttached = false;

    function getConfig() {
      var override = global.VEKTOR_SUPABASE_CONFIG;
      if (override && override.url && override.publishableKey) {
        return {
          url: String(override.url).trim().replace(/\/+$/, ""),
          publishableKey: String(override.publishableKey).trim()
        };
      }
      return SUPABASE_DEFAULT_CONFIG;
    }

    function isConfigured() {
      var cfg = getConfig();
      return Boolean(cfg && cfg.url && cfg.publishableKey);
    }

    function getProjectHost() {
      var cfg = getConfig();
      try {
        return new URL(cfg.url).host;
      } catch (e) {
        return cfg.url || "";
      }
    }

    function hasStoredSessionHint() {
      try {
        var host = getProjectHost();
        var ref = host.split(".")[0];
        if (ref && localStorage.getItem("sb-" + ref + "-auth-token")) {
          return true;
        }
      } catch (e) {
        // Ignorar si localStorage no está accesible
      }
      return false;
    }

    function setStatus(next, detail) {
      status = next;
      statusDetail = detail || "";
      if (typeof onStatusChange === "function") {
        onStatusChange(status, statusDetail);
      }
    }

    function setAuthUser(user) {
      var prevId = currentUser ? currentUser.id : null;
      var nextId = user ? user.id : null;
      currentUser = user || null;
      if (prevId !== nextId && typeof onAuthChange === "function") {
        onAuthChange(currentUser);
      }
    }

    function loadScript(src) {
      return new Promise(function (resolve, reject) {
        var existing = document.querySelector('script[src="' + src + '"]');
        if (existing) {
          if (existing.dataset.loaded === "1") {
            resolve();
            return;
          }
          existing.addEventListener("load", resolve);
          existing.addEventListener("error", reject);
          return;
        }
        var s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.onload = function () {
          s.dataset.loaded = "1";
          resolve();
        };
        s.onerror = function () {
          reject(new Error("No se pudo cargar el SDK de Supabase"));
        };
        document.head.appendChild(s);
      });
    }

    function ensureSdkLoaded() {
      if (global.supabase && typeof global.supabase.createClient === "function") {
        return Promise.resolve();
      }
      if (sdkLoadingPromise) return sdkLoadingPromise;
      sdkLoadingPromise = loadScript(SUPABASE_SDK_URL)
        .then(function () {
          if (!global.supabase || typeof global.supabase.createClient !== "function") {
            throw new Error("SDK de Supabase no disponible");
          }
        })
        .catch(function (err) {
          sdkLoadingPromise = null;
          throw err;
        });
      return sdkLoadingPromise;
    }

    function formatAuthError(err) {
      var msg = String((err && (err.message || err.error_description)) || "").trim();
      var lower = msg.toLowerCase();
      if (!msg) return "Error de autenticación con Supabase.";
      if (lower.indexOf("invalid login credentials") !== -1) {
        return "Correo o contraseña incorrectos.";
      }
      if (lower.indexOf("email not confirmed") !== -1) {
        return "Confirma tu correo electrónico antes de iniciar sesión.";
      }
      if (lower.indexOf("user already registered") !== -1) {
        return "Este correo ya está registrado. Inicia sesión.";
      }
      if (lower.indexOf("password should be at least") !== -1 || lower.indexOf("weak password") !== -1) {
        return "La contraseña debe tener al menos 6 caracteres.";
      }
      if (lower.indexOf("invalid email") !== -1 || lower.indexOf("unable to validate email") !== -1) {
        return "Ingresa un correo electrónico válido.";
      }
      if (lower.indexOf("rate limit") !== -1 || lower.indexOf("too many requests") !== -1) {
        return "Demasiados intentos. Espera un minuto y vuelve a probar.";
      }
      if (lower.indexOf("fetch") !== -1 || lower.indexOf("network") !== -1) {
        return "Sin conexión con Supabase. Tus datos siguen guardados en local.";
      }
      return msg;
    }

    function init() {
      if (!isConfigured()) {
        setStatus("local", "100% local en este dispositivo");
        return Promise.resolve(null);
      }
      if (client) return Promise.resolve(client);
      if (initPromise) return initPromise;

      var cfg = getConfig();
      initPromise = ensureSdkLoaded()
        .then(function () {
          client = global.supabase.createClient(cfg.url, cfg.publishableKey, {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true
            }
          });
          if (!authSubscriptionAttached) {
            authSubscriptionAttached = true;
            client.auth.onAuthStateChange(function (event, session) {
              var nextUser = (session && session.user) || null;
              setAuthUser(nextUser);
              if (!nextUser) {
                pendingPush = false;
                setStatus("local", "100% local en este dispositivo");
              }
            });
          }
          return client.auth.getSession().then(function (res) {
            var sess = res && res.data ? res.data.session : null;
            setAuthUser(sess ? sess.user : null);
            return client;
          });
        })
        .catch(function (err) {
          initPromise = null;
          client = null;
          if (!navigator.onLine) {
            setStatus(hasStoredSessionHint() ? "offline" : "local", hasStoredSessionHint() ? "Sin conexión · modo local" : "100% local en este dispositivo");
          } else {
            setStatus("error", (err && err.message) || "No se pudo iniciar Supabase");
          }
          return null;
        });

      return initPromise;
    }

    function buildSyncPayload(fullState) {
      return {
        version: fullState.version,
        updatedAt: fullState.updatedAt,
        theme: fullState.theme,
        vacationMode: fullState.vacationMode,
        profile: fullState.profile,
        workouts: fullState.workouts,
        bodyweight: fullState.bodyweight,
        nutritionByDate: fullState.nutritionByDate,
        foods: fullState.foods,
        lumbarLog: fullState.lumbarLog,
        bikeRides: fullState.bikeRides
      };
    }

    function hasMeaningfulData(st) {
      if (!st || typeof st !== "object") return false;
      var hasNutrition = st.nutritionByDate && Object.keys(st.nutritionByDate).some(function (k) {
        var d = st.nutritionByDate[k];
        return d && ((Array.isArray(d.items) && d.items.length > 0) || Boolean(d.creatine));
      });
      return Boolean(
        (Array.isArray(st.workouts) && st.workouts.length > 0) ||
        (Array.isArray(st.bodyweight) && st.bodyweight.length > 0) ||
        hasNutrition ||
        (Array.isArray(st.lumbarLog) && st.lumbarLog.length > 0) ||
        (Array.isArray(st.bikeRides) && st.bikeRides.length > 0)
      );
    }

    function pushNow(fullState) {
      if (!currentUser) {
        if (!navigator.onLine && hasStoredSessionHint()) {
          pendingPush = true;
          setStatus("offline", "Sin red · pendiente");
        } else {
          setStatus("local", "100% local en este dispositivo");
        }
        return Promise.resolve(false);
      }
      if (!navigator.onLine) {
        pendingPush = true;
        setStatus("offline", "Sin red · pendiente");
        return Promise.resolve(false);
      }
      return init().then(function (sb) {
        if (!sb || !currentUser) return false;
        setStatus("syncing", "Guardando en Supabase…");
        var clientTs = fullState.updatedAt || new Date().toISOString();
        var payload = buildSyncPayload(fullState);
        payload.updatedAt = clientTs;

        return sb
          .from(SUPABASE_STATE_TABLE)
          .upsert(
            {
              user_id: currentUser.id,
              schema_version: fullState.version || 1,
              payload: payload,
              client_updated_at: clientTs
            },
            { onConflict: "user_id" }
          )
          .then(function (res) {
            if (res.error) {
              pendingPush = true;
              setStatus("error", res.error.message || "Error al guardar");
              return false;
            }
            pendingPush = false;
            lastSyncedAt = new Date().toISOString();
            setStatus("synced", "Sincronizado");
            return true;
          })
          .catch(function (err) {
            pendingPush = true;
            setStatus(navigator.onLine ? "error" : "offline", (err && err.message) || "Error de red");
            return false;
          });
      });
    }

    function schedulePush(fullState) {
      if (!currentUser) {
        if (!navigator.onLine && hasStoredSessionHint()) {
          pendingPush = true;
          setStatus("offline", "Sin red · pendiente");
        } else if (status !== "local") {
          setStatus("local", "100% local en este dispositivo");
        }
        return;
      }
      pendingPush = true;
      if (!navigator.onLine) {
        setStatus("offline", "Sin red · pendiente");
        return;
      }
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = setTimeout(function () {
        pushNow(fullState);
      }, 1500);
    }

    function syncWithRemote(fullState, onRemoteMerged) {
      if (!navigator.onLine) {
        if (currentUser || hasStoredSessionHint()) {
          setStatus("offline", "Modo sin conexión");
        } else {
          setStatus("local", "100% local en este dispositivo");
        }
        return Promise.resolve({ ok: false, offline: true });
      }
      return init().then(function (sb) {
        if (!sb || !currentUser) {
          setStatus("local", "100% local en este dispositivo");
          return { ok: false, signedOut: true };
        }
        setStatus("syncing", "Sincronizando con Supabase…");
        return sb
          .from(SUPABASE_STATE_TABLE)
          .select("schema_version, payload, client_updated_at, updated_at")
          .eq("user_id", currentUser.id)
          .maybeSingle()
          .then(function (res) {
            if (res.error) {
              setStatus("error", res.error.message || "Error de lectura");
              return { ok: false, error: res.error };
            }
            var row = res.data;
            var localHasData = hasMeaningfulData(fullState);
            if (!row || !row.payload) {
              if (localHasData) {
                return pushNow(fullState).then(function (pushed) {
                  return { ok: pushed, direction: "pushed" };
                });
              }
              lastSyncedAt = new Date().toISOString();
              setStatus("synced", "Conectado (sin datos aún)");
              return { ok: true, direction: "up_to_date" };
            }

            var remote = row.payload;
            var remoteIso = row.client_updated_at || remote.updatedAt || row.updated_at || new Date().toISOString();
            var remoteTs = Date.parse(remoteIso) || 0;
            var localTs = fullState.updatedAt ? (Date.parse(fullState.updatedAt) || 0) : 0;
            var remoteHasData = hasMeaningfulData(remote);

            // Nunca sobrescribir datos locales reales con un estado remoto vacío
            if (localHasData && !remoteHasData) {
              return pushNow(fullState).then(function (pushed) {
                return { ok: pushed, direction: "pushed" };
              });
            }

            if ((!localHasData && remoteHasData) || (remoteHasData && remoteTs > localTs)) {
              if (typeof onRemoteMerged === "function") {
                onRemoteMerged(remote, remoteIso);
              }
              pendingPush = false;
              lastSyncedAt = new Date().toISOString();
              setStatus("synced", "Actualizado desde Supabase");
              return { ok: true, direction: "pulled" };
            }
            if (localHasData && (localTs > remoteTs || pendingPush)) {
              return pushNow(fullState).then(function (pushed) {
                return { ok: pushed, direction: "pushed" };
              });
            }
            lastSyncedAt = new Date().toISOString();
            setStatus("synced", "Sincronizado");
            return { ok: true, direction: "up_to_date" };
          })
          .catch(function (err) {
            setStatus(navigator.onLine ? "error" : "offline", (err && err.message) || "Error de sincronización");
            return { ok: false, error: err };
          });
      });
    }

    function signIn(email, password, fullState, onRemoteMerged) {
      if (!navigator.onLine) {
        return Promise.resolve({ ok: false, message: "Necesitas conexión a internet para iniciar sesión." });
      }
      authBusy = true;
      setStatus("syncing", "Iniciando sesión…");
      return init().then(function (sb) {
        if (!sb) {
          authBusy = false;
          return { ok: false, message: "No se pudo conectar con Supabase." };
        }
        return sb.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
          authBusy = false;
          if (res.error) {
            setStatus("local", "100% local en este dispositivo");
            return { ok: false, message: formatAuthError(res.error) };
          }
          setAuthUser(res.data && res.data.user ? res.data.user : null);
          return syncWithRemote(fullState, onRemoteMerged).then(function (syncRes) {
            return {
              ok: true,
              direction: syncRes.direction || "synced",
              message: syncRes.direction === "pulled"
                ? "Sesión iniciada · datos restaurados desde Supabase."
                : "Sesión iniciada y sincronizada con Supabase."
            };
          });
        }).catch(function (err) {
          authBusy = false;
          setStatus("error", "Error al iniciar sesión");
          return { ok: false, message: formatAuthError(err) };
        });
      });
    }

    function signUp(email, password, fullState, onRemoteMerged) {
      if (!navigator.onLine) {
        return Promise.resolve({ ok: false, message: "Necesitas conexión a internet para crear una cuenta." });
      }
      authBusy = true;
      setStatus("syncing", "Creando cuenta…");
      return init().then(function (sb) {
        if (!sb) {
          authBusy = false;
          return { ok: false, message: "No se pudo conectar con Supabase." };
        }
        var opts = {};
        if (global.location && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
          opts.emailRedirectTo = global.location.origin + global.location.pathname;
        }
        return sb.auth.signUp({ email: email, password: password, options: opts }).then(function (res) {
          authBusy = false;
          if (res.error) {
            setStatus("local", "100% local en este dispositivo");
            return { ok: false, message: formatAuthError(res.error) };
          }
          var session = res.data && res.data.session;
          var user = res.data && res.data.user;
          if (session && user) {
            setAuthUser(user);
            return syncWithRemote(fullState, onRemoteMerged).then(function () {
              return { ok: true, needsConfirmation: false, message: "Cuenta creada y sincronizada con Supabase." };
            });
          }
          setStatus("local", "Pendiente de confirmar correo");
          return {
            ok: true,
            needsConfirmation: true,
            message: "Cuenta creada. Revisa tu bandeja de entrada para confirmar tu correo y luego inicia sesión."
          };
        }).catch(function (err) {
          authBusy = false;
          setStatus("error", "Error al crear cuenta");
          return { ok: false, message: formatAuthError(err) };
        });
      });
    }

    function signOut() {
      if (pushTimer) {
        clearTimeout(pushTimer);
        pushTimer = null;
      }
      authBusy = true;
      return init().then(function (sb) {
        if (!sb) {
          authBusy = false;
          setAuthUser(null);
          pendingPush = false;
          setStatus("local", "100% local en este dispositivo");
          return true;
        }
        return sb.auth.signOut().then(function () {
          authBusy = false;
          setAuthUser(null);
          pendingPush = false;
          lastSyncedAt = null;
          setStatus("local", "100% local en este dispositivo");
          return true;
        }).catch(function () {
          authBusy = false;
          setAuthUser(null);
          pendingPush = false;
          setStatus("local", "100% local en este dispositivo");
          return true;
        });
      });
    }

    function bootstrap(fullState, onRemoteMerged) {
      if (!isConfigured()) return Promise.resolve(false);
      if (!navigator.onLine) {
        if (hasStoredSessionHint()) {
          setStatus("offline", "Sin conexión · modo local");
        } else {
          setStatus("local", "100% local en este dispositivo");
        }
        return Promise.resolve(false);
      }
      var hasUrlAuthTokens = Boolean(
        global.location &&
        ((global.location.hash && global.location.hash.indexOf("access_token=") !== -1) ||
          (global.location.search && global.location.search.indexOf("code=") !== -1))
      );
      if (!hasStoredSessionHint() && !hasUrlAuthTokens) {
        setStatus("local", "100% local en este dispositivo");
        return Promise.resolve(false);
      }
      return syncWithRemote(fullState, onRemoteMerged).then(function (res) {
        return Boolean(res && res.ok);
      });
    }

    return {
      getStatus: function () { return { status: status, detail: statusDetail }; },
      getUser: function () { return currentUser; },
      isBusy: function () { return authBusy; },
      getLastSyncedAt: function () { return lastSyncedAt; },
      getProjectHost: getProjectHost,
      isConfigured: isConfigured,
      setListener: function (fn) { onStatusChange = fn; },
      setAuthListener: function (fn) { onAuthChange = fn; },
      init: init,
      bootstrap: bootstrap,
      signIn: signIn,
      signUp: signUp,
      signOut: signOut,
      pushNow: pushNow,
      schedulePush: schedulePush,
      syncWithRemote: syncWithRemote
    };
  })();

  /* =========================================================================
     ESTADO GLOBAL Y CÁLCULOS DE NEGOCIO
     ========================================================================= */
  var DATA = null;
  var DIAGRAMS = null;
  var state = null;
  var ui = {
    nutritionDate: getTodayStr(),
    bikeOpen: false,
    bikeDraft: { durationMin: 65, distanceKm: 30, rpe: 6, title: "Rodada de domingo" },
    analyticsVariantId: null,
    modal: null, // { type, payload }
    toastTimer: null,
    timerInterval: null,
    lastTimerRemaining: null,
    authEmail: "",
    authNotice: null // { type: "cyan"|"emerald"|"rose", text: "" }
  };

  function calcTargetsFromProfile(weightKg, phase) {
    var w = clamp(num(weightKg, 72), 35, 220);
    var isBulk = phase === "bulk";
    var kcal = Math.round(w * (isBulk ? 36 : 31.5));
    var protein = Math.round(w * 1.9);
    var fatEst = Math.round(w * 0.85);
    var carbs = Math.max(80, Math.round((kcal - protein * 4 - fatEst * 9) / 4));
    return {
      kcal: kcal,
      protein: protein,
      carbs: carbs,
      fiber: 32,
      satFat: 18
    };
  }

  function createDefaultState() {
    var defaultFoods = (DATA && DATA.DEFAULT_FOODS) ? cloneDeep(DATA.DEFAULT_FOODS) : [];
    var targets = calcTargetsFromProfile(72, "recomp");
    return {
      version: 1,
      updatedAt: null,
      activeTab: "train",
      theme: "dark",
      vacationMode: false,
      demoMode: false,
      profile: {
        weightKg: 72,
        phase: "recomp", // recomp | bulk
        targets: targets
      },
      workouts: [],
      bodyweight: [],
      nutritionByDate: {},
      foods: defaultFoods,
      lumbarLog: [],
      bikeRides: [],
      activeDraft: null,
      timer: {
        endTime: null,
        totalSec: 90,
        finishedNotified: false
      }
    };
  }

  function loadState() {
    var def = createDefaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return def;

      var merged = Object.assign({}, def, parsed);
      delete merged.firebase;
      merged.profile = Object.assign({}, def.profile, parsed.profile || {});
      merged.profile.targets = Object.assign({}, def.profile.targets, (parsed.profile && parsed.profile.targets) || {});
      merged.timer = Object.assign({}, def.timer, parsed.timer || {});
      if (!Array.isArray(merged.foods) || merged.foods.length === 0) {
        merged.foods = def.foods;
      }
      if (!Array.isArray(merged.workouts)) merged.workouts = [];
      if (!Array.isArray(merged.bodyweight)) merged.bodyweight = [];
      if (!merged.nutritionByDate || typeof merged.nutritionByDate !== "object") merged.nutritionByDate = {};
      if (!Array.isArray(merged.lumbarLog)) merged.lumbarLog = [];
      if (!Array.isArray(merged.bikeRides)) merged.bikeRides = [];
      return merged;
    } catch (e) {
      return def;
    }
  }

  function saveState(skipCloud, preserveTimestamp) {
    if (!preserveTimestamp) {
      state.updatedAt = new Date().toISOString();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast("Almacenamiento local lleno; exporta un respaldo JSON.", "warn");
    }
    if (!skipCloud) {
      SupabaseSync.schedulePush(state);
    }
  }

  /* =========================================================================
     HELPERS DE DATOS (REAL vs MODO DEMO)
     ========================================================================= */
  function getRecommendedSessionId() {
    if (!DATA || !DATA.SESSIONS || !DATA.SESSIONS.length) return "s1";
    var list = state.workouts || [];
    if (!list.length) return DATA.SESSIONS[0].id;
    var sorted = list.slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || "")) || String(b.id || "").localeCompare(String(a.id || ""));
    });
    var lastId = sorted[0].sessionId;
    var idx = DATA.SESSIONS.findIndex(function (s) { return s.id === lastId; });
    if (idx === -1) return DATA.SESSIONS[0].id;
    return DATA.SESSIONS[(idx + 1) % DATA.SESSIONS.length].id;
  }

  function getExerciseById(exId) {
    return (DATA && DATA.EXERCISES && DATA.EXERCISES[exId]) || null;
  }

  function getVariantObj(ex, variantId) {
    if (!ex || !ex.variants || !ex.variants.length) return null;
    var found = ex.variants.find(function (v) { return v.variantId === variantId; });
    return found || ex.variants[0];
  }

  function getAllVariantsList() {
    var out = [];
    if (!DATA || !DATA.SESSIONS || !DATA.EXERCISES) return out;
    DATA.SESSIONS.forEach(function (sess) {
      sess.exerciseIds.forEach(function (exId) {
        var ex = DATA.EXERCISES[exId];
        if (!ex || !ex.variants) return;
        ex.variants.forEach(function (v) {
          out.push({
            sessionId: sess.id,
            sessionCode: sess.code,
            exerciseId: ex.id,
            variantId: v.variantId,
            name: v.name,
            unit: v.unit || ex.unit,
            isTimeBased: Boolean(ex.isTimeBased)
          });
        });
      });
    });
    return out;
  }

  function getLastVariantRecord(variantId, sourceWorkouts) {
    var wks = sourceWorkouts || state.workouts || [];
    var sorted = wks.slice().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || "")) || String(b.id || "").localeCompare(String(a.id || ""));
    });
    for (var i = 0; i < sorted.length; i++) {
      var w = sorted[i];
      var entries = w.entries || [];
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].variantId === variantId) {
          var effectiveSets = (entries[j].sets || []).filter(function (s) { return !s.isWarmup; });
          if (effectiveSets.length) {
            return {
              date: w.date,
              sets: effectiveSets,
              maxWeight: effectiveSets.reduce(function (m, s) { return Math.max(m, num(s.weight, 0)); }, 0)
            };
          }
        }
      }
    }
    return null;
  }

  function computeEpley1RM(weight, reps) {
    var w = num(weight, 0);
    var r = num(reps, 0);
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return r1(w);
    return r1(w * (1 + r / 30));
  }

  function computeWorkoutVolume(workout) {
    var total = 0;
    (workout.entries || []).forEach(function (entry) {
      var unit = String(entry.unit || "").toLowerCase();
      var mult = (unit.indexOf("mano") !== -1 || unit.indexOf("lado") !== -1) ? 2 : 1;
      (entry.sets || []).forEach(function (s) {
        if (s.isWarmup || !s.completed) return;
        var w = num(s.weight, 0);
        var r = num(s.reps, 0);
        if (entry.isTimeBased) {
          total += w * mult * Math.max(1, Math.round(r / 10));
        } else {
          total += w * r * mult;
        }
      });
    });
    return Math.round(total);
  }

  function getNutritionDay(dateStr) {
    var d = dateStr || getTodayStr();
    var rec = state.nutritionByDate[d];
    if (!rec) {
      rec = { date: d, items: [], creatine: false };
    }
    return rec;
  }

  function summarizeNutritionDay(dayRec) {
    var totals = { kcal: 0, protein: 0, carbs: 0, fiber: 0, satFat: 0 };
    var items = (dayRec && dayRec.items) || [];
    if (items.length) {
      items.forEach(function (it) {
        var mult = num(it.servings, 1);
        totals.kcal += num(it.kcal, 0) * mult;
        totals.protein += num(it.protein, 0) * mult;
        totals.carbs += num(it.carbs, 0) * mult;
        totals.fiber += num(it.fiber, 0) * mult;
        totals.satFat += num(it.satFat, 0) * mult;
      });
    } else if (dayRec && typeof dayRec.kcal === "number") {
      totals.kcal = dayRec.kcal;
      totals.protein = num(dayRec.protein, 0);
      totals.carbs = num(dayRec.carbs, 0);
      totals.fiber = num(dayRec.fiber, 0);
      totals.satFat = num(dayRec.satFat, 0);
    }
    return {
      kcal: Math.round(totals.kcal),
      protein: r1(totals.protein),
      carbs: r1(totals.carbs),
      fiber: r1(totals.fiber),
      satFat: r1(totals.satFat)
    };
  }

  function calcLipidShieldScore(fiber, satFat, fiberTarget, satFatLimit, hasEntries) {
    var fTarget = Math.max(1, num(fiberTarget, 32));
    var sLimit = Math.max(1, num(satFatLimit, 18));
    var f = Math.max(0, num(fiber, 0));
    var s = Math.max(0, num(satFat, 0));

    if (!hasEntries && f === 0 && s === 0) {
      return { score: 0, tier: "Sin registros", tone: "muted" };
    }
    var fiberPts = Math.min(55, (f / fTarget) * 55);
    var satPts = s <= sLimit
      ? 45
      : Math.max(0, 45 - ((s - sLimit) / sLimit) * 65);
    var score = Math.round(clamp(fiberPts + satPts, 0, 100));
    var tier = score >= 85 ? "Escudo Óptimo" : score >= 65 ? "Buen Control" : score >= 45 ? "En Construcción" : "Reforzar Fibra";
    var tone = score >= 85 ? "emerald" : score >= 65 ? "cyan" : score >= 45 ? "amber" : "rose";
    return { score: score, tier: tier, tone: tone };
  }

  /* =========================================================================
     GESTIÓN DEL BORRADOR DE ENTRENAMIENTO ACTIVO
     ========================================================================= */
  function ensureActiveDraft(sessionId) {
    var targetSessionId = sessionId || (state.activeDraft && state.activeDraft.sessionId) || getRecommendedSessionId();
    var sessionObj = DATA.SESSIONS.find(function (s) { return s.id === targetSessionId; }) || DATA.SESSIONS[0];

    if (state.activeDraft && state.activeDraft.sessionId === sessionObj.id) {
      // Asegurar que todos los ejercicios existan en el draft
      sessionObj.exerciseIds.forEach(function (exId) {
        initDraftExercise(state.activeDraft, exId);
      });
      return state.activeDraft;
    }

    var draft = {
      sessionId: sessionObj.id,
      startedAt: Date.now(),
      openExerciseId: sessionObj.exerciseIds[0] || null,
      selectedVariants: {},
      exercises: {},
      mobilityCompleted: {}
    };

    sessionObj.exerciseIds.forEach(function (exId) {
      initDraftExercise(draft, exId);
    });

    state.activeDraft = draft;
    saveState(true);
    return draft;
  }

  function initDraftExercise(draft, exId) {
    var ex = getExerciseById(exId);
    if (!ex) return;
    if (!draft.selectedVariants[exId]) {
      draft.selectedVariants[exId] = ex.variants[0].variantId;
    }
    var vId = draft.selectedVariants[exId];
    initDraftVariantState(draft, ex, vId);
  }

  function initDraftVariantState(draft, ex, variantId) {
    if (draft.exercises[variantId]) return draft.exercises[variantId];
    var last = getLastVariantRecord(variantId);
    var defaultBaseWeight = last && last.maxWeight > 0 ? last.maxWeight : (ex.unit === "peso corporal" ? 0 : 20);
    var sets = [];
    for (var i = 0; i < ex.sets; i++) {
      var prevSet = last && last.sets[i] ? last.sets[i] : (last && last.sets[0] ? last.sets[0] : null);
      sets.push({
        setNumber: i + 1,
        weight: prevSet ? num(prevSet.weight, 0) : (ex.unit === "peso corporal" ? 0 : 0),
        reps: prevSet ? num(prevSet.reps, ex.repMin) : ex.repMin,
        rir: 2, // Óptimo 1-2 por defecto
        completed: false
      });
    }
    draft.exercises[variantId] = {
      warmupBaseWeight: defaultBaseWeight,
      warmupsExpanded: false,
      warmupsDone: [false, false],
      selectedRir: 2,
      sets: sets
    };
    return draft.exercises[variantId];
  }

  function getWeightStep(unit) {
    var u = String(unit || "").toLowerCase();
    if (u.indexOf("mano") !== -1 || u.indexOf("lado") !== -1) return 1;
    return 2.5;
  }

  function calcWarmupSets(baseWeight, warmupsCount) {
    var b = num(baseWeight, 0);
    if (warmupsCount <= 0) return [];
    var w50 = b > 0 ? Math.max(2.5, roundToStep(b * 0.5, 2.5)) : 0;
    var w75 = b > 0 ? Math.max(2.5, roundToStep(b * 0.75, 2.5)) : 0;
    return [
      { label: "Aprox 1 (50%)", weight: w50, reps: 8, optional: false },
      { label: "Aprox 2 (75%)", weight: w75, reps: 5, optional: warmupsCount === 1 }
    ];
  }

  function isDoubleProgressionReady(ex, variantDraft) {
    if (!ex || !variantDraft || !variantDraft.sets) return false;
    if (ex.unit === "peso corporal") return false;
    var sets = variantDraft.sets;
    if (sets.length < ex.sets) return false;
    for (var i = 0; i < sets.length; i++) {
      if (!sets[i].completed) return false;
      if (num(sets[i].reps, 0) < ex.repMax) return false;
    }
    return true;
  }

  /* =========================================================================
     TEMPORIZADOR A PRUEBA DE PANTALLA BLOQUEADA EN iOS
     ========================================================================= */
  function getTimerRemainingSec() {
    if (!state || !state.timer || !state.timer.endTime) return 0;
    return Math.max(0, Math.ceil((state.timer.endTime - Date.now()) / 1000));
  }

  function startRestTimer(seconds) {
    unlockAudio();
    var sec = Math.max(5, parseInt(seconds, 10) || 90);
    state.timer = {
      endTime: Date.now() + sec * 1000,
      totalSec: sec,
      finishedNotified: false
    };
    ui.lastTimerRemaining = sec;
    saveState(true);
    updateTimerUI();
    ensureTimerLoop();
  }

  function adjustRestTimer(deltaSec) {
    unlockAudio();
    if (!state.timer || !state.timer.endTime) {
      startRestTimer(Math.max(15, deltaSec));
      return;
    }
    var rem = getTimerRemainingSec();
    var next = Math.max(0, rem + deltaSec);
    if (next <= 0) {
      clearRestTimer();
      return;
    }
    state.timer.endTime = Date.now() + next * 1000;
    state.timer.totalSec = Math.max(state.timer.totalSec || next, next);
    state.timer.finishedNotified = false;
    saveState(true);
    updateTimerUI();
  }

  function clearRestTimer() {
    state.timer = { endTime: null, totalSec: 90, finishedNotified: false };
    ui.lastTimerRemaining = null;
    saveState(true);
    updateTimerUI();
  }

  function ensureTimerLoop() {
    if (ui.timerInterval) return;
    ui.timerInterval = setInterval(tickTimer, 250);
  }

  function tickTimer() {
    if (!state || !state.timer || !state.timer.endTime) return;
    var rem = getTimerRemainingSec();
    if (rem === 0 && !state.timer.finishedNotified) {
      state.timer.finishedNotified = true;
      saveState(true);
      playGentleChime();
      showToast("Descanso completado · ¡Siguiente serie!", "emerald");
      updateTimerUI();
      return;
    }
    if (rem !== ui.lastTimerRemaining) {
      ui.lastTimerRemaining = rem;
      updateTimerUI();
    }
  }

  function formatMMSS(sec) {
    var s = Math.max(0, parseInt(sec, 10) || 0);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function updateTimerUI() {
    var bar = $("#vk-timer-bar");
    if (!bar) return;
    var hasTimer = Boolean(state.timer && state.timer.endTime);
    var rem = getTimerRemainingSec();
    if (!hasTimer) {
      bar.classList.remove("is-running", "is-done");
      var clockIdle = $("#vk-timer-clock");
      if (clockIdle) clockIdle.textContent = "00:00";
      var fillIdle = $("#vk-timer-progress");
      if (fillIdle) fillIdle.style.width = "0%";
      return;
    }
    bar.classList.toggle("is-running", rem > 0);
    bar.classList.toggle("is-done", rem === 0);
    var clock = $("#vk-timer-clock");
    if (clock) clock.textContent = rem > 0 ? formatMMSS(rem) : "¡LISTO!";
    var fill = $("#vk-timer-progress");
    if (fill) {
      var total = Math.max(1, state.timer.totalSec || 90);
      var pct = clamp(((total - rem) / total) * 100, 0, 100);
      fill.style.width = pct.toFixed(1) + "%";
    }
  }

  /* =========================================================================
     PUENTE RÁPIDO DESDE GEMINI (SIN API KEY)
     ========================================================================= */
  function parseGeminiFoodText(rawText) {
    if (!rawText || !String(rawText).trim()) return null;
    var text = String(rawText).trim();

    // 1. Intentar extraer bloque ```json ... ``` o ``` ... ```
    var candidates = [];
    var fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      candidates.push(fenceMatch[1].trim());
    }

    // 2. Extraer desde el primer '{' hasta el último '}'
    var firstBrace = text.indexOf("{");
    var lastBrace = text.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      candidates.push(text.slice(firstBrace, lastBrace + 1));
    }
    candidates.push(text);

    var parsed = null;
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i]
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");
      try {
        var obj = JSON.parse(c);
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
          parsed = obj;
          break;
        }
      } catch (e) {
        // continuar
      }
    }

    if (!parsed) return null;

    var name = parsed.name || parsed.nombre || parsed.food || parsed.plato || "Comida analizada";
    var kcal = Math.max(0, Math.round(num(parsed.kcal != null ? parsed.kcal : (parsed.calories != null ? parsed.calories : parsed.calorias), 0)));
    var protein = Math.max(0, r1(num(parsed.protein != null ? parsed.protein : (parsed.proteina != null ? parsed.proteina : parsed.proteinas), 0)));
    var carbs = Math.max(0, r1(num(parsed.carbs != null ? parsed.carbs : (parsed.carbohidratos != null ? parsed.carbohidratos : parsed.hidratos), 0)));
    var fiber = Math.max(0, r1(num(parsed.fiber != null ? parsed.fiber : parsed.fibra, 0)));
    var satFat = Math.max(0, r1(num(parsed.satFat != null ? parsed.satFat : (parsed.grasaSaturada != null ? parsed.grasaSaturada : parsed.saturatedFat), 0)));
    var ldlTip = parsed.ldlTip || parsed.tip || parsed.consejoLdl || parsed.consejo || "";

    return {
      name: String(name).trim(),
      kcal: kcal,
      protein: protein,
      carbs: carbs,
      fiber: fiber,
      satFat: satFat,
      ldlTip: String(ldlTip).trim()
    };
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  /* =========================================================================
     EXPORTAR / IMPORTAR JSON Y CSV
     ========================================================================= */
  function triggerFileDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "application/octet-stream" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
  }

  function exportJSON() {
    var payload = cloneDeep(state);
    var fname = "vektor-backup-" + getTodayStr() + ".json";
    triggerFileDownload(fname, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    showToast("Respaldo JSON descargado.", "emerald");
  }

  function importJSONFromFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(String(ev.target.result || ""));
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.workouts)) {
          showToast("El archivo JSON no tiene un formato válido de Vektor.", "rose");
          return;
        }
        var def = createDefaultState();
        state = Object.assign({}, def, parsed);
        delete state.firebase;
        state.profile = Object.assign({}, def.profile, parsed.profile || {});
        state.profile.targets = Object.assign({}, def.profile.targets, (parsed.profile && parsed.profile.targets) || {});
        if (!Array.isArray(state.foods) || !state.foods.length) state.foods = def.foods;
        saveState(false);
        applyTheme();
        render();
        showToast("Datos importados correctamente.", "emerald");
      } catch (err) {
        showToast("No se pudo leer el archivo JSON.", "rose");
      }
    };
    reader.readAsText(file);
  }

  function csvCell(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportWorkoutsCSV() {
    var dataset = getAnalyticsDataset();
    var headers = ["Fecha", "Sesion", "Duracion_min", "Semaforo_Lumbar", "Ejercicio_ID", "Variante_ID", "Variante", "Unidad", "Serie", "Tipo", "Peso", "Reps_o_Seg", "RIR", "1RM_Epley"];
    var rows = [headers.map(csvCell).join(",")];
    (dataset.workouts || []).forEach(function (w) {
      (w.entries || []).forEach(function (entry) {
        (entry.sets || []).forEach(function (s) {
          var e1rm = (!s.isWarmup && !entry.isTimeBased) ? computeEpley1RM(s.weight, s.reps) : "";
          rows.push([
            w.date,
            w.sessionName || w.sessionId,
            w.durationMin || "",
            w.lumbarStatus || "green",
            entry.exerciseId,
            entry.variantId,
            entry.variantName || entry.variantId,
            entry.unit || "",
            s.setNumber,
            s.isWarmup ? "Aproximacion" : "Efectiva",
            s.weight,
            s.reps,
            s.rir != null ? s.rir : "",
            e1rm
          ].map(csvCell).join(","));
        });
      });
    });
    triggerFileDownload("vektor-entrenos-" + getTodayStr() + ".csv", "\uFEFF" + rows.join("\n"), "text/csv;charset=utf-8");
    showToast("CSV de entrenamientos descargado.", "emerald");
  }

  function exportNutritionCSV() {
    var dataset = getAnalyticsDataset();
    var targets = state.profile.targets;
    var headers = ["Fecha", "Kcal", "Proteina_g", "Carbs_g", "Fibra_g", "Grasa_Saturada_g", "Escudo_Lipidico_Pct", "Creatina", "Items"];
    var rows = [headers.map(csvCell).join(",")];
    (dataset.nutrition || []).forEach(function (d) {
      var sum = summarizeNutritionDay(d);
      var shield = calcLipidShieldScore(sum.fiber, sum.satFat, targets.fiber, targets.satFat, (d.items && d.items.length > 0) || sum.kcal > 0);
      var itemNames = (d.items || []).map(function (it) { return it.name; }).join(" | ");
      rows.push([
        d.date,
        sum.kcal,
        sum.protein,
        sum.carbs,
        sum.fiber,
        sum.satFat,
        shield.score,
        d.creatine ? "Si" : "No",
        itemNames
      ].map(csvCell).join(","));
    });
    triggerFileDownload("vektor-nutricion-" + getTodayStr() + ".csv", "\uFEFF" + rows.join("\n"), "text/csv;charset=utf-8");
    showToast("CSV de nutrición descargado.", "emerald");
  }

  /* =========================================================================
     ANALÍTICA: DATASET (REAL vs DEMO) Y GRÁFICAS SVG NATIVAS
     ========================================================================= */
  function getAnalyticsDataset() {
    if (state.demoMode && DATA && DATA.DEMO_DATA) {
      return {
        isDemo: true,
        workouts: DATA.DEMO_DATA.workouts || [],
        bodyweight: DATA.DEMO_DATA.bodyweight || [],
        nutrition: DATA.DEMO_DATA.nutrition || [],
        lumbarLog: DATA.DEMO_DATA.lumbarLog || [],
        bikeRides: DATA.DEMO_DATA.bikeRides || []
      };
    }
    var nutList = Object.keys(state.nutritionByDate || {})
      .sort()
      .map(function (dateKey) { return state.nutritionByDate[dateKey]; });
    return {
      isDemo: false,
      workouts: (state.workouts || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }),
      bodyweight: (state.bodyweight || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }),
      nutrition: nutList,
      lumbarLog: (state.lumbarLog || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }),
      bikeRides: (state.bikeRides || []).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); })
    };
  }

  function getVariantE1RMSeries(workouts, variantId) {
    var points = [];
    (workouts || []).forEach(function (w) {
      var entry = (w.entries || []).find(function (e) { return e.variantId === variantId; });
      if (!entry) return;
      var best = 0;
      var bestSet = null;
      (entry.sets || []).forEach(function (s) {
        if (s.isWarmup || !s.completed) return;
        var val = entry.isTimeBased
          ? num(s.weight, 0) * Math.max(1, num(s.reps, 0) / 30)
          : (entry.unit === "peso corporal" ? num(s.reps, 0) : computeEpley1RM(s.weight, s.reps));
        if (val > best) {
          best = val;
          bestSet = s;
        }
      });
      if (best > 0) {
        points.push({
          date: w.date,
          value: r1(best),
          weight: bestSet ? bestSet.weight : 0,
          reps: bestSet ? bestSet.reps : 0
        });
      }
    });
    return points;
  }

  function renderE1RMChartSVG(points, unitLabel, isDark) {
    var bg = isDark ? "#0F172A" : "#FFFFFF";
    var grid = isDark ? "#1E293B" : "#E2E8F0";
    var muted = isDark ? "#94A3B8" : "#64748B";
    var accent = "#38BDF8";
    var emerald = "#10B981";

    if (!points || points.length === 0) {
      return (
        '<svg viewBox="0 0 340 165" class="vk-chart-svg">' +
        '<rect width="340" height="165" rx="12" fill="' + bg + '" />' +
        '<text x="170" y="86" text-anchor="middle" fill="' + muted + '" font-size="11.5" font-family="system-ui, -apple-system, sans-serif">Sin registros aún para esta variante</text>' +
        "</svg>"
      );
    }

    var padL = 38, padR = 16, padT = 18, padB = 28;
    var w = 340, h = 165;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    var vals = points.map(function (p) { return p.value; });
    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    var span = Math.max(4, maxV - minV);
    var yMin = Math.max(0, Math.floor(minV - span * 0.2));
    var yMax = Math.ceil(maxV + span * 0.2);
    if (yMax <= yMin) yMax = yMin + 10;

    function xAt(i) {
      if (points.length === 1) return padL + plotW / 2;
      return padL + (i / (points.length - 1)) * plotW;
    }
    function yAt(v) {
      return padT + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
    }

    var gridSvg = "";
    for (var g = 0; g <= 3; g++) {
      var gy = padT + (g / 3) * plotH;
      var gv = r1(yMax - (g / 3) * (yMax - yMin));
      gridSvg += '<line x1="' + padL + '" y1="' + r1(gy) + '" x2="' + (w - padR) + '" y2="' + r1(gy) + '" stroke="' + grid + '" stroke-width="1" />';
      gridSvg += '<text x="' + (padL - 6) + '" y="' + r1(gy + 3.5) + '" text-anchor="end" fill="' + muted + '" font-size="9">' + gv + "</text>";
    }

    var linePts = points.map(function (p, i) { return r1(xAt(i)) + "," + r1(yAt(p.value)); }).join(" ");
    var areaPath = "M " + r1(xAt(0)) + " " + (padT + plotH) + " " +
      points.map(function (p, i) { return "L " + r1(xAt(i)) + " " + r1(yAt(p.value)); }).join(" ") +
      " L " + r1(xAt(points.length - 1)) + " " + (padT + plotH) + " Z";

    var dotsSvg = points.map(function (p, i) {
      var cx = r1(xAt(i));
      var cy = r1(yAt(p.value));
      var isLast = i === points.length - 1;
      var labelHtml = "";
      if (points.length <= 6 || i === 0 || isLast || i === Math.floor(points.length / 2)) {
        labelHtml += '<text x="' + cx + '" y="' + (h - 9) + '" text-anchor="middle" fill="' + muted + '" font-size="8.5">' + esc(formatDateShort(p.date)) + "</text>";
      }
      if (isLast) {
        labelHtml += '<text x="' + Math.min(w - 22, cx) + '" y="' + Math.max(12, cy - 8) + '" text-anchor="middle" fill="' + emerald + '" font-size="9.5" font-weight="700">' + p.value + "</text>";
      }
      return (
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + (isLast ? 4.5 : 3.2) + '" fill="' + (isLast ? emerald : bg) + '" stroke="' + (isLast ? emerald : accent) + '" stroke-width="2" />' +
        labelHtml
      );
    }).join("");

    return (
      '<svg viewBox="0 0 340 165" class="vk-chart-svg">' +
      "<defs>" +
      '<linearGradient id="vkGradE1rm" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + accent + '" stop-opacity="0.32" />' +
      '<stop offset="100%" stop-color="' + accent + '" stop-opacity="0.0" />' +
      "</linearGradient>" +
      "</defs>" +
      '<rect width="340" height="165" rx="12" fill="' + bg + '" />' +
      gridSvg +
      '<path d="' + areaPath + '" fill="url(#vkGradE1rm)" />' +
      '<polyline points="' + linePts + '" fill="none" stroke="' + accent + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />' +
      dotsSvg +
      '<text x="' + (w - padR) + '" y="12" text-anchor="end" fill="' + muted + '" font-size="8.5">' + esc(unitLabel) + "</text>" +
      "</svg>"
    );
  }

  function renderLipidChartSVG(nutritionList, fiberTarget, satFatLimit, isDark) {
    var bg = isDark ? "#0F172A" : "#FFFFFF";
    var grid = isDark ? "#1E293B" : "#E2E8F0";
    var muted = isDark ? "#94A3B8" : "#64748B";
    var fiberColor = "#10B981";
    var satColor = "#F59E0B";

    var recent = (nutritionList || []).slice(-14);
    if (!recent.length) {
      return (
        '<svg viewBox="0 0 340 175" class="vk-chart-svg">' +
        '<rect width="340" height="175" rx="12" fill="' + bg + '" />' +
        '<text x="170" y="90" text-anchor="middle" fill="' + muted + '" font-size="11.5">Registra comidas para ver Fibra vs. Grasa Saturada</text>' +
        "</svg>"
      );
    }

    var padL = 34, padR = 14, padT = 22, padB = 30;
    var w = 340, h = 175;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    var maxVal = Math.max(fiberTarget + 8, satFatLimit + 10, 42);
    var sums = recent.map(function (d) {
      var s = summarizeNutritionDay(d);
      if (s.fiber > maxVal) maxVal = Math.ceil(s.fiber + 5);
      if (s.satFat > maxVal) maxVal = Math.ceil(s.satFat + 5);
      return { date: d.date, fiber: s.fiber, satFat: s.satFat };
    });

    function yAt(v) {
      return padT + plotH - (clamp(v, 0, maxVal) / maxVal) * plotH;
    }

    var slotW = plotW / sums.length;
    var barW = Math.max(4, Math.min(10, slotW * 0.34));

    var barsSvg = sums.map(function (d, i) {
      var center = padL + slotW * (i + 0.5);
      var fY = yAt(d.fiber);
      var fH = Math.max(1, padT + plotH - fY);
      var sY = yAt(d.satFat);
      var sH = Math.max(1, padT + plotH - sY);
      var satBarColor = d.satFat > satFatLimit ? "#F43F5E" : satColor;
      var xLabel = (i === 0 || i === sums.length - 1 || i === Math.floor(sums.length / 2))
        ? '<text x="' + r1(center) + '" y="' + (h - 10) + '" text-anchor="middle" fill="' + muted + '" font-size="8.2">' + esc(formatDateShort(d.date)) + "</text>"
        : "";
      return (
        '<rect x="' + r1(center - barW - 1) + '" y="' + r1(fY) + '" width="' + r1(barW) + '" height="' + r1(fH) + '" rx="2.5" fill="' + fiberColor + '" opacity="0.88" />' +
        '<rect x="' + r1(center + 1) + '" y="' + r1(sY) + '" width="' + r1(barW) + '" height="' + r1(sH) + '" rx="2.5" fill="' + satBarColor + '" opacity="0.88" />' +
        xLabel
      );
    }).join("");

    var yFiberRef = yAt(fiberTarget);
    var ySatRef = yAt(satFatLimit);

    return (
      '<svg viewBox="0 0 340 175" class="vk-chart-svg">' +
      '<rect width="340" height="175" rx="12" fill="' + bg + '" />' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (w - padR) + '" y2="' + (padT + plotH) + '" stroke="' + grid + '" stroke-width="1" />' +
      // Líneas de referencia meta fibra y tope grasa saturada
      '<line x1="' + padL + '" y1="' + r1(yFiberRef) + '" x2="' + (w - padR) + '" y2="' + r1(yFiberRef) + '" stroke="' + fiberColor + '" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.85" />' +
      '<text x="' + (padL - 5) + '" y="' + r1(yFiberRef + 3) + '" text-anchor="end" fill="' + fiberColor + '" font-size="8.5" font-weight="700">' + fiberTarget + 'g</text>' +
      '<line x1="' + padL + '" y1="' + r1(ySatRef) + '" x2="' + (w - padR) + '" y2="' + r1(ySatRef) + '" stroke="' + satColor + '" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.85" />' +
      '<text x="' + (padL - 5) + '" y="' + r1(ySatRef + 3) + '" text-anchor="end" fill="' + satColor + '" font-size="8.5" font-weight="700">' + satFatLimit + 'g</text>' +
      barsSvg +
      // Leyenda superior
      '<g font-size="8.5" font-weight="600" fill="' + muted + '">' +
      '<rect x="34" y="7" width="8" height="8" rx="2" fill="' + fiberColor + '" />' +
      '<text x="46" y="14">Fibra (meta ' + fiberTarget + 'g)</text>' +
      '<rect x="148" y="7" width="8" height="8" rx="2" fill="' + satColor + '" />' +
      '<text x="160" y="14">Grasa Sat. (tope ' + satFatLimit + 'g)</text>' +
      "</g>" +
      "</svg>"
    );
  }

  function renderBodyweightChartSVG(bwList, isDark) {
    var bg = isDark ? "#0F172A" : "#FFFFFF";
    var grid = isDark ? "#1E293B" : "#E2E8F0";
    var muted = isDark ? "#94A3B8" : "#64748B";
    var lineColor = "#A78BFA";

    var recent = (bwList || []).slice(-24);
    if (!recent.length) {
      return (
        '<svg viewBox="0 0 340 150" class="vk-chart-svg">' +
        '<rect width="340" height="150" rx="12" fill="' + bg + '" />' +
        '<text x="170" y="78" text-anchor="middle" fill="' + muted + '" font-size="11.5">Registra tu peso corporal para ver la tendencia</text>' +
        "</svg>"
      );
    }

    var padL = 38, padR = 16, padT = 18, padB = 26;
    var w = 340, h = 150;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    var vals = recent.map(function (b) { return num(b.kg, 0); });
    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    var padSpan = Math.max(1.2, (maxV - minV) * 0.25);
    var yMin = r1(minV - padSpan);
    var yMax = r1(maxV + padSpan);

    function xAt(i) {
      if (recent.length === 1) return padL + plotW / 2;
      return padL + (i / (recent.length - 1)) * plotW;
    }
    function yAt(v) {
      return padT + plotH - ((v - yMin) / Math.max(0.1, yMax - yMin)) * plotH;
    }

    var gridSvg = "";
    for (var g = 0; g <= 2; g++) {
      var gy = padT + (g / 2) * plotH;
      var gv = r1(yMax - (g / 2) * (yMax - yMin));
      gridSvg += '<line x1="' + padL + '" y1="' + r1(gy) + '" x2="' + (w - padR) + '" y2="' + r1(gy) + '" stroke="' + grid + '" stroke-width="1" />';
      gridSvg += '<text x="' + (padL - 6) + '" y="' + r1(gy + 3.5) + '" text-anchor="end" fill="' + muted + '" font-size="8.8">' + gv + "</text>";
    }

    var pts = recent.map(function (b, i) { return r1(xAt(i)) + "," + r1(yAt(b.kg)); }).join(" ");
    var last = recent[recent.length - 1];
    var lastX = r1(xAt(recent.length - 1));
    var lastY = r1(yAt(last.kg));

    return (
      '<svg viewBox="0 0 340 150" class="vk-chart-svg">' +
      '<rect width="340" height="150" rx="12" fill="' + bg + '" />' +
      gridSvg +
      '<polyline points="' + pts + '" fill="none" stroke="' + lineColor + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />' +
      '<circle cx="' + lastX + '" cy="' + lastY + '" r="4.5" fill="' + lineColor + '" stroke="' + bg + '" stroke-width="1.8" />' +
      '<text x="' + Math.min(w - 22, lastX) + '" y="' + Math.max(12, lastY - 8) + '" text-anchor="middle" fill="' + lineColor + '" font-size="9.5" font-weight="700">' + last.kg + ' kg</text>' +
      '<text x="' + padL + '" y="' + (h - 8) + '" text-anchor="start" fill="' + muted + '" font-size="8.5">' + esc(formatDateShort(recent[0].date)) + "</text>" +
      '<text x="' + (w - padR) + '" y="' + (h - 8) + '" text-anchor="end" fill="' + muted + '" font-size="8.5">' + esc(formatDateShort(last.date)) + "</text>" +
      "</svg>"
    );
  }

  /* =========================================================================
     TARJETA SEMANAL "VEKTOR WEEKLY RECAP" (CANVAS 1080×1350 PNG)
     ========================================================================= */
  function computeWeeklyRecapStats(dataset) {
    var bounds = getWeekBounds();
    var targetSessions = state.vacationMode ? 3 : 5;
    var targets = state.profile.targets;

    var weekWorkouts = (dataset.workouts || []).filter(function (w) {
      return w.date >= bounds.start && w.date <= bounds.end;
    });
    // Si en modo demo o lunes temprano aún no hay sesiones en la semana calendario, usar últimos 7 días
    var usedRolling = false;
    if (weekWorkouts.length === 0 && (dataset.workouts || []).length > 0) {
      var d7 = new Date();
      d7.setDate(d7.getDate() - 7);
      var cut7 = formatDateISO(d7);
      weekWorkouts = (dataset.workouts || []).filter(function (w) { return w.date >= cut7; });
      usedRolling = true;
    }

    var totalVolume = weekWorkouts.reduce(function (acc, w) { return acc + computeWorkoutVolume(w); }, 0);
    var totalMinutes = weekWorkouts.reduce(function (acc, w) { return acc + num(w.durationMin, 55); }, 0);
    var greenSessions = weekWorkouts.filter(function (w) { return (w.lumbarStatus || "green") === "green"; }).length;
    var greenPct = weekWorkouts.length ? Math.round((greenSessions / weekWorkouts.length) * 100) : 100;

    var nutWindow = (dataset.nutrition || []).slice(-7);
    var shieldSum = 0;
    var shieldCount = 0;
    nutWindow.forEach(function (d) {
      var s = summarizeNutritionDay(d);
      var sc = calcLipidShieldScore(s.fiber, s.satFat, targets.fiber, targets.satFat, s.kcal > 0);
      if (sc.score > 0) {
        shieldSum += sc.score;
        shieldCount += 1;
      }
    });
    var avgShield = shieldCount ? Math.round(shieldSum / shieldCount) : 0;

    var latestRide = (dataset.bikeRides || []).length ? dataset.bikeRides[dataset.bikeRides.length - 1] : null;
    var bikeKm = latestRide ? r1(latestRide.distanceKm) : 0;

    return {
      periodLabel: usedRolling ? "Últimos 7 días" : bounds.label,
      sessionsDone: weekWorkouts.length,
      sessionsTarget: targetSessions,
      adherencePct: Math.min(100, Math.round((weekWorkouts.length / targetSessions) * 100)),
      totalVolume: totalVolume,
      totalMinutes: totalMinutes,
      greenPct: greenPct,
      avgShield: avgShield,
      bikeKm: bikeKm,
      isDemo: dataset.isDemo
    };
  }

  function downloadWeeklyRecapPNG() {
    var dataset = getAnalyticsDataset();
    var stats = computeWeeklyRecapStats(dataset);

    var canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    var ctx = canvas.getContext("2d");

    // 1. Fondo profundo con gradiente atmosférico
    var bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, "#0B0F19");
    bgGrad.addColorStop(0.55, "#0F172A");
    bgGrad.addColorStop(1, "#07131E");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Glow radial superior derecho (cyan) e inferior izquierdo (emerald)
    var glow1 = ctx.createRadialGradient(900, 180, 20, 900, 180, 440);
    glow1.addColorStop(0, "rgba(56, 189, 248, 0.22)");
    glow1.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 1080, 1350);

    var glow2 = ctx.createRadialGradient(180, 1180, 20, 180, 1180, 460);
    glow2.addColorStop(0, "rgba(16, 185, 129, 0.20)");
    glow2.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, 1080, 1350);

    // Cuadrícula técnica sutil
    ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= 1080; gx += 60) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 1350); ctx.stroke();
    }
    for (var gy = 0; gy <= 1350; gy += 60) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(1080, gy); ctx.stroke();
    }

    function drawRoundRect(x, y, w, h, rad) {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    // 2. Cabecera con ícono "V" geométrico de Vektor
    ctx.save();
    ctx.translate(84, 86);
    drawRoundRect(0, 0, 84, 84, 22);
    ctx.fillStyle = "#111827";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(18, 20); ctx.lineTo(42, 68); ctx.lineTo(66, 20);
    ctx.lineTo(54, 20); ctx.lineTo(42, 46); ctx.lineTo(30, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#10B981";
    ctx.beginPath();
    ctx.moveTo(35, 20); ctx.lineTo(42, 34); ctx.lineTo(49, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 44px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif";
    ctx.fillText("VEKTOR", 190, 126);

    ctx.fillStyle = "#38BDF8";
    ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
    ctx.fillText("WEEKLY RECAP  ·  " + stats.periodLabel.toUpperCase(), 190, 162);

    // Badge derecha
    drawRoundRect(780, 96, 216, 54, 27);
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#34D399";
    ctx.font = "700 22px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(stats.isDemo ? "MODO DEMO" : "FUERZA + SALUD", 888, 131);
    ctx.textAlign = "left";

    // 3. Bloque Hero central: Anillo de adherencia semanal + Volumen total
    drawRoundRect(84, 224, 912, 380, 34);
    ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Anillo SVG-style en canvas
    var cx = 258, cy = 414, radius = 118;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(51, 65, 85, 0.7)";
    ctx.lineWidth = 22;
    ctx.stroke();

    var endAngle = -Math.PI / 2 + (Math.PI * 2 * (stats.adherencePct / 100));
    var ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    ringGrad.addColorStop(0, "#38BDF8");
    ringGrad.addColorStop(1, "#10B981");
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, endAngle);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 66px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(stats.sessionsDone + "/" + stats.sessionsTarget, cx, cy + 12);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 22px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("SESIONES", cx, cy + 50);

    // Volumen y tiempo a la derecha del anillo
    ctx.textAlign = "left";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("VOLUMEN TOTAL SEMANAL", 440, 324);

    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 84px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(stats.totalVolume.toLocaleString("es-EC") + " kg", 440, 418);

    ctx.fillStyle = "#38BDF8";
    ctx.font = "600 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("⏱ " + stats.totalMinutes + " min acumulados  ·  " + stats.adherencePct + "% adherencia", 440, 476);

    ctx.fillStyle = "#64748B";
    ctx.font = "500 22px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("Cola flexible inteligente · 1RM aislado por variante", 440, 526);

    // 4. Grid 2x2 de métricas clave
    var cards = [
      {
        title: "ESCUDO LIPÍDICO",
        value: stats.avgShield + "%",
        sub: "Fibra vs. Grasa Saturada",
        color: "#10B981"
      },
      {
        title: "SEMÁFORO LUMBAR",
        value: stats.greenPct + "%",
        sub: "Sesiones en zona verde",
        color: "#34D399"
      },
      {
        title: "DOMINGO · BICICLETA",
        value: stats.bikeKm > 0 ? stats.bikeKm + " km" : "—",
        sub: stats.bikeKm > 0 ? "Última rodada registrada" : "Sin rodada registrada",
        color: "#38BDF8"
      },
      {
        title: "FASE NUTRICIONAL",
        value: state.profile.phase === "bulk" ? "Volumen" : "Recomp",
        sub: state.profile.weightKg + " kg · " + state.profile.targets.kcal + " kcal",
        color: "#A78BFA"
      }
    ];

    cards.forEach(function (c, idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      var x = 84 + col * 468;
      var y = 644 + row * 244;
      drawRoundRect(x, y, 444, 214, 28);
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Barra acento lateral
      drawRoundRect(x + 24, y + 32, 8, 150, 4);
      ctx.fillStyle = c.color;
      ctx.fill();

      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 21px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(c.title, x + 54, y + 66);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "800 64px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(c.value, x + 54, y + 138);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "500 22px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(c.sub, x + 54, y + 180);
    });

    // 5. Pie de tarjeta
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(84, 1184);
    ctx.lineTo(996, 1184);
    ctx.stroke();

    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("Consistencia biomecánica · Progreso real sin fricción", 84, 1244);

    ctx.textAlign = "right";
    ctx.fillStyle = "#38BDF8";
    ctx.font = "700 24px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("vektor.pwa  ·  " + getTodayStr(), 996, 1244);
    ctx.textAlign = "left";

    try {
      var dataUrl = canvas.toDataURL("image/png");
      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = "vektor-weekly-recap-" + getTodayStr() + ".png";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
      }, 250);
      showToast("Tarjeta PNG 1080×1350 descargada.", "emerald");
    } catch (err) {
      showToast("No se pudo generar el PNG en este dispositivo.", "rose");
    }
  }

  /* =========================================================================
     TOASTS Y TEMA
     ========================================================================= */
  function applyTheme() {
    var isDark = state.theme !== "light";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", isDark ? "#0B0F19" : "#F8FAFC");
    }
  }

  function showToast(msg, tone) {
    var root = $("#vk-toast-root");
    if (!root) return;
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    root.innerHTML = '<div class="vk-toast vk-toast--' + esc(tone || "info") + '">' + esc(msg) + "</div>";
    ui.toastTimer = setTimeout(function () {
      if (root) root.innerHTML = "";
    }, 3200);
  }

  /* =========================================================================
     RENDERIZADO DE COMPONENTES Y PESTAÑAS
     ========================================================================= */
  function renderSyncPillHTML() {
    var st = SupabaseSync.getStatus();
    var map = {
      local: { label: "Local", cls: "is-local" },
      syncing: { label: "Sincronizando…", cls: "is-syncing" },
      synced: { label: "Sincronizado", cls: "is-synced" },
      offline: { label: "Offline", cls: "is-offline" },
      error: { label: "Local · Error nube", cls: "is-error" }
    };
    var info = map[st.status] || map.local;
    return (
      '<button type="button" class="vk-sync-pill ' + info.cls + '" data-action="goto-tab" data-tab="settings" title="' + esc(st.detail) + '">' +
      '<span class="vk-sync-dot"></span>' + esc(info.label) +
      "</button>"
    );
  }

  function updateSyncPillOnly() {
    var holder = $("#vk-sync-pill-holder");
    if (holder) holder.innerHTML = renderSyncPillHTML();
    var settingsPill = $("#vk-settings-sync-pill");
    if (settingsPill) settingsPill.innerHTML = renderSyncPillHTML();
    var settingsDetail = $("#vk-settings-sync-detail");
    if (settingsDetail) {
      var st = SupabaseSync.getStatus();
      settingsDetail.textContent = st.detail || st.status;
    }
  }

  function renderWeeklyRingSVG(done, target) {
    var pct = clamp(done / Math.max(1, target), 0, 1);
    var r = 24;
    var circ = 2 * Math.PI * r;
    var dash = r1(circ * pct);
    return (
      '<svg class="vk-ring-svg" viewBox="0 0 64 64" width="64" height="64" aria-label="Progreso semanal ' + done + ' de ' + target + '">' +
      '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="var(--vk-ring-track, #1E293B)" stroke-width="6" />' +
      '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="var(--vk-accent, #38BDF8)" stroke-width="6" stroke-linecap="round" ' +
      'stroke-dasharray="' + dash + ' ' + r1(circ) + '" transform="rotate(-90 32 32)" />' +
      '<text x="32" y="36" text-anchor="middle" fill="var(--vk-text, #F8FAFC)" font-size="13" font-weight="800">' + done + "/" + target + "</text>" +
      "</svg>"
    );
  }

  /* ---------- PESTAÑA 1: ENTRENO ---------- */
  function renderTrainTab() {
    var draft = ensureActiveDraft();
    var recommendedId = getRecommendedSessionId();
    var activeSession = DATA.SESSIONS.find(function (s) { return s.id === draft.sessionId; }) || DATA.SESSIONS[0];
    var bounds = getWeekBounds();
    var weekSessionsCount = (state.workouts || []).filter(function (w) {
      return w.date >= bounds.start && w.date <= bounds.end;
    }).length;
    var weekTarget = state.vacationMode ? 3 : 5;

    // Selector horizontal de las 5 sesiones
    var sessionTabsHtml = DATA.SESSIONS.map(function (s) {
      var isSelected = s.id === activeSession.id;
      var isToday = s.id === recommendedId;
      return (
        '<button type="button" class="vk-session-chip ' + (isSelected ? "is-active" : "") + '" data-action="select-session" data-session-id="' + esc(s.id) + '">' +
        '<span class="vk-session-code">' + esc(s.code) + "</span>" +
        '<span class="vk-session-label">' + esc(s.shortName) + "</span>" +
        (isToday ? '<span class="vk-today-badge">Toca hoy</span>' : "") +
        "</button>"
      );
    }).join("");

    // Bloque Domingo · Bicicleta
    var latestRide = (state.bikeRides || []).length ? state.bikeRides[state.bikeRides.length - 1] : null;
    var bikeDuration = num(ui.bikeDraft.durationMin, 0);
    var showCarbTip = bikeDuration > 60 || (latestRide && latestRide.date === getTodayStr() && num(latestRide.durationMin, 0) > 60);

    var bikeHtml =
      '<section class="vk-card vk-bike-card">' +
      '<div class="vk-card-row">' +
      '<button type="button" class="vk-bike-toggle" data-action="toggle-bike">' +
      '<div><strong>Domingo · Bicicleta</strong><span class="vk-muted">' +
      (latestRide ? ("Última: " + latestRide.distanceKm + " km · " + latestRide.durationMin + " min (" + formatDateShort(latestRide.date) + ")") : "Registrar rodada independiente") +
      "</span></div>" +
      '<span class="vk-chevron">' + (ui.bikeOpen ? "▲" : "▼") + "</span>" +
      "</button>" +
      '<button type="button" class="vk-btn vk-btn--ghost vk-btn--sm" data-action="open-mobility">Movilidad</button>' +
      "</div>" +
      (ui.bikeOpen
        ? (
          '<div class="vk-bike-form">' +
          '<div class="vk-grid-3">' +
          '<label class="vk-field"><span>Minutos</span><input type="number" inputmode="numeric" data-bike-field="durationMin" value="' + esc(ui.bikeDraft.durationMin) + '" min="5" max="400" /></label>' +
          '<label class="vk-field"><span>Km</span><input type="number" inputmode="decimal" step="0.5" data-bike-field="distanceKm" value="' + esc(ui.bikeDraft.distanceKm) + '" min="1" max="300" /></label>' +
          '<label class="vk-field"><span>Esfuerzo (1–10)</span><input type="number" inputmode="decimal" step="0.5" data-bike-field="rpe" value="' + esc(ui.bikeDraft.rpe) + '" min="1" max="10" /></label>' +
          "</div>" +
          (showCarbTip
            ? '<div class="vk-callout vk-callout--cyan"><strong>Tip glucógeno (&gt;60 min):</strong> Sube carbohidratos hoy (+40–70 g de avena, arroz o fruta) para recuperar piernas sin fatiga residual.</div>'
            : "") +
          '<button type="button" class="vk-btn vk-btn--primary vk-btn--full" data-action="save-bike">Guardar rodada de bicicleta</button>' +
          "</div>"
        )
        : (showCarbTip
          ? '<div class="vk-callout vk-callout--cyan vk-mt-8"><strong>Tip glucógeno (&gt;60 min):</strong> Recuerda sumar carbohidratos limpios hoy tras tu rodada larga.</div>'
          : "")
      ) +
      "</section>";

    // Lista de ejercicios con Modo Enfoque (acordeón: solo 1 abierto a la vez)
    var completedSetsCount = 0;
    var totalSetsCount = 0;

    var exercisesHtml = activeSession.exerciseIds.map(function (exId, idx) {
      var ex = getExerciseById(exId);
      if (!ex) return "";
      var activeVariantId = draft.selectedVariants[exId] || ex.variants[0].variantId;
      var variant = getVariantObj(ex, activeVariantId);
      var vDraft = initDraftVariantState(draft, ex, variant.variantId);
      var isOpen = draft.openExerciseId === exId;
      var hasVariants = ex.variants.length > 1;
      var lastRecord = getLastVariantRecord(variant.variantId);
      var unitLabel = variant.unit || ex.unit;
      var isUnilateral = Boolean(variant.unilateral != null ? variant.unilateral : ex.unilateral);
      var weightStep = getWeightStep(unitLabel);

      var doneSets = vDraft.sets.filter(function (s) { return s.completed; }).length;
      completedSetsCount += doneSets;
      totalSetsCount += vDraft.sets.length;
      var readyToProgress = isDoubleProgressionReady(ex, vDraft);
      var nextSuggestedW = vDraft.sets.length
        ? roundToStep(num(vDraft.sets[0].weight, 0) * 1.05, weightStep)
        : 0;

      // Filas de calentamiento colapsables
      var warmupsHtml = "";
      if (ex.warmups > 0) {
        var warmups = calcWarmupSets(vDraft.warmupBaseWeight, ex.warmups);
        warmupsHtml =
          '<div class="vk-warmup-box">' +
          '<button type="button" class="vk-warmup-toggle" data-action="toggle-warmups" data-variant-id="' + esc(variant.variantId) + '">' +
          '<span>Series de aproximación (' + ex.warmups + ' recomendadas · no cuentan en volumen)</span>' +
          '<span>' + (vDraft.warmupsExpanded ? "▲" : "▼") + "</span>" +
          "</button>" +
          (vDraft.warmupsExpanded
            ? (
              '<div class="vk-warmup-body">' +
              '<div class="vk-warmup-base-row">' +
              '<span class="vk-muted">Peso efectivo de referencia (' + esc(unitLabel) + '):</span>' +
              '<input type="number" class="vk-input-mini" inputmode="decimal" step="' + weightStep + '" data-action-input="warmup-base" data-variant-id="' + esc(variant.variantId) + '" value="' + esc(vDraft.warmupBaseWeight) + '" />' +
              "</div>" +
              warmups.map(function (wm, wIdx) {
                var wDone = Boolean(vDraft.warmupsDone && vDraft.warmupsDone[wIdx]);
                return (
                  '<div class="vk-warmup-row ' + (wDone ? "is-done" : "") + '">' +
                  '<span class="vk-warmup-tag">' + esc(wm.label) + (wm.optional ? " · opc." : "") + "</span>" +
                  '<span class="vk-warmup-val"><strong>' + wm.weight + " kg</strong> × " + wm.reps + " reps</span>" +
                  '<button type="button" class="vk-check-btn ' + (wDone ? "is-checked" : "") + '" data-action="toggle-warmup-done" data-variant-id="' + esc(variant.variantId) + '" data-widx="' + wIdx + '" aria-label="Completar aproximación">' + (wDone ? "✓" : "") + "</button>" +
                  "</div>"
                );
              }).join("") +
              "</div>"
            )
            : "") +
          "</div>";
      }

      // Filas de series efectivas
      var setsRowsHtml = vDraft.sets.map(function (s, sIdx) {
        var repUnit = ex.isTimeBased ? "seg" : "reps";
        var repStep = ex.isTimeBased ? 5 : 1;
        return (
          '<div class="vk-set-row ' + (s.completed ? "is-completed" : "") + '" data-set-row="' + esc(variant.variantId) + ':' + sIdx + '">' +
          '<div class="vk-set-num">S' + (sIdx + 1) + "</div>" +
          '<div class="vk-stepper">' +
          '<button type="button" class="vk-step-btn" data-action="step-weight" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" data-delta="' + (-weightStep) + '">−</button>' +
          '<input type="number" inputmode="decimal" class="vk-step-input" data-action-input="set-weight" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" value="' + esc(s.weight) + '" aria-label="Peso serie ' + (sIdx + 1) + '" />' +
          '<button type="button" class="vk-step-btn" data-action="step-weight" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" data-delta="' + weightStep + '">+</button>' +
          "</div>" +
          '<div class="vk-stepper">' +
          '<button type="button" class="vk-step-btn" data-action="step-reps" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" data-delta="' + (-repStep) + '">−</button>' +
          '<input type="number" inputmode="numeric" class="vk-step-input" data-action-input="set-reps" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" value="' + esc(s.reps) + '" aria-label="' + repUnit + ' serie ' + (sIdx + 1) + '" />' +
          '<button type="button" class="vk-step-btn" data-action="step-reps" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" data-delta="' + repStep + '">+</button>' +
          "</div>" +
          '<button type="button" class="vk-check-btn ' + (s.completed ? "is-checked" : "") + '" data-action="toggle-set-done" data-variant-id="' + esc(variant.variantId) + '" data-sidx="' + sIdx + '" data-ex-id="' + esc(exId) + '" aria-label="Marcar serie ' + (sIdx + 1) + '">' + (s.completed ? "✓" : "") + "</button>" +
          "</div>"
        );
      }).join("");

      // Selector de RIR visual (3 botones + modal ¿Qué es RIR?)
      var curRir = vDraft.selectedRir != null ? vDraft.selectedRir : 2;
      var rirHtml =
        '<div class="vk-rir-box">' +
        '<div class="vk-rir-head">' +
        '<span class="vk-muted">Esfuerzo percibido (RIR)</span>' +
        '<button type="button" class="vk-link-btn" data-action="open-rir-help">¿Qué es RIR?</button>' +
        "</div>" +
        '<div class="vk-rir-group">' +
        '<button type="button" class="vk-rir-btn ' + (curRir === 3 ? "is-active is-soft" : "") + '" data-action="set-rir" data-variant-id="' + esc(variant.variantId) + '" data-rir="3">Suave 3+</button>' +
        '<button type="button" class="vk-rir-btn ' + (curRir === 2 ? "is-active is-optimal" : "") + '" data-action="set-rir" data-variant-id="' + esc(variant.variantId) + '" data-rir="2">Óptimo 1–2</button>' +
        '<button type="button" class="vk-rir-btn ' + (curRir === 0 ? "is-active is-limit" : "") + '" data-action="set-rir" data-variant-id="' + esc(variant.variantId) + '" data-rir="0">Al límite 0</button>' +
        "</div>" +
        "</div>";

      return (
        '<article class="vk-ex-card ' + (isOpen ? "is-open" : "") + (doneSets === vDraft.sets.length ? " is-complete" : "") + '">' +
        '<div class="vk-ex-header" data-action="toggle-exercise" data-ex-id="' + esc(exId) + '">' +
        '<div class="vk-ex-index">' + (idx + 1) + "</div>" +
        '<div class="vk-ex-title-wrap">' +
        '<div class="vk-ex-name">' + esc(variant.name) + "</div>" +
        '<div class="vk-ex-meta">' +
        '<span>' + ex.sets + "×" + esc(ex.repsDisplay) + "</span>" +
        '<span class="vk-unit-pill">' + esc(unitLabel) + "</span>" +
        '<span class="vk-done-pill">' + doneSets + "/" + vDraft.sets.length + "</span>" +
        "</div>" +
        "</div>" +
        '<div class="vk-ex-head-actions">' +
        '<button type="button" class="vk-icon-btn" data-action="open-guide" data-ex-id="' + esc(exId) + '" data-variant-id="' + esc(variant.variantId) + '" title="Guía biomecánica" aria-label="Guía biomecánica">ⓘ</button>' +
        "</div>" +
        "</div>" +
        (isOpen
          ? (
            '<div class="vk-ex-body">' +
            '<div class="vk-ex-toolbar">' +
            (hasVariants
              ? '<button type="button" class="vk-btn vk-btn--chip" data-action="swap-variant" data-ex-id="' + esc(exId) + '">⇄ Cambiar variante</button>'
              : "") +
            '<button type="button" class="vk-btn vk-btn--chip" data-action="match-previous" data-ex-id="' + esc(exId) + '" data-variant-id="' + esc(variant.variantId) + '">Igualar anterior</button>' +
            '<button type="button" class="vk-btn vk-btn--chip vk-btn--accent-soft" data-action="open-guide" data-ex-id="' + esc(exId) + '" data-variant-id="' + esc(variant.variantId) + '">Guía y SVG</button>' +
            "</div>" +
            (lastRecord
              ? '<div class="vk-prev-hint">Anterior (' + formatDateShort(lastRecord.date) + '): ' +
                lastRecord.sets.map(function (ps) { return ps.weight + "×" + ps.reps; }).join(" · ") + "</div>"
              : '<div class="vk-prev-hint">Primer registro para esta variante · historial 1RM independiente.</div>') +
            (isUnilateral
              ? '<div class="vk-unilateral-note">⚖️ Empieza por el lado menos estable e iguala reps.</div>'
              : "") +
            warmupsHtml +
            '<div class="vk-sets-head">' +
            '<span>Serie</span><span>Peso (' + esc(unitLabel) + ')</span><span>' + (ex.isTimeBased ? "Segundos" : "Reps") + '</span><span>OK</span>' +
            "</div>" +
            '<div class="vk-sets-list">' + setsRowsHtml + "</div>" +
            rirHtml +
            (readyToProgress
              ? '<div class="vk-progress-badge">🚀 ¡Listo para subir peso ~5% en la próxima sesión!' + (nextSuggestedW > 0 ? (" (Sugerido: " + nextSuggestedW + " " + esc(unitLabel) + ")") : "") + "</div>"
              : "") +
            "</div>"
          )
          : "") +
        "</article>"
      );
    }).join("");

    // Barra de temporizador iOS-safe
    var rem = getTimerRemainingSec();
    var hasTimer = Boolean(state.timer && state.timer.endTime);
    var totalT = Math.max(1, (state.timer && state.timer.totalSec) || 90);
    var pctT = hasTimer ? clamp(((totalT - rem) / totalT) * 100, 0, 100) : 0;

    var timerHtml =
      '<section id="vk-timer-bar" class="vk-timer-bar ' + (hasTimer && rem > 0 ? "is-running" : "") + (hasTimer && rem === 0 ? " is-done" : "") + '">' +
      '<div class="vk-timer-track"><div id="vk-timer-progress" class="vk-timer-progress" style="width:' + pctT.toFixed(1) + '%"></div></div>' +
      '<div class="vk-timer-row">' +
      '<div class="vk-timer-clock-wrap"><span class="vk-timer-label">Descanso</span><strong id="vk-timer-clock">' + (hasTimer ? (rem > 0 ? formatMMSS(rem) : "¡LISTO!") : "00:00") + "</strong></div>" +
      '<div class="vk-timer-btns">' +
      '<button type="button" class="vk-tbtn" data-action="start-timer" data-sec="60">60s</button>' +
      '<button type="button" class="vk-tbtn" data-action="start-timer" data-sec="90">90s</button>' +
      '<button type="button" class="vk-tbtn" data-action="start-timer" data-sec="120">120s</button>' +
      '<button type="button" class="vk-tbtn vk-tbtn--ghost" data-action="adjust-timer" data-delta="15">+15</button>' +
      (hasTimer ? '<button type="button" class="vk-tbtn vk-tbtn--ghost" data-action="clear-timer">✕</button>' : "") +
      "</div>" +
      "</div>" +
      "</section>";

    return (
      '<div class="vk-page">' +
      '<section class="vk-card vk-week-header">' +
      '<div class="vk-week-ring-wrap">' +
      renderWeeklyRingSVG(weekSessionsCount, weekTarget) +
      '<div class="vk-week-info">' +
      '<div class="vk-eyebrow">Cola semanal flexible</div>' +
      '<h2>' + esc(activeSession.name) + "</h2>" +
      '<p class="vk-muted">' + esc(activeSession.focus) + "</p>" +
      "</div>" +
      "</div>" +
      '<label class="vk-switch-row">' +
      '<span>Modo Vacaciones (meta 3/sem)</span>' +
      '<input type="checkbox" data-action-change="toggle-vacation" ' + (state.vacationMode ? "checked" : "") + ' />' +
      "</label>" +
      "</section>" +
      '<div class="vk-session-strip">' + sessionTabsHtml + "</div>" +
      bikeHtml +
      timerHtml +
      '<div class="vk-exercises-list">' + exercisesHtml + "</div>" +
      '<div class="vk-finish-bar">' +
      '<button type="button" class="vk-btn vk-btn--emerald vk-btn--full vk-btn--lg" data-action="open-finish-workout">' +
      "Finalizar sesión (" + completedSetsCount + "/" + totalSetsCount + " series) + Semáforo Lumbar" +
      "</button>" +
      "</div>" +
      "</div>"
    );
  }

  /* ---------- PESTAÑA 2: NUTRICIÓN ---------- */
  function renderNutritionTab() {
    var dateStr = ui.nutritionDate || getTodayStr();
    var dayRec = getNutritionDay(dateStr);
    var totals = summarizeNutritionDay(dayRec);
    var targets = state.profile.targets;
    var hasItems = (dayRec.items && dayRec.items.length > 0) || totals.kcal > 0;
    var shield = calcLipidShieldScore(totals.fiber, totals.satFat, targets.fiber, targets.satFat, hasItems);

    var r = 34;
    var circ = 2 * Math.PI * r;
    var dash = r1(circ * (shield.score / 100));
    var shieldColor = shield.tone === "emerald" ? "#10B981" : shield.tone === "cyan" ? "#38BDF8" : shield.tone === "amber" ? "#F59E0B" : "#F43F5E";

    function macroBar(label, val, max, unit, isLimit) {
      var pct = clamp((val / Math.max(1, max)) * 100, 0, 100);
      var over = isLimit && val > max;
      return (
        '<div class="vk-macro-row">' +
        '<div class="vk-macro-top"><span>' + esc(label) + '</span><strong class="' + (over ? "vk-text-rose" : "") + '">' + val + " / " + max + " " + unit + "</strong></div>" +
        '<div class="vk-bar-track"><div class="vk-bar-fill ' + (over ? "is-danger" : (isLimit ? "is-amber" : "")) + '" style="width:' + pct.toFixed(1) + '%"></div></div>' +
        "</div>"
      );
    }

    var loggedItemsHtml = (dayRec.items || []).length
      ? dayRec.items.map(function (it, idx) {
        return (
          '<div class="vk-food-log-row">' +
          '<div class="vk-food-info">' +
          '<div class="vk-food-name">' + esc(it.name) + "</div>" +
          '<div class="vk-food-macros">' +
          Math.round(it.kcal) + " kcal · P " + r1(it.protein) + "g · C " + r1(it.carbs) + "g · Fib " + r1(it.fiber) + "g · G.Sat " + r1(it.satFat) + "g" +
          "</div>" +
          "</div>" +
          '<button type="button" class="vk-icon-btn vk-icon-btn--danger" data-action="remove-logged-food" data-idx="' + idx + '" aria-label="Eliminar registro">✕</button>' +
          "</div>"
        );
      }).join("")
      : '<p class="vk-empty">Aún no has sumado comidas para ' + esc(formatDateShort(dateStr)) + ".</p>";

    var frequentFoodsHtml = (state.foods || []).map(function (f) {
      return (
        '<div class="vk-freq-row">' +
        '<div class="vk-food-info">' +
        '<div class="vk-food-name">' + esc(f.name) + "</div>" +
        '<div class="vk-food-macros">' +
        f.kcal + " kcal · P " + f.protein + "g · Fib " + f.fiber + "g · G.Sat " + f.satFat + "g" +
        "</div>" +
        "</div>" +
        '<div class="vk-freq-actions">' +
        '<button type="button" class="vk-btn vk-btn--primary vk-btn--sm" data-action="quick-add-food" data-food-id="' + esc(f.id) + '">+ Sumar</button>' +
        '<button type="button" class="vk-icon-btn vk-icon-btn--ghost" data-action="delete-frequent-food" data-food-id="' + esc(f.id) + '" aria-label="Borrar comida frecuente">🗑</button>' +
        "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="vk-page">' +
      '<section class="vk-card vk-nut-header">' +
      '<div class="vk-date-bar">' +
      '<button type="button" class="vk-btn vk-btn--ghost vk-btn--sm" data-action="shift-nut-date" data-delta="-1">←</button>' +
      '<strong>' + (dateStr === getTodayStr() ? "Hoy · " : "") + esc(formatDateShort(dateStr)) + "</strong>" +
      '<button type="button" class="vk-btn vk-btn--ghost vk-btn--sm" data-action="shift-nut-date" data-delta="1">→</button>' +
      "</div>" +
      '<div class="vk-phase-row">' +
      '<span class="vk-pill">' + (state.profile.phase === "bulk" ? "Volumen limpio (36 kcal/kg)" : "Recomposición (31.5 kcal/kg)") + " · " + state.profile.weightKg + " kg</span>" +
      '<button type="button" class="vk-link-btn" data-action="open-targets-modal">Editar metas</button>' +
      "</div>" +
      '<div class="vk-shield-card">' +
      '<svg viewBox="0 0 84 84" width="84" height="84" class="vk-shield-svg">' +
      '<circle cx="42" cy="42" r="' + r + '" fill="none" stroke="var(--vk-ring-track, #1E293B)" stroke-width="7" />' +
      '<circle cx="42" cy="42" r="' + r + '" fill="none" stroke="' + shieldColor + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + dash + " " + r1(circ) + '" transform="rotate(-90 42 42)" />' +
      '<text x="42" y="47" text-anchor="middle" fill="var(--vk-text, #F8FAFC)" font-size="16" font-weight="800">' + shield.score + "%</text>" +
      "</svg>" +
      '<div class="vk-shield-info">' +
      '<div class="vk-eyebrow">Escudo Lipídico</div>' +
      '<h3>' + esc(shield.tier) + "</h3>" +
      '<p class="vk-muted">Fibra: <strong>' + totals.fiber + "/" + targets.fiber + 'g</strong> · Grasa Sat.: <strong>' + totals.satFat + "/" + targets.satFat + "g</strong></p>" +
      "</div>" +
      "</div>" +
      '<div class="vk-macros-stack">' +
      macroBar("Calorías", totals.kcal, targets.kcal, "kcal", false) +
      macroBar("Proteína", totals.protein, targets.protein, "g", false) +
      macroBar("Fibra soluble/total", totals.fiber, targets.fiber, "g", false) +
      macroBar("Grasa saturada (tope)", totals.satFat, targets.satFat, "g", true) +
      "</div>" +
      "</section>" +

      // Checkbox diario de Creatina
      '<section class="vk-card vk-creatine-card ' + (dayRec.creatine ? "is-checked" : "") + '">' +
      '<label class="vk-creatine-label">' +
      '<input type="checkbox" data-action-change="toggle-creatine" ' + (dayRec.creatine ? "checked" : "") + " />" +
      '<div><strong>Creatina monohidratada (5g)</strong><span class="vk-muted">Mezclar justo antes de comer si usas yogurt</span></div>' +
      "</label>" +
      "</section>" +

      // Puente Gemini SIN API
      '<section class="vk-card vk-gemini-bridge">' +
      '<div class="vk-bridge-text">' +
      '<div class="vk-eyebrow">Puente Rápido · $0 sin API</div>' +
      '<h3>Importar análisis desde Gemini</h3>' +
      '<p class="vk-muted">Toma foto a tu plato en tu chat de Gemini, pega el JSON y súmalo en 1 toque con consejo LDL.</p>' +
      "</div>" +
      '<button type="button" class="vk-btn vk-btn--primary vk-btn--full" data-action="open-gemini-modal">✨ Pegar comida desde Gemini</button>' +
      "</section>" +

      // Registro del día
      '<section class="vk-card">' +
      '<div class="vk-section-head"><h3>Comidas de ' + esc(formatDateShort(dateStr)) + '</h3><span class="vk-muted">' + totals.kcal + " kcal</span></div>" +
      loggedItemsHtml +
      "</section>" +

      // Comidas frecuentes 1 toque
      '<section class="vk-card">' +
      '<div class="vk-section-head"><h3>Frecuentes (1 toque)</h3><button type="button" class="vk-btn vk-btn--ghost vk-btn--sm" data-action="open-new-food-modal">+ Nueva</button></div>' +
      '<div class="vk-freq-list">' + frequentFoodsHtml + "</div>" +
      "</section>" +
      "</div>"
    );
  }

  /* ---------- PESTAÑA 3: ANALÍTICA + WEEKLY RECAP PNG ---------- */
  function renderAnalyticsTab() {
    var dataset = getAnalyticsDataset();
    var isDark = state.theme !== "light";
    var targets = state.profile.targets;

    var allVariants = getAllVariantsList();
    if (!ui.analyticsVariantId && allVariants.length) {
      ui.analyticsVariantId = allVariants[0].variantId;
    }
    var selectedVarMeta = allVariants.find(function (v) { return v.variantId === ui.analyticsVariantId; }) || allVariants[0];

    // KPIs superiores
    var totalWks = dataset.workouts.length;
    var weeksSpan = Math.max(1, dataset.isDemo ? 6 : Math.ceil(Math.max(7, totalWks * 1.5) / 7));
    var targetPerWeek = state.vacationMode ? 3 : 5;
    var adherencePct = totalWks
      ? Math.min(100, Math.round((totalWks / (weeksSpan * targetPerWeek)) * 100))
      : 0;

    var shieldAcc = 0, shieldN = 0;
    dataset.nutrition.forEach(function (d) {
      var s = summarizeNutritionDay(d);
      var sc = calcLipidShieldScore(s.fiber, s.satFat, targets.fiber, targets.satFat, s.kcal > 0);
      if (sc.score > 0) { shieldAcc += sc.score; shieldN += 1; }
    });
    var avgShield = shieldN ? Math.round(shieldAcc / shieldN) : 0;

    var greenWks = dataset.workouts.filter(function (w) { return (w.lumbarStatus || "green") === "green"; }).length;
    var greenPct = totalWks ? Math.round((greenWks / totalWks) * 100) : 100;
    var totalVol = dataset.workouts.reduce(function (acc, w) { return acc + computeWorkoutVolume(w); }, 0);

    // Serie Epley 1RM por variante
    var e1rmSeries = selectedVarMeta ? getVariantE1RMSeries(dataset.workouts, selectedVarMeta.variantId) : [];
    var e1rmDelta = "";
    if (e1rmSeries.length >= 2) {
      var firstV = e1rmSeries[0].value;
      var lastV = e1rmSeries[e1rmSeries.length - 1].value;
      var diffPct = firstV > 0 ? r1(((lastV - firstV) / firstV) * 100) : 0;
      e1rmDelta = (diffPct >= 0 ? "+" : "") + diffPct + "%";
    }

    // Distribución Semáforo Lumbar
    var lGreen = 0, lYellow = 0, lRed = 0;
    var lSource = dataset.lumbarLog.length ? dataset.lumbarLog : dataset.workouts.map(function (w) { return { status: w.lumbarStatus || "green" }; });
    lSource.forEach(function (item) {
      if (item.status === "red") lRed += 1;
      else if (item.status === "yellow") lYellow += 1;
      else lGreen += 1;
    });
    var lTotal = Math.max(1, lGreen + lYellow + lRed);
    var pG = Math.round((lGreen / lTotal) * 100);
    var pY = Math.round((lYellow / lTotal) * 100);
    var pR = Math.max(0, 100 - pG - pY);

    var recap = computeWeeklyRecapStats(dataset);

    var variantOptionsHtml = allVariants.map(function (v) {
      return '<option value="' + esc(v.variantId) + '"' + (selectedVarMeta && v.variantId === selectedVarMeta.variantId ? " selected" : "") + ">" +
        esc(v.sessionCode + " · " + v.name) + "</option>";
    }).join("");

    return (
      '<div class="vk-page">' +
      // Interruptor Modo Demo (6 semanas)
      '<section class="vk-card vk-demo-banner ' + (state.demoMode ? "is-demo-on" : "") + '">' +
      '<label class="vk-switch-row">' +
      '<div><strong>Modo Demo (6 semanas)</strong><span class="vk-muted">Explora las gráficas sin alterar tus datos reales</span></div>' +
      '<input type="checkbox" data-action-change="toggle-demo" ' + (state.demoMode ? "checked" : "") + " />" +
      "</label>" +
      "</section>" +

      // KPIs superiores
      '<section class="vk-kpi-grid">' +
      '<div class="vk-kpi-card"><span>Adherencia</span><strong>' + adherencePct + '%</strong><small>' + totalWks + " sesiones</small></div>" +
      '<div class="vk-kpi-card"><span>Escudo Lipídico</span><strong class="vk-text-emerald">' + avgShield + '%</strong><small>Promedio diario</small></div>' +
      '<div class="vk-kpi-card"><span>Semáforo Verde</span><strong class="vk-text-cyan">' + greenPct + '%</strong><small>' + greenWks + "/" + totalWks + " entreno</small></div>" +
      '<div class="vk-kpi-card"><span>Volumen Total</span><strong>' + (totalVol >= 1000 ? (r1(totalVol / 1000) + " t") : (totalVol + " kg")) + '</strong><small>' + totalVol.toLocaleString("es-EC") + " kg</small></div>" +
      "</section>" +

      // Gráfica 1: Progresión 1RM Epley por variante
      '<section class="vk-card">' +
      '<div class="vk-section-head">' +
      '<div><h3>Progresión de Fuerza (1RM Epley)</h3><span class="vk-muted">Historial aislado por variante exacta</span></div>' +
      (e1rmDelta ? '<span class="vk-pill vk-pill--emerald">' + esc(e1rmDelta) + "</span>" : "") +
      "</div>" +
      '<select class="vk-select" data-action-change="select-analytics-variant" aria-label="Seleccionar ejercicio y variante">' + variantOptionsHtml + "</select>" +
      '<div class="vk-chart-wrap">' + renderE1RMChartSVG(e1rmSeries, selectedVarMeta ? ("e1RM · " + selectedVarMeta.unit) : "kg", isDark) + "</div>" +
      "</section>" +

      // Gráfica 2: Control Lipídico (Fibra vs Grasa Saturada)
      '<section class="vk-card">' +
      '<div class="vk-section-head"><h3>Control Lipídico</h3><span class="vk-muted">Últimos 14 días</span></div>' +
      '<div class="vk-chart-wrap">' + renderLipidChartSVG(dataset.nutrition, targets.fiber, targets.satFat, isDark) + "</div>" +
      "</section>" +

      // Gráfica 3: Peso Corporal + Semáforo Lumbar
      '<section class="vk-card">' +
      '<div class="vk-section-head"><h3>Tendencia de Peso Corporal</h3><span class="vk-muted">' + state.profile.weightKg + " kg actual</span></div>" +
      '<div class="vk-inline-form">' +
      '<input type="number" inputmode="decimal" step="0.1" id="vk-quick-bw" placeholder="Peso hoy (kg)" value="' + esc(state.profile.weightKg) + '" />' +
      '<button type="button" class="vk-btn vk-btn--primary" data-action="save-quick-bw">Registrar</button>' +
      "</div>" +
      '<div class="vk-chart-wrap">' + renderBodyweightChartSVG(dataset.bodyweight, isDark) + "</div>" +
      '<div class="vk-lumbar-dist">' +
      '<div class="vk-section-head"><h4>Distribución Semáforo Lumbar</h4><span class="vk-muted">' + (lGreen + lYellow + lRed) + " registros</span></div>" +
      '<div class="vk-stacked-bar">' +
      '<div class="vk-stack-seg is-green" style="width:' + pG + '%"></div>' +
      '<div class="vk-stack-seg is-yellow" style="width:' + pY + '%"></div>' +
      '<div class="vk-stack-seg is-red" style="width:' + pR + '%"></div>' +
      "</div>" +
      '<div class="vk-stacked-legend">' +
      '<span>🟢 Verde ' + pG + "% (" + lGreen + ")</span>" +
      '<span>🟡 Amarillo ' + pY + "% (" + lYellow + ")</span>" +
      '<span>🔴 Rojo ' + pR + "% (" + lRed + ")</span>" +
      "</div>" +
      "</div>" +
      "</section>" +

      // Tarjeta Vektor Weekly Recap (estilo Strava) + Descargar PNG
      '<section class="vk-card vk-recap-section">' +
      '<div class="vk-section-head"><h3>Vektor Weekly Recap</h3><span class="vk-muted">1080×1350 PNG</span></div>' +
      '<div class="vk-recap-preview">' +
      '<div class="vk-recap-top">' +
      '<div class="vk-recap-brand"><span class="vk-v-mark">V</span><div><strong>VEKTOR</strong><small>' + esc(recap.periodLabel) + "</small></div></div>" +
      '<span class="vk-pill vk-pill--emerald">' + recap.sessionsDone + "/" + recap.sessionsTarget + " sesiones</span>" +
      "</div>" +
      '<div class="vk-recap-hero">' +
      '<span class="vk-muted">Volumen semanal</span>' +
      '<strong>' + recap.totalVolume.toLocaleString("es-EC") + " kg</strong>" +
      "</div>" +
      '<div class="vk-recap-stats">' +
      '<div><span>Escudo Lipídico</span><strong>' + recap.avgShield + "%</strong></div>" +
      '<div><span>Lumbar Verde</span><strong>' + recap.greenPct + "%</strong></div>" +
      '<div><span>Bicicleta</span><strong>' + (recap.bikeKm > 0 ? (recap.bikeKm + " km") : "—") + "</strong></div>" +
      "</div>" +
      "</div>" +
      '<button type="button" class="vk-btn vk-btn--emerald vk-btn--full" data-action="download-recap-png">⬇ Descargar PNG (Estilo Strava)</button>' +
      "</section>" +
      "</div>"
    );
  }

  /* ---------- PESTAÑA 4: AJUSTES ---------- */
  function renderSettingsTab() {
    var t = state.profile.targets;
    var syncStatus = SupabaseSync.getStatus();
    var sbUser = SupabaseSync.getUser();
    var sbBusy = SupabaseSync.isBusy();
    var lastSynced = SupabaseSync.getLastSyncedAt();
    var lastSyncedLabel = "";
    if (lastSynced) {
      try {
        lastSyncedLabel = new Date(lastSynced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      } catch (e) {
        lastSyncedLabel = "";
      }
    }

    var noticeHTML = "";
    if (ui.authNotice && ui.authNotice.text) {
      var noticeCls = ui.authNotice.type === "rose"
        ? "vk-callout--rose"
        : (ui.authNotice.type === "emerald" ? "vk-callout--emerald" : "vk-callout--cyan");
      noticeHTML = '<div class="vk-callout ' + noticeCls + ' vk-mt-8">' + esc(ui.authNotice.text) + "</div>";
    }

    var supabaseBodyHTML = "";
    if (sbUser) {
      supabaseBodyHTML =
        '<div class="vk-callout vk-callout--emerald vk-mt-8">' +
        '<div>Conectado como <strong>' + esc(sbUser.email || sbUser.id) + "</strong></div>" +
        '<div class="vk-muted" style="margin-top:4px">Estado: <strong id="vk-settings-sync-detail">' + esc(syncStatus.detail || syncStatus.status) + "</strong>" +
        (lastSyncedLabel ? " · " + esc(lastSyncedLabel) : "") + "</div>" +
        "</div>" +
        noticeHTML +
        '<div class="vk-btn-row vk-mt-12">' +
        '<button type="button" class="vk-btn vk-btn--primary" data-action="supabase-sync-now"' + (sbBusy ? " disabled" : "") + '>Sincronizar ahora</button>' +
        '<button type="button" class="vk-btn vk-btn--ghost" data-action="supabase-signout"' + (sbBusy ? " disabled" : "") + '>Cerrar sesión</button>' +
        "</div>";
    } else {
      supabaseBodyHTML =
        '<p class="vk-muted">Opcional. Inicia sesión para sincronizar tus entrenos y nutrición en la nube con RLS privado por cuenta. Sin iniciar sesión, Vektor funciona 100% local offline.</p>' +
        '<label class="vk-field vk-mt-8"><span>Correo electrónico</span><input type="email" id="vk-sb-email" autocomplete="email" inputmode="email" placeholder="tu@correo.com" value="' + esc(ui.authEmail || "") + '" /></label>' +
        '<label class="vk-field vk-mt-8"><span>Contraseña</span><input type="password" id="vk-sb-password" autocomplete="current-password" placeholder="Mínimo 6 caracteres" /></label>' +
        noticeHTML +
        '<div class="vk-muted vk-mt-8">Estado actual: <strong id="vk-settings-sync-detail">' + esc(syncStatus.detail || syncStatus.status) + "</strong> · Proyecto: <code>" + esc(SupabaseSync.getProjectHost()) + "</code></div>" +
        '<div class="vk-btn-row vk-mt-12">' +
        '<button type="button" class="vk-btn vk-btn--primary" data-action="supabase-signin"' + (sbBusy ? " disabled" : "") + '>' + (sbBusy ? "Conectando…" : "Iniciar sesión") + "</button>" +
        '<button type="button" class="vk-btn vk-btn--ghost" data-action="supabase-signup"' + (sbBusy ? " disabled" : "") + '>Crear cuenta</button>' +
        "</div>";
    }

    return (
      '<div class="vk-page">' +
      // Apariencia y Entreno
      '<section class="vk-card">' +
      '<h3>Apariencia y Preferencias</h3>' +
      '<label class="vk-switch-row">' +
      '<span>Modo Oscuro (#0B0F19)</span>' +
      '<input type="checkbox" data-action-change="toggle-theme" ' + (state.theme !== "light" ? "checked" : "") + " />" +
      "</label>" +
      '<label class="vk-switch-row">' +
      '<span>Modo Vacaciones (meta 3 sesiones/semana)</span>' +
      '<input type="checkbox" data-action-change="toggle-vacation" ' + (state.vacationMode ? "checked" : "") + " />" +
      "</label>" +
      "</section>" +

      // Perfil corporal y fase nutricional
      '<section class="vk-card">' +
      '<h3>Perfil Corporal y Metas Nutricionales</h3>' +
      '<div class="vk-grid-2">' +
      '<label class="vk-field"><span>Peso corporal (kg)</span><input type="number" inputmode="decimal" step="0.1" id="vk-set-weight" value="' + esc(state.profile.weightKg) + '" /></label>' +
      '<label class="vk-field"><span>Fase actual</span><select id="vk-set-phase">' +
      '<option value="recomp"' + (state.profile.phase !== "bulk" ? " selected" : "") + '>Recomposición (31.5 kcal/kg)</option>' +
      '<option value="bulk"' + (state.profile.phase === "bulk" ? " selected" : "") + '>Volumen limpio (36 kcal/kg)</option>' +
      "</select></label>" +
      "</div>" +
      '<div class="vk-grid-2 vk-mt-8">' +
      '<label class="vk-field"><span>Calorías (kcal)</span><input type="number" inputmode="numeric" id="vk-set-kcal" value="' + esc(t.kcal) + '" /></label>' +
      '<label class="vk-field"><span>Proteína (g)</span><input type="number" inputmode="numeric" id="vk-set-protein" value="' + esc(t.protein) + '" /></label>' +
      '<label class="vk-field"><span>Meta Fibra (g)</span><input type="number" inputmode="numeric" id="vk-set-fiber" value="' + esc(t.fiber) + '" /></label>' +
      '<label class="vk-field"><span>Tope Grasa Sat. (g)</span><input type="number" inputmode="numeric" id="vk-set-satfat" value="' + esc(t.satFat) + '" /></label>' +
      "</div>" +
      '<div class="vk-btn-row vk-mt-12">' +
      '<button type="button" class="vk-btn vk-btn--ghost" data-action="recalc-targets">Recalcular por peso</button>' +
      '<button type="button" class="vk-btn vk-btn--primary" data-action="save-profile">Guardar metas</button>' +
      "</div>" +
      "</section>" +

      // Exportar / Importar
      '<section class="vk-card">' +
      '<h3>Respaldo y Exportación</h3>' +
      '<div class="vk-grid-2">' +
      '<button type="button" class="vk-btn vk-btn--ghost" data-action="export-json">Exportar JSON</button>' +
      '<label class="vk-btn vk-btn--ghost vk-file-btn">Importar JSON<input type="file" accept=".json,application/json" data-action-change="import-json" hidden /></label>' +
      '<button type="button" class="vk-btn vk-btn--ghost" data-action="export-csv-workouts">CSV Entrenos</button>' +
      '<button type="button" class="vk-btn vk-btn--ghost" data-action="export-csv-nutrition">CSV Nutrición</button>' +
      "</div>" +
      "</section>" +

      // Supabase Auth + Sync opcional
      '<section class="vk-card">' +
      '<div class="vk-section-head"><h3>Sincronización Supabase</h3><span id="vk-settings-sync-pill">' + renderSyncPillHTML() + "</span></div>" +
      supabaseBodyHTML +
      "</section>" +

      // Zona de reinicio seguro
      '<section class="vk-card">' +
      '<h3>Mantenimiento</h3>' +
      '<button type="button" class="vk-btn vk-btn--danger vk-btn--full" data-action="reset-local-data">Borrar datos locales de este dispositivo</button>' +
      "</section>" +
      "</div>"
    );
  }

  /* =========================================================================
     MODALES (BIOMECÁNICA, MOVILIDAD, RIR, SEMÁFORO LUMBAR, GEMINI, METAS, NUEVA COMIDA)
     ========================================================================= */
  function openModal(type, payload) {
    ui.modal = { type: type, payload: payload || {} };
    renderModal();
  }

  function closeModal() {
    ui.modal = null;
    renderModal();
  }

  function renderModal() {
    var root = $("#vk-modal-root");
    if (!root) return;
    if (!ui.modal) {
      root.innerHTML = "";
      document.body.classList.remove("vk-modal-open");
      return;
    }
    document.body.classList.add("vk-modal-open");
    var isDark = state.theme !== "light";
    var type = ui.modal.type;
    var p = ui.modal.payload || {};
    var bodyHtml = "";
    var title = "";

    if (type === "guide") {
      var ex = getExerciseById(p.exId);
      var variant = getVariantObj(ex, p.variantId);
      if (!variant) { closeModal(); return; }
      title = variant.name;
      var svgDiagram = DIAGRAMS ? DIAGRAMS.renderExerciseSVG(variant.variantId, isDark) : "";
      var muscleSvg = DIAGRAMS ? DIAGRAMS.renderMuscleMapSVG(variant.primaryMuscles, variant.secondaryMuscles, isDark) : "";
      var ytUrl = "https://www.youtube.com/results?search_query=" + encodeURIComponent(variant.youtubeQuery || (variant.name + " tecnica correcta shorts"));
      bodyHtml =
        '<div class="vk-diagram-stage">' + svgDiagram + "</div>" +
        '<a class="vk-btn vk-btn--primary vk-btn--full vk-mt-12" href="' + esc(ytUrl) + '" target="_blank" rel="noopener noreferrer">▶ Ver ejecución real (15s)</a>' +
        '<div class="vk-muscles-block vk-mt-12">' +
        '<div class="vk-badge-group"><span class="vk-eyebrow">Músculos principales</span><div class="vk-badges">' +
        (variant.primaryMuscles || []).map(function (m) { return '<span class="vk-badge vk-badge--primary">' + esc(m) + "</span>"; }).join("") +
        "</div></div>" +
        '<div class="vk-badge-group"><span class="vk-eyebrow">Secundarios</span><div class="vk-badges">' +
        (variant.secondaryMuscles || []).map(function (m) { return '<span class="vk-badge vk-badge--secondary">' + esc(m) + "</span>"; }).join("") +
        "</div></div>" +
        '<div class="vk-muscle-map-wrap">' + muscleSvg + "</div>" +
        "</div>" +
        '<div class="vk-guide-blocks">' +
        '<div class="vk-guide-item"><strong>Setup</strong><p>' + esc(variant.guide && variant.guide.setup) + "</p></div>" +
        '<div class="vk-guide-item vk-guide-item--lumbar"><strong>Clave Lumbar</strong><p>' + esc(variant.guide && variant.guide.lumbarCue) + "</p></div>" +
        '<div class="vk-guide-item vk-guide-item--warn"><strong>Error típico</strong><p>' + esc(variant.guide && variant.guide.commonMistake) + "</p></div>" +
        "</div>";
    } else if (type === "mobility") {
      title = "Movilidad Opcional (6 min)";
      var draft = ensureActiveDraft();
      bodyHtml =
        '<p class="vk-muted">Bloque breve de descarga torácica y estabilidad de core antes o después de tu sesión.</p>' +
        (DATA.MOBILITY || []).map(function (m) {
          var done = Boolean(draft.mobilityCompleted && draft.mobilityCompleted[m.id]);
          var mSvg = DIAGRAMS ? DIAGRAMS.renderExerciseSVG(m.id, isDark) : "";
          var yt = "https://www.youtube.com/results?search_query=" + encodeURIComponent(m.youtubeQuery || m.name);
          return (
            '<div class="vk-mob-card ' + (done ? "is-done" : "") + '">' +
            '<div class="vk-mob-head">' +
            '<label class="vk-mob-check"><input type="checkbox" data-action-change="toggle-mobility-item" data-mob-id="' + esc(m.id) + '" ' + (done ? "checked" : "") + ' /><strong>' + esc(m.name) + "</strong></label>" +
            '<span class="vk-pill">' + esc(m.prescription) + "</span>" +
            "</div>" +
            '<div class="vk-diagram-stage vk-diagram-stage--sm">' + mSvg + "</div>" +
            '<p class="vk-muted"><strong>Setup:</strong> ' + esc(m.guide.setup) + "</p>" +
            '<p class="vk-muted"><strong>Clave Lumbar:</strong> ' + esc(m.guide.lumbarCue) + "</p>" +
            '<a class="vk-link-btn" href="' + esc(yt) + '" target="_blank" rel="noopener noreferrer">Ver Short de técnica →</a>' +
            "</div>"
          );
        }).join("");
    } else if (type === "rir_help") {
      title = "¿Qué es RIR (Repeticiones en Reserva)?";
      bodyHtml =
        '<p>El <strong>RIR</strong> indica cuántas repeticiones limpias más podrías haber hecho al terminar una serie antes del fallo técnico.</p>' +
        '<div class="vk-guide-blocks vk-mt-12">' +
        '<div class="vk-guide-item"><strong>Suave (RIR 3+)</strong><p>Control total, ideal en días con semáforo lumbar amarillo, descarga o adaptación técnica.</p></div>' +
        '<div class="vk-guide-item vk-guide-item--lumbar"><strong>Óptimo (RIR 1–2)</strong><p>Zona ideal para hipertrofia sostenible: alto estímulo mecánico manteniendo la columna neutra y los hombros nivelados.</p></div>' +
        '<div class="vk-guide-item vk-guide-item--warn"><strong>Al límite (RIR 0)</strong><p>Fallo muscular controlado. Úsalo con criterio principalmente en ejercicios guiados o de aislamiento, nunca sacrificando postura.</p></div>' +
        "</div>";
    } else if (type === "finish_workout") {
      title = "Guardar Sesión · Semáforo Lumbar";
      var selStatus = p.lumbarStatus || "green";
      bodyHtml =
        '<p class="vk-muted">¿Cómo sentiste la zona lumbar durante y al terminar la sesión?</p>' +
        '<div class="vk-traffic-grid vk-mt-12">' +
        '<button type="button" class="vk-traffic-btn is-green ' + (selStatus === "green" ? "is-selected" : "") + '" data-action="select-lumbar-status" data-status="green"><span>🟢</span><strong>Verde</strong><small>Sin molestias</small></button>' +
        '<button type="button" class="vk-traffic-btn is-yellow ' + (selStatus === "yellow" ? "is-selected" : "") + '" data-action="select-lumbar-status" data-status="yellow"><span>🟡</span><strong>Amarillo</strong><small>Rigidez leve</small></button>' +
        '<button type="button" class="vk-traffic-btn is-red ' + (selStatus === "red" ? "is-selected" : "") + '" data-action="select-lumbar-status" data-status="red"><span>🔴</span><strong>Rojo</strong><small>Tensión / pausa</small></button>' +
        "</div>" +
        '<label class="vk-field vk-mt-12"><span>Nota opcional</span><textarea id="vk-finish-note" rows="3" placeholder="Ej. Buena estabilidad en press y buena sensación lumbar.">' + esc(p.note || "") + "</textarea></label>" +
        '<button type="button" class="vk-btn vk-btn--emerald vk-btn--full vk-mt-12" data-action="confirm-finish-workout">Guardar sesión completa</button>';
    } else if (type === "gemini_food") {
      title = "Pegar comida desde Gemini";
      var parsed = p.parsed || null;
      bodyHtml =
        '<div class="vk-btn-row">' +
        '<button type="button" class="vk-btn vk-btn--ghost vk-btn--sm vk-btn--full" data-action="copy-gemini-prompt">📋 Copiar prompt para Gemini</button>' +
        "</div>" +
        '<label class="vk-field vk-mt-8"><span>Pega aquí la respuesta de Gemini (JSON o texto con bloque JSON)</span>' +
        '<textarea id="vk-gemini-raw" rows="4" placeholder=\'{"name":"Bowl salmón","kcal":540,"protein":38,"carbs":48,"fiber":9,"satFat":3.5,"ldlTip":"Excelente perfil de omega-3 y fibra"}\'>' + esc(p.raw || "") + "</textarea></label>" +
        '<button type="button" class="vk-btn vk-btn--primary vk-btn--sm vk-mt-8" data-action="parse-gemini-now">Detectar macros</button>' +
        (p.error ? '<div class="vk-callout vk-callout--rose vk-mt-8">' + esc(p.error) + "</div>" : "") +
        (parsed
          ? (
            '<div class="vk-gemini-parsed vk-mt-12">' +
            (parsed.ldlTip ? '<div class="vk-callout vk-callout--emerald"><strong>Consejo LDL:</strong> ' + esc(parsed.ldlTip) + "</div>" : "") +
            '<label class="vk-field vk-mt-8"><span>Nombre del plato</span><input type="text" id="vk-gf-name" value="' + esc(parsed.name) + '" /></label>' +
            '<div class="vk-grid-3 vk-mt-8">' +
            '<label class="vk-field"><span>Kcal</span><input type="number" inputmode="numeric" id="vk-gf-kcal" value="' + esc(parsed.kcal) + '" /></label>' +
            '<label class="vk-field"><span>Proteína (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-gf-protein" value="' + esc(parsed.protein) + '" /></label>' +
            '<label class="vk-field"><span>Carbs (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-gf-carbs" value="' + esc(parsed.carbs) + '" /></label>' +
            "</div>" +
            '<div class="vk-grid-2 vk-mt-8">' +
            '<label class="vk-field"><span>Fibra (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-gf-fiber" value="' + esc(parsed.fiber) + '" /></label>' +
            '<label class="vk-field"><span>Grasa Sat. (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-gf-satfat" value="' + esc(parsed.satFat) + '" /></label>' +
            "</div>" +
            '<div class="vk-btn-row vk-mt-12">' +
            '<button type="button" class="vk-btn vk-btn--primary" data-action="commit-gemini-food" data-save-freq="0">Sumar a hoy</button>' +
            '<button type="button" class="vk-btn vk-btn--emerald" data-action="commit-gemini-food" data-save-freq="1">Guardar en Frecuentes + Sumar</button>' +
            "</div>" +
            "</div>"
          )
          : "");
    } else if (type === "new_food") {
      title = "Nueva comida frecuente";
      bodyHtml =
        '<label class="vk-field"><span>Nombre</span><input type="text" id="vk-nf-name" placeholder="Ej. Yogur griego + chía + frutos rojos" /></label>' +
        '<div class="vk-grid-3 vk-mt-8">' +
        '<label class="vk-field"><span>Kcal</span><input type="number" inputmode="numeric" id="vk-nf-kcal" value="250" /></label>' +
        '<label class="vk-field"><span>Proteína (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-nf-protein" value="20" /></label>' +
        '<label class="vk-field"><span>Carbs (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-nf-carbs" value="22" /></label>' +
        "</div>" +
        '<div class="vk-grid-2 vk-mt-8">' +
        '<label class="vk-field"><span>Fibra (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-nf-fiber" value="5" /></label>' +
        '<label class="vk-field"><span>Grasa Sat. (g)</span><input type="number" inputmode="decimal" step="0.5" id="vk-nf-satfat" value="1.5" /></label>' +
        "</div>" +
        '<div class="vk-btn-row vk-mt-12">' +
        '<button type="button" class="vk-btn vk-btn--primary vk-btn--full" data-action="save-new-food">Guardar en Frecuentes</button>' +
        "</div>";
    } else if (type === "targets") {
      title = "Metas Nutricionales";
      var tg = state.profile.targets;
      bodyHtml =
        '<div class="vk-grid-2">' +
        '<label class="vk-field"><span>Peso (kg)</span><input type="number" inputmode="decimal" step="0.1" id="vk-mt-weight" value="' + esc(state.profile.weightKg) + '" /></label>' +
        '<label class="vk-field"><span>Fase</span><select id="vk-mt-phase">' +
        '<option value="recomp"' + (state.profile.phase !== "bulk" ? " selected" : "") + '>Recomposición (31.5)</option>' +
        '<option value="bulk"' + (state.profile.phase === "bulk" ? " selected" : "") + '>Volumen limpio (36)</option>' +
        "</select></label>" +
        "</div>" +
        '<div class="vk-grid-2 vk-mt-8">' +
        '<label class="vk-field"><span>Kcal</span><input type="number" inputmode="numeric" id="vk-mt-kcal" value="' + esc(tg.kcal) + '" /></label>' +
        '<label class="vk-field"><span>Proteína (g)</span><input type="number" inputmode="numeric" id="vk-mt-protein" value="' + esc(tg.protein) + '" /></label>' +
        '<label class="vk-field"><span>Fibra (g)</span><input type="number" inputmode="numeric" id="vk-mt-fiber" value="' + esc(tg.fiber) + '" /></label>' +
        '<label class="vk-field"><span>Tope Grasa Sat. (g)</span><input type="number" inputmode="numeric" id="vk-mt-satfat" value="' + esc(tg.satFat) + '" /></label>' +
        "</div>" +
        '<div class="vk-btn-row vk-mt-12">' +
        '<button type="button" class="vk-btn vk-btn--ghost" data-action="modal-recalc-targets">Recalcular</button>' +
        '<button type="button" class="vk-btn vk-btn--primary" data-action="modal-save-targets">Aplicar</button>' +
        "</div>";
    }

    root.innerHTML =
      '<div class="vk-modal-backdrop" data-action="close-modal-backdrop">' +
      '<div class="vk-modal-sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="vk-modal-head">' +
      '<h3>' + esc(title) + "</h3>" +
      '<button type="button" class="vk-icon-btn" data-action="close-modal" aria-label="Cerrar">✕</button>' +
      "</div>" +
      '<div class="vk-modal-body">' + bodyHtml + "</div>" +
      "</div>" +
      "</div>";
  }

  /* =========================================================================
     SHELL PRINCIPAL Y RENDER COMPLETO
     ========================================================================= */
  function render() {
    var root = $("#app") || $("#vektor-app") || document.body;
    var mainContent = "";
    if (state.activeTab === "train") mainContent = renderTrainTab();
    else if (state.activeTab === "nutrition") mainContent = renderNutritionTab();
    else if (state.activeTab === "analytics") mainContent = renderAnalyticsTab();
    else mainContent = renderSettingsTab();

    var tabs = [
      { id: "train", label: "Entreno", icon: "⚡" },
      { id: "nutrition", label: "Nutrición", icon: "🥗" },
      { id: "analytics", label: "Analítica", icon: "📈" },
      { id: "settings", label: "Ajustes", icon: "⚙️" }
    ];

    root.innerHTML =
      '<div class="vk-shell">' +
      '<header class="vk-topbar">' +
      '<div class="vk-brand">' +
      '<span class="vk-v-mark">V</span>' +
      '<strong>Vektor</strong>' +
      "</div>" +
      '<div class="vk-topbar-right">' +
      '<span id="vk-sync-pill-holder">' + renderSyncPillHTML() + "</span>" +
      '<button type="button" class="vk-icon-btn" data-action="quick-toggle-theme" aria-label="Cambiar tema">' + (state.theme !== "light" ? "☀️" : "🌙") + "</button>" +
      "</div>" +
      "</header>" +
      '<main id="vk-main" class="vk-main">' + mainContent + "</main>" +
      '<nav class="vk-tabbar" aria-label="Navegación principal">' +
      tabs.map(function (t) {
        return (
          '<button type="button" class="vk-tab-btn ' + (state.activeTab === t.id ? "is-active" : "") + '" data-action="goto-tab" data-tab="' + t.id + '">' +
          '<span class="vk-tab-icon">' + t.icon + "</span>" +
          '<span class="vk-tab-label">' + t.label + "</span>" +
          "</button>"
        );
      }).join("") +
      "</nav>" +
      '<div id="vk-modal-root"></div>' +
      '<div id="vk-toast-root" class="vk-toast-root" aria-live="polite"></div>' +
      "</div>";

    renderModal();
  }

  /* =========================================================================
     MANEJADORES DE EVENTOS (DELEGACIÓN GLOBAL SIN FUGAS)
     ========================================================================= */
  function handleClick(ev) {
    var target = ev.target.closest("[data-action]");
    if (!target) return;
    var action = target.getAttribute("data-action");

    if (action === "close-modal-backdrop") {
      if (ev.target === target) closeModal();
      return;
    }
    if (action === "close-modal") {
      closeModal();
      return;
    }

    if (action === "goto-tab") {
      state.activeTab = target.getAttribute("data-tab") || "train";
      saveState(true);
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (action === "quick-toggle-theme") {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme();
      saveState(false);
      render();
      return;
    }

    /* ---- ENTRENO ---- */
    if (action === "select-session") {
      var sid = target.getAttribute("data-session-id");
      ensureActiveDraft(sid);
      render();
      return;
    }

    if (action === "toggle-exercise") {
      // Ignorar si se pulsó el botón de guía dentro del header
      if (ev.target.closest('[data-action="open-guide"]')) return;
      var exId = target.getAttribute("data-ex-id");
      var draft = ensureActiveDraft();
      draft.openExerciseId = draft.openExerciseId === exId ? null : exId;
      saveState(true);
      render();
      return;
    }

    if (action === "open-guide") {
      ev.stopPropagation();
      openModal("guide", {
        exId: target.getAttribute("data-ex-id"),
        variantId: target.getAttribute("data-variant-id")
      });
      return;
    }

    if (action === "swap-variant") {
      var exIdSwap = target.getAttribute("data-ex-id");
      var exObj = getExerciseById(exIdSwap);
      if (!exObj || exObj.variants.length < 2) return;
      var dr = ensureActiveDraft();
      var curVId = dr.selectedVariants[exIdSwap] || exObj.variants[0].variantId;
      var curIdx = exObj.variants.findIndex(function (v) { return v.variantId === curVId; });
      var nextVariant = exObj.variants[(curIdx + 1) % exObj.variants.length];
      dr.selectedVariants[exIdSwap] = nextVariant.variantId;
      initDraftVariantState(dr, exObj, nextVariant.variantId);
      saveState(true);
      render();
      showToast("Variante cambiada a: " + nextVariant.name, "cyan");
      return;
    }

    if (action === "toggle-warmups") {
      var wvId = target.getAttribute("data-variant-id");
      var drW = ensureActiveDraft();
      if (drW.exercises[wvId]) {
        drW.exercises[wvId].warmupsExpanded = !drW.exercises[wvId].warmupsExpanded;
        saveState(true);
        render();
      }
      return;
    }

    if (action === "toggle-warmup-done") {
      var wdId = target.getAttribute("data-variant-id");
      var wIdx = parseInt(target.getAttribute("data-widx"), 10);
      var drWd = ensureActiveDraft();
      if (drWd.exercises[wdId]) {
        if (!Array.isArray(drWd.exercises[wdId].warmupsDone)) drWd.exercises[wdId].warmupsDone = [false, false];
        drWd.exercises[wdId].warmupsDone[wIdx] = !drWd.exercises[wdId].warmupsDone[wIdx];
        saveState(true);
        render();
      }
      return;
    }

    if (action === "match-previous") {
      var mpExId = target.getAttribute("data-ex-id");
      var mpVId = target.getAttribute("data-variant-id");
      var mpEx = getExerciseById(mpExId);
      var drMp = ensureActiveDraft();
      var vDraftMp = initDraftVariantState(drMp, mpEx, mpVId);
      var lastRec = getLastVariantRecord(mpVId);
      if (lastRec && lastRec.sets.length) {
        vDraftMp.sets.forEach(function (s, idx) {
          var src = lastRec.sets[idx] || lastRec.sets[lastRec.sets.length - 1];
          s.weight = num(src.weight, s.weight);
          s.reps = num(src.reps, s.reps);
        });
        vDraftMp.warmupBaseWeight = lastRec.maxWeight || vDraftMp.warmupBaseWeight;
        saveState(true);
        render();
        showToast("Series igualadas al registro del " + formatDateShort(lastRec.date), "cyan");
      } else if (vDraftMp.sets.length > 1) {
        var first = vDraftMp.sets[0];
        vDraftMp.sets.forEach(function (s) {
          s.weight = first.weight;
          s.reps = first.reps;
        });
        saveState(true);
        render();
        showToast("Serie 1 copiada al resto de series.", "cyan");
      }
      return;
    }

    if (action === "step-weight" || action === "step-reps") {
      var stVId = target.getAttribute("data-variant-id");
      var sIdx = parseInt(target.getAttribute("data-sidx"), 10);
      var delta = parseFloat(target.getAttribute("data-delta"));
      var drSt = ensureActiveDraft();
      var vSt = drSt.exercises[stVId];
      if (!vSt || !vSt.sets[sIdx]) return;
      if (action === "step-weight") {
        vSt.sets[sIdx].weight = Math.max(0, r1(num(vSt.sets[sIdx].weight, 0) + delta));
      } else {
        vSt.sets[sIdx].reps = Math.max(0, Math.round(num(vSt.sets[sIdx].reps, 0) + delta));
      }
      saveState(true);
      render();
      return;
    }

    if (action === "toggle-set-done") {
      var tdVId = target.getAttribute("data-variant-id");
      var tdIdx = parseInt(target.getAttribute("data-sidx"), 10);
      var tdExId = target.getAttribute("data-ex-id");
      var drTd = ensureActiveDraft();
      var vTd = drTd.exercises[tdVId];
      if (!vTd || !vTd.sets[tdIdx]) return;
      vTd.sets[tdIdx].completed = !vTd.sets[tdIdx].completed;
      vTd.sets[tdIdx].rir = vTd.selectedRir != null ? vTd.selectedRir : 2;
      if (vTd.sets[tdIdx].completed) {
        var exMeta = getExerciseById(tdExId);
        var defaultRest = (exMeta && exMeta.restSeconds) ? (exMeta.restSeconds >= 120 ? 120 : exMeta.restSeconds <= 75 ? 60 : 90) : 90;
        startRestTimer(defaultRest);
      }
      saveState(true);
      render();
      return;
    }

    if (action === "set-rir") {
      var rirVId = target.getAttribute("data-variant-id");
      var rirVal = parseFloat(target.getAttribute("data-rir"));
      var drR = ensureActiveDraft();
      if (drR.exercises[rirVId]) {
        drR.exercises[rirVId].selectedRir = rirVal;
        drR.exercises[rirVId].sets.forEach(function (s) { s.rir = rirVal; });
        saveState(true);
        render();
      }
      return;
    }

    if (action === "open-rir-help") {
      openModal("rir_help");
      return;
    }

    if (action === "start-timer") {
      startRestTimer(parseInt(target.getAttribute("data-sec"), 10));
      render();
      return;
    }
    if (action === "adjust-timer") {
      adjustRestTimer(parseInt(target.getAttribute("data-delta"), 10));
      return;
    }
    if (action === "clear-timer") {
      clearRestTimer();
      render();
      return;
    }

    if (action === "toggle-bike") {
      ui.bikeOpen = !ui.bikeOpen;
      render();
      return;
    }

    if (action === "save-bike") {
      var dur = Math.max(5, Math.round(num(ui.bikeDraft.durationMin, 45)));
      var km = Math.max(1, r1(num(ui.bikeDraft.distanceKm, 20)));
      var rpe = clamp(r1(num(ui.bikeDraft.rpe, 6)), 1, 10);
      state.bikeRides.push({
        id: uid("ride"),
        date: getTodayStr(),
        title: "Rodada de domingo",
        distanceKm: km,
        durationMin: dur,
        elevationM: 0,
        rpe: rpe,
        lumbarAfter: "green"
      });
      ui.bikeOpen = false;
      saveState(false);
      render();
      showToast(dur > 60 ? "Rodada guardada · Recuerda subir carbohidratos hoy." : "Rodada de bicicleta guardada.", "emerald");
      return;
    }

    if (action === "open-mobility") {
      openModal("mobility");
      return;
    }

    if (action === "open-finish-workout") {
      openModal("finish_workout", { lumbarStatus: "green", note: "" });
      return;
    }

    if (action === "select-lumbar-status") {
      if (ui.modal && ui.modal.type === "finish_workout") {
        var noteEl = $("#vk-finish-note");
        ui.modal.payload.note = noteEl ? noteEl.value : "";
        ui.modal.payload.lumbarStatus = target.getAttribute("data-status") || "green";
        renderModal();
      }
      return;
    }

    if (action === "confirm-finish-workout") {
      var draftFin = ensureActiveDraft();
      var sessFin = DATA.SESSIONS.find(function (s) { return s.id === draftFin.sessionId; }) || DATA.SESSIONS[0];
      var lumbarStatus = (ui.modal && ui.modal.payload && ui.modal.payload.lumbarStatus) || "green";
      var noteInput = $("#vk-finish-note");
      var noteVal = noteInput ? noteInput.value.trim() : "";

      var entries = sessFin.exerciseIds.map(function (exId) {
        var ex = getExerciseById(exId);
        var vId = draftFin.selectedVariants[exId] || ex.variants[0].variantId;
        var variant = getVariantObj(ex, vId);
        var vDraft = initDraftVariantState(draftFin, ex, vId);
        return {
          exerciseId: ex.id,
          variantId: variant.variantId,
          variantName: variant.name,
          unit: variant.unit || ex.unit,
          unilateral: Boolean(variant.unilateral != null ? variant.unilateral : ex.unilateral),
          isTimeBased: Boolean(ex.isTimeBased),
          sets: vDraft.sets.map(function (s) {
            return {
              setNumber: s.setNumber,
              isWarmup: false,
              weight: num(s.weight, 0),
              reps: num(s.reps, 0),
              rir: s.rir != null ? s.rir : 2,
              completed: Boolean(s.completed)
            };
          })
        };
      });

      var elapsedMin = Math.max(15, Math.min(180, Math.round((Date.now() - (draftFin.startedAt || Date.now())) / 60000)));
      var today = getTodayStr();
      state.workouts.push({
        id: uid("wk"),
        date: today,
        sessionId: sessFin.id,
        sessionName: sessFin.name,
        durationMin: elapsedMin,
        lumbarStatus: lumbarStatus,
        mobilityDone: Object.keys(draftFin.mobilityCompleted || {}).some(function (k) { return draftFin.mobilityCompleted[k]; }),
        notes: noteVal,
        entries: entries
      });

      state.lumbarLog.push({
        date: today,
        status: lumbarStatus,
        stiffness: lumbarStatus === "green" ? 1 : lumbarStatus === "yellow" ? 3 : 4,
        note: noteVal || ("Post " + sessFin.shortName)
      });

      state.activeDraft = null;
      clearRestTimer();
      saveState(false);
      closeModal();
      render();
      showToast("Sesión guardada · Cola actualizada a la siguiente.", "emerald");
      return;
    }

    /* ---- NUTRICIÓN ---- */
    if (action === "shift-nut-date") {
      var deltaDays = parseInt(target.getAttribute("data-delta"), 10) || 0;
      var curD = parseDateISO(ui.nutritionDate);
      curD.setDate(curD.getDate() + deltaDays);
      ui.nutritionDate = formatDateISO(curD);
      render();
      return;
    }

    if (action === "quick-add-food") {
      var fid = target.getAttribute("data-food-id");
      var food = (state.foods || []).find(function (f) { return f.id === fid; });
      if (!food) return;
      addFoodItemToDate(ui.nutritionDate, {
        foodId: food.id,
        name: food.name,
        servings: 1,
        kcal: food.kcal,
        protein: food.protein,
        carbs: food.carbs,
        fiber: food.fiber,
        satFat: food.satFat
      });
      render();
      showToast("Sumado: " + food.name, "emerald");
      return;
    }

    if (action === "remove-logged-food") {
      var rIdx = parseInt(target.getAttribute("data-idx"), 10);
      var dRec = state.nutritionByDate[ui.nutritionDate];
      if (dRec && Array.isArray(dRec.items)) {
        dRec.items.splice(rIdx, 1);
        saveState(false);
        render();
      }
      return;
    }

    if (action === "delete-frequent-food") {
      var delId = target.getAttribute("data-food-id");
      state.foods = (state.foods || []).filter(function (f) { return f.id !== delId; });
      saveState(false);
      render();
      showToast("Eliminado de frecuentes.", "info");
      return;
    }

    if (action === "open-new-food-modal") {
      openModal("new_food");
      return;
    }

    if (action === "save-new-food") {
      var nfName = ($("#vk-nf-name") && $("#vk-nf-name").value.trim()) || "";
      if (!nfName) { showToast("Escribe un nombre para la comida.", "warn"); return; }
      state.foods.unshift({
        id: uid("food"),
        name: nfName,
        kcal: Math.max(0, Math.round(num($("#vk-nf-kcal").value, 0))),
        protein: Math.max(0, r1(num($("#vk-nf-protein").value, 0))),
        carbs: Math.max(0, r1(num($("#vk-nf-carbs").value, 0))),
        fiber: Math.max(0, r1(num($("#vk-nf-fiber").value, 0))),
        satFat: Math.max(0, r1(num($("#vk-nf-satfat").value, 0)))
      });
      saveState(false);
      closeModal();
      render();
      showToast("Comida guardada en frecuentes.", "emerald");
      return;
    }

    if (action === "open-gemini-modal") {
      openModal("gemini_food", { raw: "", parsed: null, error: "" });
      return;
    }

    if (action === "copy-gemini-prompt") {
      copyToClipboard(GEMINI_PROMPT_TEMPLATE).then(function (ok) {
        showToast(ok ? "Prompt copiado · Pégalo en tu chat de Gemini." : "No se pudo copiar automáticamente.", ok ? "emerald" : "warn");
      });
      return;
    }

    if (action === "parse-gemini-now") {
      var rawEl = $("#vk-gemini-raw");
      var rawVal = rawEl ? rawEl.value : "";
      var parsedFood = parseGeminiFoodText(rawVal);
      if (!parsedFood) {
        ui.modal.payload = { raw: rawVal, parsed: null, error: "No encontré un bloque JSON válido. Copia el prompt de arriba y pega la respuesta de Gemini." };
      } else {
        ui.modal.payload = { raw: rawVal, parsed: parsedFood, error: "" };
      }
      renderModal();
      return;
    }

    if (action === "commit-gemini-food") {
      var saveFreq = target.getAttribute("data-save-freq") === "1";
      var item = {
        foodId: uid("gem"),
        name: ($("#vk-gf-name") && $("#vk-gf-name").value.trim()) || "Comida desde Gemini",
        servings: 1,
        kcal: Math.max(0, Math.round(num($("#vk-gf-kcal").value, 0))),
        protein: Math.max(0, r1(num($("#vk-gf-protein").value, 0))),
        carbs: Math.max(0, r1(num($("#vk-gf-carbs").value, 0))),
        fiber: Math.max(0, r1(num($("#vk-gf-fiber").value, 0))),
        satFat: Math.max(0, r1(num($("#vk-gf-satfat").value, 0)))
      };
      if (saveFreq) {
        state.foods.unshift({
          id: item.foodId,
          name: item.name,
          kcal: item.kcal,
          protein: item.protein,
          carbs: item.carbs,
          fiber: item.fiber,
          satFat: item.satFat
        });
      }
      addFoodItemToDate(ui.nutritionDate, item);
      closeModal();
      render();
      showToast(saveFreq ? "Guardado en Frecuentes y sumado a hoy." : "Comida sumada a hoy.", "emerald");
      return;
    }

    if (action === "open-targets-modal") {
      openModal("targets");
      return;
    }

    if (action === "modal-recalc-targets") {
      var mw = num($("#vk-mt-weight").value, state.profile.weightKg);
      var mp = $("#vk-mt-phase").value;
      var calc = calcTargetsFromProfile(mw, mp);
      $("#vk-mt-kcal").value = calc.kcal;
      $("#vk-mt-protein").value = calc.protein;
      $("#vk-mt-fiber").value = calc.fiber;
      $("#vk-mt-satfat").value = calc.satFat;
      showToast("Metas recalculadas para " + mw + " kg.", "cyan");
      return;
    }

    if (action === "modal-save-targets") {
      state.profile.weightKg = r1(clamp(num($("#vk-mt-weight").value, state.profile.weightKg), 35, 220));
      state.profile.phase = $("#vk-mt-phase").value === "bulk" ? "bulk" : "recomp";
      state.profile.targets = {
        kcal: Math.max(1000, Math.round(num($("#vk-mt-kcal").value, 2200))),
        protein: Math.max(40, Math.round(num($("#vk-mt-protein").value, 130))),
        carbs: state.profile.targets.carbs || 220,
        fiber: Math.max(10, Math.round(num($("#vk-mt-fiber").value, 32))),
        satFat: Math.max(5, Math.round(num($("#vk-mt-satfat").value, 18)))
      };
      saveState(false);
      closeModal();
      render();
      showToast("Metas nutricionales actualizadas.", "emerald");
      return;
    }

    /* ---- ANALÍTICA ---- */
    if (action === "save-quick-bw") {
      var bwInput = $("#vk-quick-bw");
      var kg = r1(clamp(num(bwInput && bwInput.value, 0), 35, 220));
      if (!kg) { showToast("Ingresa un peso válido.", "warn"); return; }
      var todayBw = getTodayStr();
      var existingBw = state.bodyweight.find(function (b) { return b.date === todayBw; });
      if (existingBw) existingBw.kg = kg;
      else state.bodyweight.push({ date: todayBw, kg: kg });
      state.profile.weightKg = kg;
      saveState(false);
      render();
      showToast("Peso registrado: " + kg + " kg.", "emerald");
      return;
    }

    if (action === "download-recap-png") {
      downloadWeeklyRecapPNG();
      return;
    }

    /* ---- AJUSTES ---- */
    if (action === "recalc-targets") {
      var sw = num($("#vk-set-weight").value, state.profile.weightKg);
      var sp = $("#vk-set-phase").value;
      var sc = calcTargetsFromProfile(sw, sp);
      $("#vk-set-kcal").value = sc.kcal;
      $("#vk-set-protein").value = sc.protein;
      $("#vk-set-fiber").value = sc.fiber;
      $("#vk-set-satfat").value = sc.satFat;
      showToast("Valores recalculados · Pulsa Guardar metas.", "cyan");
      return;
    }

    if (action === "save-profile") {
      state.profile.weightKg = r1(clamp(num($("#vk-set-weight").value, state.profile.weightKg), 35, 220));
      state.profile.phase = $("#vk-set-phase").value === "bulk" ? "bulk" : "recomp";
      state.profile.targets = {
        kcal: Math.max(1000, Math.round(num($("#vk-set-kcal").value, 2200))),
        protein: Math.max(40, Math.round(num($("#vk-set-protein").value, 130))),
        carbs: calcTargetsFromProfile(state.profile.weightKg, state.profile.phase).carbs,
        fiber: Math.max(10, Math.round(num($("#vk-set-fiber").value, 32))),
        satFat: Math.max(5, Math.round(num($("#vk-set-satfat").value, 18)))
      };
      saveState(false);
      render();
      showToast("Perfil y metas guardados.", "emerald");
      return;
    }

    if (action === "export-json") { exportJSON(); return; }
    if (action === "export-csv-workouts") { exportWorkoutsCSV(); return; }
    if (action === "export-csv-nutrition") { exportNutritionCSV(); return; }

    if (action === "supabase-signin" || action === "supabase-signup") {
      var emailEl = $("#vk-sb-email");
      var passEl = $("#vk-sb-password");
      var email = (emailEl && emailEl.value.trim()) || ui.authEmail || "";
      var password = (passEl && passEl.value) || "";
      ui.authEmail = email;
      if (!email || email.indexOf("@") === -1) {
        ui.authNotice = { type: "rose", text: "Ingresa un correo electrónico válido." };
        render();
        return;
      }
      if (!password || password.length < 6) {
        ui.authNotice = { type: "rose", text: "La contraseña debe tener al menos 6 caracteres." };
        render();
        return;
      }
      ui.authNotice = null;
      var authFn = action === "supabase-signup" ? SupabaseSync.signUp : SupabaseSync.signIn;
      render();
      authFn(email, password, state, function (remote, remoteIso) {
        applyRemoteSnapshot(remote, remoteIso);
      }).then(function (res) {
        if (res && res.ok) {
          ui.authNotice = res.needsConfirmation
            ? { type: "cyan", text: res.message }
            : { type: "emerald", text: res.message };
          showToast(res.message, res.needsConfirmation ? "cyan" : "emerald");
        } else {
          ui.authNotice = { type: "rose", text: (res && res.message) || "No se pudo completar la autenticación." };
          showToast(ui.authNotice.text, "rose");
        }
        render();
      });
      return;
    }

    if (action === "supabase-sync-now") {
      ui.authNotice = null;
      SupabaseSync.syncWithRemote(state, function (remote, remoteIso) {
        applyRemoteSnapshot(remote, remoteIso);
      }).then(function (res) {
        if (res && res.ok) {
          var msg = res.direction === "pulled"
            ? "Datos actualizados desde Supabase."
            : (res.direction === "pushed" ? "Cambios guardados en Supabase." : "Todo está sincronizado.");
          ui.authNotice = { type: "emerald", text: msg };
          showToast(msg, "emerald");
        } else {
          var errMsg = (res && res.offline)
            ? "Sin conexión · se sincronizará al recuperar red."
            : "No se pudo sincronizar con Supabase.";
          ui.authNotice = { type: "rose", text: errMsg };
          showToast(errMsg, "warn");
        }
        render();
      });
      return;
    }

    if (action === "supabase-signout") {
      ui.authNotice = null;
      SupabaseSync.signOut().then(function () {
        render();
        showToast("Sesión cerrada · Modo 100% Local.", "info");
      });
      return;
    }

    if (action === "reset-local-data") {
      if (global.confirm("¿Borrar todos los datos locales de Vektor en este dispositivo? (Recomendado exportar JSON antes)")) {
        localStorage.removeItem(STORAGE_KEY);
        state = createDefaultState();
        applyTheme();
        saveState(true, true);
        render();
        showToast("Datos locales reiniciados.", "info");
      }
      return;
    }
  }

  function applyRemoteSnapshot(remote, remoteIso) {
    if (!remote || typeof remote !== "object") return;
    try {
      if (state && ((state.workouts && state.workouts.length) || (state.bodyweight && state.bodyweight.length) || (state.lumbarLog && state.lumbarLog.length) || (state.bikeRides && state.bikeRides.length) || (state.nutritionByDate && Object.keys(state.nutritionByDate).length))) {
        localStorage.setItem(STORAGE_KEY + "_backup_pre_sync", JSON.stringify(state));
      }
    } catch (e) {
      // Ignorar si localStorage está lleno
    }
    var def = createDefaultState();
    state = Object.assign({}, def, state, remote);
    delete state.firebase;
    state.profile = Object.assign({}, def.profile, remote.profile || state.profile || {});
    state.profile.targets = Object.assign({}, def.profile.targets, (remote.profile && remote.profile.targets) || {});
    if (!Array.isArray(state.foods) || !state.foods.length) state.foods = def.foods;
    if (!Array.isArray(state.workouts)) state.workouts = [];
    if (!Array.isArray(state.bodyweight)) state.bodyweight = [];
    if (!state.nutritionByDate || typeof state.nutritionByDate !== "object") state.nutritionByDate = {};
    if (!Array.isArray(state.lumbarLog)) state.lumbarLog = [];
    if (!Array.isArray(state.bikeRides)) state.bikeRides = [];
    if (remoteIso) state.updatedAt = remoteIso;
    saveState(true, true);
    applyTheme();
    render();
  }

  function addFoodItemToDate(dateStr, item) {
    var d = dateStr || getTodayStr();
    if (!state.nutritionByDate[d]) {
      state.nutritionByDate[d] = { date: d, items: [], creatine: false };
    }
    state.nutritionByDate[d].items.push(item);
    saveState(false);
  }

  function handleChange(ev) {
    var el = ev.target;
    var act = el.getAttribute("data-action-change");
    if (!act) return;

    if (act === "toggle-vacation") {
      state.vacationMode = Boolean(el.checked);
      saveState(false);
      render();
      return;
    }
    if (act === "toggle-demo") {
      state.demoMode = Boolean(el.checked);
      saveState(true);
      render();
      return;
    }
    if (act === "toggle-theme") {
      state.theme = el.checked ? "dark" : "light";
      applyTheme();
      saveState(false);
      render();
      return;
    }
    if (act === "toggle-creatine") {
      var d = ui.nutritionDate || getTodayStr();
      if (!state.nutritionByDate[d]) {
        state.nutritionByDate[d] = { date: d, items: [], creatine: false };
      }
      state.nutritionByDate[d].creatine = Boolean(el.checked);
      saveState(false);
      render();
      return;
    }
    if (act === "toggle-mobility-item") {
      var mid = el.getAttribute("data-mob-id");
      var dr = ensureActiveDraft();
      dr.mobilityCompleted[mid] = Boolean(el.checked);
      saveState(true);
      renderModal();
      return;
    }
    if (act === "select-analytics-variant") {
      ui.analyticsVariantId = el.value;
      render();
      return;
    }
    if (act === "import-json") {
      if (el.files && el.files[0]) {
        importJSONFromFile(el.files[0]);
      }
      return;
    }
  }

  function handleInput(ev) {
    var el = ev.target;

    if (el.id === "vk-sb-email") {
      ui.authEmail = el.value;
      return;
    }

    // Inputs del borrador de bicicleta
    var bikeField = el.getAttribute("data-bike-field");
    if (bikeField) {
      ui.bikeDraft[bikeField] = el.value;
      if (bikeField === "durationMin") {
        // Re-evaluar tip >60 min sin perder foco
        var tipExists = $(".vk-bike-form .vk-callout");
        var dur = num(el.value, 0);
        if ((dur > 60 && !tipExists) || (dur <= 60 && tipExists)) {
          var caret = el.selectionStart;
          render();
          var again = $('[data-bike-field="durationMin"]');
          if (again) { again.focus(); try { again.setSelectionRange(caret, caret); } catch (e) {} }
        }
      }
      return;
    }

    // Inputs numéricos de series / calentamiento (sin re-render destructivo del foco)
    var inpAct = el.getAttribute("data-action-input");
    if (inpAct === "set-weight" || inpAct === "set-reps") {
      var vId = el.getAttribute("data-variant-id");
      var sIdx = parseInt(el.getAttribute("data-sidx"), 10);
      var dr = ensureActiveDraft();
      if (dr.exercises[vId] && dr.exercises[vId].sets[sIdx]) {
        if (inpAct === "set-weight") dr.exercises[vId].sets[sIdx].weight = Math.max(0, num(el.value, 0));
        else dr.exercises[vId].sets[sIdx].reps = Math.max(0, Math.round(num(el.value, 0)));
        saveState(true);
      }
      return;
    }

    if (inpAct === "warmup-base") {
      var wvId = el.getAttribute("data-variant-id");
      var drW = ensureActiveDraft();
      if (drW.exercises[wvId]) {
        drW.exercises[wvId].warmupBaseWeight = Math.max(0, num(el.value, 0));
        saveState(true);
        // Actualizar solo los textos de calentamiento visibles
        var exId = drW.openExerciseId;
        var ex = getExerciseById(exId);
        if (ex) {
          var rows = $$(".vk-warmup-val");
          var calcs = calcWarmupSets(drW.exercises[wvId].warmupBaseWeight, ex.warmups);
          rows.forEach(function (node, i) {
            if (calcs[i]) node.innerHTML = "<strong>" + calcs[i].weight + " kg</strong> × " + calcs[i].reps + " reps";
          });
        }
      }
      return;
    }

    // Auto-detección inmediata al pegar JSON en el modal de Gemini
    if (el.id === "vk-gemini-raw" && ui.modal && ui.modal.type === "gemini_food") {
      var raw = el.value;
      var autoParsed = parseGeminiFoodText(raw);
      if (autoParsed) {
        ui.modal.payload = { raw: raw, parsed: autoParsed, error: "" };
        renderModal();
        showToast("Macros detectados automáticamente.", "emerald");
      }
    }
  }

  function handleKeydown(ev) {
    if (ev.key === "Enter" && ev.target && (ev.target.id === "vk-sb-password" || ev.target.id === "vk-sb-email")) {
      var btn = $('[data-action="supabase-signin"]');
      if (btn && !btn.disabled) {
        ev.preventDefault();
        btn.click();
      }
    }
  }

  /* =========================================================================
     INICIALIZACIÓN DE LA APLICACIÓN
     ========================================================================= */
  function initApp() {
    DATA = global.VEKTOR_DATA;
    DIAGRAMS = global.VEKTOR_DIAGRAMS;

    if (!DATA) {
      document.body.innerHTML = '<div style="padding:24px;color:#f8fafc;font-family:sans-serif">Error: falta cargar data.js antes de app.js.</div>';
      return;
    }

    state = loadState();
    applyTheme();

    SupabaseSync.setListener(function () {
      updateSyncPillOnly();
    });
    SupabaseSync.setAuthListener(function () {
      if (state.activeTab === "settings") {
        render();
      } else {
        updateSyncPillOnly();
      }
    });

    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("keydown", handleKeydown);

    // Sincronización precisa del temporizador al volver de pantalla bloqueada en iOS
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) {
        tickTimer();
        updateTimerUI();
      }
    });
    global.addEventListener("pageshow", function () {
      tickTimer();
      updateTimerUI();
    });
    global.addEventListener("online", function () {
      if (SupabaseSync.isConfigured()) {
        SupabaseSync.syncWithRemote(state, function (remote, remoteIso) {
          applyRemoteSnapshot(remote, remoteIso);
          showToast("Datos actualizados desde Supabase.", "cyan");
        });
      }
    });

    render();
    ensureTimerLoop();
    tickTimer();

    // Restaurar sesión Supabase en segundo plano si existe, sin bloquear el arranque offline
    if (SupabaseSync.isConfigured()) {
      SupabaseSync.bootstrap(state, function (remote, remoteIso) {
        applyRemoteSnapshot(remote, remoteIso);
        showToast("Datos actualizados desde Supabase.", "cyan");
      });
    }
  }

  global.VEKTOR_APP = {
    init: initApp,
    getState: function () { return state; },
    supabaseSync: SupabaseSync,
    parseGeminiFoodText: parseGeminiFoodText,
    calcLipidShieldScore: calcLipidShieldScore,
    computeEpley1RM: computeEpley1RM,
    downloadWeeklyRecapPNG: downloadWeeklyRecapPNG
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(window);

(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) {
    return;
  }
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) {
    processPreload(link);
  }
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.tagName === "LINK" && node.rel === "modulepreload")
          processPreload(node);
      }
    }
  }).observe(document, { childList: true, subtree: true });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials")
      fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep)
      return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
var jsxRuntime = { exports: {} };
var reactJsxRuntime_production_min = {};
var react = { exports: {} };
var react_production_min = {};
/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredReact_production_min;
function requireReact_production_min() {
  if (hasRequiredReact_production_min) return react_production_min;
  hasRequiredReact_production_min = 1;
  var l = Symbol.for("react.element"), n = Symbol.for("react.portal"), p = Symbol.for("react.fragment"), q = Symbol.for("react.strict_mode"), r = Symbol.for("react.profiler"), t = Symbol.for("react.provider"), u = Symbol.for("react.context"), v = Symbol.for("react.forward_ref"), w = Symbol.for("react.suspense"), x = Symbol.for("react.memo"), y = Symbol.for("react.lazy"), z = Symbol.iterator;
  function A(a) {
    if (null === a || "object" !== typeof a) return null;
    a = z && a[z] || a["@@iterator"];
    return "function" === typeof a ? a : null;
  }
  var B = { isMounted: function() {
    return false;
  }, enqueueForceUpdate: function() {
  }, enqueueReplaceState: function() {
  }, enqueueSetState: function() {
  } }, C = Object.assign, D = {};
  function E(a, b, e) {
    this.props = a;
    this.context = b;
    this.refs = D;
    this.updater = e || B;
  }
  E.prototype.isReactComponent = {};
  E.prototype.setState = function(a, b) {
    if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, a, b, "setState");
  };
  E.prototype.forceUpdate = function(a) {
    this.updater.enqueueForceUpdate(this, a, "forceUpdate");
  };
  function F() {
  }
  F.prototype = E.prototype;
  function G(a, b, e) {
    this.props = a;
    this.context = b;
    this.refs = D;
    this.updater = e || B;
  }
  var H = G.prototype = new F();
  H.constructor = G;
  C(H, E.prototype);
  H.isPureReactComponent = true;
  var I = Array.isArray, J = Object.prototype.hasOwnProperty, K = { current: null }, L = { key: true, ref: true, __self: true, __source: true };
  function M(a, b, e) {
    var d, c = {}, k = null, h = null;
    if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
    var g = arguments.length - 2;
    if (1 === g) c.children = e;
    else if (1 < g) {
      for (var f = Array(g), m = 0; m < g; m++) f[m] = arguments[m + 2];
      c.children = f;
    }
    if (a && a.defaultProps) for (d in g = a.defaultProps, g) void 0 === c[d] && (c[d] = g[d]);
    return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
  }
  function N(a, b) {
    return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
  }
  function O(a) {
    return "object" === typeof a && null !== a && a.$$typeof === l;
  }
  function escape(a) {
    var b = { "=": "=0", ":": "=2" };
    return "$" + a.replace(/[=:]/g, function(a2) {
      return b[a2];
    });
  }
  var P = /\/+/g;
  function Q(a, b) {
    return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
  }
  function R(a, b, e, d, c) {
    var k = typeof a;
    if ("undefined" === k || "boolean" === k) a = null;
    var h = false;
    if (null === a) h = true;
    else switch (k) {
      case "string":
      case "number":
        h = true;
        break;
      case "object":
        switch (a.$$typeof) {
          case l:
          case n:
            h = true;
        }
    }
    if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
      return a2;
    })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
    h = 0;
    d = "" === d ? "." : d + ":";
    if (I(a)) for (var g = 0; g < a.length; g++) {
      k = a[g];
      var f = d + Q(k, g);
      h += R(k, b, e, f, c);
    }
    else if (f = A(a), "function" === typeof f) for (a = f.call(a), g = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g++), h += R(k, b, e, f, c);
    else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
    return h;
  }
  function S(a, b, e) {
    if (null == a) return a;
    var d = [], c = 0;
    R(a, d, "", "", function(a2) {
      return b.call(e, a2, c++);
    });
    return d;
  }
  function T(a) {
    if (-1 === a._status) {
      var b = a._result;
      b = b();
      b.then(function(b2) {
        if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
      }, function(b2) {
        if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
      });
      -1 === a._status && (a._status = 0, a._result = b);
    }
    if (1 === a._status) return a._result.default;
    throw a._result;
  }
  var U = { current: null }, V = { transition: null }, W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
  function X2() {
    throw Error("act(...) is not supported in production builds of React.");
  }
  react_production_min.Children = { map: S, forEach: function(a, b, e) {
    S(a, function() {
      b.apply(this, arguments);
    }, e);
  }, count: function(a) {
    var b = 0;
    S(a, function() {
      b++;
    });
    return b;
  }, toArray: function(a) {
    return S(a, function(a2) {
      return a2;
    }) || [];
  }, only: function(a) {
    if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
    return a;
  } };
  react_production_min.Component = E;
  react_production_min.Fragment = p;
  react_production_min.Profiler = r;
  react_production_min.PureComponent = G;
  react_production_min.StrictMode = q;
  react_production_min.Suspense = w;
  react_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
  react_production_min.act = X2;
  react_production_min.cloneElement = function(a, b, e) {
    if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
    var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
    if (null != b) {
      void 0 !== b.ref && (k = b.ref, h = K.current);
      void 0 !== b.key && (c = "" + b.key);
      if (a.type && a.type.defaultProps) var g = a.type.defaultProps;
      for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g ? g[f] : b[f]);
    }
    var f = arguments.length - 2;
    if (1 === f) d.children = e;
    else if (1 < f) {
      g = Array(f);
      for (var m = 0; m < f; m++) g[m] = arguments[m + 2];
      d.children = g;
    }
    return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
  };
  react_production_min.createContext = function(a) {
    a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
    a.Provider = { $$typeof: t, _context: a };
    return a.Consumer = a;
  };
  react_production_min.createElement = M;
  react_production_min.createFactory = function(a) {
    var b = M.bind(null, a);
    b.type = a;
    return b;
  };
  react_production_min.createRef = function() {
    return { current: null };
  };
  react_production_min.forwardRef = function(a) {
    return { $$typeof: v, render: a };
  };
  react_production_min.isValidElement = O;
  react_production_min.lazy = function(a) {
    return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
  };
  react_production_min.memo = function(a, b) {
    return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
  };
  react_production_min.startTransition = function(a) {
    var b = V.transition;
    V.transition = {};
    try {
      a();
    } finally {
      V.transition = b;
    }
  };
  react_production_min.unstable_act = X2;
  react_production_min.useCallback = function(a, b) {
    return U.current.useCallback(a, b);
  };
  react_production_min.useContext = function(a) {
    return U.current.useContext(a);
  };
  react_production_min.useDebugValue = function() {
  };
  react_production_min.useDeferredValue = function(a) {
    return U.current.useDeferredValue(a);
  };
  react_production_min.useEffect = function(a, b) {
    return U.current.useEffect(a, b);
  };
  react_production_min.useId = function() {
    return U.current.useId();
  };
  react_production_min.useImperativeHandle = function(a, b, e) {
    return U.current.useImperativeHandle(a, b, e);
  };
  react_production_min.useInsertionEffect = function(a, b) {
    return U.current.useInsertionEffect(a, b);
  };
  react_production_min.useLayoutEffect = function(a, b) {
    return U.current.useLayoutEffect(a, b);
  };
  react_production_min.useMemo = function(a, b) {
    return U.current.useMemo(a, b);
  };
  react_production_min.useReducer = function(a, b, e) {
    return U.current.useReducer(a, b, e);
  };
  react_production_min.useRef = function(a) {
    return U.current.useRef(a);
  };
  react_production_min.useState = function(a) {
    return U.current.useState(a);
  };
  react_production_min.useSyncExternalStore = function(a, b, e) {
    return U.current.useSyncExternalStore(a, b, e);
  };
  react_production_min.useTransition = function() {
    return U.current.useTransition();
  };
  react_production_min.version = "18.3.1";
  return react_production_min;
}
var hasRequiredReact;
function requireReact() {
  if (hasRequiredReact) return react.exports;
  hasRequiredReact = 1;
  {
    react.exports = requireReact_production_min();
  }
  return react.exports;
}
/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredReactJsxRuntime_production_min;
function requireReactJsxRuntime_production_min() {
  if (hasRequiredReactJsxRuntime_production_min) return reactJsxRuntime_production_min;
  hasRequiredReactJsxRuntime_production_min = 1;
  var f = requireReact(), k = Symbol.for("react.element"), l = Symbol.for("react.fragment"), m = Object.prototype.hasOwnProperty, n = f.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner, p = { key: true, ref: true, __self: true, __source: true };
  function q(c, a, g) {
    var b, d = {}, e = null, h = null;
    void 0 !== g && (e = "" + g);
    void 0 !== a.key && (e = "" + a.key);
    void 0 !== a.ref && (h = a.ref);
    for (b in a) m.call(a, b) && !p.hasOwnProperty(b) && (d[b] = a[b]);
    if (c && c.defaultProps) for (b in a = c.defaultProps, a) void 0 === d[b] && (d[b] = a[b]);
    return { $$typeof: k, type: c, key: e, ref: h, props: d, _owner: n.current };
  }
  reactJsxRuntime_production_min.Fragment = l;
  reactJsxRuntime_production_min.jsx = q;
  reactJsxRuntime_production_min.jsxs = q;
  return reactJsxRuntime_production_min;
}
var hasRequiredJsxRuntime;
function requireJsxRuntime() {
  if (hasRequiredJsxRuntime) return jsxRuntime.exports;
  hasRequiredJsxRuntime = 1;
  {
    jsxRuntime.exports = requireReactJsxRuntime_production_min();
  }
  return jsxRuntime.exports;
}
var jsxRuntimeExports = requireJsxRuntime();
var reactExports = requireReact();
const React = /* @__PURE__ */ getDefaultExportFromCjs(reactExports);
var client = {};
var reactDom = { exports: {} };
var reactDom_production_min = {};
var scheduler = { exports: {} };
var scheduler_production_min = {};
/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredScheduler_production_min;
function requireScheduler_production_min() {
  if (hasRequiredScheduler_production_min) return scheduler_production_min;
  hasRequiredScheduler_production_min = 1;
  (function(exports) {
    function f(a, b) {
      var c = a.length;
      a.push(b);
      a: for (; 0 < c; ) {
        var d = c - 1 >>> 1, e = a[d];
        if (0 < g(e, b)) a[d] = b, a[c] = e, c = d;
        else break a;
      }
    }
    function h(a) {
      return 0 === a.length ? null : a[0];
    }
    function k(a) {
      if (0 === a.length) return null;
      var b = a[0], c = a.pop();
      if (c !== b) {
        a[0] = c;
        a: for (var d = 0, e = a.length, w = e >>> 1; d < w; ) {
          var m = 2 * (d + 1) - 1, C = a[m], n = m + 1, x = a[n];
          if (0 > g(C, c)) n < e && 0 > g(x, C) ? (a[d] = x, a[n] = c, d = n) : (a[d] = C, a[m] = c, d = m);
          else if (n < e && 0 > g(x, c)) a[d] = x, a[n] = c, d = n;
          else break a;
        }
      }
      return b;
    }
    function g(a, b) {
      var c = a.sortIndex - b.sortIndex;
      return 0 !== c ? c : a.id - b.id;
    }
    if ("object" === typeof performance && "function" === typeof performance.now) {
      var l = performance;
      exports.unstable_now = function() {
        return l.now();
      };
    } else {
      var p = Date, q = p.now();
      exports.unstable_now = function() {
        return p.now() - q;
      };
    }
    var r = [], t = [], u = 1, v = null, y = 3, z = false, A = false, B = false, D = "function" === typeof setTimeout ? setTimeout : null, E = "function" === typeof clearTimeout ? clearTimeout : null, F = "undefined" !== typeof setImmediate ? setImmediate : null;
    "undefined" !== typeof navigator && void 0 !== navigator.scheduling && void 0 !== navigator.scheduling.isInputPending && navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function G(a) {
      for (var b = h(t); null !== b; ) {
        if (null === b.callback) k(t);
        else if (b.startTime <= a) k(t), b.sortIndex = b.expirationTime, f(r, b);
        else break;
        b = h(t);
      }
    }
    function H(a) {
      B = false;
      G(a);
      if (!A) if (null !== h(r)) A = true, I(J);
      else {
        var b = h(t);
        null !== b && K(H, b.startTime - a);
      }
    }
    function J(a, b) {
      A = false;
      B && (B = false, E(L), L = -1);
      z = true;
      var c = y;
      try {
        G(b);
        for (v = h(r); null !== v && (!(v.expirationTime > b) || a && !M()); ) {
          var d = v.callback;
          if ("function" === typeof d) {
            v.callback = null;
            y = v.priorityLevel;
            var e = d(v.expirationTime <= b);
            b = exports.unstable_now();
            "function" === typeof e ? v.callback = e : v === h(r) && k(r);
            G(b);
          } else k(r);
          v = h(r);
        }
        if (null !== v) var w = true;
        else {
          var m = h(t);
          null !== m && K(H, m.startTime - b);
          w = false;
        }
        return w;
      } finally {
        v = null, y = c, z = false;
      }
    }
    var N = false, O = null, L = -1, P = 5, Q = -1;
    function M() {
      return exports.unstable_now() - Q < P ? false : true;
    }
    function R() {
      if (null !== O) {
        var a = exports.unstable_now();
        Q = a;
        var b = true;
        try {
          b = O(true, a);
        } finally {
          b ? S() : (N = false, O = null);
        }
      } else N = false;
    }
    var S;
    if ("function" === typeof F) S = function() {
      F(R);
    };
    else if ("undefined" !== typeof MessageChannel) {
      var T = new MessageChannel(), U = T.port2;
      T.port1.onmessage = R;
      S = function() {
        U.postMessage(null);
      };
    } else S = function() {
      D(R, 0);
    };
    function I(a) {
      O = a;
      N || (N = true, S());
    }
    function K(a, b) {
      L = D(function() {
        a(exports.unstable_now());
      }, b);
    }
    exports.unstable_IdlePriority = 5;
    exports.unstable_ImmediatePriority = 1;
    exports.unstable_LowPriority = 4;
    exports.unstable_NormalPriority = 3;
    exports.unstable_Profiling = null;
    exports.unstable_UserBlockingPriority = 2;
    exports.unstable_cancelCallback = function(a) {
      a.callback = null;
    };
    exports.unstable_continueExecution = function() {
      A || z || (A = true, I(J));
    };
    exports.unstable_forceFrameRate = function(a) {
      0 > a || 125 < a ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : P = 0 < a ? Math.floor(1e3 / a) : 5;
    };
    exports.unstable_getCurrentPriorityLevel = function() {
      return y;
    };
    exports.unstable_getFirstCallbackNode = function() {
      return h(r);
    };
    exports.unstable_next = function(a) {
      switch (y) {
        case 1:
        case 2:
        case 3:
          var b = 3;
          break;
        default:
          b = y;
      }
      var c = y;
      y = b;
      try {
        return a();
      } finally {
        y = c;
      }
    };
    exports.unstable_pauseExecution = function() {
    };
    exports.unstable_requestPaint = function() {
    };
    exports.unstable_runWithPriority = function(a, b) {
      switch (a) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          a = 3;
      }
      var c = y;
      y = a;
      try {
        return b();
      } finally {
        y = c;
      }
    };
    exports.unstable_scheduleCallback = function(a, b, c) {
      var d = exports.unstable_now();
      "object" === typeof c && null !== c ? (c = c.delay, c = "number" === typeof c && 0 < c ? d + c : d) : c = d;
      switch (a) {
        case 1:
          var e = -1;
          break;
        case 2:
          e = 250;
          break;
        case 5:
          e = 1073741823;
          break;
        case 4:
          e = 1e4;
          break;
        default:
          e = 5e3;
      }
      e = c + e;
      a = { id: u++, callback: b, priorityLevel: a, startTime: c, expirationTime: e, sortIndex: -1 };
      c > d ? (a.sortIndex = c, f(t, a), null === h(r) && a === h(t) && (B ? (E(L), L = -1) : B = true, K(H, c - d))) : (a.sortIndex = e, f(r, a), A || z || (A = true, I(J)));
      return a;
    };
    exports.unstable_shouldYield = M;
    exports.unstable_wrapCallback = function(a) {
      var b = y;
      return function() {
        var c = y;
        y = b;
        try {
          return a.apply(this, arguments);
        } finally {
          y = c;
        }
      };
    };
  })(scheduler_production_min);
  return scheduler_production_min;
}
var hasRequiredScheduler;
function requireScheduler() {
  if (hasRequiredScheduler) return scheduler.exports;
  hasRequiredScheduler = 1;
  {
    scheduler.exports = requireScheduler_production_min();
  }
  return scheduler.exports;
}
/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
var hasRequiredReactDom_production_min;
function requireReactDom_production_min() {
  if (hasRequiredReactDom_production_min) return reactDom_production_min;
  hasRequiredReactDom_production_min = 1;
  var aa = requireReact(), ca = requireScheduler();
  function p(a) {
    for (var b = "https://reactjs.org/docs/error-decoder.html?invariant=" + a, c = 1; c < arguments.length; c++) b += "&args[]=" + encodeURIComponent(arguments[c]);
    return "Minified React error #" + a + "; visit " + b + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  var da = /* @__PURE__ */ new Set(), ea = {};
  function fa(a, b) {
    ha(a, b);
    ha(a + "Capture", b);
  }
  function ha(a, b) {
    ea[a] = b;
    for (a = 0; a < b.length; a++) da.add(b[a]);
  }
  var ia = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement), ja = Object.prototype.hasOwnProperty, ka = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/, la = {}, ma = {};
  function oa(a) {
    if (ja.call(ma, a)) return true;
    if (ja.call(la, a)) return false;
    if (ka.test(a)) return ma[a] = true;
    la[a] = true;
    return false;
  }
  function pa(a, b, c, d) {
    if (null !== c && 0 === c.type) return false;
    switch (typeof b) {
      case "function":
      case "symbol":
        return true;
      case "boolean":
        if (d) return false;
        if (null !== c) return !c.acceptsBooleans;
        a = a.toLowerCase().slice(0, 5);
        return "data-" !== a && "aria-" !== a;
      default:
        return false;
    }
  }
  function qa(a, b, c, d) {
    if (null === b || "undefined" === typeof b || pa(a, b, c, d)) return true;
    if (d) return false;
    if (null !== c) switch (c.type) {
      case 3:
        return !b;
      case 4:
        return false === b;
      case 5:
        return isNaN(b);
      case 6:
        return isNaN(b) || 1 > b;
    }
    return false;
  }
  function v(a, b, c, d, e, f, g) {
    this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
    this.attributeName = d;
    this.attributeNamespace = e;
    this.mustUseProperty = c;
    this.propertyName = a;
    this.type = b;
    this.sanitizeURL = f;
    this.removeEmptyString = g;
  }
  var z = {};
  "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
    z[a] = new v(a, 0, false, a, null, false, false);
  });
  [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
    var b = a[0];
    z[b] = new v(b, 1, false, a[1], null, false, false);
  });
  ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
    z[a] = new v(a, 2, false, a.toLowerCase(), null, false, false);
  });
  ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
    z[a] = new v(a, 2, false, a, null, false, false);
  });
  "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
    z[a] = new v(a, 3, false, a.toLowerCase(), null, false, false);
  });
  ["checked", "multiple", "muted", "selected"].forEach(function(a) {
    z[a] = new v(a, 3, true, a, null, false, false);
  });
  ["capture", "download"].forEach(function(a) {
    z[a] = new v(a, 4, false, a, null, false, false);
  });
  ["cols", "rows", "size", "span"].forEach(function(a) {
    z[a] = new v(a, 6, false, a, null, false, false);
  });
  ["rowSpan", "start"].forEach(function(a) {
    z[a] = new v(a, 5, false, a.toLowerCase(), null, false, false);
  });
  var ra = /[\-:]([a-z])/g;
  function sa(a) {
    return a[1].toUpperCase();
  }
  "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
    var b = a.replace(
      ra,
      sa
    );
    z[b] = new v(b, 1, false, a, null, false, false);
  });
  "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
    var b = a.replace(ra, sa);
    z[b] = new v(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
  });
  ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
    var b = a.replace(ra, sa);
    z[b] = new v(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
  });
  ["tabIndex", "crossOrigin"].forEach(function(a) {
    z[a] = new v(a, 1, false, a.toLowerCase(), null, false, false);
  });
  z.xlinkHref = new v("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
  ["src", "href", "action", "formAction"].forEach(function(a) {
    z[a] = new v(a, 1, false, a.toLowerCase(), null, true, true);
  });
  function ta(a, b, c, d) {
    var e = z.hasOwnProperty(b) ? z[b] : null;
    if (null !== e ? 0 !== e.type : d || !(2 < b.length) || "o" !== b[0] && "O" !== b[0] || "n" !== b[1] && "N" !== b[1]) qa(b, c, e, d) && (c = null), d || null === e ? oa(b) && (null === c ? a.removeAttribute(b) : a.setAttribute(b, "" + c)) : e.mustUseProperty ? a[e.propertyName] = null === c ? 3 === e.type ? false : "" : c : (b = e.attributeName, d = e.attributeNamespace, null === c ? a.removeAttribute(b) : (e = e.type, c = 3 === e || 4 === e && true === c ? "" : "" + c, d ? a.setAttributeNS(d, b, c) : a.setAttribute(b, c)));
  }
  var ua = aa.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED, va = Symbol.for("react.element"), wa = Symbol.for("react.portal"), ya = Symbol.for("react.fragment"), za = Symbol.for("react.strict_mode"), Aa = Symbol.for("react.profiler"), Ba = Symbol.for("react.provider"), Ca = Symbol.for("react.context"), Da = Symbol.for("react.forward_ref"), Ea = Symbol.for("react.suspense"), Fa = Symbol.for("react.suspense_list"), Ga = Symbol.for("react.memo"), Ha = Symbol.for("react.lazy");
  var Ia = Symbol.for("react.offscreen");
  var Ja = Symbol.iterator;
  function Ka(a) {
    if (null === a || "object" !== typeof a) return null;
    a = Ja && a[Ja] || a["@@iterator"];
    return "function" === typeof a ? a : null;
  }
  var A = Object.assign, La;
  function Ma(a) {
    if (void 0 === La) try {
      throw Error();
    } catch (c) {
      var b = c.stack.trim().match(/\n( *(at )?)/);
      La = b && b[1] || "";
    }
    return "\n" + La + a;
  }
  var Na = false;
  function Oa(a, b) {
    if (!a || Na) return "";
    Na = true;
    var c = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      if (b) if (b = function() {
        throw Error();
      }, Object.defineProperty(b.prototype, "props", { set: function() {
        throw Error();
      } }), "object" === typeof Reflect && Reflect.construct) {
        try {
          Reflect.construct(b, []);
        } catch (l) {
          var d = l;
        }
        Reflect.construct(a, [], b);
      } else {
        try {
          b.call();
        } catch (l) {
          d = l;
        }
        a.call(b.prototype);
      }
      else {
        try {
          throw Error();
        } catch (l) {
          d = l;
        }
        a();
      }
    } catch (l) {
      if (l && d && "string" === typeof l.stack) {
        for (var e = l.stack.split("\n"), f = d.stack.split("\n"), g = e.length - 1, h = f.length - 1; 1 <= g && 0 <= h && e[g] !== f[h]; ) h--;
        for (; 1 <= g && 0 <= h; g--, h--) if (e[g] !== f[h]) {
          if (1 !== g || 1 !== h) {
            do
              if (g--, h--, 0 > h || e[g] !== f[h]) {
                var k = "\n" + e[g].replace(" at new ", " at ");
                a.displayName && k.includes("<anonymous>") && (k = k.replace("<anonymous>", a.displayName));
                return k;
              }
            while (1 <= g && 0 <= h);
          }
          break;
        }
      }
    } finally {
      Na = false, Error.prepareStackTrace = c;
    }
    return (a = a ? a.displayName || a.name : "") ? Ma(a) : "";
  }
  function Pa(a) {
    switch (a.tag) {
      case 5:
        return Ma(a.type);
      case 16:
        return Ma("Lazy");
      case 13:
        return Ma("Suspense");
      case 19:
        return Ma("SuspenseList");
      case 0:
      case 2:
      case 15:
        return a = Oa(a.type, false), a;
      case 11:
        return a = Oa(a.type.render, false), a;
      case 1:
        return a = Oa(a.type, true), a;
      default:
        return "";
    }
  }
  function Qa(a) {
    if (null == a) return null;
    if ("function" === typeof a) return a.displayName || a.name || null;
    if ("string" === typeof a) return a;
    switch (a) {
      case ya:
        return "Fragment";
      case wa:
        return "Portal";
      case Aa:
        return "Profiler";
      case za:
        return "StrictMode";
      case Ea:
        return "Suspense";
      case Fa:
        return "SuspenseList";
    }
    if ("object" === typeof a) switch (a.$$typeof) {
      case Ca:
        return (a.displayName || "Context") + ".Consumer";
      case Ba:
        return (a._context.displayName || "Context") + ".Provider";
      case Da:
        var b = a.render;
        a = a.displayName;
        a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
        return a;
      case Ga:
        return b = a.displayName || null, null !== b ? b : Qa(a.type) || "Memo";
      case Ha:
        b = a._payload;
        a = a._init;
        try {
          return Qa(a(b));
        } catch (c) {
        }
    }
    return null;
  }
  function Ra(a) {
    var b = a.type;
    switch (a.tag) {
      case 24:
        return "Cache";
      case 9:
        return (b.displayName || "Context") + ".Consumer";
      case 10:
        return (b._context.displayName || "Context") + ".Provider";
      case 18:
        return "DehydratedFragment";
      case 11:
        return a = b.render, a = a.displayName || a.name || "", b.displayName || ("" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
      case 7:
        return "Fragment";
      case 5:
        return b;
      case 4:
        return "Portal";
      case 3:
        return "Root";
      case 6:
        return "Text";
      case 16:
        return Qa(b);
      case 8:
        return b === za ? "StrictMode" : "Mode";
      case 22:
        return "Offscreen";
      case 12:
        return "Profiler";
      case 21:
        return "Scope";
      case 13:
        return "Suspense";
      case 19:
        return "SuspenseList";
      case 25:
        return "TracingMarker";
      case 1:
      case 0:
      case 17:
      case 2:
      case 14:
      case 15:
        if ("function" === typeof b) return b.displayName || b.name || null;
        if ("string" === typeof b) return b;
    }
    return null;
  }
  function Sa(a) {
    switch (typeof a) {
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return a;
      case "object":
        return a;
      default:
        return "";
    }
  }
  function Ta(a) {
    var b = a.type;
    return (a = a.nodeName) && "input" === a.toLowerCase() && ("checkbox" === b || "radio" === b);
  }
  function Ua(a) {
    var b = Ta(a) ? "checked" : "value", c = Object.getOwnPropertyDescriptor(a.constructor.prototype, b), d = "" + a[b];
    if (!a.hasOwnProperty(b) && "undefined" !== typeof c && "function" === typeof c.get && "function" === typeof c.set) {
      var e = c.get, f = c.set;
      Object.defineProperty(a, b, { configurable: true, get: function() {
        return e.call(this);
      }, set: function(a2) {
        d = "" + a2;
        f.call(this, a2);
      } });
      Object.defineProperty(a, b, { enumerable: c.enumerable });
      return { getValue: function() {
        return d;
      }, setValue: function(a2) {
        d = "" + a2;
      }, stopTracking: function() {
        a._valueTracker = null;
        delete a[b];
      } };
    }
  }
  function Va(a) {
    a._valueTracker || (a._valueTracker = Ua(a));
  }
  function Wa(a) {
    if (!a) return false;
    var b = a._valueTracker;
    if (!b) return true;
    var c = b.getValue();
    var d = "";
    a && (d = Ta(a) ? a.checked ? "true" : "false" : a.value);
    a = d;
    return a !== c ? (b.setValue(a), true) : false;
  }
  function Xa(a) {
    a = a || ("undefined" !== typeof document ? document : void 0);
    if ("undefined" === typeof a) return null;
    try {
      return a.activeElement || a.body;
    } catch (b) {
      return a.body;
    }
  }
  function Ya(a, b) {
    var c = b.checked;
    return A({}, b, { defaultChecked: void 0, defaultValue: void 0, value: void 0, checked: null != c ? c : a._wrapperState.initialChecked });
  }
  function Za(a, b) {
    var c = null == b.defaultValue ? "" : b.defaultValue, d = null != b.checked ? b.checked : b.defaultChecked;
    c = Sa(null != b.value ? b.value : c);
    a._wrapperState = { initialChecked: d, initialValue: c, controlled: "checkbox" === b.type || "radio" === b.type ? null != b.checked : null != b.value };
  }
  function ab(a, b) {
    b = b.checked;
    null != b && ta(a, "checked", b, false);
  }
  function bb(a, b) {
    ab(a, b);
    var c = Sa(b.value), d = b.type;
    if (null != c) if ("number" === d) {
      if (0 === c && "" === a.value || a.value != c) a.value = "" + c;
    } else a.value !== "" + c && (a.value = "" + c);
    else if ("submit" === d || "reset" === d) {
      a.removeAttribute("value");
      return;
    }
    b.hasOwnProperty("value") ? cb(a, b.type, c) : b.hasOwnProperty("defaultValue") && cb(a, b.type, Sa(b.defaultValue));
    null == b.checked && null != b.defaultChecked && (a.defaultChecked = !!b.defaultChecked);
  }
  function db(a, b, c) {
    if (b.hasOwnProperty("value") || b.hasOwnProperty("defaultValue")) {
      var d = b.type;
      if (!("submit" !== d && "reset" !== d || void 0 !== b.value && null !== b.value)) return;
      b = "" + a._wrapperState.initialValue;
      c || b === a.value || (a.value = b);
      a.defaultValue = b;
    }
    c = a.name;
    "" !== c && (a.name = "");
    a.defaultChecked = !!a._wrapperState.initialChecked;
    "" !== c && (a.name = c);
  }
  function cb(a, b, c) {
    if ("number" !== b || Xa(a.ownerDocument) !== a) null == c ? a.defaultValue = "" + a._wrapperState.initialValue : a.defaultValue !== "" + c && (a.defaultValue = "" + c);
  }
  var eb = Array.isArray;
  function fb(a, b, c, d) {
    a = a.options;
    if (b) {
      b = {};
      for (var e = 0; e < c.length; e++) b["$" + c[e]] = true;
      for (c = 0; c < a.length; c++) e = b.hasOwnProperty("$" + a[c].value), a[c].selected !== e && (a[c].selected = e), e && d && (a[c].defaultSelected = true);
    } else {
      c = "" + Sa(c);
      b = null;
      for (e = 0; e < a.length; e++) {
        if (a[e].value === c) {
          a[e].selected = true;
          d && (a[e].defaultSelected = true);
          return;
        }
        null !== b || a[e].disabled || (b = a[e]);
      }
      null !== b && (b.selected = true);
    }
  }
  function gb(a, b) {
    if (null != b.dangerouslySetInnerHTML) throw Error(p(91));
    return A({}, b, { value: void 0, defaultValue: void 0, children: "" + a._wrapperState.initialValue });
  }
  function hb(a, b) {
    var c = b.value;
    if (null == c) {
      c = b.children;
      b = b.defaultValue;
      if (null != c) {
        if (null != b) throw Error(p(92));
        if (eb(c)) {
          if (1 < c.length) throw Error(p(93));
          c = c[0];
        }
        b = c;
      }
      null == b && (b = "");
      c = b;
    }
    a._wrapperState = { initialValue: Sa(c) };
  }
  function ib(a, b) {
    var c = Sa(b.value), d = Sa(b.defaultValue);
    null != c && (c = "" + c, c !== a.value && (a.value = c), null == b.defaultValue && a.defaultValue !== c && (a.defaultValue = c));
    null != d && (a.defaultValue = "" + d);
  }
  function jb(a) {
    var b = a.textContent;
    b === a._wrapperState.initialValue && "" !== b && null !== b && (a.value = b);
  }
  function kb(a) {
    switch (a) {
      case "svg":
        return "http://www.w3.org/2000/svg";
      case "math":
        return "http://www.w3.org/1998/Math/MathML";
      default:
        return "http://www.w3.org/1999/xhtml";
    }
  }
  function lb(a, b) {
    return null == a || "http://www.w3.org/1999/xhtml" === a ? kb(b) : "http://www.w3.org/2000/svg" === a && "foreignObject" === b ? "http://www.w3.org/1999/xhtml" : a;
  }
  var mb, nb = (function(a) {
    return "undefined" !== typeof MSApp && MSApp.execUnsafeLocalFunction ? function(b, c, d, e) {
      MSApp.execUnsafeLocalFunction(function() {
        return a(b, c, d, e);
      });
    } : a;
  })(function(a, b) {
    if ("http://www.w3.org/2000/svg" !== a.namespaceURI || "innerHTML" in a) a.innerHTML = b;
    else {
      mb = mb || document.createElement("div");
      mb.innerHTML = "<svg>" + b.valueOf().toString() + "</svg>";
      for (b = mb.firstChild; a.firstChild; ) a.removeChild(a.firstChild);
      for (; b.firstChild; ) a.appendChild(b.firstChild);
    }
  });
  function ob(a, b) {
    if (b) {
      var c = a.firstChild;
      if (c && c === a.lastChild && 3 === c.nodeType) {
        c.nodeValue = b;
        return;
      }
    }
    a.textContent = b;
  }
  var pb = {
    animationIterationCount: true,
    aspectRatio: true,
    borderImageOutset: true,
    borderImageSlice: true,
    borderImageWidth: true,
    boxFlex: true,
    boxFlexGroup: true,
    boxOrdinalGroup: true,
    columnCount: true,
    columns: true,
    flex: true,
    flexGrow: true,
    flexPositive: true,
    flexShrink: true,
    flexNegative: true,
    flexOrder: true,
    gridArea: true,
    gridRow: true,
    gridRowEnd: true,
    gridRowSpan: true,
    gridRowStart: true,
    gridColumn: true,
    gridColumnEnd: true,
    gridColumnSpan: true,
    gridColumnStart: true,
    fontWeight: true,
    lineClamp: true,
    lineHeight: true,
    opacity: true,
    order: true,
    orphans: true,
    tabSize: true,
    widows: true,
    zIndex: true,
    zoom: true,
    fillOpacity: true,
    floodOpacity: true,
    stopOpacity: true,
    strokeDasharray: true,
    strokeDashoffset: true,
    strokeMiterlimit: true,
    strokeOpacity: true,
    strokeWidth: true
  }, qb = ["Webkit", "ms", "Moz", "O"];
  Object.keys(pb).forEach(function(a) {
    qb.forEach(function(b) {
      b = b + a.charAt(0).toUpperCase() + a.substring(1);
      pb[b] = pb[a];
    });
  });
  function rb(a, b, c) {
    return null == b || "boolean" === typeof b || "" === b ? "" : c || "number" !== typeof b || 0 === b || pb.hasOwnProperty(a) && pb[a] ? ("" + b).trim() : b + "px";
  }
  function sb(a, b) {
    a = a.style;
    for (var c in b) if (b.hasOwnProperty(c)) {
      var d = 0 === c.indexOf("--"), e = rb(c, b[c], d);
      "float" === c && (c = "cssFloat");
      d ? a.setProperty(c, e) : a[c] = e;
    }
  }
  var tb = A({ menuitem: true }, { area: true, base: true, br: true, col: true, embed: true, hr: true, img: true, input: true, keygen: true, link: true, meta: true, param: true, source: true, track: true, wbr: true });
  function ub(a, b) {
    if (b) {
      if (tb[a] && (null != b.children || null != b.dangerouslySetInnerHTML)) throw Error(p(137, a));
      if (null != b.dangerouslySetInnerHTML) {
        if (null != b.children) throw Error(p(60));
        if ("object" !== typeof b.dangerouslySetInnerHTML || !("__html" in b.dangerouslySetInnerHTML)) throw Error(p(61));
      }
      if (null != b.style && "object" !== typeof b.style) throw Error(p(62));
    }
  }
  function vb(a, b) {
    if (-1 === a.indexOf("-")) return "string" === typeof b.is;
    switch (a) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return false;
      default:
        return true;
    }
  }
  var wb = null;
  function xb(a) {
    a = a.target || a.srcElement || window;
    a.correspondingUseElement && (a = a.correspondingUseElement);
    return 3 === a.nodeType ? a.parentNode : a;
  }
  var yb = null, zb = null, Ab = null;
  function Bb(a) {
    if (a = Cb(a)) {
      if ("function" !== typeof yb) throw Error(p(280));
      var b = a.stateNode;
      b && (b = Db(b), yb(a.stateNode, a.type, b));
    }
  }
  function Eb(a) {
    zb ? Ab ? Ab.push(a) : Ab = [a] : zb = a;
  }
  function Fb() {
    if (zb) {
      var a = zb, b = Ab;
      Ab = zb = null;
      Bb(a);
      if (b) for (a = 0; a < b.length; a++) Bb(b[a]);
    }
  }
  function Gb(a, b) {
    return a(b);
  }
  function Hb() {
  }
  var Ib = false;
  function Jb(a, b, c) {
    if (Ib) return a(b, c);
    Ib = true;
    try {
      return Gb(a, b, c);
    } finally {
      if (Ib = false, null !== zb || null !== Ab) Hb(), Fb();
    }
  }
  function Kb(a, b) {
    var c = a.stateNode;
    if (null === c) return null;
    var d = Db(c);
    if (null === d) return null;
    c = d[b];
    a: switch (b) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (d = !d.disabled) || (a = a.type, d = !("button" === a || "input" === a || "select" === a || "textarea" === a));
        a = !d;
        break a;
      default:
        a = false;
    }
    if (a) return null;
    if (c && "function" !== typeof c) throw Error(p(231, b, typeof c));
    return c;
  }
  var Lb = false;
  if (ia) try {
    var Mb = {};
    Object.defineProperty(Mb, "passive", { get: function() {
      Lb = true;
    } });
    window.addEventListener("test", Mb, Mb);
    window.removeEventListener("test", Mb, Mb);
  } catch (a) {
    Lb = false;
  }
  function Nb(a, b, c, d, e, f, g, h, k) {
    var l = Array.prototype.slice.call(arguments, 3);
    try {
      b.apply(c, l);
    } catch (m) {
      this.onError(m);
    }
  }
  var Ob = false, Pb = null, Qb = false, Rb = null, Sb = { onError: function(a) {
    Ob = true;
    Pb = a;
  } };
  function Tb(a, b, c, d, e, f, g, h, k) {
    Ob = false;
    Pb = null;
    Nb.apply(Sb, arguments);
  }
  function Ub(a, b, c, d, e, f, g, h, k) {
    Tb.apply(this, arguments);
    if (Ob) {
      if (Ob) {
        var l = Pb;
        Ob = false;
        Pb = null;
      } else throw Error(p(198));
      Qb || (Qb = true, Rb = l);
    }
  }
  function Vb(a) {
    var b = a, c = a;
    if (a.alternate) for (; b.return; ) b = b.return;
    else {
      a = b;
      do
        b = a, 0 !== (b.flags & 4098) && (c = b.return), a = b.return;
      while (a);
    }
    return 3 === b.tag ? c : null;
  }
  function Wb(a) {
    if (13 === a.tag) {
      var b = a.memoizedState;
      null === b && (a = a.alternate, null !== a && (b = a.memoizedState));
      if (null !== b) return b.dehydrated;
    }
    return null;
  }
  function Xb(a) {
    if (Vb(a) !== a) throw Error(p(188));
  }
  function Yb(a) {
    var b = a.alternate;
    if (!b) {
      b = Vb(a);
      if (null === b) throw Error(p(188));
      return b !== a ? null : a;
    }
    for (var c = a, d = b; ; ) {
      var e = c.return;
      if (null === e) break;
      var f = e.alternate;
      if (null === f) {
        d = e.return;
        if (null !== d) {
          c = d;
          continue;
        }
        break;
      }
      if (e.child === f.child) {
        for (f = e.child; f; ) {
          if (f === c) return Xb(e), a;
          if (f === d) return Xb(e), b;
          f = f.sibling;
        }
        throw Error(p(188));
      }
      if (c.return !== d.return) c = e, d = f;
      else {
        for (var g = false, h = e.child; h; ) {
          if (h === c) {
            g = true;
            c = e;
            d = f;
            break;
          }
          if (h === d) {
            g = true;
            d = e;
            c = f;
            break;
          }
          h = h.sibling;
        }
        if (!g) {
          for (h = f.child; h; ) {
            if (h === c) {
              g = true;
              c = f;
              d = e;
              break;
            }
            if (h === d) {
              g = true;
              d = f;
              c = e;
              break;
            }
            h = h.sibling;
          }
          if (!g) throw Error(p(189));
        }
      }
      if (c.alternate !== d) throw Error(p(190));
    }
    if (3 !== c.tag) throw Error(p(188));
    return c.stateNode.current === c ? a : b;
  }
  function Zb(a) {
    a = Yb(a);
    return null !== a ? $b(a) : null;
  }
  function $b(a) {
    if (5 === a.tag || 6 === a.tag) return a;
    for (a = a.child; null !== a; ) {
      var b = $b(a);
      if (null !== b) return b;
      a = a.sibling;
    }
    return null;
  }
  var ac = ca.unstable_scheduleCallback, bc = ca.unstable_cancelCallback, cc = ca.unstable_shouldYield, dc = ca.unstable_requestPaint, B = ca.unstable_now, ec = ca.unstable_getCurrentPriorityLevel, fc = ca.unstable_ImmediatePriority, gc = ca.unstable_UserBlockingPriority, hc = ca.unstable_NormalPriority, ic = ca.unstable_LowPriority, jc = ca.unstable_IdlePriority, kc = null, lc = null;
  function mc(a) {
    if (lc && "function" === typeof lc.onCommitFiberRoot) try {
      lc.onCommitFiberRoot(kc, a, void 0, 128 === (a.current.flags & 128));
    } catch (b) {
    }
  }
  var oc = Math.clz32 ? Math.clz32 : nc, pc = Math.log, qc = Math.LN2;
  function nc(a) {
    a >>>= 0;
    return 0 === a ? 32 : 31 - (pc(a) / qc | 0) | 0;
  }
  var rc = 64, sc = 4194304;
  function tc(a) {
    switch (a & -a) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return a & 4194240;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return a & 130023424;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 1073741824;
      default:
        return a;
    }
  }
  function uc(a, b) {
    var c = a.pendingLanes;
    if (0 === c) return 0;
    var d = 0, e = a.suspendedLanes, f = a.pingedLanes, g = c & 268435455;
    if (0 !== g) {
      var h = g & ~e;
      0 !== h ? d = tc(h) : (f &= g, 0 !== f && (d = tc(f)));
    } else g = c & ~e, 0 !== g ? d = tc(g) : 0 !== f && (d = tc(f));
    if (0 === d) return 0;
    if (0 !== b && b !== d && 0 === (b & e) && (e = d & -d, f = b & -b, e >= f || 16 === e && 0 !== (f & 4194240))) return b;
    0 !== (d & 4) && (d |= c & 16);
    b = a.entangledLanes;
    if (0 !== b) for (a = a.entanglements, b &= d; 0 < b; ) c = 31 - oc(b), e = 1 << c, d |= a[c], b &= ~e;
    return d;
  }
  function vc(a, b) {
    switch (a) {
      case 1:
      case 2:
      case 4:
        return b + 250;
      case 8:
      case 16:
      case 32:
      case 64:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return b + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
      case 67108864:
        return -1;
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function wc(a, b) {
    for (var c = a.suspendedLanes, d = a.pingedLanes, e = a.expirationTimes, f = a.pendingLanes; 0 < f; ) {
      var g = 31 - oc(f), h = 1 << g, k = e[g];
      if (-1 === k) {
        if (0 === (h & c) || 0 !== (h & d)) e[g] = vc(h, b);
      } else k <= b && (a.expiredLanes |= h);
      f &= ~h;
    }
  }
  function xc(a) {
    a = a.pendingLanes & -1073741825;
    return 0 !== a ? a : a & 1073741824 ? 1073741824 : 0;
  }
  function yc() {
    var a = rc;
    rc <<= 1;
    0 === (rc & 4194240) && (rc = 64);
    return a;
  }
  function zc(a) {
    for (var b = [], c = 0; 31 > c; c++) b.push(a);
    return b;
  }
  function Ac(a, b, c) {
    a.pendingLanes |= b;
    536870912 !== b && (a.suspendedLanes = 0, a.pingedLanes = 0);
    a = a.eventTimes;
    b = 31 - oc(b);
    a[b] = c;
  }
  function Bc(a, b) {
    var c = a.pendingLanes & ~b;
    a.pendingLanes = b;
    a.suspendedLanes = 0;
    a.pingedLanes = 0;
    a.expiredLanes &= b;
    a.mutableReadLanes &= b;
    a.entangledLanes &= b;
    b = a.entanglements;
    var d = a.eventTimes;
    for (a = a.expirationTimes; 0 < c; ) {
      var e = 31 - oc(c), f = 1 << e;
      b[e] = 0;
      d[e] = -1;
      a[e] = -1;
      c &= ~f;
    }
  }
  function Cc(a, b) {
    var c = a.entangledLanes |= b;
    for (a = a.entanglements; c; ) {
      var d = 31 - oc(c), e = 1 << d;
      e & b | a[d] & b && (a[d] |= b);
      c &= ~e;
    }
  }
  var C = 0;
  function Dc(a) {
    a &= -a;
    return 1 < a ? 4 < a ? 0 !== (a & 268435455) ? 16 : 536870912 : 4 : 1;
  }
  var Ec, Fc, Gc, Hc, Ic, Jc = false, Kc = [], Lc = null, Mc = null, Nc = null, Oc = /* @__PURE__ */ new Map(), Pc = /* @__PURE__ */ new Map(), Qc = [], Rc = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");
  function Sc(a, b) {
    switch (a) {
      case "focusin":
      case "focusout":
        Lc = null;
        break;
      case "dragenter":
      case "dragleave":
        Mc = null;
        break;
      case "mouseover":
      case "mouseout":
        Nc = null;
        break;
      case "pointerover":
      case "pointerout":
        Oc.delete(b.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        Pc.delete(b.pointerId);
    }
  }
  function Tc(a, b, c, d, e, f) {
    if (null === a || a.nativeEvent !== f) return a = { blockedOn: b, domEventName: c, eventSystemFlags: d, nativeEvent: f, targetContainers: [e] }, null !== b && (b = Cb(b), null !== b && Fc(b)), a;
    a.eventSystemFlags |= d;
    b = a.targetContainers;
    null !== e && -1 === b.indexOf(e) && b.push(e);
    return a;
  }
  function Uc(a, b, c, d, e) {
    switch (b) {
      case "focusin":
        return Lc = Tc(Lc, a, b, c, d, e), true;
      case "dragenter":
        return Mc = Tc(Mc, a, b, c, d, e), true;
      case "mouseover":
        return Nc = Tc(Nc, a, b, c, d, e), true;
      case "pointerover":
        var f = e.pointerId;
        Oc.set(f, Tc(Oc.get(f) || null, a, b, c, d, e));
        return true;
      case "gotpointercapture":
        return f = e.pointerId, Pc.set(f, Tc(Pc.get(f) || null, a, b, c, d, e)), true;
    }
    return false;
  }
  function Vc(a) {
    var b = Wc(a.target);
    if (null !== b) {
      var c = Vb(b);
      if (null !== c) {
        if (b = c.tag, 13 === b) {
          if (b = Wb(c), null !== b) {
            a.blockedOn = b;
            Ic(a.priority, function() {
              Gc(c);
            });
            return;
          }
        } else if (3 === b && c.stateNode.current.memoizedState.isDehydrated) {
          a.blockedOn = 3 === c.tag ? c.stateNode.containerInfo : null;
          return;
        }
      }
    }
    a.blockedOn = null;
  }
  function Xc(a) {
    if (null !== a.blockedOn) return false;
    for (var b = a.targetContainers; 0 < b.length; ) {
      var c = Yc(a.domEventName, a.eventSystemFlags, b[0], a.nativeEvent);
      if (null === c) {
        c = a.nativeEvent;
        var d = new c.constructor(c.type, c);
        wb = d;
        c.target.dispatchEvent(d);
        wb = null;
      } else return b = Cb(c), null !== b && Fc(b), a.blockedOn = c, false;
      b.shift();
    }
    return true;
  }
  function Zc(a, b, c) {
    Xc(a) && c.delete(b);
  }
  function $c() {
    Jc = false;
    null !== Lc && Xc(Lc) && (Lc = null);
    null !== Mc && Xc(Mc) && (Mc = null);
    null !== Nc && Xc(Nc) && (Nc = null);
    Oc.forEach(Zc);
    Pc.forEach(Zc);
  }
  function ad(a, b) {
    a.blockedOn === b && (a.blockedOn = null, Jc || (Jc = true, ca.unstable_scheduleCallback(ca.unstable_NormalPriority, $c)));
  }
  function bd(a) {
    function b(b2) {
      return ad(b2, a);
    }
    if (0 < Kc.length) {
      ad(Kc[0], a);
      for (var c = 1; c < Kc.length; c++) {
        var d = Kc[c];
        d.blockedOn === a && (d.blockedOn = null);
      }
    }
    null !== Lc && ad(Lc, a);
    null !== Mc && ad(Mc, a);
    null !== Nc && ad(Nc, a);
    Oc.forEach(b);
    Pc.forEach(b);
    for (c = 0; c < Qc.length; c++) d = Qc[c], d.blockedOn === a && (d.blockedOn = null);
    for (; 0 < Qc.length && (c = Qc[0], null === c.blockedOn); ) Vc(c), null === c.blockedOn && Qc.shift();
  }
  var cd = ua.ReactCurrentBatchConfig, dd = true;
  function ed(a, b, c, d) {
    var e = C, f = cd.transition;
    cd.transition = null;
    try {
      C = 1, fd(a, b, c, d);
    } finally {
      C = e, cd.transition = f;
    }
  }
  function gd(a, b, c, d) {
    var e = C, f = cd.transition;
    cd.transition = null;
    try {
      C = 4, fd(a, b, c, d);
    } finally {
      C = e, cd.transition = f;
    }
  }
  function fd(a, b, c, d) {
    if (dd) {
      var e = Yc(a, b, c, d);
      if (null === e) hd(a, b, d, id, c), Sc(a, d);
      else if (Uc(e, a, b, c, d)) d.stopPropagation();
      else if (Sc(a, d), b & 4 && -1 < Rc.indexOf(a)) {
        for (; null !== e; ) {
          var f = Cb(e);
          null !== f && Ec(f);
          f = Yc(a, b, c, d);
          null === f && hd(a, b, d, id, c);
          if (f === e) break;
          e = f;
        }
        null !== e && d.stopPropagation();
      } else hd(a, b, d, null, c);
    }
  }
  var id = null;
  function Yc(a, b, c, d) {
    id = null;
    a = xb(d);
    a = Wc(a);
    if (null !== a) if (b = Vb(a), null === b) a = null;
    else if (c = b.tag, 13 === c) {
      a = Wb(b);
      if (null !== a) return a;
      a = null;
    } else if (3 === c) {
      if (b.stateNode.current.memoizedState.isDehydrated) return 3 === b.tag ? b.stateNode.containerInfo : null;
      a = null;
    } else b !== a && (a = null);
    id = a;
    return null;
  }
  function jd(a) {
    switch (a) {
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "resize":
      case "seeked":
      case "submit":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 1;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "scroll":
      case "toggle":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 4;
      case "message":
        switch (ec()) {
          case fc:
            return 1;
          case gc:
            return 4;
          case hc:
          case ic:
            return 16;
          case jc:
            return 536870912;
          default:
            return 16;
        }
      default:
        return 16;
    }
  }
  var kd = null, ld = null, md = null;
  function nd() {
    if (md) return md;
    var a, b = ld, c = b.length, d, e = "value" in kd ? kd.value : kd.textContent, f = e.length;
    for (a = 0; a < c && b[a] === e[a]; a++) ;
    var g = c - a;
    for (d = 1; d <= g && b[c - d] === e[f - d]; d++) ;
    return md = e.slice(a, 1 < d ? 1 - d : void 0);
  }
  function od(a) {
    var b = a.keyCode;
    "charCode" in a ? (a = a.charCode, 0 === a && 13 === b && (a = 13)) : a = b;
    10 === a && (a = 13);
    return 32 <= a || 13 === a ? a : 0;
  }
  function pd() {
    return true;
  }
  function qd() {
    return false;
  }
  function rd(a) {
    function b(b2, d, e, f, g) {
      this._reactName = b2;
      this._targetInst = e;
      this.type = d;
      this.nativeEvent = f;
      this.target = g;
      this.currentTarget = null;
      for (var c in a) a.hasOwnProperty(c) && (b2 = a[c], this[c] = b2 ? b2(f) : f[c]);
      this.isDefaultPrevented = (null != f.defaultPrevented ? f.defaultPrevented : false === f.returnValue) ? pd : qd;
      this.isPropagationStopped = qd;
      return this;
    }
    A(b.prototype, { preventDefault: function() {
      this.defaultPrevented = true;
      var a2 = this.nativeEvent;
      a2 && (a2.preventDefault ? a2.preventDefault() : "unknown" !== typeof a2.returnValue && (a2.returnValue = false), this.isDefaultPrevented = pd);
    }, stopPropagation: function() {
      var a2 = this.nativeEvent;
      a2 && (a2.stopPropagation ? a2.stopPropagation() : "unknown" !== typeof a2.cancelBubble && (a2.cancelBubble = true), this.isPropagationStopped = pd);
    }, persist: function() {
    }, isPersistent: pd });
    return b;
  }
  var sd = { eventPhase: 0, bubbles: 0, cancelable: 0, timeStamp: function(a) {
    return a.timeStamp || Date.now();
  }, defaultPrevented: 0, isTrusted: 0 }, td = rd(sd), ud = A({}, sd, { view: 0, detail: 0 }), vd = rd(ud), wd, xd, yd, Ad = A({}, ud, { screenX: 0, screenY: 0, clientX: 0, clientY: 0, pageX: 0, pageY: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, getModifierState: zd, button: 0, buttons: 0, relatedTarget: function(a) {
    return void 0 === a.relatedTarget ? a.fromElement === a.srcElement ? a.toElement : a.fromElement : a.relatedTarget;
  }, movementX: function(a) {
    if ("movementX" in a) return a.movementX;
    a !== yd && (yd && "mousemove" === a.type ? (wd = a.screenX - yd.screenX, xd = a.screenY - yd.screenY) : xd = wd = 0, yd = a);
    return wd;
  }, movementY: function(a) {
    return "movementY" in a ? a.movementY : xd;
  } }), Bd = rd(Ad), Cd = A({}, Ad, { dataTransfer: 0 }), Dd = rd(Cd), Ed = A({}, ud, { relatedTarget: 0 }), Fd = rd(Ed), Gd = A({}, sd, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }), Hd = rd(Gd), Id = A({}, sd, { clipboardData: function(a) {
    return "clipboardData" in a ? a.clipboardData : window.clipboardData;
  } }), Jd = rd(Id), Kd = A({}, sd, { data: 0 }), Ld = rd(Kd), Md = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, Nd = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, Od = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
  function Pd(a) {
    var b = this.nativeEvent;
    return b.getModifierState ? b.getModifierState(a) : (a = Od[a]) ? !!b[a] : false;
  }
  function zd() {
    return Pd;
  }
  var Qd = A({}, ud, { key: function(a) {
    if (a.key) {
      var b = Md[a.key] || a.key;
      if ("Unidentified" !== b) return b;
    }
    return "keypress" === a.type ? (a = od(a), 13 === a ? "Enter" : String.fromCharCode(a)) : "keydown" === a.type || "keyup" === a.type ? Nd[a.keyCode] || "Unidentified" : "";
  }, code: 0, location: 0, ctrlKey: 0, shiftKey: 0, altKey: 0, metaKey: 0, repeat: 0, locale: 0, getModifierState: zd, charCode: function(a) {
    return "keypress" === a.type ? od(a) : 0;
  }, keyCode: function(a) {
    return "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
  }, which: function(a) {
    return "keypress" === a.type ? od(a) : "keydown" === a.type || "keyup" === a.type ? a.keyCode : 0;
  } }), Rd = rd(Qd), Sd = A({}, Ad, { pointerId: 0, width: 0, height: 0, pressure: 0, tangentialPressure: 0, tiltX: 0, tiltY: 0, twist: 0, pointerType: 0, isPrimary: 0 }), Td = rd(Sd), Ud = A({}, ud, { touches: 0, targetTouches: 0, changedTouches: 0, altKey: 0, metaKey: 0, ctrlKey: 0, shiftKey: 0, getModifierState: zd }), Vd = rd(Ud), Wd = A({}, sd, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }), Xd = rd(Wd), Yd = A({}, Ad, {
    deltaX: function(a) {
      return "deltaX" in a ? a.deltaX : "wheelDeltaX" in a ? -a.wheelDeltaX : 0;
    },
    deltaY: function(a) {
      return "deltaY" in a ? a.deltaY : "wheelDeltaY" in a ? -a.wheelDeltaY : "wheelDelta" in a ? -a.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  }), Zd = rd(Yd), $d = [9, 13, 27, 32], ae = ia && "CompositionEvent" in window, be = null;
  ia && "documentMode" in document && (be = document.documentMode);
  var ce = ia && "TextEvent" in window && !be, de = ia && (!ae || be && 8 < be && 11 >= be), ee = String.fromCharCode(32), fe = false;
  function ge(a, b) {
    switch (a) {
      case "keyup":
        return -1 !== $d.indexOf(b.keyCode);
      case "keydown":
        return 229 !== b.keyCode;
      case "keypress":
      case "mousedown":
      case "focusout":
        return true;
      default:
        return false;
    }
  }
  function he(a) {
    a = a.detail;
    return "object" === typeof a && "data" in a ? a.data : null;
  }
  var ie = false;
  function je(a, b) {
    switch (a) {
      case "compositionend":
        return he(b);
      case "keypress":
        if (32 !== b.which) return null;
        fe = true;
        return ee;
      case "textInput":
        return a = b.data, a === ee && fe ? null : a;
      default:
        return null;
    }
  }
  function ke(a, b) {
    if (ie) return "compositionend" === a || !ae && ge(a, b) ? (a = nd(), md = ld = kd = null, ie = false, a) : null;
    switch (a) {
      case "paste":
        return null;
      case "keypress":
        if (!(b.ctrlKey || b.altKey || b.metaKey) || b.ctrlKey && b.altKey) {
          if (b.char && 1 < b.char.length) return b.char;
          if (b.which) return String.fromCharCode(b.which);
        }
        return null;
      case "compositionend":
        return de && "ko" !== b.locale ? null : b.data;
      default:
        return null;
    }
  }
  var le = { color: true, date: true, datetime: true, "datetime-local": true, email: true, month: true, number: true, password: true, range: true, search: true, tel: true, text: true, time: true, url: true, week: true };
  function me(a) {
    var b = a && a.nodeName && a.nodeName.toLowerCase();
    return "input" === b ? !!le[a.type] : "textarea" === b ? true : false;
  }
  function ne(a, b, c, d) {
    Eb(d);
    b = oe(b, "onChange");
    0 < b.length && (c = new td("onChange", "change", null, c, d), a.push({ event: c, listeners: b }));
  }
  var pe = null, qe = null;
  function re(a) {
    se(a, 0);
  }
  function te(a) {
    var b = ue(a);
    if (Wa(b)) return a;
  }
  function ve(a, b) {
    if ("change" === a) return b;
  }
  var we = false;
  if (ia) {
    var xe;
    if (ia) {
      var ye = "oninput" in document;
      if (!ye) {
        var ze = document.createElement("div");
        ze.setAttribute("oninput", "return;");
        ye = "function" === typeof ze.oninput;
      }
      xe = ye;
    } else xe = false;
    we = xe && (!document.documentMode || 9 < document.documentMode);
  }
  function Ae() {
    pe && (pe.detachEvent("onpropertychange", Be), qe = pe = null);
  }
  function Be(a) {
    if ("value" === a.propertyName && te(qe)) {
      var b = [];
      ne(b, qe, a, xb(a));
      Jb(re, b);
    }
  }
  function Ce(a, b, c) {
    "focusin" === a ? (Ae(), pe = b, qe = c, pe.attachEvent("onpropertychange", Be)) : "focusout" === a && Ae();
  }
  function De(a) {
    if ("selectionchange" === a || "keyup" === a || "keydown" === a) return te(qe);
  }
  function Ee(a, b) {
    if ("click" === a) return te(b);
  }
  function Fe(a, b) {
    if ("input" === a || "change" === a) return te(b);
  }
  function Ge(a, b) {
    return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
  }
  var He = "function" === typeof Object.is ? Object.is : Ge;
  function Ie(a, b) {
    if (He(a, b)) return true;
    if ("object" !== typeof a || null === a || "object" !== typeof b || null === b) return false;
    var c = Object.keys(a), d = Object.keys(b);
    if (c.length !== d.length) return false;
    for (d = 0; d < c.length; d++) {
      var e = c[d];
      if (!ja.call(b, e) || !He(a[e], b[e])) return false;
    }
    return true;
  }
  function Je(a) {
    for (; a && a.firstChild; ) a = a.firstChild;
    return a;
  }
  function Ke(a, b) {
    var c = Je(a);
    a = 0;
    for (var d; c; ) {
      if (3 === c.nodeType) {
        d = a + c.textContent.length;
        if (a <= b && d >= b) return { node: c, offset: b - a };
        a = d;
      }
      a: {
        for (; c; ) {
          if (c.nextSibling) {
            c = c.nextSibling;
            break a;
          }
          c = c.parentNode;
        }
        c = void 0;
      }
      c = Je(c);
    }
  }
  function Le(a, b) {
    return a && b ? a === b ? true : a && 3 === a.nodeType ? false : b && 3 === b.nodeType ? Le(a, b.parentNode) : "contains" in a ? a.contains(b) : a.compareDocumentPosition ? !!(a.compareDocumentPosition(b) & 16) : false : false;
  }
  function Me() {
    for (var a = window, b = Xa(); b instanceof a.HTMLIFrameElement; ) {
      try {
        var c = "string" === typeof b.contentWindow.location.href;
      } catch (d) {
        c = false;
      }
      if (c) a = b.contentWindow;
      else break;
      b = Xa(a.document);
    }
    return b;
  }
  function Ne(a) {
    var b = a && a.nodeName && a.nodeName.toLowerCase();
    return b && ("input" === b && ("text" === a.type || "search" === a.type || "tel" === a.type || "url" === a.type || "password" === a.type) || "textarea" === b || "true" === a.contentEditable);
  }
  function Oe(a) {
    var b = Me(), c = a.focusedElem, d = a.selectionRange;
    if (b !== c && c && c.ownerDocument && Le(c.ownerDocument.documentElement, c)) {
      if (null !== d && Ne(c)) {
        if (b = d.start, a = d.end, void 0 === a && (a = b), "selectionStart" in c) c.selectionStart = b, c.selectionEnd = Math.min(a, c.value.length);
        else if (a = (b = c.ownerDocument || document) && b.defaultView || window, a.getSelection) {
          a = a.getSelection();
          var e = c.textContent.length, f = Math.min(d.start, e);
          d = void 0 === d.end ? f : Math.min(d.end, e);
          !a.extend && f > d && (e = d, d = f, f = e);
          e = Ke(c, f);
          var g = Ke(
            c,
            d
          );
          e && g && (1 !== a.rangeCount || a.anchorNode !== e.node || a.anchorOffset !== e.offset || a.focusNode !== g.node || a.focusOffset !== g.offset) && (b = b.createRange(), b.setStart(e.node, e.offset), a.removeAllRanges(), f > d ? (a.addRange(b), a.extend(g.node, g.offset)) : (b.setEnd(g.node, g.offset), a.addRange(b)));
        }
      }
      b = [];
      for (a = c; a = a.parentNode; ) 1 === a.nodeType && b.push({ element: a, left: a.scrollLeft, top: a.scrollTop });
      "function" === typeof c.focus && c.focus();
      for (c = 0; c < b.length; c++) a = b[c], a.element.scrollLeft = a.left, a.element.scrollTop = a.top;
    }
  }
  var Pe = ia && "documentMode" in document && 11 >= document.documentMode, Qe = null, Re = null, Se = null, Te = false;
  function Ue(a, b, c) {
    var d = c.window === c ? c.document : 9 === c.nodeType ? c : c.ownerDocument;
    Te || null == Qe || Qe !== Xa(d) || (d = Qe, "selectionStart" in d && Ne(d) ? d = { start: d.selectionStart, end: d.selectionEnd } : (d = (d.ownerDocument && d.ownerDocument.defaultView || window).getSelection(), d = { anchorNode: d.anchorNode, anchorOffset: d.anchorOffset, focusNode: d.focusNode, focusOffset: d.focusOffset }), Se && Ie(Se, d) || (Se = d, d = oe(Re, "onSelect"), 0 < d.length && (b = new td("onSelect", "select", null, b, c), a.push({ event: b, listeners: d }), b.target = Qe)));
  }
  function Ve(a, b) {
    var c = {};
    c[a.toLowerCase()] = b.toLowerCase();
    c["Webkit" + a] = "webkit" + b;
    c["Moz" + a] = "moz" + b;
    return c;
  }
  var We = { animationend: Ve("Animation", "AnimationEnd"), animationiteration: Ve("Animation", "AnimationIteration"), animationstart: Ve("Animation", "AnimationStart"), transitionend: Ve("Transition", "TransitionEnd") }, Xe = {}, Ye = {};
  ia && (Ye = document.createElement("div").style, "AnimationEvent" in window || (delete We.animationend.animation, delete We.animationiteration.animation, delete We.animationstart.animation), "TransitionEvent" in window || delete We.transitionend.transition);
  function Ze(a) {
    if (Xe[a]) return Xe[a];
    if (!We[a]) return a;
    var b = We[a], c;
    for (c in b) if (b.hasOwnProperty(c) && c in Ye) return Xe[a] = b[c];
    return a;
  }
  var $e = Ze("animationend"), af = Ze("animationiteration"), bf = Ze("animationstart"), cf = Ze("transitionend"), df = /* @__PURE__ */ new Map(), ef = "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  function ff(a, b) {
    df.set(a, b);
    fa(b, [a]);
  }
  for (var gf = 0; gf < ef.length; gf++) {
    var hf = ef[gf], jf = hf.toLowerCase(), kf = hf[0].toUpperCase() + hf.slice(1);
    ff(jf, "on" + kf);
  }
  ff($e, "onAnimationEnd");
  ff(af, "onAnimationIteration");
  ff(bf, "onAnimationStart");
  ff("dblclick", "onDoubleClick");
  ff("focusin", "onFocus");
  ff("focusout", "onBlur");
  ff(cf, "onTransitionEnd");
  ha("onMouseEnter", ["mouseout", "mouseover"]);
  ha("onMouseLeave", ["mouseout", "mouseover"]);
  ha("onPointerEnter", ["pointerout", "pointerover"]);
  ha("onPointerLeave", ["pointerout", "pointerover"]);
  fa("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
  fa("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
  fa("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]);
  fa("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
  fa("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
  fa("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var lf = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), mf = new Set("cancel close invalid load scroll toggle".split(" ").concat(lf));
  function nf(a, b, c) {
    var d = a.type || "unknown-event";
    a.currentTarget = c;
    Ub(d, b, void 0, a);
    a.currentTarget = null;
  }
  function se(a, b) {
    b = 0 !== (b & 4);
    for (var c = 0; c < a.length; c++) {
      var d = a[c], e = d.event;
      d = d.listeners;
      a: {
        var f = void 0;
        if (b) for (var g = d.length - 1; 0 <= g; g--) {
          var h = d[g], k = h.instance, l = h.currentTarget;
          h = h.listener;
          if (k !== f && e.isPropagationStopped()) break a;
          nf(e, h, l);
          f = k;
        }
        else for (g = 0; g < d.length; g++) {
          h = d[g];
          k = h.instance;
          l = h.currentTarget;
          h = h.listener;
          if (k !== f && e.isPropagationStopped()) break a;
          nf(e, h, l);
          f = k;
        }
      }
    }
    if (Qb) throw a = Rb, Qb = false, Rb = null, a;
  }
  function D(a, b) {
    var c = b[of];
    void 0 === c && (c = b[of] = /* @__PURE__ */ new Set());
    var d = a + "__bubble";
    c.has(d) || (pf(b, a, 2, false), c.add(d));
  }
  function qf(a, b, c) {
    var d = 0;
    b && (d |= 4);
    pf(c, a, d, b);
  }
  var rf = "_reactListening" + Math.random().toString(36).slice(2);
  function sf(a) {
    if (!a[rf]) {
      a[rf] = true;
      da.forEach(function(b2) {
        "selectionchange" !== b2 && (mf.has(b2) || qf(b2, false, a), qf(b2, true, a));
      });
      var b = 9 === a.nodeType ? a : a.ownerDocument;
      null === b || b[rf] || (b[rf] = true, qf("selectionchange", false, b));
    }
  }
  function pf(a, b, c, d) {
    switch (jd(b)) {
      case 1:
        var e = ed;
        break;
      case 4:
        e = gd;
        break;
      default:
        e = fd;
    }
    c = e.bind(null, b, c, a);
    e = void 0;
    !Lb || "touchstart" !== b && "touchmove" !== b && "wheel" !== b || (e = true);
    d ? void 0 !== e ? a.addEventListener(b, c, { capture: true, passive: e }) : a.addEventListener(b, c, true) : void 0 !== e ? a.addEventListener(b, c, { passive: e }) : a.addEventListener(b, c, false);
  }
  function hd(a, b, c, d, e) {
    var f = d;
    if (0 === (b & 1) && 0 === (b & 2) && null !== d) a: for (; ; ) {
      if (null === d) return;
      var g = d.tag;
      if (3 === g || 4 === g) {
        var h = d.stateNode.containerInfo;
        if (h === e || 8 === h.nodeType && h.parentNode === e) break;
        if (4 === g) for (g = d.return; null !== g; ) {
          var k = g.tag;
          if (3 === k || 4 === k) {
            if (k = g.stateNode.containerInfo, k === e || 8 === k.nodeType && k.parentNode === e) return;
          }
          g = g.return;
        }
        for (; null !== h; ) {
          g = Wc(h);
          if (null === g) return;
          k = g.tag;
          if (5 === k || 6 === k) {
            d = f = g;
            continue a;
          }
          h = h.parentNode;
        }
      }
      d = d.return;
    }
    Jb(function() {
      var d2 = f, e2 = xb(c), g2 = [];
      a: {
        var h2 = df.get(a);
        if (void 0 !== h2) {
          var k2 = td, n = a;
          switch (a) {
            case "keypress":
              if (0 === od(c)) break a;
            case "keydown":
            case "keyup":
              k2 = Rd;
              break;
            case "focusin":
              n = "focus";
              k2 = Fd;
              break;
            case "focusout":
              n = "blur";
              k2 = Fd;
              break;
            case "beforeblur":
            case "afterblur":
              k2 = Fd;
              break;
            case "click":
              if (2 === c.button) break a;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              k2 = Bd;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              k2 = Dd;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              k2 = Vd;
              break;
            case $e:
            case af:
            case bf:
              k2 = Hd;
              break;
            case cf:
              k2 = Xd;
              break;
            case "scroll":
              k2 = vd;
              break;
            case "wheel":
              k2 = Zd;
              break;
            case "copy":
            case "cut":
            case "paste":
              k2 = Jd;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              k2 = Td;
          }
          var t = 0 !== (b & 4), J = !t && "scroll" === a, x = t ? null !== h2 ? h2 + "Capture" : null : h2;
          t = [];
          for (var w = d2, u; null !== w; ) {
            u = w;
            var F = u.stateNode;
            5 === u.tag && null !== F && (u = F, null !== x && (F = Kb(w, x), null != F && t.push(tf(w, F, u))));
            if (J) break;
            w = w.return;
          }
          0 < t.length && (h2 = new k2(h2, n, null, c, e2), g2.push({ event: h2, listeners: t }));
        }
      }
      if (0 === (b & 7)) {
        a: {
          h2 = "mouseover" === a || "pointerover" === a;
          k2 = "mouseout" === a || "pointerout" === a;
          if (h2 && c !== wb && (n = c.relatedTarget || c.fromElement) && (Wc(n) || n[uf])) break a;
          if (k2 || h2) {
            h2 = e2.window === e2 ? e2 : (h2 = e2.ownerDocument) ? h2.defaultView || h2.parentWindow : window;
            if (k2) {
              if (n = c.relatedTarget || c.toElement, k2 = d2, n = n ? Wc(n) : null, null !== n && (J = Vb(n), n !== J || 5 !== n.tag && 6 !== n.tag)) n = null;
            } else k2 = null, n = d2;
            if (k2 !== n) {
              t = Bd;
              F = "onMouseLeave";
              x = "onMouseEnter";
              w = "mouse";
              if ("pointerout" === a || "pointerover" === a) t = Td, F = "onPointerLeave", x = "onPointerEnter", w = "pointer";
              J = null == k2 ? h2 : ue(k2);
              u = null == n ? h2 : ue(n);
              h2 = new t(F, w + "leave", k2, c, e2);
              h2.target = J;
              h2.relatedTarget = u;
              F = null;
              Wc(e2) === d2 && (t = new t(x, w + "enter", n, c, e2), t.target = u, t.relatedTarget = J, F = t);
              J = F;
              if (k2 && n) b: {
                t = k2;
                x = n;
                w = 0;
                for (u = t; u; u = vf(u)) w++;
                u = 0;
                for (F = x; F; F = vf(F)) u++;
                for (; 0 < w - u; ) t = vf(t), w--;
                for (; 0 < u - w; ) x = vf(x), u--;
                for (; w--; ) {
                  if (t === x || null !== x && t === x.alternate) break b;
                  t = vf(t);
                  x = vf(x);
                }
                t = null;
              }
              else t = null;
              null !== k2 && wf(g2, h2, k2, t, false);
              null !== n && null !== J && wf(g2, J, n, t, true);
            }
          }
        }
        a: {
          h2 = d2 ? ue(d2) : window;
          k2 = h2.nodeName && h2.nodeName.toLowerCase();
          if ("select" === k2 || "input" === k2 && "file" === h2.type) var na = ve;
          else if (me(h2)) if (we) na = Fe;
          else {
            na = De;
            var xa = Ce;
          }
          else (k2 = h2.nodeName) && "input" === k2.toLowerCase() && ("checkbox" === h2.type || "radio" === h2.type) && (na = Ee);
          if (na && (na = na(a, d2))) {
            ne(g2, na, c, e2);
            break a;
          }
          xa && xa(a, h2, d2);
          "focusout" === a && (xa = h2._wrapperState) && xa.controlled && "number" === h2.type && cb(h2, "number", h2.value);
        }
        xa = d2 ? ue(d2) : window;
        switch (a) {
          case "focusin":
            if (me(xa) || "true" === xa.contentEditable) Qe = xa, Re = d2, Se = null;
            break;
          case "focusout":
            Se = Re = Qe = null;
            break;
          case "mousedown":
            Te = true;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            Te = false;
            Ue(g2, c, e2);
            break;
          case "selectionchange":
            if (Pe) break;
          case "keydown":
          case "keyup":
            Ue(g2, c, e2);
        }
        var $a;
        if (ae) b: {
          switch (a) {
            case "compositionstart":
              var ba = "onCompositionStart";
              break b;
            case "compositionend":
              ba = "onCompositionEnd";
              break b;
            case "compositionupdate":
              ba = "onCompositionUpdate";
              break b;
          }
          ba = void 0;
        }
        else ie ? ge(a, c) && (ba = "onCompositionEnd") : "keydown" === a && 229 === c.keyCode && (ba = "onCompositionStart");
        ba && (de && "ko" !== c.locale && (ie || "onCompositionStart" !== ba ? "onCompositionEnd" === ba && ie && ($a = nd()) : (kd = e2, ld = "value" in kd ? kd.value : kd.textContent, ie = true)), xa = oe(d2, ba), 0 < xa.length && (ba = new Ld(ba, a, null, c, e2), g2.push({ event: ba, listeners: xa }), $a ? ba.data = $a : ($a = he(c), null !== $a && (ba.data = $a))));
        if ($a = ce ? je(a, c) : ke(a, c)) d2 = oe(d2, "onBeforeInput"), 0 < d2.length && (e2 = new Ld("onBeforeInput", "beforeinput", null, c, e2), g2.push({ event: e2, listeners: d2 }), e2.data = $a);
      }
      se(g2, b);
    });
  }
  function tf(a, b, c) {
    return { instance: a, listener: b, currentTarget: c };
  }
  function oe(a, b) {
    for (var c = b + "Capture", d = []; null !== a; ) {
      var e = a, f = e.stateNode;
      5 === e.tag && null !== f && (e = f, f = Kb(a, c), null != f && d.unshift(tf(a, f, e)), f = Kb(a, b), null != f && d.push(tf(a, f, e)));
      a = a.return;
    }
    return d;
  }
  function vf(a) {
    if (null === a) return null;
    do
      a = a.return;
    while (a && 5 !== a.tag);
    return a ? a : null;
  }
  function wf(a, b, c, d, e) {
    for (var f = b._reactName, g = []; null !== c && c !== d; ) {
      var h = c, k = h.alternate, l = h.stateNode;
      if (null !== k && k === d) break;
      5 === h.tag && null !== l && (h = l, e ? (k = Kb(c, f), null != k && g.unshift(tf(c, k, h))) : e || (k = Kb(c, f), null != k && g.push(tf(c, k, h))));
      c = c.return;
    }
    0 !== g.length && a.push({ event: b, listeners: g });
  }
  var xf = /\r\n?/g, yf = /\u0000|\uFFFD/g;
  function zf(a) {
    return ("string" === typeof a ? a : "" + a).replace(xf, "\n").replace(yf, "");
  }
  function Af(a, b, c) {
    b = zf(b);
    if (zf(a) !== b && c) throw Error(p(425));
  }
  function Bf() {
  }
  var Cf = null, Df = null;
  function Ef(a, b) {
    return "textarea" === a || "noscript" === a || "string" === typeof b.children || "number" === typeof b.children || "object" === typeof b.dangerouslySetInnerHTML && null !== b.dangerouslySetInnerHTML && null != b.dangerouslySetInnerHTML.__html;
  }
  var Ff = "function" === typeof setTimeout ? setTimeout : void 0, Gf = "function" === typeof clearTimeout ? clearTimeout : void 0, Hf = "function" === typeof Promise ? Promise : void 0, Jf = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof Hf ? function(a) {
    return Hf.resolve(null).then(a).catch(If);
  } : Ff;
  function If(a) {
    setTimeout(function() {
      throw a;
    });
  }
  function Kf(a, b) {
    var c = b, d = 0;
    do {
      var e = c.nextSibling;
      a.removeChild(c);
      if (e && 8 === e.nodeType) if (c = e.data, "/$" === c) {
        if (0 === d) {
          a.removeChild(e);
          bd(b);
          return;
        }
        d--;
      } else "$" !== c && "$?" !== c && "$!" !== c || d++;
      c = e;
    } while (c);
    bd(b);
  }
  function Lf(a) {
    for (; null != a; a = a.nextSibling) {
      var b = a.nodeType;
      if (1 === b || 3 === b) break;
      if (8 === b) {
        b = a.data;
        if ("$" === b || "$!" === b || "$?" === b) break;
        if ("/$" === b) return null;
      }
    }
    return a;
  }
  function Mf(a) {
    a = a.previousSibling;
    for (var b = 0; a; ) {
      if (8 === a.nodeType) {
        var c = a.data;
        if ("$" === c || "$!" === c || "$?" === c) {
          if (0 === b) return a;
          b--;
        } else "/$" === c && b++;
      }
      a = a.previousSibling;
    }
    return null;
  }
  var Nf = Math.random().toString(36).slice(2), Of = "__reactFiber$" + Nf, Pf = "__reactProps$" + Nf, uf = "__reactContainer$" + Nf, of = "__reactEvents$" + Nf, Qf = "__reactListeners$" + Nf, Rf = "__reactHandles$" + Nf;
  function Wc(a) {
    var b = a[Of];
    if (b) return b;
    for (var c = a.parentNode; c; ) {
      if (b = c[uf] || c[Of]) {
        c = b.alternate;
        if (null !== b.child || null !== c && null !== c.child) for (a = Mf(a); null !== a; ) {
          if (c = a[Of]) return c;
          a = Mf(a);
        }
        return b;
      }
      a = c;
      c = a.parentNode;
    }
    return null;
  }
  function Cb(a) {
    a = a[Of] || a[uf];
    return !a || 5 !== a.tag && 6 !== a.tag && 13 !== a.tag && 3 !== a.tag ? null : a;
  }
  function ue(a) {
    if (5 === a.tag || 6 === a.tag) return a.stateNode;
    throw Error(p(33));
  }
  function Db(a) {
    return a[Pf] || null;
  }
  var Sf = [], Tf = -1;
  function Uf(a) {
    return { current: a };
  }
  function E(a) {
    0 > Tf || (a.current = Sf[Tf], Sf[Tf] = null, Tf--);
  }
  function G(a, b) {
    Tf++;
    Sf[Tf] = a.current;
    a.current = b;
  }
  var Vf = {}, H = Uf(Vf), Wf = Uf(false), Xf = Vf;
  function Yf(a, b) {
    var c = a.type.contextTypes;
    if (!c) return Vf;
    var d = a.stateNode;
    if (d && d.__reactInternalMemoizedUnmaskedChildContext === b) return d.__reactInternalMemoizedMaskedChildContext;
    var e = {}, f;
    for (f in c) e[f] = b[f];
    d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = b, a.__reactInternalMemoizedMaskedChildContext = e);
    return e;
  }
  function Zf(a) {
    a = a.childContextTypes;
    return null !== a && void 0 !== a;
  }
  function $f() {
    E(Wf);
    E(H);
  }
  function ag(a, b, c) {
    if (H.current !== Vf) throw Error(p(168));
    G(H, b);
    G(Wf, c);
  }
  function bg(a, b, c) {
    var d = a.stateNode;
    b = b.childContextTypes;
    if ("function" !== typeof d.getChildContext) return c;
    d = d.getChildContext();
    for (var e in d) if (!(e in b)) throw Error(p(108, Ra(a) || "Unknown", e));
    return A({}, c, d);
  }
  function cg(a) {
    a = (a = a.stateNode) && a.__reactInternalMemoizedMergedChildContext || Vf;
    Xf = H.current;
    G(H, a);
    G(Wf, Wf.current);
    return true;
  }
  function dg(a, b, c) {
    var d = a.stateNode;
    if (!d) throw Error(p(169));
    c ? (a = bg(a, b, Xf), d.__reactInternalMemoizedMergedChildContext = a, E(Wf), E(H), G(H, a)) : E(Wf);
    G(Wf, c);
  }
  var eg = null, fg = false, gg = false;
  function hg(a) {
    null === eg ? eg = [a] : eg.push(a);
  }
  function ig(a) {
    fg = true;
    hg(a);
  }
  function jg() {
    if (!gg && null !== eg) {
      gg = true;
      var a = 0, b = C;
      try {
        var c = eg;
        for (C = 1; a < c.length; a++) {
          var d = c[a];
          do
            d = d(true);
          while (null !== d);
        }
        eg = null;
        fg = false;
      } catch (e) {
        throw null !== eg && (eg = eg.slice(a + 1)), ac(fc, jg), e;
      } finally {
        C = b, gg = false;
      }
    }
    return null;
  }
  var kg = [], lg = 0, mg = null, ng = 0, og = [], pg = 0, qg = null, rg = 1, sg = "";
  function tg(a, b) {
    kg[lg++] = ng;
    kg[lg++] = mg;
    mg = a;
    ng = b;
  }
  function ug(a, b, c) {
    og[pg++] = rg;
    og[pg++] = sg;
    og[pg++] = qg;
    qg = a;
    var d = rg;
    a = sg;
    var e = 32 - oc(d) - 1;
    d &= ~(1 << e);
    c += 1;
    var f = 32 - oc(b) + e;
    if (30 < f) {
      var g = e - e % 5;
      f = (d & (1 << g) - 1).toString(32);
      d >>= g;
      e -= g;
      rg = 1 << 32 - oc(b) + e | c << e | d;
      sg = f + a;
    } else rg = 1 << f | c << e | d, sg = a;
  }
  function vg(a) {
    null !== a.return && (tg(a, 1), ug(a, 1, 0));
  }
  function wg(a) {
    for (; a === mg; ) mg = kg[--lg], kg[lg] = null, ng = kg[--lg], kg[lg] = null;
    for (; a === qg; ) qg = og[--pg], og[pg] = null, sg = og[--pg], og[pg] = null, rg = og[--pg], og[pg] = null;
  }
  var xg = null, yg = null, I = false, zg = null;
  function Ag(a, b) {
    var c = Bg(5, null, null, 0);
    c.elementType = "DELETED";
    c.stateNode = b;
    c.return = a;
    b = a.deletions;
    null === b ? (a.deletions = [c], a.flags |= 16) : b.push(c);
  }
  function Cg(a, b) {
    switch (a.tag) {
      case 5:
        var c = a.type;
        b = 1 !== b.nodeType || c.toLowerCase() !== b.nodeName.toLowerCase() ? null : b;
        return null !== b ? (a.stateNode = b, xg = a, yg = Lf(b.firstChild), true) : false;
      case 6:
        return b = "" === a.pendingProps || 3 !== b.nodeType ? null : b, null !== b ? (a.stateNode = b, xg = a, yg = null, true) : false;
      case 13:
        return b = 8 !== b.nodeType ? null : b, null !== b ? (c = null !== qg ? { id: rg, overflow: sg } : null, a.memoizedState = { dehydrated: b, treeContext: c, retryLane: 1073741824 }, c = Bg(18, null, null, 0), c.stateNode = b, c.return = a, a.child = c, xg = a, yg = null, true) : false;
      default:
        return false;
    }
  }
  function Dg(a) {
    return 0 !== (a.mode & 1) && 0 === (a.flags & 128);
  }
  function Eg(a) {
    if (I) {
      var b = yg;
      if (b) {
        var c = b;
        if (!Cg(a, b)) {
          if (Dg(a)) throw Error(p(418));
          b = Lf(c.nextSibling);
          var d = xg;
          b && Cg(a, b) ? Ag(d, c) : (a.flags = a.flags & -4097 | 2, I = false, xg = a);
        }
      } else {
        if (Dg(a)) throw Error(p(418));
        a.flags = a.flags & -4097 | 2;
        I = false;
        xg = a;
      }
    }
  }
  function Fg(a) {
    for (a = a.return; null !== a && 5 !== a.tag && 3 !== a.tag && 13 !== a.tag; ) a = a.return;
    xg = a;
  }
  function Gg(a) {
    if (a !== xg) return false;
    if (!I) return Fg(a), I = true, false;
    var b;
    (b = 3 !== a.tag) && !(b = 5 !== a.tag) && (b = a.type, b = "head" !== b && "body" !== b && !Ef(a.type, a.memoizedProps));
    if (b && (b = yg)) {
      if (Dg(a)) throw Hg(), Error(p(418));
      for (; b; ) Ag(a, b), b = Lf(b.nextSibling);
    }
    Fg(a);
    if (13 === a.tag) {
      a = a.memoizedState;
      a = null !== a ? a.dehydrated : null;
      if (!a) throw Error(p(317));
      a: {
        a = a.nextSibling;
        for (b = 0; a; ) {
          if (8 === a.nodeType) {
            var c = a.data;
            if ("/$" === c) {
              if (0 === b) {
                yg = Lf(a.nextSibling);
                break a;
              }
              b--;
            } else "$" !== c && "$!" !== c && "$?" !== c || b++;
          }
          a = a.nextSibling;
        }
        yg = null;
      }
    } else yg = xg ? Lf(a.stateNode.nextSibling) : null;
    return true;
  }
  function Hg() {
    for (var a = yg; a; ) a = Lf(a.nextSibling);
  }
  function Ig() {
    yg = xg = null;
    I = false;
  }
  function Jg(a) {
    null === zg ? zg = [a] : zg.push(a);
  }
  var Kg = ua.ReactCurrentBatchConfig;
  function Lg(a, b, c) {
    a = c.ref;
    if (null !== a && "function" !== typeof a && "object" !== typeof a) {
      if (c._owner) {
        c = c._owner;
        if (c) {
          if (1 !== c.tag) throw Error(p(309));
          var d = c.stateNode;
        }
        if (!d) throw Error(p(147, a));
        var e = d, f = "" + a;
        if (null !== b && null !== b.ref && "function" === typeof b.ref && b.ref._stringRef === f) return b.ref;
        b = function(a2) {
          var b2 = e.refs;
          null === a2 ? delete b2[f] : b2[f] = a2;
        };
        b._stringRef = f;
        return b;
      }
      if ("string" !== typeof a) throw Error(p(284));
      if (!c._owner) throw Error(p(290, a));
    }
    return a;
  }
  function Mg(a, b) {
    a = Object.prototype.toString.call(b);
    throw Error(p(31, "[object Object]" === a ? "object with keys {" + Object.keys(b).join(", ") + "}" : a));
  }
  function Ng(a) {
    var b = a._init;
    return b(a._payload);
  }
  function Og(a) {
    function b(b2, c2) {
      if (a) {
        var d2 = b2.deletions;
        null === d2 ? (b2.deletions = [c2], b2.flags |= 16) : d2.push(c2);
      }
    }
    function c(c2, d2) {
      if (!a) return null;
      for (; null !== d2; ) b(c2, d2), d2 = d2.sibling;
      return null;
    }
    function d(a2, b2) {
      for (a2 = /* @__PURE__ */ new Map(); null !== b2; ) null !== b2.key ? a2.set(b2.key, b2) : a2.set(b2.index, b2), b2 = b2.sibling;
      return a2;
    }
    function e(a2, b2) {
      a2 = Pg(a2, b2);
      a2.index = 0;
      a2.sibling = null;
      return a2;
    }
    function f(b2, c2, d2) {
      b2.index = d2;
      if (!a) return b2.flags |= 1048576, c2;
      d2 = b2.alternate;
      if (null !== d2) return d2 = d2.index, d2 < c2 ? (b2.flags |= 2, c2) : d2;
      b2.flags |= 2;
      return c2;
    }
    function g(b2) {
      a && null === b2.alternate && (b2.flags |= 2);
      return b2;
    }
    function h(a2, b2, c2, d2) {
      if (null === b2 || 6 !== b2.tag) return b2 = Qg(c2, a2.mode, d2), b2.return = a2, b2;
      b2 = e(b2, c2);
      b2.return = a2;
      return b2;
    }
    function k(a2, b2, c2, d2) {
      var f2 = c2.type;
      if (f2 === ya) return m(a2, b2, c2.props.children, d2, c2.key);
      if (null !== b2 && (b2.elementType === f2 || "object" === typeof f2 && null !== f2 && f2.$$typeof === Ha && Ng(f2) === b2.type)) return d2 = e(b2, c2.props), d2.ref = Lg(a2, b2, c2), d2.return = a2, d2;
      d2 = Rg(c2.type, c2.key, c2.props, null, a2.mode, d2);
      d2.ref = Lg(a2, b2, c2);
      d2.return = a2;
      return d2;
    }
    function l(a2, b2, c2, d2) {
      if (null === b2 || 4 !== b2.tag || b2.stateNode.containerInfo !== c2.containerInfo || b2.stateNode.implementation !== c2.implementation) return b2 = Sg(c2, a2.mode, d2), b2.return = a2, b2;
      b2 = e(b2, c2.children || []);
      b2.return = a2;
      return b2;
    }
    function m(a2, b2, c2, d2, f2) {
      if (null === b2 || 7 !== b2.tag) return b2 = Tg(c2, a2.mode, d2, f2), b2.return = a2, b2;
      b2 = e(b2, c2);
      b2.return = a2;
      return b2;
    }
    function q(a2, b2, c2) {
      if ("string" === typeof b2 && "" !== b2 || "number" === typeof b2) return b2 = Qg("" + b2, a2.mode, c2), b2.return = a2, b2;
      if ("object" === typeof b2 && null !== b2) {
        switch (b2.$$typeof) {
          case va:
            return c2 = Rg(b2.type, b2.key, b2.props, null, a2.mode, c2), c2.ref = Lg(a2, null, b2), c2.return = a2, c2;
          case wa:
            return b2 = Sg(b2, a2.mode, c2), b2.return = a2, b2;
          case Ha:
            var d2 = b2._init;
            return q(a2, d2(b2._payload), c2);
        }
        if (eb(b2) || Ka(b2)) return b2 = Tg(b2, a2.mode, c2, null), b2.return = a2, b2;
        Mg(a2, b2);
      }
      return null;
    }
    function r(a2, b2, c2, d2) {
      var e2 = null !== b2 ? b2.key : null;
      if ("string" === typeof c2 && "" !== c2 || "number" === typeof c2) return null !== e2 ? null : h(a2, b2, "" + c2, d2);
      if ("object" === typeof c2 && null !== c2) {
        switch (c2.$$typeof) {
          case va:
            return c2.key === e2 ? k(a2, b2, c2, d2) : null;
          case wa:
            return c2.key === e2 ? l(a2, b2, c2, d2) : null;
          case Ha:
            return e2 = c2._init, r(
              a2,
              b2,
              e2(c2._payload),
              d2
            );
        }
        if (eb(c2) || Ka(c2)) return null !== e2 ? null : m(a2, b2, c2, d2, null);
        Mg(a2, c2);
      }
      return null;
    }
    function y(a2, b2, c2, d2, e2) {
      if ("string" === typeof d2 && "" !== d2 || "number" === typeof d2) return a2 = a2.get(c2) || null, h(b2, a2, "" + d2, e2);
      if ("object" === typeof d2 && null !== d2) {
        switch (d2.$$typeof) {
          case va:
            return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, k(b2, a2, d2, e2);
          case wa:
            return a2 = a2.get(null === d2.key ? c2 : d2.key) || null, l(b2, a2, d2, e2);
          case Ha:
            var f2 = d2._init;
            return y(a2, b2, c2, f2(d2._payload), e2);
        }
        if (eb(d2) || Ka(d2)) return a2 = a2.get(c2) || null, m(b2, a2, d2, e2, null);
        Mg(b2, d2);
      }
      return null;
    }
    function n(e2, g2, h2, k2) {
      for (var l2 = null, m2 = null, u = g2, w = g2 = 0, x = null; null !== u && w < h2.length; w++) {
        u.index > w ? (x = u, u = null) : x = u.sibling;
        var n2 = r(e2, u, h2[w], k2);
        if (null === n2) {
          null === u && (u = x);
          break;
        }
        a && u && null === n2.alternate && b(e2, u);
        g2 = f(n2, g2, w);
        null === m2 ? l2 = n2 : m2.sibling = n2;
        m2 = n2;
        u = x;
      }
      if (w === h2.length) return c(e2, u), I && tg(e2, w), l2;
      if (null === u) {
        for (; w < h2.length; w++) u = q(e2, h2[w], k2), null !== u && (g2 = f(u, g2, w), null === m2 ? l2 = u : m2.sibling = u, m2 = u);
        I && tg(e2, w);
        return l2;
      }
      for (u = d(e2, u); w < h2.length; w++) x = y(u, e2, w, h2[w], k2), null !== x && (a && null !== x.alternate && u.delete(null === x.key ? w : x.key), g2 = f(x, g2, w), null === m2 ? l2 = x : m2.sibling = x, m2 = x);
      a && u.forEach(function(a2) {
        return b(e2, a2);
      });
      I && tg(e2, w);
      return l2;
    }
    function t(e2, g2, h2, k2) {
      var l2 = Ka(h2);
      if ("function" !== typeof l2) throw Error(p(150));
      h2 = l2.call(h2);
      if (null == h2) throw Error(p(151));
      for (var u = l2 = null, m2 = g2, w = g2 = 0, x = null, n2 = h2.next(); null !== m2 && !n2.done; w++, n2 = h2.next()) {
        m2.index > w ? (x = m2, m2 = null) : x = m2.sibling;
        var t2 = r(e2, m2, n2.value, k2);
        if (null === t2) {
          null === m2 && (m2 = x);
          break;
        }
        a && m2 && null === t2.alternate && b(e2, m2);
        g2 = f(t2, g2, w);
        null === u ? l2 = t2 : u.sibling = t2;
        u = t2;
        m2 = x;
      }
      if (n2.done) return c(
        e2,
        m2
      ), I && tg(e2, w), l2;
      if (null === m2) {
        for (; !n2.done; w++, n2 = h2.next()) n2 = q(e2, n2.value, k2), null !== n2 && (g2 = f(n2, g2, w), null === u ? l2 = n2 : u.sibling = n2, u = n2);
        I && tg(e2, w);
        return l2;
      }
      for (m2 = d(e2, m2); !n2.done; w++, n2 = h2.next()) n2 = y(m2, e2, w, n2.value, k2), null !== n2 && (a && null !== n2.alternate && m2.delete(null === n2.key ? w : n2.key), g2 = f(n2, g2, w), null === u ? l2 = n2 : u.sibling = n2, u = n2);
      a && m2.forEach(function(a2) {
        return b(e2, a2);
      });
      I && tg(e2, w);
      return l2;
    }
    function J(a2, d2, f2, h2) {
      "object" === typeof f2 && null !== f2 && f2.type === ya && null === f2.key && (f2 = f2.props.children);
      if ("object" === typeof f2 && null !== f2) {
        switch (f2.$$typeof) {
          case va:
            a: {
              for (var k2 = f2.key, l2 = d2; null !== l2; ) {
                if (l2.key === k2) {
                  k2 = f2.type;
                  if (k2 === ya) {
                    if (7 === l2.tag) {
                      c(a2, l2.sibling);
                      d2 = e(l2, f2.props.children);
                      d2.return = a2;
                      a2 = d2;
                      break a;
                    }
                  } else if (l2.elementType === k2 || "object" === typeof k2 && null !== k2 && k2.$$typeof === Ha && Ng(k2) === l2.type) {
                    c(a2, l2.sibling);
                    d2 = e(l2, f2.props);
                    d2.ref = Lg(a2, l2, f2);
                    d2.return = a2;
                    a2 = d2;
                    break a;
                  }
                  c(a2, l2);
                  break;
                } else b(a2, l2);
                l2 = l2.sibling;
              }
              f2.type === ya ? (d2 = Tg(f2.props.children, a2.mode, h2, f2.key), d2.return = a2, a2 = d2) : (h2 = Rg(f2.type, f2.key, f2.props, null, a2.mode, h2), h2.ref = Lg(a2, d2, f2), h2.return = a2, a2 = h2);
            }
            return g(a2);
          case wa:
            a: {
              for (l2 = f2.key; null !== d2; ) {
                if (d2.key === l2) if (4 === d2.tag && d2.stateNode.containerInfo === f2.containerInfo && d2.stateNode.implementation === f2.implementation) {
                  c(a2, d2.sibling);
                  d2 = e(d2, f2.children || []);
                  d2.return = a2;
                  a2 = d2;
                  break a;
                } else {
                  c(a2, d2);
                  break;
                }
                else b(a2, d2);
                d2 = d2.sibling;
              }
              d2 = Sg(f2, a2.mode, h2);
              d2.return = a2;
              a2 = d2;
            }
            return g(a2);
          case Ha:
            return l2 = f2._init, J(a2, d2, l2(f2._payload), h2);
        }
        if (eb(f2)) return n(a2, d2, f2, h2);
        if (Ka(f2)) return t(a2, d2, f2, h2);
        Mg(a2, f2);
      }
      return "string" === typeof f2 && "" !== f2 || "number" === typeof f2 ? (f2 = "" + f2, null !== d2 && 6 === d2.tag ? (c(a2, d2.sibling), d2 = e(d2, f2), d2.return = a2, a2 = d2) : (c(a2, d2), d2 = Qg(f2, a2.mode, h2), d2.return = a2, a2 = d2), g(a2)) : c(a2, d2);
    }
    return J;
  }
  var Ug = Og(true), Vg = Og(false), Wg = Uf(null), Xg = null, Yg = null, Zg = null;
  function $g() {
    Zg = Yg = Xg = null;
  }
  function ah(a) {
    var b = Wg.current;
    E(Wg);
    a._currentValue = b;
  }
  function bh(a, b, c) {
    for (; null !== a; ) {
      var d = a.alternate;
      (a.childLanes & b) !== b ? (a.childLanes |= b, null !== d && (d.childLanes |= b)) : null !== d && (d.childLanes & b) !== b && (d.childLanes |= b);
      if (a === c) break;
      a = a.return;
    }
  }
  function ch(a, b) {
    Xg = a;
    Zg = Yg = null;
    a = a.dependencies;
    null !== a && null !== a.firstContext && (0 !== (a.lanes & b) && (dh = true), a.firstContext = null);
  }
  function eh(a) {
    var b = a._currentValue;
    if (Zg !== a) if (a = { context: a, memoizedValue: b, next: null }, null === Yg) {
      if (null === Xg) throw Error(p(308));
      Yg = a;
      Xg.dependencies = { lanes: 0, firstContext: a };
    } else Yg = Yg.next = a;
    return b;
  }
  var fh = null;
  function gh(a) {
    null === fh ? fh = [a] : fh.push(a);
  }
  function hh(a, b, c, d) {
    var e = b.interleaved;
    null === e ? (c.next = c, gh(b)) : (c.next = e.next, e.next = c);
    b.interleaved = c;
    return ih(a, d);
  }
  function ih(a, b) {
    a.lanes |= b;
    var c = a.alternate;
    null !== c && (c.lanes |= b);
    c = a;
    for (a = a.return; null !== a; ) a.childLanes |= b, c = a.alternate, null !== c && (c.childLanes |= b), c = a, a = a.return;
    return 3 === c.tag ? c.stateNode : null;
  }
  var jh = false;
  function kh(a) {
    a.updateQueue = { baseState: a.memoizedState, firstBaseUpdate: null, lastBaseUpdate: null, shared: { pending: null, interleaved: null, lanes: 0 }, effects: null };
  }
  function lh(a, b) {
    a = a.updateQueue;
    b.updateQueue === a && (b.updateQueue = { baseState: a.baseState, firstBaseUpdate: a.firstBaseUpdate, lastBaseUpdate: a.lastBaseUpdate, shared: a.shared, effects: a.effects });
  }
  function mh(a, b) {
    return { eventTime: a, lane: b, tag: 0, payload: null, callback: null, next: null };
  }
  function nh(a, b, c) {
    var d = a.updateQueue;
    if (null === d) return null;
    d = d.shared;
    if (0 !== (K & 2)) {
      var e = d.pending;
      null === e ? b.next = b : (b.next = e.next, e.next = b);
      d.pending = b;
      return ih(a, c);
    }
    e = d.interleaved;
    null === e ? (b.next = b, gh(d)) : (b.next = e.next, e.next = b);
    d.interleaved = b;
    return ih(a, c);
  }
  function oh(a, b, c) {
    b = b.updateQueue;
    if (null !== b && (b = b.shared, 0 !== (c & 4194240))) {
      var d = b.lanes;
      d &= a.pendingLanes;
      c |= d;
      b.lanes = c;
      Cc(a, c);
    }
  }
  function ph(a, b) {
    var c = a.updateQueue, d = a.alternate;
    if (null !== d && (d = d.updateQueue, c === d)) {
      var e = null, f = null;
      c = c.firstBaseUpdate;
      if (null !== c) {
        do {
          var g = { eventTime: c.eventTime, lane: c.lane, tag: c.tag, payload: c.payload, callback: c.callback, next: null };
          null === f ? e = f = g : f = f.next = g;
          c = c.next;
        } while (null !== c);
        null === f ? e = f = b : f = f.next = b;
      } else e = f = b;
      c = { baseState: d.baseState, firstBaseUpdate: e, lastBaseUpdate: f, shared: d.shared, effects: d.effects };
      a.updateQueue = c;
      return;
    }
    a = c.lastBaseUpdate;
    null === a ? c.firstBaseUpdate = b : a.next = b;
    c.lastBaseUpdate = b;
  }
  function qh(a, b, c, d) {
    var e = a.updateQueue;
    jh = false;
    var f = e.firstBaseUpdate, g = e.lastBaseUpdate, h = e.shared.pending;
    if (null !== h) {
      e.shared.pending = null;
      var k = h, l = k.next;
      k.next = null;
      null === g ? f = l : g.next = l;
      g = k;
      var m = a.alternate;
      null !== m && (m = m.updateQueue, h = m.lastBaseUpdate, h !== g && (null === h ? m.firstBaseUpdate = l : h.next = l, m.lastBaseUpdate = k));
    }
    if (null !== f) {
      var q = e.baseState;
      g = 0;
      m = l = k = null;
      h = f;
      do {
        var r = h.lane, y = h.eventTime;
        if ((d & r) === r) {
          null !== m && (m = m.next = {
            eventTime: y,
            lane: 0,
            tag: h.tag,
            payload: h.payload,
            callback: h.callback,
            next: null
          });
          a: {
            var n = a, t = h;
            r = b;
            y = c;
            switch (t.tag) {
              case 1:
                n = t.payload;
                if ("function" === typeof n) {
                  q = n.call(y, q, r);
                  break a;
                }
                q = n;
                break a;
              case 3:
                n.flags = n.flags & -65537 | 128;
              case 0:
                n = t.payload;
                r = "function" === typeof n ? n.call(y, q, r) : n;
                if (null === r || void 0 === r) break a;
                q = A({}, q, r);
                break a;
              case 2:
                jh = true;
            }
          }
          null !== h.callback && 0 !== h.lane && (a.flags |= 64, r = e.effects, null === r ? e.effects = [h] : r.push(h));
        } else y = { eventTime: y, lane: r, tag: h.tag, payload: h.payload, callback: h.callback, next: null }, null === m ? (l = m = y, k = q) : m = m.next = y, g |= r;
        h = h.next;
        if (null === h) if (h = e.shared.pending, null === h) break;
        else r = h, h = r.next, r.next = null, e.lastBaseUpdate = r, e.shared.pending = null;
      } while (1);
      null === m && (k = q);
      e.baseState = k;
      e.firstBaseUpdate = l;
      e.lastBaseUpdate = m;
      b = e.shared.interleaved;
      if (null !== b) {
        e = b;
        do
          g |= e.lane, e = e.next;
        while (e !== b);
      } else null === f && (e.shared.lanes = 0);
      rh |= g;
      a.lanes = g;
      a.memoizedState = q;
    }
  }
  function sh(a, b, c) {
    a = b.effects;
    b.effects = null;
    if (null !== a) for (b = 0; b < a.length; b++) {
      var d = a[b], e = d.callback;
      if (null !== e) {
        d.callback = null;
        d = c;
        if ("function" !== typeof e) throw Error(p(191, e));
        e.call(d);
      }
    }
  }
  var th = {}, uh = Uf(th), vh = Uf(th), wh = Uf(th);
  function xh(a) {
    if (a === th) throw Error(p(174));
    return a;
  }
  function yh(a, b) {
    G(wh, b);
    G(vh, a);
    G(uh, th);
    a = b.nodeType;
    switch (a) {
      case 9:
      case 11:
        b = (b = b.documentElement) ? b.namespaceURI : lb(null, "");
        break;
      default:
        a = 8 === a ? b.parentNode : b, b = a.namespaceURI || null, a = a.tagName, b = lb(b, a);
    }
    E(uh);
    G(uh, b);
  }
  function zh() {
    E(uh);
    E(vh);
    E(wh);
  }
  function Ah(a) {
    xh(wh.current);
    var b = xh(uh.current);
    var c = lb(b, a.type);
    b !== c && (G(vh, a), G(uh, c));
  }
  function Bh(a) {
    vh.current === a && (E(uh), E(vh));
  }
  var L = Uf(0);
  function Ch(a) {
    for (var b = a; null !== b; ) {
      if (13 === b.tag) {
        var c = b.memoizedState;
        if (null !== c && (c = c.dehydrated, null === c || "$?" === c.data || "$!" === c.data)) return b;
      } else if (19 === b.tag && void 0 !== b.memoizedProps.revealOrder) {
        if (0 !== (b.flags & 128)) return b;
      } else if (null !== b.child) {
        b.child.return = b;
        b = b.child;
        continue;
      }
      if (b === a) break;
      for (; null === b.sibling; ) {
        if (null === b.return || b.return === a) return null;
        b = b.return;
      }
      b.sibling.return = b.return;
      b = b.sibling;
    }
    return null;
  }
  var Dh = [];
  function Eh() {
    for (var a = 0; a < Dh.length; a++) Dh[a]._workInProgressVersionPrimary = null;
    Dh.length = 0;
  }
  var Fh = ua.ReactCurrentDispatcher, Gh = ua.ReactCurrentBatchConfig, Hh = 0, M = null, N = null, O = null, Ih = false, Jh = false, Kh = 0, Lh = 0;
  function P() {
    throw Error(p(321));
  }
  function Mh(a, b) {
    if (null === b) return false;
    for (var c = 0; c < b.length && c < a.length; c++) if (!He(a[c], b[c])) return false;
    return true;
  }
  function Nh(a, b, c, d, e, f) {
    Hh = f;
    M = b;
    b.memoizedState = null;
    b.updateQueue = null;
    b.lanes = 0;
    Fh.current = null === a || null === a.memoizedState ? Oh : Ph;
    a = c(d, e);
    if (Jh) {
      f = 0;
      do {
        Jh = false;
        Kh = 0;
        if (25 <= f) throw Error(p(301));
        f += 1;
        O = N = null;
        b.updateQueue = null;
        Fh.current = Qh;
        a = c(d, e);
      } while (Jh);
    }
    Fh.current = Rh;
    b = null !== N && null !== N.next;
    Hh = 0;
    O = N = M = null;
    Ih = false;
    if (b) throw Error(p(300));
    return a;
  }
  function Sh() {
    var a = 0 !== Kh;
    Kh = 0;
    return a;
  }
  function Th() {
    var a = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
    null === O ? M.memoizedState = O = a : O = O.next = a;
    return O;
  }
  function Uh() {
    if (null === N) {
      var a = M.alternate;
      a = null !== a ? a.memoizedState : null;
    } else a = N.next;
    var b = null === O ? M.memoizedState : O.next;
    if (null !== b) O = b, N = a;
    else {
      if (null === a) throw Error(p(310));
      N = a;
      a = { memoizedState: N.memoizedState, baseState: N.baseState, baseQueue: N.baseQueue, queue: N.queue, next: null };
      null === O ? M.memoizedState = O = a : O = O.next = a;
    }
    return O;
  }
  function Vh(a, b) {
    return "function" === typeof b ? b(a) : b;
  }
  function Wh(a) {
    var b = Uh(), c = b.queue;
    if (null === c) throw Error(p(311));
    c.lastRenderedReducer = a;
    var d = N, e = d.baseQueue, f = c.pending;
    if (null !== f) {
      if (null !== e) {
        var g = e.next;
        e.next = f.next;
        f.next = g;
      }
      d.baseQueue = e = f;
      c.pending = null;
    }
    if (null !== e) {
      f = e.next;
      d = d.baseState;
      var h = g = null, k = null, l = f;
      do {
        var m = l.lane;
        if ((Hh & m) === m) null !== k && (k = k.next = { lane: 0, action: l.action, hasEagerState: l.hasEagerState, eagerState: l.eagerState, next: null }), d = l.hasEagerState ? l.eagerState : a(d, l.action);
        else {
          var q = {
            lane: m,
            action: l.action,
            hasEagerState: l.hasEagerState,
            eagerState: l.eagerState,
            next: null
          };
          null === k ? (h = k = q, g = d) : k = k.next = q;
          M.lanes |= m;
          rh |= m;
        }
        l = l.next;
      } while (null !== l && l !== f);
      null === k ? g = d : k.next = h;
      He(d, b.memoizedState) || (dh = true);
      b.memoizedState = d;
      b.baseState = g;
      b.baseQueue = k;
      c.lastRenderedState = d;
    }
    a = c.interleaved;
    if (null !== a) {
      e = a;
      do
        f = e.lane, M.lanes |= f, rh |= f, e = e.next;
      while (e !== a);
    } else null === e && (c.lanes = 0);
    return [b.memoizedState, c.dispatch];
  }
  function Xh(a) {
    var b = Uh(), c = b.queue;
    if (null === c) throw Error(p(311));
    c.lastRenderedReducer = a;
    var d = c.dispatch, e = c.pending, f = b.memoizedState;
    if (null !== e) {
      c.pending = null;
      var g = e = e.next;
      do
        f = a(f, g.action), g = g.next;
      while (g !== e);
      He(f, b.memoizedState) || (dh = true);
      b.memoizedState = f;
      null === b.baseQueue && (b.baseState = f);
      c.lastRenderedState = f;
    }
    return [f, d];
  }
  function Yh() {
  }
  function Zh(a, b) {
    var c = M, d = Uh(), e = b(), f = !He(d.memoizedState, e);
    f && (d.memoizedState = e, dh = true);
    d = d.queue;
    $h(ai.bind(null, c, d, a), [a]);
    if (d.getSnapshot !== b || f || null !== O && O.memoizedState.tag & 1) {
      c.flags |= 2048;
      bi(9, ci.bind(null, c, d, e, b), void 0, null);
      if (null === Q) throw Error(p(349));
      0 !== (Hh & 30) || di(c, b, e);
    }
    return e;
  }
  function di(a, b, c) {
    a.flags |= 16384;
    a = { getSnapshot: b, value: c };
    b = M.updateQueue;
    null === b ? (b = { lastEffect: null, stores: null }, M.updateQueue = b, b.stores = [a]) : (c = b.stores, null === c ? b.stores = [a] : c.push(a));
  }
  function ci(a, b, c, d) {
    b.value = c;
    b.getSnapshot = d;
    ei(b) && fi(a);
  }
  function ai(a, b, c) {
    return c(function() {
      ei(b) && fi(a);
    });
  }
  function ei(a) {
    var b = a.getSnapshot;
    a = a.value;
    try {
      var c = b();
      return !He(a, c);
    } catch (d) {
      return true;
    }
  }
  function fi(a) {
    var b = ih(a, 1);
    null !== b && gi(b, a, 1, -1);
  }
  function hi(a) {
    var b = Th();
    "function" === typeof a && (a = a());
    b.memoizedState = b.baseState = a;
    a = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: Vh, lastRenderedState: a };
    b.queue = a;
    a = a.dispatch = ii.bind(null, M, a);
    return [b.memoizedState, a];
  }
  function bi(a, b, c, d) {
    a = { tag: a, create: b, destroy: c, deps: d, next: null };
    b = M.updateQueue;
    null === b ? (b = { lastEffect: null, stores: null }, M.updateQueue = b, b.lastEffect = a.next = a) : (c = b.lastEffect, null === c ? b.lastEffect = a.next = a : (d = c.next, c.next = a, a.next = d, b.lastEffect = a));
    return a;
  }
  function ji() {
    return Uh().memoizedState;
  }
  function ki(a, b, c, d) {
    var e = Th();
    M.flags |= a;
    e.memoizedState = bi(1 | b, c, void 0, void 0 === d ? null : d);
  }
  function li(a, b, c, d) {
    var e = Uh();
    d = void 0 === d ? null : d;
    var f = void 0;
    if (null !== N) {
      var g = N.memoizedState;
      f = g.destroy;
      if (null !== d && Mh(d, g.deps)) {
        e.memoizedState = bi(b, c, f, d);
        return;
      }
    }
    M.flags |= a;
    e.memoizedState = bi(1 | b, c, f, d);
  }
  function mi(a, b) {
    return ki(8390656, 8, a, b);
  }
  function $h(a, b) {
    return li(2048, 8, a, b);
  }
  function ni(a, b) {
    return li(4, 2, a, b);
  }
  function oi(a, b) {
    return li(4, 4, a, b);
  }
  function pi(a, b) {
    if ("function" === typeof b) return a = a(), b(a), function() {
      b(null);
    };
    if (null !== b && void 0 !== b) return a = a(), b.current = a, function() {
      b.current = null;
    };
  }
  function qi(a, b, c) {
    c = null !== c && void 0 !== c ? c.concat([a]) : null;
    return li(4, 4, pi.bind(null, b, a), c);
  }
  function ri() {
  }
  function si(a, b) {
    var c = Uh();
    b = void 0 === b ? null : b;
    var d = c.memoizedState;
    if (null !== d && null !== b && Mh(b, d[1])) return d[0];
    c.memoizedState = [a, b];
    return a;
  }
  function ti(a, b) {
    var c = Uh();
    b = void 0 === b ? null : b;
    var d = c.memoizedState;
    if (null !== d && null !== b && Mh(b, d[1])) return d[0];
    a = a();
    c.memoizedState = [a, b];
    return a;
  }
  function ui(a, b, c) {
    if (0 === (Hh & 21)) return a.baseState && (a.baseState = false, dh = true), a.memoizedState = c;
    He(c, b) || (c = yc(), M.lanes |= c, rh |= c, a.baseState = true);
    return b;
  }
  function vi(a, b) {
    var c = C;
    C = 0 !== c && 4 > c ? c : 4;
    a(true);
    var d = Gh.transition;
    Gh.transition = {};
    try {
      a(false), b();
    } finally {
      C = c, Gh.transition = d;
    }
  }
  function wi() {
    return Uh().memoizedState;
  }
  function xi(a, b, c) {
    var d = yi(a);
    c = { lane: d, action: c, hasEagerState: false, eagerState: null, next: null };
    if (zi(a)) Ai(b, c);
    else if (c = hh(a, b, c, d), null !== c) {
      var e = R();
      gi(c, a, d, e);
      Bi(c, b, d);
    }
  }
  function ii(a, b, c) {
    var d = yi(a), e = { lane: d, action: c, hasEagerState: false, eagerState: null, next: null };
    if (zi(a)) Ai(b, e);
    else {
      var f = a.alternate;
      if (0 === a.lanes && (null === f || 0 === f.lanes) && (f = b.lastRenderedReducer, null !== f)) try {
        var g = b.lastRenderedState, h = f(g, c);
        e.hasEagerState = true;
        e.eagerState = h;
        if (He(h, g)) {
          var k = b.interleaved;
          null === k ? (e.next = e, gh(b)) : (e.next = k.next, k.next = e);
          b.interleaved = e;
          return;
        }
      } catch (l) {
      } finally {
      }
      c = hh(a, b, e, d);
      null !== c && (e = R(), gi(c, a, d, e), Bi(c, b, d));
    }
  }
  function zi(a) {
    var b = a.alternate;
    return a === M || null !== b && b === M;
  }
  function Ai(a, b) {
    Jh = Ih = true;
    var c = a.pending;
    null === c ? b.next = b : (b.next = c.next, c.next = b);
    a.pending = b;
  }
  function Bi(a, b, c) {
    if (0 !== (c & 4194240)) {
      var d = b.lanes;
      d &= a.pendingLanes;
      c |= d;
      b.lanes = c;
      Cc(a, c);
    }
  }
  var Rh = { readContext: eh, useCallback: P, useContext: P, useEffect: P, useImperativeHandle: P, useInsertionEffect: P, useLayoutEffect: P, useMemo: P, useReducer: P, useRef: P, useState: P, useDebugValue: P, useDeferredValue: P, useTransition: P, useMutableSource: P, useSyncExternalStore: P, useId: P, unstable_isNewReconciler: false }, Oh = { readContext: eh, useCallback: function(a, b) {
    Th().memoizedState = [a, void 0 === b ? null : b];
    return a;
  }, useContext: eh, useEffect: mi, useImperativeHandle: function(a, b, c) {
    c = null !== c && void 0 !== c ? c.concat([a]) : null;
    return ki(
      4194308,
      4,
      pi.bind(null, b, a),
      c
    );
  }, useLayoutEffect: function(a, b) {
    return ki(4194308, 4, a, b);
  }, useInsertionEffect: function(a, b) {
    return ki(4, 2, a, b);
  }, useMemo: function(a, b) {
    var c = Th();
    b = void 0 === b ? null : b;
    a = a();
    c.memoizedState = [a, b];
    return a;
  }, useReducer: function(a, b, c) {
    var d = Th();
    b = void 0 !== c ? c(b) : b;
    d.memoizedState = d.baseState = b;
    a = { pending: null, interleaved: null, lanes: 0, dispatch: null, lastRenderedReducer: a, lastRenderedState: b };
    d.queue = a;
    a = a.dispatch = xi.bind(null, M, a);
    return [d.memoizedState, a];
  }, useRef: function(a) {
    var b = Th();
    a = { current: a };
    return b.memoizedState = a;
  }, useState: hi, useDebugValue: ri, useDeferredValue: function(a) {
    return Th().memoizedState = a;
  }, useTransition: function() {
    var a = hi(false), b = a[0];
    a = vi.bind(null, a[1]);
    Th().memoizedState = a;
    return [b, a];
  }, useMutableSource: function() {
  }, useSyncExternalStore: function(a, b, c) {
    var d = M, e = Th();
    if (I) {
      if (void 0 === c) throw Error(p(407));
      c = c();
    } else {
      c = b();
      if (null === Q) throw Error(p(349));
      0 !== (Hh & 30) || di(d, b, c);
    }
    e.memoizedState = c;
    var f = { value: c, getSnapshot: b };
    e.queue = f;
    mi(ai.bind(
      null,
      d,
      f,
      a
    ), [a]);
    d.flags |= 2048;
    bi(9, ci.bind(null, d, f, c, b), void 0, null);
    return c;
  }, useId: function() {
    var a = Th(), b = Q.identifierPrefix;
    if (I) {
      var c = sg;
      var d = rg;
      c = (d & ~(1 << 32 - oc(d) - 1)).toString(32) + c;
      b = ":" + b + "R" + c;
      c = Kh++;
      0 < c && (b += "H" + c.toString(32));
      b += ":";
    } else c = Lh++, b = ":" + b + "r" + c.toString(32) + ":";
    return a.memoizedState = b;
  }, unstable_isNewReconciler: false }, Ph = {
    readContext: eh,
    useCallback: si,
    useContext: eh,
    useEffect: $h,
    useImperativeHandle: qi,
    useInsertionEffect: ni,
    useLayoutEffect: oi,
    useMemo: ti,
    useReducer: Wh,
    useRef: ji,
    useState: function() {
      return Wh(Vh);
    },
    useDebugValue: ri,
    useDeferredValue: function(a) {
      var b = Uh();
      return ui(b, N.memoizedState, a);
    },
    useTransition: function() {
      var a = Wh(Vh)[0], b = Uh().memoizedState;
      return [a, b];
    },
    useMutableSource: Yh,
    useSyncExternalStore: Zh,
    useId: wi,
    unstable_isNewReconciler: false
  }, Qh = { readContext: eh, useCallback: si, useContext: eh, useEffect: $h, useImperativeHandle: qi, useInsertionEffect: ni, useLayoutEffect: oi, useMemo: ti, useReducer: Xh, useRef: ji, useState: function() {
    return Xh(Vh);
  }, useDebugValue: ri, useDeferredValue: function(a) {
    var b = Uh();
    return null === N ? b.memoizedState = a : ui(b, N.memoizedState, a);
  }, useTransition: function() {
    var a = Xh(Vh)[0], b = Uh().memoizedState;
    return [a, b];
  }, useMutableSource: Yh, useSyncExternalStore: Zh, useId: wi, unstable_isNewReconciler: false };
  function Ci(a, b) {
    if (a && a.defaultProps) {
      b = A({}, b);
      a = a.defaultProps;
      for (var c in a) void 0 === b[c] && (b[c] = a[c]);
      return b;
    }
    return b;
  }
  function Di(a, b, c, d) {
    b = a.memoizedState;
    c = c(d, b);
    c = null === c || void 0 === c ? b : A({}, b, c);
    a.memoizedState = c;
    0 === a.lanes && (a.updateQueue.baseState = c);
  }
  var Ei = { isMounted: function(a) {
    return (a = a._reactInternals) ? Vb(a) === a : false;
  }, enqueueSetState: function(a, b, c) {
    a = a._reactInternals;
    var d = R(), e = yi(a), f = mh(d, e);
    f.payload = b;
    void 0 !== c && null !== c && (f.callback = c);
    b = nh(a, f, e);
    null !== b && (gi(b, a, e, d), oh(b, a, e));
  }, enqueueReplaceState: function(a, b, c) {
    a = a._reactInternals;
    var d = R(), e = yi(a), f = mh(d, e);
    f.tag = 1;
    f.payload = b;
    void 0 !== c && null !== c && (f.callback = c);
    b = nh(a, f, e);
    null !== b && (gi(b, a, e, d), oh(b, a, e));
  }, enqueueForceUpdate: function(a, b) {
    a = a._reactInternals;
    var c = R(), d = yi(a), e = mh(c, d);
    e.tag = 2;
    void 0 !== b && null !== b && (e.callback = b);
    b = nh(a, e, d);
    null !== b && (gi(b, a, d, c), oh(b, a, d));
  } };
  function Fi(a, b, c, d, e, f, g) {
    a = a.stateNode;
    return "function" === typeof a.shouldComponentUpdate ? a.shouldComponentUpdate(d, f, g) : b.prototype && b.prototype.isPureReactComponent ? !Ie(c, d) || !Ie(e, f) : true;
  }
  function Gi(a, b, c) {
    var d = false, e = Vf;
    var f = b.contextType;
    "object" === typeof f && null !== f ? f = eh(f) : (e = Zf(b) ? Xf : H.current, d = b.contextTypes, f = (d = null !== d && void 0 !== d) ? Yf(a, e) : Vf);
    b = new b(c, f);
    a.memoizedState = null !== b.state && void 0 !== b.state ? b.state : null;
    b.updater = Ei;
    a.stateNode = b;
    b._reactInternals = a;
    d && (a = a.stateNode, a.__reactInternalMemoizedUnmaskedChildContext = e, a.__reactInternalMemoizedMaskedChildContext = f);
    return b;
  }
  function Hi(a, b, c, d) {
    a = b.state;
    "function" === typeof b.componentWillReceiveProps && b.componentWillReceiveProps(c, d);
    "function" === typeof b.UNSAFE_componentWillReceiveProps && b.UNSAFE_componentWillReceiveProps(c, d);
    b.state !== a && Ei.enqueueReplaceState(b, b.state, null);
  }
  function Ii(a, b, c, d) {
    var e = a.stateNode;
    e.props = c;
    e.state = a.memoizedState;
    e.refs = {};
    kh(a);
    var f = b.contextType;
    "object" === typeof f && null !== f ? e.context = eh(f) : (f = Zf(b) ? Xf : H.current, e.context = Yf(a, f));
    e.state = a.memoizedState;
    f = b.getDerivedStateFromProps;
    "function" === typeof f && (Di(a, b, f, c), e.state = a.memoizedState);
    "function" === typeof b.getDerivedStateFromProps || "function" === typeof e.getSnapshotBeforeUpdate || "function" !== typeof e.UNSAFE_componentWillMount && "function" !== typeof e.componentWillMount || (b = e.state, "function" === typeof e.componentWillMount && e.componentWillMount(), "function" === typeof e.UNSAFE_componentWillMount && e.UNSAFE_componentWillMount(), b !== e.state && Ei.enqueueReplaceState(e, e.state, null), qh(a, c, e, d), e.state = a.memoizedState);
    "function" === typeof e.componentDidMount && (a.flags |= 4194308);
  }
  function Ji(a, b) {
    try {
      var c = "", d = b;
      do
        c += Pa(d), d = d.return;
      while (d);
      var e = c;
    } catch (f) {
      e = "\nError generating stack: " + f.message + "\n" + f.stack;
    }
    return { value: a, source: b, stack: e, digest: null };
  }
  function Ki(a, b, c) {
    return { value: a, source: null, stack: null != c ? c : null, digest: null != b ? b : null };
  }
  function Li(a, b) {
    try {
      console.error(b.value);
    } catch (c) {
      setTimeout(function() {
        throw c;
      });
    }
  }
  var Mi = "function" === typeof WeakMap ? WeakMap : Map;
  function Ni(a, b, c) {
    c = mh(-1, c);
    c.tag = 3;
    c.payload = { element: null };
    var d = b.value;
    c.callback = function() {
      Oi || (Oi = true, Pi = d);
      Li(a, b);
    };
    return c;
  }
  function Qi(a, b, c) {
    c = mh(-1, c);
    c.tag = 3;
    var d = a.type.getDerivedStateFromError;
    if ("function" === typeof d) {
      var e = b.value;
      c.payload = function() {
        return d(e);
      };
      c.callback = function() {
        Li(a, b);
      };
    }
    var f = a.stateNode;
    null !== f && "function" === typeof f.componentDidCatch && (c.callback = function() {
      Li(a, b);
      "function" !== typeof d && (null === Ri ? Ri = /* @__PURE__ */ new Set([this]) : Ri.add(this));
      var c2 = b.stack;
      this.componentDidCatch(b.value, { componentStack: null !== c2 ? c2 : "" });
    });
    return c;
  }
  function Si(a, b, c) {
    var d = a.pingCache;
    if (null === d) {
      d = a.pingCache = new Mi();
      var e = /* @__PURE__ */ new Set();
      d.set(b, e);
    } else e = d.get(b), void 0 === e && (e = /* @__PURE__ */ new Set(), d.set(b, e));
    e.has(c) || (e.add(c), a = Ti.bind(null, a, b, c), b.then(a, a));
  }
  function Ui(a) {
    do {
      var b;
      if (b = 13 === a.tag) b = a.memoizedState, b = null !== b ? null !== b.dehydrated ? true : false : true;
      if (b) return a;
      a = a.return;
    } while (null !== a);
    return null;
  }
  function Vi(a, b, c, d, e) {
    if (0 === (a.mode & 1)) return a === b ? a.flags |= 65536 : (a.flags |= 128, c.flags |= 131072, c.flags &= -52805, 1 === c.tag && (null === c.alternate ? c.tag = 17 : (b = mh(-1, 1), b.tag = 2, nh(c, b, 1))), c.lanes |= 1), a;
    a.flags |= 65536;
    a.lanes = e;
    return a;
  }
  var Wi = ua.ReactCurrentOwner, dh = false;
  function Xi(a, b, c, d) {
    b.child = null === a ? Vg(b, null, c, d) : Ug(b, a.child, c, d);
  }
  function Yi(a, b, c, d, e) {
    c = c.render;
    var f = b.ref;
    ch(b, e);
    d = Nh(a, b, c, d, f, e);
    c = Sh();
    if (null !== a && !dh) return b.updateQueue = a.updateQueue, b.flags &= -2053, a.lanes &= ~e, Zi(a, b, e);
    I && c && vg(b);
    b.flags |= 1;
    Xi(a, b, d, e);
    return b.child;
  }
  function $i(a, b, c, d, e) {
    if (null === a) {
      var f = c.type;
      if ("function" === typeof f && !aj(f) && void 0 === f.defaultProps && null === c.compare && void 0 === c.defaultProps) return b.tag = 15, b.type = f, bj(a, b, f, d, e);
      a = Rg(c.type, null, d, b, b.mode, e);
      a.ref = b.ref;
      a.return = b;
      return b.child = a;
    }
    f = a.child;
    if (0 === (a.lanes & e)) {
      var g = f.memoizedProps;
      c = c.compare;
      c = null !== c ? c : Ie;
      if (c(g, d) && a.ref === b.ref) return Zi(a, b, e);
    }
    b.flags |= 1;
    a = Pg(f, d);
    a.ref = b.ref;
    a.return = b;
    return b.child = a;
  }
  function bj(a, b, c, d, e) {
    if (null !== a) {
      var f = a.memoizedProps;
      if (Ie(f, d) && a.ref === b.ref) if (dh = false, b.pendingProps = d = f, 0 !== (a.lanes & e)) 0 !== (a.flags & 131072) && (dh = true);
      else return b.lanes = a.lanes, Zi(a, b, e);
    }
    return cj(a, b, c, d, e);
  }
  function dj(a, b, c) {
    var d = b.pendingProps, e = d.children, f = null !== a ? a.memoizedState : null;
    if ("hidden" === d.mode) if (0 === (b.mode & 1)) b.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }, G(ej, fj), fj |= c;
    else {
      if (0 === (c & 1073741824)) return a = null !== f ? f.baseLanes | c : c, b.lanes = b.childLanes = 1073741824, b.memoizedState = { baseLanes: a, cachePool: null, transitions: null }, b.updateQueue = null, G(ej, fj), fj |= a, null;
      b.memoizedState = { baseLanes: 0, cachePool: null, transitions: null };
      d = null !== f ? f.baseLanes : c;
      G(ej, fj);
      fj |= d;
    }
    else null !== f ? (d = f.baseLanes | c, b.memoizedState = null) : d = c, G(ej, fj), fj |= d;
    Xi(a, b, e, c);
    return b.child;
  }
  function gj(a, b) {
    var c = b.ref;
    if (null === a && null !== c || null !== a && a.ref !== c) b.flags |= 512, b.flags |= 2097152;
  }
  function cj(a, b, c, d, e) {
    var f = Zf(c) ? Xf : H.current;
    f = Yf(b, f);
    ch(b, e);
    c = Nh(a, b, c, d, f, e);
    d = Sh();
    if (null !== a && !dh) return b.updateQueue = a.updateQueue, b.flags &= -2053, a.lanes &= ~e, Zi(a, b, e);
    I && d && vg(b);
    b.flags |= 1;
    Xi(a, b, c, e);
    return b.child;
  }
  function hj(a, b, c, d, e) {
    if (Zf(c)) {
      var f = true;
      cg(b);
    } else f = false;
    ch(b, e);
    if (null === b.stateNode) ij(a, b), Gi(b, c, d), Ii(b, c, d, e), d = true;
    else if (null === a) {
      var g = b.stateNode, h = b.memoizedProps;
      g.props = h;
      var k = g.context, l = c.contextType;
      "object" === typeof l && null !== l ? l = eh(l) : (l = Zf(c) ? Xf : H.current, l = Yf(b, l));
      var m = c.getDerivedStateFromProps, q = "function" === typeof m || "function" === typeof g.getSnapshotBeforeUpdate;
      q || "function" !== typeof g.UNSAFE_componentWillReceiveProps && "function" !== typeof g.componentWillReceiveProps || (h !== d || k !== l) && Hi(b, g, d, l);
      jh = false;
      var r = b.memoizedState;
      g.state = r;
      qh(b, d, g, e);
      k = b.memoizedState;
      h !== d || r !== k || Wf.current || jh ? ("function" === typeof m && (Di(b, c, m, d), k = b.memoizedState), (h = jh || Fi(b, c, h, d, r, k, l)) ? (q || "function" !== typeof g.UNSAFE_componentWillMount && "function" !== typeof g.componentWillMount || ("function" === typeof g.componentWillMount && g.componentWillMount(), "function" === typeof g.UNSAFE_componentWillMount && g.UNSAFE_componentWillMount()), "function" === typeof g.componentDidMount && (b.flags |= 4194308)) : ("function" === typeof g.componentDidMount && (b.flags |= 4194308), b.memoizedProps = d, b.memoizedState = k), g.props = d, g.state = k, g.context = l, d = h) : ("function" === typeof g.componentDidMount && (b.flags |= 4194308), d = false);
    } else {
      g = b.stateNode;
      lh(a, b);
      h = b.memoizedProps;
      l = b.type === b.elementType ? h : Ci(b.type, h);
      g.props = l;
      q = b.pendingProps;
      r = g.context;
      k = c.contextType;
      "object" === typeof k && null !== k ? k = eh(k) : (k = Zf(c) ? Xf : H.current, k = Yf(b, k));
      var y = c.getDerivedStateFromProps;
      (m = "function" === typeof y || "function" === typeof g.getSnapshotBeforeUpdate) || "function" !== typeof g.UNSAFE_componentWillReceiveProps && "function" !== typeof g.componentWillReceiveProps || (h !== q || r !== k) && Hi(b, g, d, k);
      jh = false;
      r = b.memoizedState;
      g.state = r;
      qh(b, d, g, e);
      var n = b.memoizedState;
      h !== q || r !== n || Wf.current || jh ? ("function" === typeof y && (Di(b, c, y, d), n = b.memoizedState), (l = jh || Fi(b, c, l, d, r, n, k) || false) ? (m || "function" !== typeof g.UNSAFE_componentWillUpdate && "function" !== typeof g.componentWillUpdate || ("function" === typeof g.componentWillUpdate && g.componentWillUpdate(d, n, k), "function" === typeof g.UNSAFE_componentWillUpdate && g.UNSAFE_componentWillUpdate(d, n, k)), "function" === typeof g.componentDidUpdate && (b.flags |= 4), "function" === typeof g.getSnapshotBeforeUpdate && (b.flags |= 1024)) : ("function" !== typeof g.componentDidUpdate || h === a.memoizedProps && r === a.memoizedState || (b.flags |= 4), "function" !== typeof g.getSnapshotBeforeUpdate || h === a.memoizedProps && r === a.memoizedState || (b.flags |= 1024), b.memoizedProps = d, b.memoizedState = n), g.props = d, g.state = n, g.context = k, d = l) : ("function" !== typeof g.componentDidUpdate || h === a.memoizedProps && r === a.memoizedState || (b.flags |= 4), "function" !== typeof g.getSnapshotBeforeUpdate || h === a.memoizedProps && r === a.memoizedState || (b.flags |= 1024), d = false);
    }
    return jj(a, b, c, d, f, e);
  }
  function jj(a, b, c, d, e, f) {
    gj(a, b);
    var g = 0 !== (b.flags & 128);
    if (!d && !g) return e && dg(b, c, false), Zi(a, b, f);
    d = b.stateNode;
    Wi.current = b;
    var h = g && "function" !== typeof c.getDerivedStateFromError ? null : d.render();
    b.flags |= 1;
    null !== a && g ? (b.child = Ug(b, a.child, null, f), b.child = Ug(b, null, h, f)) : Xi(a, b, h, f);
    b.memoizedState = d.state;
    e && dg(b, c, true);
    return b.child;
  }
  function kj(a) {
    var b = a.stateNode;
    b.pendingContext ? ag(a, b.pendingContext, b.pendingContext !== b.context) : b.context && ag(a, b.context, false);
    yh(a, b.containerInfo);
  }
  function lj(a, b, c, d, e) {
    Ig();
    Jg(e);
    b.flags |= 256;
    Xi(a, b, c, d);
    return b.child;
  }
  var mj = { dehydrated: null, treeContext: null, retryLane: 0 };
  function nj(a) {
    return { baseLanes: a, cachePool: null, transitions: null };
  }
  function oj(a, b, c) {
    var d = b.pendingProps, e = L.current, f = false, g = 0 !== (b.flags & 128), h;
    (h = g) || (h = null !== a && null === a.memoizedState ? false : 0 !== (e & 2));
    if (h) f = true, b.flags &= -129;
    else if (null === a || null !== a.memoizedState) e |= 1;
    G(L, e & 1);
    if (null === a) {
      Eg(b);
      a = b.memoizedState;
      if (null !== a && (a = a.dehydrated, null !== a)) return 0 === (b.mode & 1) ? b.lanes = 1 : "$!" === a.data ? b.lanes = 8 : b.lanes = 1073741824, null;
      g = d.children;
      a = d.fallback;
      return f ? (d = b.mode, f = b.child, g = { mode: "hidden", children: g }, 0 === (d & 1) && null !== f ? (f.childLanes = 0, f.pendingProps = g) : f = pj(g, d, 0, null), a = Tg(a, d, c, null), f.return = b, a.return = b, f.sibling = a, b.child = f, b.child.memoizedState = nj(c), b.memoizedState = mj, a) : qj(b, g);
    }
    e = a.memoizedState;
    if (null !== e && (h = e.dehydrated, null !== h)) return rj(a, b, g, d, h, e, c);
    if (f) {
      f = d.fallback;
      g = b.mode;
      e = a.child;
      h = e.sibling;
      var k = { mode: "hidden", children: d.children };
      0 === (g & 1) && b.child !== e ? (d = b.child, d.childLanes = 0, d.pendingProps = k, b.deletions = null) : (d = Pg(e, k), d.subtreeFlags = e.subtreeFlags & 14680064);
      null !== h ? f = Pg(h, f) : (f = Tg(f, g, c, null), f.flags |= 2);
      f.return = b;
      d.return = b;
      d.sibling = f;
      b.child = d;
      d = f;
      f = b.child;
      g = a.child.memoizedState;
      g = null === g ? nj(c) : { baseLanes: g.baseLanes | c, cachePool: null, transitions: g.transitions };
      f.memoizedState = g;
      f.childLanes = a.childLanes & ~c;
      b.memoizedState = mj;
      return d;
    }
    f = a.child;
    a = f.sibling;
    d = Pg(f, { mode: "visible", children: d.children });
    0 === (b.mode & 1) && (d.lanes = c);
    d.return = b;
    d.sibling = null;
    null !== a && (c = b.deletions, null === c ? (b.deletions = [a], b.flags |= 16) : c.push(a));
    b.child = d;
    b.memoizedState = null;
    return d;
  }
  function qj(a, b) {
    b = pj({ mode: "visible", children: b }, a.mode, 0, null);
    b.return = a;
    return a.child = b;
  }
  function sj(a, b, c, d) {
    null !== d && Jg(d);
    Ug(b, a.child, null, c);
    a = qj(b, b.pendingProps.children);
    a.flags |= 2;
    b.memoizedState = null;
    return a;
  }
  function rj(a, b, c, d, e, f, g) {
    if (c) {
      if (b.flags & 256) return b.flags &= -257, d = Ki(Error(p(422))), sj(a, b, g, d);
      if (null !== b.memoizedState) return b.child = a.child, b.flags |= 128, null;
      f = d.fallback;
      e = b.mode;
      d = pj({ mode: "visible", children: d.children }, e, 0, null);
      f = Tg(f, e, g, null);
      f.flags |= 2;
      d.return = b;
      f.return = b;
      d.sibling = f;
      b.child = d;
      0 !== (b.mode & 1) && Ug(b, a.child, null, g);
      b.child.memoizedState = nj(g);
      b.memoizedState = mj;
      return f;
    }
    if (0 === (b.mode & 1)) return sj(a, b, g, null);
    if ("$!" === e.data) {
      d = e.nextSibling && e.nextSibling.dataset;
      if (d) var h = d.dgst;
      d = h;
      f = Error(p(419));
      d = Ki(f, d, void 0);
      return sj(a, b, g, d);
    }
    h = 0 !== (g & a.childLanes);
    if (dh || h) {
      d = Q;
      if (null !== d) {
        switch (g & -g) {
          case 4:
            e = 2;
            break;
          case 16:
            e = 8;
            break;
          case 64:
          case 128:
          case 256:
          case 512:
          case 1024:
          case 2048:
          case 4096:
          case 8192:
          case 16384:
          case 32768:
          case 65536:
          case 131072:
          case 262144:
          case 524288:
          case 1048576:
          case 2097152:
          case 4194304:
          case 8388608:
          case 16777216:
          case 33554432:
          case 67108864:
            e = 32;
            break;
          case 536870912:
            e = 268435456;
            break;
          default:
            e = 0;
        }
        e = 0 !== (e & (d.suspendedLanes | g)) ? 0 : e;
        0 !== e && e !== f.retryLane && (f.retryLane = e, ih(a, e), gi(d, a, e, -1));
      }
      tj();
      d = Ki(Error(p(421)));
      return sj(a, b, g, d);
    }
    if ("$?" === e.data) return b.flags |= 128, b.child = a.child, b = uj.bind(null, a), e._reactRetry = b, null;
    a = f.treeContext;
    yg = Lf(e.nextSibling);
    xg = b;
    I = true;
    zg = null;
    null !== a && (og[pg++] = rg, og[pg++] = sg, og[pg++] = qg, rg = a.id, sg = a.overflow, qg = b);
    b = qj(b, d.children);
    b.flags |= 4096;
    return b;
  }
  function vj(a, b, c) {
    a.lanes |= b;
    var d = a.alternate;
    null !== d && (d.lanes |= b);
    bh(a.return, b, c);
  }
  function wj(a, b, c, d, e) {
    var f = a.memoizedState;
    null === f ? a.memoizedState = { isBackwards: b, rendering: null, renderingStartTime: 0, last: d, tail: c, tailMode: e } : (f.isBackwards = b, f.rendering = null, f.renderingStartTime = 0, f.last = d, f.tail = c, f.tailMode = e);
  }
  function xj(a, b, c) {
    var d = b.pendingProps, e = d.revealOrder, f = d.tail;
    Xi(a, b, d.children, c);
    d = L.current;
    if (0 !== (d & 2)) d = d & 1 | 2, b.flags |= 128;
    else {
      if (null !== a && 0 !== (a.flags & 128)) a: for (a = b.child; null !== a; ) {
        if (13 === a.tag) null !== a.memoizedState && vj(a, c, b);
        else if (19 === a.tag) vj(a, c, b);
        else if (null !== a.child) {
          a.child.return = a;
          a = a.child;
          continue;
        }
        if (a === b) break a;
        for (; null === a.sibling; ) {
          if (null === a.return || a.return === b) break a;
          a = a.return;
        }
        a.sibling.return = a.return;
        a = a.sibling;
      }
      d &= 1;
    }
    G(L, d);
    if (0 === (b.mode & 1)) b.memoizedState = null;
    else switch (e) {
      case "forwards":
        c = b.child;
        for (e = null; null !== c; ) a = c.alternate, null !== a && null === Ch(a) && (e = c), c = c.sibling;
        c = e;
        null === c ? (e = b.child, b.child = null) : (e = c.sibling, c.sibling = null);
        wj(b, false, e, c, f);
        break;
      case "backwards":
        c = null;
        e = b.child;
        for (b.child = null; null !== e; ) {
          a = e.alternate;
          if (null !== a && null === Ch(a)) {
            b.child = e;
            break;
          }
          a = e.sibling;
          e.sibling = c;
          c = e;
          e = a;
        }
        wj(b, true, c, null, f);
        break;
      case "together":
        wj(b, false, null, null, void 0);
        break;
      default:
        b.memoizedState = null;
    }
    return b.child;
  }
  function ij(a, b) {
    0 === (b.mode & 1) && null !== a && (a.alternate = null, b.alternate = null, b.flags |= 2);
  }
  function Zi(a, b, c) {
    null !== a && (b.dependencies = a.dependencies);
    rh |= b.lanes;
    if (0 === (c & b.childLanes)) return null;
    if (null !== a && b.child !== a.child) throw Error(p(153));
    if (null !== b.child) {
      a = b.child;
      c = Pg(a, a.pendingProps);
      b.child = c;
      for (c.return = b; null !== a.sibling; ) a = a.sibling, c = c.sibling = Pg(a, a.pendingProps), c.return = b;
      c.sibling = null;
    }
    return b.child;
  }
  function yj(a, b, c) {
    switch (b.tag) {
      case 3:
        kj(b);
        Ig();
        break;
      case 5:
        Ah(b);
        break;
      case 1:
        Zf(b.type) && cg(b);
        break;
      case 4:
        yh(b, b.stateNode.containerInfo);
        break;
      case 10:
        var d = b.type._context, e = b.memoizedProps.value;
        G(Wg, d._currentValue);
        d._currentValue = e;
        break;
      case 13:
        d = b.memoizedState;
        if (null !== d) {
          if (null !== d.dehydrated) return G(L, L.current & 1), b.flags |= 128, null;
          if (0 !== (c & b.child.childLanes)) return oj(a, b, c);
          G(L, L.current & 1);
          a = Zi(a, b, c);
          return null !== a ? a.sibling : null;
        }
        G(L, L.current & 1);
        break;
      case 19:
        d = 0 !== (c & b.childLanes);
        if (0 !== (a.flags & 128)) {
          if (d) return xj(a, b, c);
          b.flags |= 128;
        }
        e = b.memoizedState;
        null !== e && (e.rendering = null, e.tail = null, e.lastEffect = null);
        G(L, L.current);
        if (d) break;
        else return null;
      case 22:
      case 23:
        return b.lanes = 0, dj(a, b, c);
    }
    return Zi(a, b, c);
  }
  var zj, Aj, Bj, Cj;
  zj = function(a, b) {
    for (var c = b.child; null !== c; ) {
      if (5 === c.tag || 6 === c.tag) a.appendChild(c.stateNode);
      else if (4 !== c.tag && null !== c.child) {
        c.child.return = c;
        c = c.child;
        continue;
      }
      if (c === b) break;
      for (; null === c.sibling; ) {
        if (null === c.return || c.return === b) return;
        c = c.return;
      }
      c.sibling.return = c.return;
      c = c.sibling;
    }
  };
  Aj = function() {
  };
  Bj = function(a, b, c, d) {
    var e = a.memoizedProps;
    if (e !== d) {
      a = b.stateNode;
      xh(uh.current);
      var f = null;
      switch (c) {
        case "input":
          e = Ya(a, e);
          d = Ya(a, d);
          f = [];
          break;
        case "select":
          e = A({}, e, { value: void 0 });
          d = A({}, d, { value: void 0 });
          f = [];
          break;
        case "textarea":
          e = gb(a, e);
          d = gb(a, d);
          f = [];
          break;
        default:
          "function" !== typeof e.onClick && "function" === typeof d.onClick && (a.onclick = Bf);
      }
      ub(c, d);
      var g;
      c = null;
      for (l in e) if (!d.hasOwnProperty(l) && e.hasOwnProperty(l) && null != e[l]) if ("style" === l) {
        var h = e[l];
        for (g in h) h.hasOwnProperty(g) && (c || (c = {}), c[g] = "");
      } else "dangerouslySetInnerHTML" !== l && "children" !== l && "suppressContentEditableWarning" !== l && "suppressHydrationWarning" !== l && "autoFocus" !== l && (ea.hasOwnProperty(l) ? f || (f = []) : (f = f || []).push(l, null));
      for (l in d) {
        var k = d[l];
        h = null != e ? e[l] : void 0;
        if (d.hasOwnProperty(l) && k !== h && (null != k || null != h)) if ("style" === l) if (h) {
          for (g in h) !h.hasOwnProperty(g) || k && k.hasOwnProperty(g) || (c || (c = {}), c[g] = "");
          for (g in k) k.hasOwnProperty(g) && h[g] !== k[g] && (c || (c = {}), c[g] = k[g]);
        } else c || (f || (f = []), f.push(
          l,
          c
        )), c = k;
        else "dangerouslySetInnerHTML" === l ? (k = k ? k.__html : void 0, h = h ? h.__html : void 0, null != k && h !== k && (f = f || []).push(l, k)) : "children" === l ? "string" !== typeof k && "number" !== typeof k || (f = f || []).push(l, "" + k) : "suppressContentEditableWarning" !== l && "suppressHydrationWarning" !== l && (ea.hasOwnProperty(l) ? (null != k && "onScroll" === l && D("scroll", a), f || h === k || (f = [])) : (f = f || []).push(l, k));
      }
      c && (f = f || []).push("style", c);
      var l = f;
      if (b.updateQueue = l) b.flags |= 4;
    }
  };
  Cj = function(a, b, c, d) {
    c !== d && (b.flags |= 4);
  };
  function Dj(a, b) {
    if (!I) switch (a.tailMode) {
      case "hidden":
        b = a.tail;
        for (var c = null; null !== b; ) null !== b.alternate && (c = b), b = b.sibling;
        null === c ? a.tail = null : c.sibling = null;
        break;
      case "collapsed":
        c = a.tail;
        for (var d = null; null !== c; ) null !== c.alternate && (d = c), c = c.sibling;
        null === d ? b || null === a.tail ? a.tail = null : a.tail.sibling = null : d.sibling = null;
    }
  }
  function S(a) {
    var b = null !== a.alternate && a.alternate.child === a.child, c = 0, d = 0;
    if (b) for (var e = a.child; null !== e; ) c |= e.lanes | e.childLanes, d |= e.subtreeFlags & 14680064, d |= e.flags & 14680064, e.return = a, e = e.sibling;
    else for (e = a.child; null !== e; ) c |= e.lanes | e.childLanes, d |= e.subtreeFlags, d |= e.flags, e.return = a, e = e.sibling;
    a.subtreeFlags |= d;
    a.childLanes = c;
    return b;
  }
  function Ej(a, b, c) {
    var d = b.pendingProps;
    wg(b);
    switch (b.tag) {
      case 2:
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return S(b), null;
      case 1:
        return Zf(b.type) && $f(), S(b), null;
      case 3:
        d = b.stateNode;
        zh();
        E(Wf);
        E(H);
        Eh();
        d.pendingContext && (d.context = d.pendingContext, d.pendingContext = null);
        if (null === a || null === a.child) Gg(b) ? b.flags |= 4 : null === a || a.memoizedState.isDehydrated && 0 === (b.flags & 256) || (b.flags |= 1024, null !== zg && (Fj(zg), zg = null));
        Aj(a, b);
        S(b);
        return null;
      case 5:
        Bh(b);
        var e = xh(wh.current);
        c = b.type;
        if (null !== a && null != b.stateNode) Bj(a, b, c, d, e), a.ref !== b.ref && (b.flags |= 512, b.flags |= 2097152);
        else {
          if (!d) {
            if (null === b.stateNode) throw Error(p(166));
            S(b);
            return null;
          }
          a = xh(uh.current);
          if (Gg(b)) {
            d = b.stateNode;
            c = b.type;
            var f = b.memoizedProps;
            d[Of] = b;
            d[Pf] = f;
            a = 0 !== (b.mode & 1);
            switch (c) {
              case "dialog":
                D("cancel", d);
                D("close", d);
                break;
              case "iframe":
              case "object":
              case "embed":
                D("load", d);
                break;
              case "video":
              case "audio":
                for (e = 0; e < lf.length; e++) D(lf[e], d);
                break;
              case "source":
                D("error", d);
                break;
              case "img":
              case "image":
              case "link":
                D(
                  "error",
                  d
                );
                D("load", d);
                break;
              case "details":
                D("toggle", d);
                break;
              case "input":
                Za(d, f);
                D("invalid", d);
                break;
              case "select":
                d._wrapperState = { wasMultiple: !!f.multiple };
                D("invalid", d);
                break;
              case "textarea":
                hb(d, f), D("invalid", d);
            }
            ub(c, f);
            e = null;
            for (var g in f) if (f.hasOwnProperty(g)) {
              var h = f[g];
              "children" === g ? "string" === typeof h ? d.textContent !== h && (true !== f.suppressHydrationWarning && Af(d.textContent, h, a), e = ["children", h]) : "number" === typeof h && d.textContent !== "" + h && (true !== f.suppressHydrationWarning && Af(
                d.textContent,
                h,
                a
              ), e = ["children", "" + h]) : ea.hasOwnProperty(g) && null != h && "onScroll" === g && D("scroll", d);
            }
            switch (c) {
              case "input":
                Va(d);
                db(d, f, true);
                break;
              case "textarea":
                Va(d);
                jb(d);
                break;
              case "select":
              case "option":
                break;
              default:
                "function" === typeof f.onClick && (d.onclick = Bf);
            }
            d = e;
            b.updateQueue = d;
            null !== d && (b.flags |= 4);
          } else {
            g = 9 === e.nodeType ? e : e.ownerDocument;
            "http://www.w3.org/1999/xhtml" === a && (a = kb(c));
            "http://www.w3.org/1999/xhtml" === a ? "script" === c ? (a = g.createElement("div"), a.innerHTML = "<script><\/script>", a = a.removeChild(a.firstChild)) : "string" === typeof d.is ? a = g.createElement(c, { is: d.is }) : (a = g.createElement(c), "select" === c && (g = a, d.multiple ? g.multiple = true : d.size && (g.size = d.size))) : a = g.createElementNS(a, c);
            a[Of] = b;
            a[Pf] = d;
            zj(a, b, false, false);
            b.stateNode = a;
            a: {
              g = vb(c, d);
              switch (c) {
                case "dialog":
                  D("cancel", a);
                  D("close", a);
                  e = d;
                  break;
                case "iframe":
                case "object":
                case "embed":
                  D("load", a);
                  e = d;
                  break;
                case "video":
                case "audio":
                  for (e = 0; e < lf.length; e++) D(lf[e], a);
                  e = d;
                  break;
                case "source":
                  D("error", a);
                  e = d;
                  break;
                case "img":
                case "image":
                case "link":
                  D(
                    "error",
                    a
                  );
                  D("load", a);
                  e = d;
                  break;
                case "details":
                  D("toggle", a);
                  e = d;
                  break;
                case "input":
                  Za(a, d);
                  e = Ya(a, d);
                  D("invalid", a);
                  break;
                case "option":
                  e = d;
                  break;
                case "select":
                  a._wrapperState = { wasMultiple: !!d.multiple };
                  e = A({}, d, { value: void 0 });
                  D("invalid", a);
                  break;
                case "textarea":
                  hb(a, d);
                  e = gb(a, d);
                  D("invalid", a);
                  break;
                default:
                  e = d;
              }
              ub(c, e);
              h = e;
              for (f in h) if (h.hasOwnProperty(f)) {
                var k = h[f];
                "style" === f ? sb(a, k) : "dangerouslySetInnerHTML" === f ? (k = k ? k.__html : void 0, null != k && nb(a, k)) : "children" === f ? "string" === typeof k ? ("textarea" !== c || "" !== k) && ob(a, k) : "number" === typeof k && ob(a, "" + k) : "suppressContentEditableWarning" !== f && "suppressHydrationWarning" !== f && "autoFocus" !== f && (ea.hasOwnProperty(f) ? null != k && "onScroll" === f && D("scroll", a) : null != k && ta(a, f, k, g));
              }
              switch (c) {
                case "input":
                  Va(a);
                  db(a, d, false);
                  break;
                case "textarea":
                  Va(a);
                  jb(a);
                  break;
                case "option":
                  null != d.value && a.setAttribute("value", "" + Sa(d.value));
                  break;
                case "select":
                  a.multiple = !!d.multiple;
                  f = d.value;
                  null != f ? fb(a, !!d.multiple, f, false) : null != d.defaultValue && fb(
                    a,
                    !!d.multiple,
                    d.defaultValue,
                    true
                  );
                  break;
                default:
                  "function" === typeof e.onClick && (a.onclick = Bf);
              }
              switch (c) {
                case "button":
                case "input":
                case "select":
                case "textarea":
                  d = !!d.autoFocus;
                  break a;
                case "img":
                  d = true;
                  break a;
                default:
                  d = false;
              }
            }
            d && (b.flags |= 4);
          }
          null !== b.ref && (b.flags |= 512, b.flags |= 2097152);
        }
        S(b);
        return null;
      case 6:
        if (a && null != b.stateNode) Cj(a, b, a.memoizedProps, d);
        else {
          if ("string" !== typeof d && null === b.stateNode) throw Error(p(166));
          c = xh(wh.current);
          xh(uh.current);
          if (Gg(b)) {
            d = b.stateNode;
            c = b.memoizedProps;
            d[Of] = b;
            if (f = d.nodeValue !== c) {
              if (a = xg, null !== a) switch (a.tag) {
                case 3:
                  Af(d.nodeValue, c, 0 !== (a.mode & 1));
                  break;
                case 5:
                  true !== a.memoizedProps.suppressHydrationWarning && Af(d.nodeValue, c, 0 !== (a.mode & 1));
              }
            }
            f && (b.flags |= 4);
          } else d = (9 === c.nodeType ? c : c.ownerDocument).createTextNode(d), d[Of] = b, b.stateNode = d;
        }
        S(b);
        return null;
      case 13:
        E(L);
        d = b.memoizedState;
        if (null === a || null !== a.memoizedState && null !== a.memoizedState.dehydrated) {
          if (I && null !== yg && 0 !== (b.mode & 1) && 0 === (b.flags & 128)) Hg(), Ig(), b.flags |= 98560, f = false;
          else if (f = Gg(b), null !== d && null !== d.dehydrated) {
            if (null === a) {
              if (!f) throw Error(p(318));
              f = b.memoizedState;
              f = null !== f ? f.dehydrated : null;
              if (!f) throw Error(p(317));
              f[Of] = b;
            } else Ig(), 0 === (b.flags & 128) && (b.memoizedState = null), b.flags |= 4;
            S(b);
            f = false;
          } else null !== zg && (Fj(zg), zg = null), f = true;
          if (!f) return b.flags & 65536 ? b : null;
        }
        if (0 !== (b.flags & 128)) return b.lanes = c, b;
        d = null !== d;
        d !== (null !== a && null !== a.memoizedState) && d && (b.child.flags |= 8192, 0 !== (b.mode & 1) && (null === a || 0 !== (L.current & 1) ? 0 === T && (T = 3) : tj()));
        null !== b.updateQueue && (b.flags |= 4);
        S(b);
        return null;
      case 4:
        return zh(), Aj(a, b), null === a && sf(b.stateNode.containerInfo), S(b), null;
      case 10:
        return ah(b.type._context), S(b), null;
      case 17:
        return Zf(b.type) && $f(), S(b), null;
      case 19:
        E(L);
        f = b.memoizedState;
        if (null === f) return S(b), null;
        d = 0 !== (b.flags & 128);
        g = f.rendering;
        if (null === g) if (d) Dj(f, false);
        else {
          if (0 !== T || null !== a && 0 !== (a.flags & 128)) for (a = b.child; null !== a; ) {
            g = Ch(a);
            if (null !== g) {
              b.flags |= 128;
              Dj(f, false);
              d = g.updateQueue;
              null !== d && (b.updateQueue = d, b.flags |= 4);
              b.subtreeFlags = 0;
              d = c;
              for (c = b.child; null !== c; ) f = c, a = d, f.flags &= 14680066, g = f.alternate, null === g ? (f.childLanes = 0, f.lanes = a, f.child = null, f.subtreeFlags = 0, f.memoizedProps = null, f.memoizedState = null, f.updateQueue = null, f.dependencies = null, f.stateNode = null) : (f.childLanes = g.childLanes, f.lanes = g.lanes, f.child = g.child, f.subtreeFlags = 0, f.deletions = null, f.memoizedProps = g.memoizedProps, f.memoizedState = g.memoizedState, f.updateQueue = g.updateQueue, f.type = g.type, a = g.dependencies, f.dependencies = null === a ? null : { lanes: a.lanes, firstContext: a.firstContext }), c = c.sibling;
              G(L, L.current & 1 | 2);
              return b.child;
            }
            a = a.sibling;
          }
          null !== f.tail && B() > Gj && (b.flags |= 128, d = true, Dj(f, false), b.lanes = 4194304);
        }
        else {
          if (!d) if (a = Ch(g), null !== a) {
            if (b.flags |= 128, d = true, c = a.updateQueue, null !== c && (b.updateQueue = c, b.flags |= 4), Dj(f, true), null === f.tail && "hidden" === f.tailMode && !g.alternate && !I) return S(b), null;
          } else 2 * B() - f.renderingStartTime > Gj && 1073741824 !== c && (b.flags |= 128, d = true, Dj(f, false), b.lanes = 4194304);
          f.isBackwards ? (g.sibling = b.child, b.child = g) : (c = f.last, null !== c ? c.sibling = g : b.child = g, f.last = g);
        }
        if (null !== f.tail) return b = f.tail, f.rendering = b, f.tail = b.sibling, f.renderingStartTime = B(), b.sibling = null, c = L.current, G(L, d ? c & 1 | 2 : c & 1), b;
        S(b);
        return null;
      case 22:
      case 23:
        return Hj(), d = null !== b.memoizedState, null !== a && null !== a.memoizedState !== d && (b.flags |= 8192), d && 0 !== (b.mode & 1) ? 0 !== (fj & 1073741824) && (S(b), b.subtreeFlags & 6 && (b.flags |= 8192)) : S(b), null;
      case 24:
        return null;
      case 25:
        return null;
    }
    throw Error(p(156, b.tag));
  }
  function Ij(a, b) {
    wg(b);
    switch (b.tag) {
      case 1:
        return Zf(b.type) && $f(), a = b.flags, a & 65536 ? (b.flags = a & -65537 | 128, b) : null;
      case 3:
        return zh(), E(Wf), E(H), Eh(), a = b.flags, 0 !== (a & 65536) && 0 === (a & 128) ? (b.flags = a & -65537 | 128, b) : null;
      case 5:
        return Bh(b), null;
      case 13:
        E(L);
        a = b.memoizedState;
        if (null !== a && null !== a.dehydrated) {
          if (null === b.alternate) throw Error(p(340));
          Ig();
        }
        a = b.flags;
        return a & 65536 ? (b.flags = a & -65537 | 128, b) : null;
      case 19:
        return E(L), null;
      case 4:
        return zh(), null;
      case 10:
        return ah(b.type._context), null;
      case 22:
      case 23:
        return Hj(), null;
      case 24:
        return null;
      default:
        return null;
    }
  }
  var Jj = false, U = false, Kj = "function" === typeof WeakSet ? WeakSet : Set, V = null;
  function Lj(a, b) {
    var c = a.ref;
    if (null !== c) if ("function" === typeof c) try {
      c(null);
    } catch (d) {
      W(a, b, d);
    }
    else c.current = null;
  }
  function Mj(a, b, c) {
    try {
      c();
    } catch (d) {
      W(a, b, d);
    }
  }
  var Nj = false;
  function Oj(a, b) {
    Cf = dd;
    a = Me();
    if (Ne(a)) {
      if ("selectionStart" in a) var c = { start: a.selectionStart, end: a.selectionEnd };
      else a: {
        c = (c = a.ownerDocument) && c.defaultView || window;
        var d = c.getSelection && c.getSelection();
        if (d && 0 !== d.rangeCount) {
          c = d.anchorNode;
          var e = d.anchorOffset, f = d.focusNode;
          d = d.focusOffset;
          try {
            c.nodeType, f.nodeType;
          } catch (F) {
            c = null;
            break a;
          }
          var g = 0, h = -1, k = -1, l = 0, m = 0, q = a, r = null;
          b: for (; ; ) {
            for (var y; ; ) {
              q !== c || 0 !== e && 3 !== q.nodeType || (h = g + e);
              q !== f || 0 !== d && 3 !== q.nodeType || (k = g + d);
              3 === q.nodeType && (g += q.nodeValue.length);
              if (null === (y = q.firstChild)) break;
              r = q;
              q = y;
            }
            for (; ; ) {
              if (q === a) break b;
              r === c && ++l === e && (h = g);
              r === f && ++m === d && (k = g);
              if (null !== (y = q.nextSibling)) break;
              q = r;
              r = q.parentNode;
            }
            q = y;
          }
          c = -1 === h || -1 === k ? null : { start: h, end: k };
        } else c = null;
      }
      c = c || { start: 0, end: 0 };
    } else c = null;
    Df = { focusedElem: a, selectionRange: c };
    dd = false;
    for (V = b; null !== V; ) if (b = V, a = b.child, 0 !== (b.subtreeFlags & 1028) && null !== a) a.return = b, V = a;
    else for (; null !== V; ) {
      b = V;
      try {
        var n = b.alternate;
        if (0 !== (b.flags & 1024)) switch (b.tag) {
          case 0:
          case 11:
          case 15:
            break;
          case 1:
            if (null !== n) {
              var t = n.memoizedProps, J = n.memoizedState, x = b.stateNode, w = x.getSnapshotBeforeUpdate(b.elementType === b.type ? t : Ci(b.type, t), J);
              x.__reactInternalSnapshotBeforeUpdate = w;
            }
            break;
          case 3:
            var u = b.stateNode.containerInfo;
            1 === u.nodeType ? u.textContent = "" : 9 === u.nodeType && u.documentElement && u.removeChild(u.documentElement);
            break;
          case 5:
          case 6:
          case 4:
          case 17:
            break;
          default:
            throw Error(p(163));
        }
      } catch (F) {
        W(b, b.return, F);
      }
      a = b.sibling;
      if (null !== a) {
        a.return = b.return;
        V = a;
        break;
      }
      V = b.return;
    }
    n = Nj;
    Nj = false;
    return n;
  }
  function Pj(a, b, c) {
    var d = b.updateQueue;
    d = null !== d ? d.lastEffect : null;
    if (null !== d) {
      var e = d = d.next;
      do {
        if ((e.tag & a) === a) {
          var f = e.destroy;
          e.destroy = void 0;
          void 0 !== f && Mj(b, c, f);
        }
        e = e.next;
      } while (e !== d);
    }
  }
  function Qj(a, b) {
    b = b.updateQueue;
    b = null !== b ? b.lastEffect : null;
    if (null !== b) {
      var c = b = b.next;
      do {
        if ((c.tag & a) === a) {
          var d = c.create;
          c.destroy = d();
        }
        c = c.next;
      } while (c !== b);
    }
  }
  function Rj(a) {
    var b = a.ref;
    if (null !== b) {
      var c = a.stateNode;
      switch (a.tag) {
        case 5:
          a = c;
          break;
        default:
          a = c;
      }
      "function" === typeof b ? b(a) : b.current = a;
    }
  }
  function Sj(a) {
    var b = a.alternate;
    null !== b && (a.alternate = null, Sj(b));
    a.child = null;
    a.deletions = null;
    a.sibling = null;
    5 === a.tag && (b = a.stateNode, null !== b && (delete b[Of], delete b[Pf], delete b[of], delete b[Qf], delete b[Rf]));
    a.stateNode = null;
    a.return = null;
    a.dependencies = null;
    a.memoizedProps = null;
    a.memoizedState = null;
    a.pendingProps = null;
    a.stateNode = null;
    a.updateQueue = null;
  }
  function Tj(a) {
    return 5 === a.tag || 3 === a.tag || 4 === a.tag;
  }
  function Uj(a) {
    a: for (; ; ) {
      for (; null === a.sibling; ) {
        if (null === a.return || Tj(a.return)) return null;
        a = a.return;
      }
      a.sibling.return = a.return;
      for (a = a.sibling; 5 !== a.tag && 6 !== a.tag && 18 !== a.tag; ) {
        if (a.flags & 2) continue a;
        if (null === a.child || 4 === a.tag) continue a;
        else a.child.return = a, a = a.child;
      }
      if (!(a.flags & 2)) return a.stateNode;
    }
  }
  function Vj(a, b, c) {
    var d = a.tag;
    if (5 === d || 6 === d) a = a.stateNode, b ? 8 === c.nodeType ? c.parentNode.insertBefore(a, b) : c.insertBefore(a, b) : (8 === c.nodeType ? (b = c.parentNode, b.insertBefore(a, c)) : (b = c, b.appendChild(a)), c = c._reactRootContainer, null !== c && void 0 !== c || null !== b.onclick || (b.onclick = Bf));
    else if (4 !== d && (a = a.child, null !== a)) for (Vj(a, b, c), a = a.sibling; null !== a; ) Vj(a, b, c), a = a.sibling;
  }
  function Wj(a, b, c) {
    var d = a.tag;
    if (5 === d || 6 === d) a = a.stateNode, b ? c.insertBefore(a, b) : c.appendChild(a);
    else if (4 !== d && (a = a.child, null !== a)) for (Wj(a, b, c), a = a.sibling; null !== a; ) Wj(a, b, c), a = a.sibling;
  }
  var X2 = null, Xj = false;
  function Yj(a, b, c) {
    for (c = c.child; null !== c; ) Zj(a, b, c), c = c.sibling;
  }
  function Zj(a, b, c) {
    if (lc && "function" === typeof lc.onCommitFiberUnmount) try {
      lc.onCommitFiberUnmount(kc, c);
    } catch (h) {
    }
    switch (c.tag) {
      case 5:
        U || Lj(c, b);
      case 6:
        var d = X2, e = Xj;
        X2 = null;
        Yj(a, b, c);
        X2 = d;
        Xj = e;
        null !== X2 && (Xj ? (a = X2, c = c.stateNode, 8 === a.nodeType ? a.parentNode.removeChild(c) : a.removeChild(c)) : X2.removeChild(c.stateNode));
        break;
      case 18:
        null !== X2 && (Xj ? (a = X2, c = c.stateNode, 8 === a.nodeType ? Kf(a.parentNode, c) : 1 === a.nodeType && Kf(a, c), bd(a)) : Kf(X2, c.stateNode));
        break;
      case 4:
        d = X2;
        e = Xj;
        X2 = c.stateNode.containerInfo;
        Xj = true;
        Yj(a, b, c);
        X2 = d;
        Xj = e;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        if (!U && (d = c.updateQueue, null !== d && (d = d.lastEffect, null !== d))) {
          e = d = d.next;
          do {
            var f = e, g = f.destroy;
            f = f.tag;
            void 0 !== g && (0 !== (f & 2) ? Mj(c, b, g) : 0 !== (f & 4) && Mj(c, b, g));
            e = e.next;
          } while (e !== d);
        }
        Yj(a, b, c);
        break;
      case 1:
        if (!U && (Lj(c, b), d = c.stateNode, "function" === typeof d.componentWillUnmount)) try {
          d.props = c.memoizedProps, d.state = c.memoizedState, d.componentWillUnmount();
        } catch (h) {
          W(c, b, h);
        }
        Yj(a, b, c);
        break;
      case 21:
        Yj(a, b, c);
        break;
      case 22:
        c.mode & 1 ? (U = (d = U) || null !== c.memoizedState, Yj(a, b, c), U = d) : Yj(a, b, c);
        break;
      default:
        Yj(a, b, c);
    }
  }
  function ak(a) {
    var b = a.updateQueue;
    if (null !== b) {
      a.updateQueue = null;
      var c = a.stateNode;
      null === c && (c = a.stateNode = new Kj());
      b.forEach(function(b2) {
        var d = bk.bind(null, a, b2);
        c.has(b2) || (c.add(b2), b2.then(d, d));
      });
    }
  }
  function ck(a, b) {
    var c = b.deletions;
    if (null !== c) for (var d = 0; d < c.length; d++) {
      var e = c[d];
      try {
        var f = a, g = b, h = g;
        a: for (; null !== h; ) {
          switch (h.tag) {
            case 5:
              X2 = h.stateNode;
              Xj = false;
              break a;
            case 3:
              X2 = h.stateNode.containerInfo;
              Xj = true;
              break a;
            case 4:
              X2 = h.stateNode.containerInfo;
              Xj = true;
              break a;
          }
          h = h.return;
        }
        if (null === X2) throw Error(p(160));
        Zj(f, g, e);
        X2 = null;
        Xj = false;
        var k = e.alternate;
        null !== k && (k.return = null);
        e.return = null;
      } catch (l) {
        W(e, b, l);
      }
    }
    if (b.subtreeFlags & 12854) for (b = b.child; null !== b; ) dk(b, a), b = b.sibling;
  }
  function dk(a, b) {
    var c = a.alternate, d = a.flags;
    switch (a.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        ck(b, a);
        ek(a);
        if (d & 4) {
          try {
            Pj(3, a, a.return), Qj(3, a);
          } catch (t) {
            W(a, a.return, t);
          }
          try {
            Pj(5, a, a.return);
          } catch (t) {
            W(a, a.return, t);
          }
        }
        break;
      case 1:
        ck(b, a);
        ek(a);
        d & 512 && null !== c && Lj(c, c.return);
        break;
      case 5:
        ck(b, a);
        ek(a);
        d & 512 && null !== c && Lj(c, c.return);
        if (a.flags & 32) {
          var e = a.stateNode;
          try {
            ob(e, "");
          } catch (t) {
            W(a, a.return, t);
          }
        }
        if (d & 4 && (e = a.stateNode, null != e)) {
          var f = a.memoizedProps, g = null !== c ? c.memoizedProps : f, h = a.type, k = a.updateQueue;
          a.updateQueue = null;
          if (null !== k) try {
            "input" === h && "radio" === f.type && null != f.name && ab(e, f);
            vb(h, g);
            var l = vb(h, f);
            for (g = 0; g < k.length; g += 2) {
              var m = k[g], q = k[g + 1];
              "style" === m ? sb(e, q) : "dangerouslySetInnerHTML" === m ? nb(e, q) : "children" === m ? ob(e, q) : ta(e, m, q, l);
            }
            switch (h) {
              case "input":
                bb(e, f);
                break;
              case "textarea":
                ib(e, f);
                break;
              case "select":
                var r = e._wrapperState.wasMultiple;
                e._wrapperState.wasMultiple = !!f.multiple;
                var y = f.value;
                null != y ? fb(e, !!f.multiple, y, false) : r !== !!f.multiple && (null != f.defaultValue ? fb(
                  e,
                  !!f.multiple,
                  f.defaultValue,
                  true
                ) : fb(e, !!f.multiple, f.multiple ? [] : "", false));
            }
            e[Pf] = f;
          } catch (t) {
            W(a, a.return, t);
          }
        }
        break;
      case 6:
        ck(b, a);
        ek(a);
        if (d & 4) {
          if (null === a.stateNode) throw Error(p(162));
          e = a.stateNode;
          f = a.memoizedProps;
          try {
            e.nodeValue = f;
          } catch (t) {
            W(a, a.return, t);
          }
        }
        break;
      case 3:
        ck(b, a);
        ek(a);
        if (d & 4 && null !== c && c.memoizedState.isDehydrated) try {
          bd(b.containerInfo);
        } catch (t) {
          W(a, a.return, t);
        }
        break;
      case 4:
        ck(b, a);
        ek(a);
        break;
      case 13:
        ck(b, a);
        ek(a);
        e = a.child;
        e.flags & 8192 && (f = null !== e.memoizedState, e.stateNode.isHidden = f, !f || null !== e.alternate && null !== e.alternate.memoizedState || (fk = B()));
        d & 4 && ak(a);
        break;
      case 22:
        m = null !== c && null !== c.memoizedState;
        a.mode & 1 ? (U = (l = U) || m, ck(b, a), U = l) : ck(b, a);
        ek(a);
        if (d & 8192) {
          l = null !== a.memoizedState;
          if ((a.stateNode.isHidden = l) && !m && 0 !== (a.mode & 1)) for (V = a, m = a.child; null !== m; ) {
            for (q = V = m; null !== V; ) {
              r = V;
              y = r.child;
              switch (r.tag) {
                case 0:
                case 11:
                case 14:
                case 15:
                  Pj(4, r, r.return);
                  break;
                case 1:
                  Lj(r, r.return);
                  var n = r.stateNode;
                  if ("function" === typeof n.componentWillUnmount) {
                    d = r;
                    c = r.return;
                    try {
                      b = d, n.props = b.memoizedProps, n.state = b.memoizedState, n.componentWillUnmount();
                    } catch (t) {
                      W(d, c, t);
                    }
                  }
                  break;
                case 5:
                  Lj(r, r.return);
                  break;
                case 22:
                  if (null !== r.memoizedState) {
                    gk(q);
                    continue;
                  }
              }
              null !== y ? (y.return = r, V = y) : gk(q);
            }
            m = m.sibling;
          }
          a: for (m = null, q = a; ; ) {
            if (5 === q.tag) {
              if (null === m) {
                m = q;
                try {
                  e = q.stateNode, l ? (f = e.style, "function" === typeof f.setProperty ? f.setProperty("display", "none", "important") : f.display = "none") : (h = q.stateNode, k = q.memoizedProps.style, g = void 0 !== k && null !== k && k.hasOwnProperty("display") ? k.display : null, h.style.display = rb("display", g));
                } catch (t) {
                  W(a, a.return, t);
                }
              }
            } else if (6 === q.tag) {
              if (null === m) try {
                q.stateNode.nodeValue = l ? "" : q.memoizedProps;
              } catch (t) {
                W(a, a.return, t);
              }
            } else if ((22 !== q.tag && 23 !== q.tag || null === q.memoizedState || q === a) && null !== q.child) {
              q.child.return = q;
              q = q.child;
              continue;
            }
            if (q === a) break a;
            for (; null === q.sibling; ) {
              if (null === q.return || q.return === a) break a;
              m === q && (m = null);
              q = q.return;
            }
            m === q && (m = null);
            q.sibling.return = q.return;
            q = q.sibling;
          }
        }
        break;
      case 19:
        ck(b, a);
        ek(a);
        d & 4 && ak(a);
        break;
      case 21:
        break;
      default:
        ck(
          b,
          a
        ), ek(a);
    }
  }
  function ek(a) {
    var b = a.flags;
    if (b & 2) {
      try {
        a: {
          for (var c = a.return; null !== c; ) {
            if (Tj(c)) {
              var d = c;
              break a;
            }
            c = c.return;
          }
          throw Error(p(160));
        }
        switch (d.tag) {
          case 5:
            var e = d.stateNode;
            d.flags & 32 && (ob(e, ""), d.flags &= -33);
            var f = Uj(a);
            Wj(a, f, e);
            break;
          case 3:
          case 4:
            var g = d.stateNode.containerInfo, h = Uj(a);
            Vj(a, h, g);
            break;
          default:
            throw Error(p(161));
        }
      } catch (k) {
        W(a, a.return, k);
      }
      a.flags &= -3;
    }
    b & 4096 && (a.flags &= -4097);
  }
  function hk(a, b, c) {
    V = a;
    ik(a);
  }
  function ik(a, b, c) {
    for (var d = 0 !== (a.mode & 1); null !== V; ) {
      var e = V, f = e.child;
      if (22 === e.tag && d) {
        var g = null !== e.memoizedState || Jj;
        if (!g) {
          var h = e.alternate, k = null !== h && null !== h.memoizedState || U;
          h = Jj;
          var l = U;
          Jj = g;
          if ((U = k) && !l) for (V = e; null !== V; ) g = V, k = g.child, 22 === g.tag && null !== g.memoizedState ? jk(e) : null !== k ? (k.return = g, V = k) : jk(e);
          for (; null !== f; ) V = f, ik(f), f = f.sibling;
          V = e;
          Jj = h;
          U = l;
        }
        kk(a);
      } else 0 !== (e.subtreeFlags & 8772) && null !== f ? (f.return = e, V = f) : kk(a);
    }
  }
  function kk(a) {
    for (; null !== V; ) {
      var b = V;
      if (0 !== (b.flags & 8772)) {
        var c = b.alternate;
        try {
          if (0 !== (b.flags & 8772)) switch (b.tag) {
            case 0:
            case 11:
            case 15:
              U || Qj(5, b);
              break;
            case 1:
              var d = b.stateNode;
              if (b.flags & 4 && !U) if (null === c) d.componentDidMount();
              else {
                var e = b.elementType === b.type ? c.memoizedProps : Ci(b.type, c.memoizedProps);
                d.componentDidUpdate(e, c.memoizedState, d.__reactInternalSnapshotBeforeUpdate);
              }
              var f = b.updateQueue;
              null !== f && sh(b, f, d);
              break;
            case 3:
              var g = b.updateQueue;
              if (null !== g) {
                c = null;
                if (null !== b.child) switch (b.child.tag) {
                  case 5:
                    c = b.child.stateNode;
                    break;
                  case 1:
                    c = b.child.stateNode;
                }
                sh(b, g, c);
              }
              break;
            case 5:
              var h = b.stateNode;
              if (null === c && b.flags & 4) {
                c = h;
                var k = b.memoizedProps;
                switch (b.type) {
                  case "button":
                  case "input":
                  case "select":
                  case "textarea":
                    k.autoFocus && c.focus();
                    break;
                  case "img":
                    k.src && (c.src = k.src);
                }
              }
              break;
            case 6:
              break;
            case 4:
              break;
            case 12:
              break;
            case 13:
              if (null === b.memoizedState) {
                var l = b.alternate;
                if (null !== l) {
                  var m = l.memoizedState;
                  if (null !== m) {
                    var q = m.dehydrated;
                    null !== q && bd(q);
                  }
                }
              }
              break;
            case 19:
            case 17:
            case 21:
            case 22:
            case 23:
            case 25:
              break;
            default:
              throw Error(p(163));
          }
          U || b.flags & 512 && Rj(b);
        } catch (r) {
          W(b, b.return, r);
        }
      }
      if (b === a) {
        V = null;
        break;
      }
      c = b.sibling;
      if (null !== c) {
        c.return = b.return;
        V = c;
        break;
      }
      V = b.return;
    }
  }
  function gk(a) {
    for (; null !== V; ) {
      var b = V;
      if (b === a) {
        V = null;
        break;
      }
      var c = b.sibling;
      if (null !== c) {
        c.return = b.return;
        V = c;
        break;
      }
      V = b.return;
    }
  }
  function jk(a) {
    for (; null !== V; ) {
      var b = V;
      try {
        switch (b.tag) {
          case 0:
          case 11:
          case 15:
            var c = b.return;
            try {
              Qj(4, b);
            } catch (k) {
              W(b, c, k);
            }
            break;
          case 1:
            var d = b.stateNode;
            if ("function" === typeof d.componentDidMount) {
              var e = b.return;
              try {
                d.componentDidMount();
              } catch (k) {
                W(b, e, k);
              }
            }
            var f = b.return;
            try {
              Rj(b);
            } catch (k) {
              W(b, f, k);
            }
            break;
          case 5:
            var g = b.return;
            try {
              Rj(b);
            } catch (k) {
              W(b, g, k);
            }
        }
      } catch (k) {
        W(b, b.return, k);
      }
      if (b === a) {
        V = null;
        break;
      }
      var h = b.sibling;
      if (null !== h) {
        h.return = b.return;
        V = h;
        break;
      }
      V = b.return;
    }
  }
  var lk = Math.ceil, mk = ua.ReactCurrentDispatcher, nk = ua.ReactCurrentOwner, ok = ua.ReactCurrentBatchConfig, K = 0, Q = null, Y = null, Z = 0, fj = 0, ej = Uf(0), T = 0, pk = null, rh = 0, qk = 0, rk = 0, sk = null, tk = null, fk = 0, Gj = Infinity, uk = null, Oi = false, Pi = null, Ri = null, vk = false, wk = null, xk = 0, yk = 0, zk = null, Ak = -1, Bk = 0;
  function R() {
    return 0 !== (K & 6) ? B() : -1 !== Ak ? Ak : Ak = B();
  }
  function yi(a) {
    if (0 === (a.mode & 1)) return 1;
    if (0 !== (K & 2) && 0 !== Z) return Z & -Z;
    if (null !== Kg.transition) return 0 === Bk && (Bk = yc()), Bk;
    a = C;
    if (0 !== a) return a;
    a = window.event;
    a = void 0 === a ? 16 : jd(a.type);
    return a;
  }
  function gi(a, b, c, d) {
    if (50 < yk) throw yk = 0, zk = null, Error(p(185));
    Ac(a, c, d);
    if (0 === (K & 2) || a !== Q) a === Q && (0 === (K & 2) && (qk |= c), 4 === T && Ck(a, Z)), Dk(a, d), 1 === c && 0 === K && 0 === (b.mode & 1) && (Gj = B() + 500, fg && jg());
  }
  function Dk(a, b) {
    var c = a.callbackNode;
    wc(a, b);
    var d = uc(a, a === Q ? Z : 0);
    if (0 === d) null !== c && bc(c), a.callbackNode = null, a.callbackPriority = 0;
    else if (b = d & -d, a.callbackPriority !== b) {
      null != c && bc(c);
      if (1 === b) 0 === a.tag ? ig(Ek.bind(null, a)) : hg(Ek.bind(null, a)), Jf(function() {
        0 === (K & 6) && jg();
      }), c = null;
      else {
        switch (Dc(d)) {
          case 1:
            c = fc;
            break;
          case 4:
            c = gc;
            break;
          case 16:
            c = hc;
            break;
          case 536870912:
            c = jc;
            break;
          default:
            c = hc;
        }
        c = Fk(c, Gk.bind(null, a));
      }
      a.callbackPriority = b;
      a.callbackNode = c;
    }
  }
  function Gk(a, b) {
    Ak = -1;
    Bk = 0;
    if (0 !== (K & 6)) throw Error(p(327));
    var c = a.callbackNode;
    if (Hk() && a.callbackNode !== c) return null;
    var d = uc(a, a === Q ? Z : 0);
    if (0 === d) return null;
    if (0 !== (d & 30) || 0 !== (d & a.expiredLanes) || b) b = Ik(a, d);
    else {
      b = d;
      var e = K;
      K |= 2;
      var f = Jk();
      if (Q !== a || Z !== b) uk = null, Gj = B() + 500, Kk(a, b);
      do
        try {
          Lk();
          break;
        } catch (h) {
          Mk(a, h);
        }
      while (1);
      $g();
      mk.current = f;
      K = e;
      null !== Y ? b = 0 : (Q = null, Z = 0, b = T);
    }
    if (0 !== b) {
      2 === b && (e = xc(a), 0 !== e && (d = e, b = Nk(a, e)));
      if (1 === b) throw c = pk, Kk(a, 0), Ck(a, d), Dk(a, B()), c;
      if (6 === b) Ck(a, d);
      else {
        e = a.current.alternate;
        if (0 === (d & 30) && !Ok(e) && (b = Ik(a, d), 2 === b && (f = xc(a), 0 !== f && (d = f, b = Nk(a, f))), 1 === b)) throw c = pk, Kk(a, 0), Ck(a, d), Dk(a, B()), c;
        a.finishedWork = e;
        a.finishedLanes = d;
        switch (b) {
          case 0:
          case 1:
            throw Error(p(345));
          case 2:
            Pk(a, tk, uk);
            break;
          case 3:
            Ck(a, d);
            if ((d & 130023424) === d && (b = fk + 500 - B(), 10 < b)) {
              if (0 !== uc(a, 0)) break;
              e = a.suspendedLanes;
              if ((e & d) !== d) {
                R();
                a.pingedLanes |= a.suspendedLanes & e;
                break;
              }
              a.timeoutHandle = Ff(Pk.bind(null, a, tk, uk), b);
              break;
            }
            Pk(a, tk, uk);
            break;
          case 4:
            Ck(a, d);
            if ((d & 4194240) === d) break;
            b = a.eventTimes;
            for (e = -1; 0 < d; ) {
              var g = 31 - oc(d);
              f = 1 << g;
              g = b[g];
              g > e && (e = g);
              d &= ~f;
            }
            d = e;
            d = B() - d;
            d = (120 > d ? 120 : 480 > d ? 480 : 1080 > d ? 1080 : 1920 > d ? 1920 : 3e3 > d ? 3e3 : 4320 > d ? 4320 : 1960 * lk(d / 1960)) - d;
            if (10 < d) {
              a.timeoutHandle = Ff(Pk.bind(null, a, tk, uk), d);
              break;
            }
            Pk(a, tk, uk);
            break;
          case 5:
            Pk(a, tk, uk);
            break;
          default:
            throw Error(p(329));
        }
      }
    }
    Dk(a, B());
    return a.callbackNode === c ? Gk.bind(null, a) : null;
  }
  function Nk(a, b) {
    var c = sk;
    a.current.memoizedState.isDehydrated && (Kk(a, b).flags |= 256);
    a = Ik(a, b);
    2 !== a && (b = tk, tk = c, null !== b && Fj(b));
    return a;
  }
  function Fj(a) {
    null === tk ? tk = a : tk.push.apply(tk, a);
  }
  function Ok(a) {
    for (var b = a; ; ) {
      if (b.flags & 16384) {
        var c = b.updateQueue;
        if (null !== c && (c = c.stores, null !== c)) for (var d = 0; d < c.length; d++) {
          var e = c[d], f = e.getSnapshot;
          e = e.value;
          try {
            if (!He(f(), e)) return false;
          } catch (g) {
            return false;
          }
        }
      }
      c = b.child;
      if (b.subtreeFlags & 16384 && null !== c) c.return = b, b = c;
      else {
        if (b === a) break;
        for (; null === b.sibling; ) {
          if (null === b.return || b.return === a) return true;
          b = b.return;
        }
        b.sibling.return = b.return;
        b = b.sibling;
      }
    }
    return true;
  }
  function Ck(a, b) {
    b &= ~rk;
    b &= ~qk;
    a.suspendedLanes |= b;
    a.pingedLanes &= ~b;
    for (a = a.expirationTimes; 0 < b; ) {
      var c = 31 - oc(b), d = 1 << c;
      a[c] = -1;
      b &= ~d;
    }
  }
  function Ek(a) {
    if (0 !== (K & 6)) throw Error(p(327));
    Hk();
    var b = uc(a, 0);
    if (0 === (b & 1)) return Dk(a, B()), null;
    var c = Ik(a, b);
    if (0 !== a.tag && 2 === c) {
      var d = xc(a);
      0 !== d && (b = d, c = Nk(a, d));
    }
    if (1 === c) throw c = pk, Kk(a, 0), Ck(a, b), Dk(a, B()), c;
    if (6 === c) throw Error(p(345));
    a.finishedWork = a.current.alternate;
    a.finishedLanes = b;
    Pk(a, tk, uk);
    Dk(a, B());
    return null;
  }
  function Qk(a, b) {
    var c = K;
    K |= 1;
    try {
      return a(b);
    } finally {
      K = c, 0 === K && (Gj = B() + 500, fg && jg());
    }
  }
  function Rk(a) {
    null !== wk && 0 === wk.tag && 0 === (K & 6) && Hk();
    var b = K;
    K |= 1;
    var c = ok.transition, d = C;
    try {
      if (ok.transition = null, C = 1, a) return a();
    } finally {
      C = d, ok.transition = c, K = b, 0 === (K & 6) && jg();
    }
  }
  function Hj() {
    fj = ej.current;
    E(ej);
  }
  function Kk(a, b) {
    a.finishedWork = null;
    a.finishedLanes = 0;
    var c = a.timeoutHandle;
    -1 !== c && (a.timeoutHandle = -1, Gf(c));
    if (null !== Y) for (c = Y.return; null !== c; ) {
      var d = c;
      wg(d);
      switch (d.tag) {
        case 1:
          d = d.type.childContextTypes;
          null !== d && void 0 !== d && $f();
          break;
        case 3:
          zh();
          E(Wf);
          E(H);
          Eh();
          break;
        case 5:
          Bh(d);
          break;
        case 4:
          zh();
          break;
        case 13:
          E(L);
          break;
        case 19:
          E(L);
          break;
        case 10:
          ah(d.type._context);
          break;
        case 22:
        case 23:
          Hj();
      }
      c = c.return;
    }
    Q = a;
    Y = a = Pg(a.current, null);
    Z = fj = b;
    T = 0;
    pk = null;
    rk = qk = rh = 0;
    tk = sk = null;
    if (null !== fh) {
      for (b = 0; b < fh.length; b++) if (c = fh[b], d = c.interleaved, null !== d) {
        c.interleaved = null;
        var e = d.next, f = c.pending;
        if (null !== f) {
          var g = f.next;
          f.next = e;
          d.next = g;
        }
        c.pending = d;
      }
      fh = null;
    }
    return a;
  }
  function Mk(a, b) {
    do {
      var c = Y;
      try {
        $g();
        Fh.current = Rh;
        if (Ih) {
          for (var d = M.memoizedState; null !== d; ) {
            var e = d.queue;
            null !== e && (e.pending = null);
            d = d.next;
          }
          Ih = false;
        }
        Hh = 0;
        O = N = M = null;
        Jh = false;
        Kh = 0;
        nk.current = null;
        if (null === c || null === c.return) {
          T = 1;
          pk = b;
          Y = null;
          break;
        }
        a: {
          var f = a, g = c.return, h = c, k = b;
          b = Z;
          h.flags |= 32768;
          if (null !== k && "object" === typeof k && "function" === typeof k.then) {
            var l = k, m = h, q = m.tag;
            if (0 === (m.mode & 1) && (0 === q || 11 === q || 15 === q)) {
              var r = m.alternate;
              r ? (m.updateQueue = r.updateQueue, m.memoizedState = r.memoizedState, m.lanes = r.lanes) : (m.updateQueue = null, m.memoizedState = null);
            }
            var y = Ui(g);
            if (null !== y) {
              y.flags &= -257;
              Vi(y, g, h, f, b);
              y.mode & 1 && Si(f, l, b);
              b = y;
              k = l;
              var n = b.updateQueue;
              if (null === n) {
                var t = /* @__PURE__ */ new Set();
                t.add(k);
                b.updateQueue = t;
              } else n.add(k);
              break a;
            } else {
              if (0 === (b & 1)) {
                Si(f, l, b);
                tj();
                break a;
              }
              k = Error(p(426));
            }
          } else if (I && h.mode & 1) {
            var J = Ui(g);
            if (null !== J) {
              0 === (J.flags & 65536) && (J.flags |= 256);
              Vi(J, g, h, f, b);
              Jg(Ji(k, h));
              break a;
            }
          }
          f = k = Ji(k, h);
          4 !== T && (T = 2);
          null === sk ? sk = [f] : sk.push(f);
          f = g;
          do {
            switch (f.tag) {
              case 3:
                f.flags |= 65536;
                b &= -b;
                f.lanes |= b;
                var x = Ni(f, k, b);
                ph(f, x);
                break a;
              case 1:
                h = k;
                var w = f.type, u = f.stateNode;
                if (0 === (f.flags & 128) && ("function" === typeof w.getDerivedStateFromError || null !== u && "function" === typeof u.componentDidCatch && (null === Ri || !Ri.has(u)))) {
                  f.flags |= 65536;
                  b &= -b;
                  f.lanes |= b;
                  var F = Qi(f, h, b);
                  ph(f, F);
                  break a;
                }
            }
            f = f.return;
          } while (null !== f);
        }
        Sk(c);
      } catch (na) {
        b = na;
        Y === c && null !== c && (Y = c = c.return);
        continue;
      }
      break;
    } while (1);
  }
  function Jk() {
    var a = mk.current;
    mk.current = Rh;
    return null === a ? Rh : a;
  }
  function tj() {
    if (0 === T || 3 === T || 2 === T) T = 4;
    null === Q || 0 === (rh & 268435455) && 0 === (qk & 268435455) || Ck(Q, Z);
  }
  function Ik(a, b) {
    var c = K;
    K |= 2;
    var d = Jk();
    if (Q !== a || Z !== b) uk = null, Kk(a, b);
    do
      try {
        Tk();
        break;
      } catch (e) {
        Mk(a, e);
      }
    while (1);
    $g();
    K = c;
    mk.current = d;
    if (null !== Y) throw Error(p(261));
    Q = null;
    Z = 0;
    return T;
  }
  function Tk() {
    for (; null !== Y; ) Uk(Y);
  }
  function Lk() {
    for (; null !== Y && !cc(); ) Uk(Y);
  }
  function Uk(a) {
    var b = Vk(a.alternate, a, fj);
    a.memoizedProps = a.pendingProps;
    null === b ? Sk(a) : Y = b;
    nk.current = null;
  }
  function Sk(a) {
    var b = a;
    do {
      var c = b.alternate;
      a = b.return;
      if (0 === (b.flags & 32768)) {
        if (c = Ej(c, b, fj), null !== c) {
          Y = c;
          return;
        }
      } else {
        c = Ij(c, b);
        if (null !== c) {
          c.flags &= 32767;
          Y = c;
          return;
        }
        if (null !== a) a.flags |= 32768, a.subtreeFlags = 0, a.deletions = null;
        else {
          T = 6;
          Y = null;
          return;
        }
      }
      b = b.sibling;
      if (null !== b) {
        Y = b;
        return;
      }
      Y = b = a;
    } while (null !== b);
    0 === T && (T = 5);
  }
  function Pk(a, b, c) {
    var d = C, e = ok.transition;
    try {
      ok.transition = null, C = 1, Wk(a, b, c, d);
    } finally {
      ok.transition = e, C = d;
    }
    return null;
  }
  function Wk(a, b, c, d) {
    do
      Hk();
    while (null !== wk);
    if (0 !== (K & 6)) throw Error(p(327));
    c = a.finishedWork;
    var e = a.finishedLanes;
    if (null === c) return null;
    a.finishedWork = null;
    a.finishedLanes = 0;
    if (c === a.current) throw Error(p(177));
    a.callbackNode = null;
    a.callbackPriority = 0;
    var f = c.lanes | c.childLanes;
    Bc(a, f);
    a === Q && (Y = Q = null, Z = 0);
    0 === (c.subtreeFlags & 2064) && 0 === (c.flags & 2064) || vk || (vk = true, Fk(hc, function() {
      Hk();
      return null;
    }));
    f = 0 !== (c.flags & 15990);
    if (0 !== (c.subtreeFlags & 15990) || f) {
      f = ok.transition;
      ok.transition = null;
      var g = C;
      C = 1;
      var h = K;
      K |= 4;
      nk.current = null;
      Oj(a, c);
      dk(c, a);
      Oe(Df);
      dd = !!Cf;
      Df = Cf = null;
      a.current = c;
      hk(c);
      dc();
      K = h;
      C = g;
      ok.transition = f;
    } else a.current = c;
    vk && (vk = false, wk = a, xk = e);
    f = a.pendingLanes;
    0 === f && (Ri = null);
    mc(c.stateNode);
    Dk(a, B());
    if (null !== b) for (d = a.onRecoverableError, c = 0; c < b.length; c++) e = b[c], d(e.value, { componentStack: e.stack, digest: e.digest });
    if (Oi) throw Oi = false, a = Pi, Pi = null, a;
    0 !== (xk & 1) && 0 !== a.tag && Hk();
    f = a.pendingLanes;
    0 !== (f & 1) ? a === zk ? yk++ : (yk = 0, zk = a) : yk = 0;
    jg();
    return null;
  }
  function Hk() {
    if (null !== wk) {
      var a = Dc(xk), b = ok.transition, c = C;
      try {
        ok.transition = null;
        C = 16 > a ? 16 : a;
        if (null === wk) var d = false;
        else {
          a = wk;
          wk = null;
          xk = 0;
          if (0 !== (K & 6)) throw Error(p(331));
          var e = K;
          K |= 4;
          for (V = a.current; null !== V; ) {
            var f = V, g = f.child;
            if (0 !== (V.flags & 16)) {
              var h = f.deletions;
              if (null !== h) {
                for (var k = 0; k < h.length; k++) {
                  var l = h[k];
                  for (V = l; null !== V; ) {
                    var m = V;
                    switch (m.tag) {
                      case 0:
                      case 11:
                      case 15:
                        Pj(8, m, f);
                    }
                    var q = m.child;
                    if (null !== q) q.return = m, V = q;
                    else for (; null !== V; ) {
                      m = V;
                      var r = m.sibling, y = m.return;
                      Sj(m);
                      if (m === l) {
                        V = null;
                        break;
                      }
                      if (null !== r) {
                        r.return = y;
                        V = r;
                        break;
                      }
                      V = y;
                    }
                  }
                }
                var n = f.alternate;
                if (null !== n) {
                  var t = n.child;
                  if (null !== t) {
                    n.child = null;
                    do {
                      var J = t.sibling;
                      t.sibling = null;
                      t = J;
                    } while (null !== t);
                  }
                }
                V = f;
              }
            }
            if (0 !== (f.subtreeFlags & 2064) && null !== g) g.return = f, V = g;
            else b: for (; null !== V; ) {
              f = V;
              if (0 !== (f.flags & 2048)) switch (f.tag) {
                case 0:
                case 11:
                case 15:
                  Pj(9, f, f.return);
              }
              var x = f.sibling;
              if (null !== x) {
                x.return = f.return;
                V = x;
                break b;
              }
              V = f.return;
            }
          }
          var w = a.current;
          for (V = w; null !== V; ) {
            g = V;
            var u = g.child;
            if (0 !== (g.subtreeFlags & 2064) && null !== u) u.return = g, V = u;
            else b: for (g = w; null !== V; ) {
              h = V;
              if (0 !== (h.flags & 2048)) try {
                switch (h.tag) {
                  case 0:
                  case 11:
                  case 15:
                    Qj(9, h);
                }
              } catch (na) {
                W(h, h.return, na);
              }
              if (h === g) {
                V = null;
                break b;
              }
              var F = h.sibling;
              if (null !== F) {
                F.return = h.return;
                V = F;
                break b;
              }
              V = h.return;
            }
          }
          K = e;
          jg();
          if (lc && "function" === typeof lc.onPostCommitFiberRoot) try {
            lc.onPostCommitFiberRoot(kc, a);
          } catch (na) {
          }
          d = true;
        }
        return d;
      } finally {
        C = c, ok.transition = b;
      }
    }
    return false;
  }
  function Xk(a, b, c) {
    b = Ji(c, b);
    b = Ni(a, b, 1);
    a = nh(a, b, 1);
    b = R();
    null !== a && (Ac(a, 1, b), Dk(a, b));
  }
  function W(a, b, c) {
    if (3 === a.tag) Xk(a, a, c);
    else for (; null !== b; ) {
      if (3 === b.tag) {
        Xk(b, a, c);
        break;
      } else if (1 === b.tag) {
        var d = b.stateNode;
        if ("function" === typeof b.type.getDerivedStateFromError || "function" === typeof d.componentDidCatch && (null === Ri || !Ri.has(d))) {
          a = Ji(c, a);
          a = Qi(b, a, 1);
          b = nh(b, a, 1);
          a = R();
          null !== b && (Ac(b, 1, a), Dk(b, a));
          break;
        }
      }
      b = b.return;
    }
  }
  function Ti(a, b, c) {
    var d = a.pingCache;
    null !== d && d.delete(b);
    b = R();
    a.pingedLanes |= a.suspendedLanes & c;
    Q === a && (Z & c) === c && (4 === T || 3 === T && (Z & 130023424) === Z && 500 > B() - fk ? Kk(a, 0) : rk |= c);
    Dk(a, b);
  }
  function Yk(a, b) {
    0 === b && (0 === (a.mode & 1) ? b = 1 : (b = sc, sc <<= 1, 0 === (sc & 130023424) && (sc = 4194304)));
    var c = R();
    a = ih(a, b);
    null !== a && (Ac(a, b, c), Dk(a, c));
  }
  function uj(a) {
    var b = a.memoizedState, c = 0;
    null !== b && (c = b.retryLane);
    Yk(a, c);
  }
  function bk(a, b) {
    var c = 0;
    switch (a.tag) {
      case 13:
        var d = a.stateNode;
        var e = a.memoizedState;
        null !== e && (c = e.retryLane);
        break;
      case 19:
        d = a.stateNode;
        break;
      default:
        throw Error(p(314));
    }
    null !== d && d.delete(b);
    Yk(a, c);
  }
  var Vk;
  Vk = function(a, b, c) {
    if (null !== a) if (a.memoizedProps !== b.pendingProps || Wf.current) dh = true;
    else {
      if (0 === (a.lanes & c) && 0 === (b.flags & 128)) return dh = false, yj(a, b, c);
      dh = 0 !== (a.flags & 131072) ? true : false;
    }
    else dh = false, I && 0 !== (b.flags & 1048576) && ug(b, ng, b.index);
    b.lanes = 0;
    switch (b.tag) {
      case 2:
        var d = b.type;
        ij(a, b);
        a = b.pendingProps;
        var e = Yf(b, H.current);
        ch(b, c);
        e = Nh(null, b, d, a, e, c);
        var f = Sh();
        b.flags |= 1;
        "object" === typeof e && null !== e && "function" === typeof e.render && void 0 === e.$$typeof ? (b.tag = 1, b.memoizedState = null, b.updateQueue = null, Zf(d) ? (f = true, cg(b)) : f = false, b.memoizedState = null !== e.state && void 0 !== e.state ? e.state : null, kh(b), e.updater = Ei, b.stateNode = e, e._reactInternals = b, Ii(b, d, a, c), b = jj(null, b, d, true, f, c)) : (b.tag = 0, I && f && vg(b), Xi(null, b, e, c), b = b.child);
        return b;
      case 16:
        d = b.elementType;
        a: {
          ij(a, b);
          a = b.pendingProps;
          e = d._init;
          d = e(d._payload);
          b.type = d;
          e = b.tag = Zk(d);
          a = Ci(d, a);
          switch (e) {
            case 0:
              b = cj(null, b, d, a, c);
              break a;
            case 1:
              b = hj(null, b, d, a, c);
              break a;
            case 11:
              b = Yi(null, b, d, a, c);
              break a;
            case 14:
              b = $i(null, b, d, Ci(d.type, a), c);
              break a;
          }
          throw Error(p(
            306,
            d,
            ""
          ));
        }
        return b;
      case 0:
        return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), cj(a, b, d, e, c);
      case 1:
        return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), hj(a, b, d, e, c);
      case 3:
        a: {
          kj(b);
          if (null === a) throw Error(p(387));
          d = b.pendingProps;
          f = b.memoizedState;
          e = f.element;
          lh(a, b);
          qh(b, d, null, c);
          var g = b.memoizedState;
          d = g.element;
          if (f.isDehydrated) if (f = { element: d, isDehydrated: false, cache: g.cache, pendingSuspenseBoundaries: g.pendingSuspenseBoundaries, transitions: g.transitions }, b.updateQueue.baseState = f, b.memoizedState = f, b.flags & 256) {
            e = Ji(Error(p(423)), b);
            b = lj(a, b, d, c, e);
            break a;
          } else if (d !== e) {
            e = Ji(Error(p(424)), b);
            b = lj(a, b, d, c, e);
            break a;
          } else for (yg = Lf(b.stateNode.containerInfo.firstChild), xg = b, I = true, zg = null, c = Vg(b, null, d, c), b.child = c; c; ) c.flags = c.flags & -3 | 4096, c = c.sibling;
          else {
            Ig();
            if (d === e) {
              b = Zi(a, b, c);
              break a;
            }
            Xi(a, b, d, c);
          }
          b = b.child;
        }
        return b;
      case 5:
        return Ah(b), null === a && Eg(b), d = b.type, e = b.pendingProps, f = null !== a ? a.memoizedProps : null, g = e.children, Ef(d, e) ? g = null : null !== f && Ef(d, f) && (b.flags |= 32), gj(a, b), Xi(a, b, g, c), b.child;
      case 6:
        return null === a && Eg(b), null;
      case 13:
        return oj(a, b, c);
      case 4:
        return yh(b, b.stateNode.containerInfo), d = b.pendingProps, null === a ? b.child = Ug(b, null, d, c) : Xi(a, b, d, c), b.child;
      case 11:
        return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), Yi(a, b, d, e, c);
      case 7:
        return Xi(a, b, b.pendingProps, c), b.child;
      case 8:
        return Xi(a, b, b.pendingProps.children, c), b.child;
      case 12:
        return Xi(a, b, b.pendingProps.children, c), b.child;
      case 10:
        a: {
          d = b.type._context;
          e = b.pendingProps;
          f = b.memoizedProps;
          g = e.value;
          G(Wg, d._currentValue);
          d._currentValue = g;
          if (null !== f) if (He(f.value, g)) {
            if (f.children === e.children && !Wf.current) {
              b = Zi(a, b, c);
              break a;
            }
          } else for (f = b.child, null !== f && (f.return = b); null !== f; ) {
            var h = f.dependencies;
            if (null !== h) {
              g = f.child;
              for (var k = h.firstContext; null !== k; ) {
                if (k.context === d) {
                  if (1 === f.tag) {
                    k = mh(-1, c & -c);
                    k.tag = 2;
                    var l = f.updateQueue;
                    if (null !== l) {
                      l = l.shared;
                      var m = l.pending;
                      null === m ? k.next = k : (k.next = m.next, m.next = k);
                      l.pending = k;
                    }
                  }
                  f.lanes |= c;
                  k = f.alternate;
                  null !== k && (k.lanes |= c);
                  bh(
                    f.return,
                    c,
                    b
                  );
                  h.lanes |= c;
                  break;
                }
                k = k.next;
              }
            } else if (10 === f.tag) g = f.type === b.type ? null : f.child;
            else if (18 === f.tag) {
              g = f.return;
              if (null === g) throw Error(p(341));
              g.lanes |= c;
              h = g.alternate;
              null !== h && (h.lanes |= c);
              bh(g, c, b);
              g = f.sibling;
            } else g = f.child;
            if (null !== g) g.return = f;
            else for (g = f; null !== g; ) {
              if (g === b) {
                g = null;
                break;
              }
              f = g.sibling;
              if (null !== f) {
                f.return = g.return;
                g = f;
                break;
              }
              g = g.return;
            }
            f = g;
          }
          Xi(a, b, e.children, c);
          b = b.child;
        }
        return b;
      case 9:
        return e = b.type, d = b.pendingProps.children, ch(b, c), e = eh(e), d = d(e), b.flags |= 1, Xi(a, b, d, c), b.child;
      case 14:
        return d = b.type, e = Ci(d, b.pendingProps), e = Ci(d.type, e), $i(a, b, d, e, c);
      case 15:
        return bj(a, b, b.type, b.pendingProps, c);
      case 17:
        return d = b.type, e = b.pendingProps, e = b.elementType === d ? e : Ci(d, e), ij(a, b), b.tag = 1, Zf(d) ? (a = true, cg(b)) : a = false, ch(b, c), Gi(b, d, e), Ii(b, d, e, c), jj(null, b, d, true, a, c);
      case 19:
        return xj(a, b, c);
      case 22:
        return dj(a, b, c);
    }
    throw Error(p(156, b.tag));
  };
  function Fk(a, b) {
    return ac(a, b);
  }
  function $k(a, b, c, d) {
    this.tag = a;
    this.key = c;
    this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
    this.index = 0;
    this.ref = null;
    this.pendingProps = b;
    this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
    this.mode = d;
    this.subtreeFlags = this.flags = 0;
    this.deletions = null;
    this.childLanes = this.lanes = 0;
    this.alternate = null;
  }
  function Bg(a, b, c, d) {
    return new $k(a, b, c, d);
  }
  function aj(a) {
    a = a.prototype;
    return !(!a || !a.isReactComponent);
  }
  function Zk(a) {
    if ("function" === typeof a) return aj(a) ? 1 : 0;
    if (void 0 !== a && null !== a) {
      a = a.$$typeof;
      if (a === Da) return 11;
      if (a === Ga) return 14;
    }
    return 2;
  }
  function Pg(a, b) {
    var c = a.alternate;
    null === c ? (c = Bg(a.tag, b, a.key, a.mode), c.elementType = a.elementType, c.type = a.type, c.stateNode = a.stateNode, c.alternate = a, a.alternate = c) : (c.pendingProps = b, c.type = a.type, c.flags = 0, c.subtreeFlags = 0, c.deletions = null);
    c.flags = a.flags & 14680064;
    c.childLanes = a.childLanes;
    c.lanes = a.lanes;
    c.child = a.child;
    c.memoizedProps = a.memoizedProps;
    c.memoizedState = a.memoizedState;
    c.updateQueue = a.updateQueue;
    b = a.dependencies;
    c.dependencies = null === b ? null : { lanes: b.lanes, firstContext: b.firstContext };
    c.sibling = a.sibling;
    c.index = a.index;
    c.ref = a.ref;
    return c;
  }
  function Rg(a, b, c, d, e, f) {
    var g = 2;
    d = a;
    if ("function" === typeof a) aj(a) && (g = 1);
    else if ("string" === typeof a) g = 5;
    else a: switch (a) {
      case ya:
        return Tg(c.children, e, f, b);
      case za:
        g = 8;
        e |= 8;
        break;
      case Aa:
        return a = Bg(12, c, b, e | 2), a.elementType = Aa, a.lanes = f, a;
      case Ea:
        return a = Bg(13, c, b, e), a.elementType = Ea, a.lanes = f, a;
      case Fa:
        return a = Bg(19, c, b, e), a.elementType = Fa, a.lanes = f, a;
      case Ia:
        return pj(c, e, f, b);
      default:
        if ("object" === typeof a && null !== a) switch (a.$$typeof) {
          case Ba:
            g = 10;
            break a;
          case Ca:
            g = 9;
            break a;
          case Da:
            g = 11;
            break a;
          case Ga:
            g = 14;
            break a;
          case Ha:
            g = 16;
            d = null;
            break a;
        }
        throw Error(p(130, null == a ? a : typeof a, ""));
    }
    b = Bg(g, c, b, e);
    b.elementType = a;
    b.type = d;
    b.lanes = f;
    return b;
  }
  function Tg(a, b, c, d) {
    a = Bg(7, a, d, b);
    a.lanes = c;
    return a;
  }
  function pj(a, b, c, d) {
    a = Bg(22, a, d, b);
    a.elementType = Ia;
    a.lanes = c;
    a.stateNode = { isHidden: false };
    return a;
  }
  function Qg(a, b, c) {
    a = Bg(6, a, null, b);
    a.lanes = c;
    return a;
  }
  function Sg(a, b, c) {
    b = Bg(4, null !== a.children ? a.children : [], a.key, b);
    b.lanes = c;
    b.stateNode = { containerInfo: a.containerInfo, pendingChildren: null, implementation: a.implementation };
    return b;
  }
  function al(a, b, c, d, e) {
    this.tag = b;
    this.containerInfo = a;
    this.finishedWork = this.pingCache = this.current = this.pendingChildren = null;
    this.timeoutHandle = -1;
    this.callbackNode = this.pendingContext = this.context = null;
    this.callbackPriority = 0;
    this.eventTimes = zc(0);
    this.expirationTimes = zc(-1);
    this.entangledLanes = this.finishedLanes = this.mutableReadLanes = this.expiredLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
    this.entanglements = zc(0);
    this.identifierPrefix = d;
    this.onRecoverableError = e;
    this.mutableSourceEagerHydrationData = null;
  }
  function bl(a, b, c, d, e, f, g, h, k) {
    a = new al(a, b, c, h, k);
    1 === b ? (b = 1, true === f && (b |= 8)) : b = 0;
    f = Bg(3, null, null, b);
    a.current = f;
    f.stateNode = a;
    f.memoizedState = { element: d, isDehydrated: c, cache: null, transitions: null, pendingSuspenseBoundaries: null };
    kh(f);
    return a;
  }
  function cl(a, b, c) {
    var d = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
    return { $$typeof: wa, key: null == d ? null : "" + d, children: a, containerInfo: b, implementation: c };
  }
  function dl(a) {
    if (!a) return Vf;
    a = a._reactInternals;
    a: {
      if (Vb(a) !== a || 1 !== a.tag) throw Error(p(170));
      var b = a;
      do {
        switch (b.tag) {
          case 3:
            b = b.stateNode.context;
            break a;
          case 1:
            if (Zf(b.type)) {
              b = b.stateNode.__reactInternalMemoizedMergedChildContext;
              break a;
            }
        }
        b = b.return;
      } while (null !== b);
      throw Error(p(171));
    }
    if (1 === a.tag) {
      var c = a.type;
      if (Zf(c)) return bg(a, c, b);
    }
    return b;
  }
  function el(a, b, c, d, e, f, g, h, k) {
    a = bl(c, d, true, a, e, f, g, h, k);
    a.context = dl(null);
    c = a.current;
    d = R();
    e = yi(c);
    f = mh(d, e);
    f.callback = void 0 !== b && null !== b ? b : null;
    nh(c, f, e);
    a.current.lanes = e;
    Ac(a, e, d);
    Dk(a, d);
    return a;
  }
  function fl(a, b, c, d) {
    var e = b.current, f = R(), g = yi(e);
    c = dl(c);
    null === b.context ? b.context = c : b.pendingContext = c;
    b = mh(f, g);
    b.payload = { element: a };
    d = void 0 === d ? null : d;
    null !== d && (b.callback = d);
    a = nh(e, b, g);
    null !== a && (gi(a, e, g, f), oh(a, e, g));
    return g;
  }
  function gl(a) {
    a = a.current;
    if (!a.child) return null;
    switch (a.child.tag) {
      case 5:
        return a.child.stateNode;
      default:
        return a.child.stateNode;
    }
  }
  function hl(a, b) {
    a = a.memoizedState;
    if (null !== a && null !== a.dehydrated) {
      var c = a.retryLane;
      a.retryLane = 0 !== c && c < b ? c : b;
    }
  }
  function il(a, b) {
    hl(a, b);
    (a = a.alternate) && hl(a, b);
  }
  function jl() {
    return null;
  }
  var kl = "function" === typeof reportError ? reportError : function(a) {
    console.error(a);
  };
  function ll(a) {
    this._internalRoot = a;
  }
  ml.prototype.render = ll.prototype.render = function(a) {
    var b = this._internalRoot;
    if (null === b) throw Error(p(409));
    fl(a, b, null, null);
  };
  ml.prototype.unmount = ll.prototype.unmount = function() {
    var a = this._internalRoot;
    if (null !== a) {
      this._internalRoot = null;
      var b = a.containerInfo;
      Rk(function() {
        fl(null, a, null, null);
      });
      b[uf] = null;
    }
  };
  function ml(a) {
    this._internalRoot = a;
  }
  ml.prototype.unstable_scheduleHydration = function(a) {
    if (a) {
      var b = Hc();
      a = { blockedOn: null, target: a, priority: b };
      for (var c = 0; c < Qc.length && 0 !== b && b < Qc[c].priority; c++) ;
      Qc.splice(c, 0, a);
      0 === c && Vc(a);
    }
  };
  function nl(a) {
    return !(!a || 1 !== a.nodeType && 9 !== a.nodeType && 11 !== a.nodeType);
  }
  function ol(a) {
    return !(!a || 1 !== a.nodeType && 9 !== a.nodeType && 11 !== a.nodeType && (8 !== a.nodeType || " react-mount-point-unstable " !== a.nodeValue));
  }
  function pl() {
  }
  function ql(a, b, c, d, e) {
    if (e) {
      if ("function" === typeof d) {
        var f = d;
        d = function() {
          var a2 = gl(g);
          f.call(a2);
        };
      }
      var g = el(b, d, a, 0, null, false, false, "", pl);
      a._reactRootContainer = g;
      a[uf] = g.current;
      sf(8 === a.nodeType ? a.parentNode : a);
      Rk();
      return g;
    }
    for (; e = a.lastChild; ) a.removeChild(e);
    if ("function" === typeof d) {
      var h = d;
      d = function() {
        var a2 = gl(k);
        h.call(a2);
      };
    }
    var k = bl(a, 0, false, null, null, false, false, "", pl);
    a._reactRootContainer = k;
    a[uf] = k.current;
    sf(8 === a.nodeType ? a.parentNode : a);
    Rk(function() {
      fl(b, k, c, d);
    });
    return k;
  }
  function rl(a, b, c, d, e) {
    var f = c._reactRootContainer;
    if (f) {
      var g = f;
      if ("function" === typeof e) {
        var h = e;
        e = function() {
          var a2 = gl(g);
          h.call(a2);
        };
      }
      fl(b, g, a, e);
    } else g = ql(c, b, a, e, d);
    return gl(g);
  }
  Ec = function(a) {
    switch (a.tag) {
      case 3:
        var b = a.stateNode;
        if (b.current.memoizedState.isDehydrated) {
          var c = tc(b.pendingLanes);
          0 !== c && (Cc(b, c | 1), Dk(b, B()), 0 === (K & 6) && (Gj = B() + 500, jg()));
        }
        break;
      case 13:
        Rk(function() {
          var b2 = ih(a, 1);
          if (null !== b2) {
            var c2 = R();
            gi(b2, a, 1, c2);
          }
        }), il(a, 1);
    }
  };
  Fc = function(a) {
    if (13 === a.tag) {
      var b = ih(a, 134217728);
      if (null !== b) {
        var c = R();
        gi(b, a, 134217728, c);
      }
      il(a, 134217728);
    }
  };
  Gc = function(a) {
    if (13 === a.tag) {
      var b = yi(a), c = ih(a, b);
      if (null !== c) {
        var d = R();
        gi(c, a, b, d);
      }
      il(a, b);
    }
  };
  Hc = function() {
    return C;
  };
  Ic = function(a, b) {
    var c = C;
    try {
      return C = a, b();
    } finally {
      C = c;
    }
  };
  yb = function(a, b, c) {
    switch (b) {
      case "input":
        bb(a, c);
        b = c.name;
        if ("radio" === c.type && null != b) {
          for (c = a; c.parentNode; ) c = c.parentNode;
          c = c.querySelectorAll("input[name=" + JSON.stringify("" + b) + '][type="radio"]');
          for (b = 0; b < c.length; b++) {
            var d = c[b];
            if (d !== a && d.form === a.form) {
              var e = Db(d);
              if (!e) throw Error(p(90));
              Wa(d);
              bb(d, e);
            }
          }
        }
        break;
      case "textarea":
        ib(a, c);
        break;
      case "select":
        b = c.value, null != b && fb(a, !!c.multiple, b, false);
    }
  };
  Gb = Qk;
  Hb = Rk;
  var sl = { usingClientEntryPoint: false, Events: [Cb, ue, Db, Eb, Fb, Qk] }, tl = { findFiberByHostInstance: Wc, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" };
  var ul = { bundleType: tl.bundleType, version: tl.version, rendererPackageName: tl.rendererPackageName, rendererConfig: tl.rendererConfig, overrideHookState: null, overrideHookStateDeletePath: null, overrideHookStateRenamePath: null, overrideProps: null, overridePropsDeletePath: null, overridePropsRenamePath: null, setErrorHandler: null, setSuspenseHandler: null, scheduleUpdate: null, currentDispatcherRef: ua.ReactCurrentDispatcher, findHostInstanceByFiber: function(a) {
    a = Zb(a);
    return null === a ? null : a.stateNode;
  }, findFiberByHostInstance: tl.findFiberByHostInstance || jl, findHostInstancesForRefresh: null, scheduleRefresh: null, scheduleRoot: null, setRefreshHandler: null, getCurrentFiber: null, reconcilerVersion: "18.3.1-next-f1338f8080-20240426" };
  if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
    var vl = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!vl.isDisabled && vl.supportsFiber) try {
      kc = vl.inject(ul), lc = vl;
    } catch (a) {
    }
  }
  reactDom_production_min.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = sl;
  reactDom_production_min.createPortal = function(a, b) {
    var c = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
    if (!nl(b)) throw Error(p(200));
    return cl(a, b, null, c);
  };
  reactDom_production_min.createRoot = function(a, b) {
    if (!nl(a)) throw Error(p(299));
    var c = false, d = "", e = kl;
    null !== b && void 0 !== b && (true === b.unstable_strictMode && (c = true), void 0 !== b.identifierPrefix && (d = b.identifierPrefix), void 0 !== b.onRecoverableError && (e = b.onRecoverableError));
    b = bl(a, 1, false, null, null, c, false, d, e);
    a[uf] = b.current;
    sf(8 === a.nodeType ? a.parentNode : a);
    return new ll(b);
  };
  reactDom_production_min.findDOMNode = function(a) {
    if (null == a) return null;
    if (1 === a.nodeType) return a;
    var b = a._reactInternals;
    if (void 0 === b) {
      if ("function" === typeof a.render) throw Error(p(188));
      a = Object.keys(a).join(",");
      throw Error(p(268, a));
    }
    a = Zb(b);
    a = null === a ? null : a.stateNode;
    return a;
  };
  reactDom_production_min.flushSync = function(a) {
    return Rk(a);
  };
  reactDom_production_min.hydrate = function(a, b, c) {
    if (!ol(b)) throw Error(p(200));
    return rl(null, a, b, true, c);
  };
  reactDom_production_min.hydrateRoot = function(a, b, c) {
    if (!nl(a)) throw Error(p(405));
    var d = null != c && c.hydratedSources || null, e = false, f = "", g = kl;
    null !== c && void 0 !== c && (true === c.unstable_strictMode && (e = true), void 0 !== c.identifierPrefix && (f = c.identifierPrefix), void 0 !== c.onRecoverableError && (g = c.onRecoverableError));
    b = el(b, null, a, 1, null != c ? c : null, e, false, f, g);
    a[uf] = b.current;
    sf(a);
    if (d) for (a = 0; a < d.length; a++) c = d[a], e = c._getVersion, e = e(c._source), null == b.mutableSourceEagerHydrationData ? b.mutableSourceEagerHydrationData = [c, e] : b.mutableSourceEagerHydrationData.push(
      c,
      e
    );
    return new ml(b);
  };
  reactDom_production_min.render = function(a, b, c) {
    if (!ol(b)) throw Error(p(200));
    return rl(null, a, b, false, c);
  };
  reactDom_production_min.unmountComponentAtNode = function(a) {
    if (!ol(a)) throw Error(p(40));
    return a._reactRootContainer ? (Rk(function() {
      rl(null, null, a, false, function() {
        a._reactRootContainer = null;
        a[uf] = null;
      });
    }), true) : false;
  };
  reactDom_production_min.unstable_batchedUpdates = Qk;
  reactDom_production_min.unstable_renderSubtreeIntoContainer = function(a, b, c, d) {
    if (!ol(c)) throw Error(p(200));
    if (null == a || void 0 === a._reactInternals) throw Error(p(38));
    return rl(a, b, c, false, d);
  };
  reactDom_production_min.version = "18.3.1-next-f1338f8080-20240426";
  return reactDom_production_min;
}
var hasRequiredReactDom;
function requireReactDom() {
  if (hasRequiredReactDom) return reactDom.exports;
  hasRequiredReactDom = 1;
  function checkDCE() {
    if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") {
      return;
    }
    try {
      __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
    } catch (err) {
      console.error(err);
    }
  }
  {
    checkDCE();
    reactDom.exports = requireReactDom_production_min();
  }
  return reactDom.exports;
}
var hasRequiredClient;
function requireClient() {
  if (hasRequiredClient) return client;
  hasRequiredClient = 1;
  var m = requireReactDom();
  {
    client.createRoot = m.createRoot;
    client.hydrateRoot = m.hydrateRoot;
  }
  return client;
}
var clientExports = requireClient();
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Icon = reactExports.forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return reactExports.createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => reactExports.createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const createLucideIcon = (iconName, iconNode) => {
  const Component = reactExports.forwardRef(
    ({ className, ...props }, ref) => reactExports.createElement(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ArrowLeft = createLucideIcon("ArrowLeft", [
  ["path", { d: "m12 19-7-7 7-7", key: "1l729n" }],
  ["path", { d: "M19 12H5", key: "x3x0zl" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const AtSign = createLucideIcon("AtSign", [
  ["circle", { cx: "12", cy: "12", r: "4", key: "4exip2" }],
  ["path", { d: "M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8", key: "7n84p3" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Ban = createLucideIcon("Ban", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m4.9 4.9 14.2 14.2", key: "1m5liu" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const BellOff = createLucideIcon("BellOff", [
  ["path", { d: "M10.268 21a2 2 0 0 0 3.464 0", key: "vwvbt9" }],
  [
    "path",
    {
      d: "M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742",
      key: "178tsu"
    }
  ],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }],
  ["path", { d: "M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05", key: "1hqiys" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Bell = createLucideIcon("Bell", [
  ["path", { d: "M10.268 21a2 2 0 0 0 3.464 0", key: "vwvbt9" }],
  [
    "path",
    {
      d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
      key: "11g9vi"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const BookmarkCheck = createLucideIcon("BookmarkCheck", [
  ["path", { d: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z", key: "169p4p" }],
  ["path", { d: "m9 10 2 2 4-4", key: "1gnqz4" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Calendar = createLucideIcon("Calendar", [
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "1hopcy" }],
  ["path", { d: "M3 10h18", key: "8toen8" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Camera = createLucideIcon("Camera", [
  [
    "path",
    {
      d: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z",
      key: "1tc9qg"
    }
  ],
  ["circle", { cx: "12", cy: "13", r: "3", key: "1vg3eu" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ChevronRight = createLucideIcon("ChevronRight", [
  ["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const CircleCheck = createLucideIcon("CircleCheck", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Clock = createLucideIcon("Clock", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["polyline", { points: "12 6 12 12 16 14", key: "68esgv" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Copy = createLucideIcon("Copy", [
  ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Download = createLucideIcon("Download", [
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
  ["polyline", { points: "7 10 12 15 17 10", key: "2ggqvy" }],
  ["line", { x1: "12", x2: "12", y1: "15", y2: "3", key: "1vk2je" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const EllipsisVertical = createLucideIcon("EllipsisVertical", [
  ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
  ["circle", { cx: "12", cy: "5", r: "1", key: "gxeob9" }],
  ["circle", { cx: "12", cy: "19", r: "1", key: "lyex9k" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const EyeOff = createLucideIcon("EyeOff", [
  [
    "path",
    {
      d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
      key: "ct8e1f"
    }
  ],
  ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242", key: "151rxh" }],
  [
    "path",
    {
      d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
      key: "13bj9a"
    }
  ],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Eye = createLucideIcon("Eye", [
  [
    "path",
    {
      d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
      key: "1nclc0"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Folder = createLucideIcon("Folder", [
  [
    "path",
    {
      d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
      key: "1kt360"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Heart = createLucideIcon("Heart", [
  [
    "path",
    {
      d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
      key: "c3ymky"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const History = createLucideIcon("History", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
  ["path", { d: "M3 3v5h5", key: "1xhq8a" }],
  ["path", { d: "M12 7v5l4 2", key: "1fdv2h" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const House = createLucideIcon("House", [
  ["path", { d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8", key: "5wwlr5" }],
  [
    "path",
    {
      d: "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
      key: "1d0kgt"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ListMusic = createLucideIcon("ListMusic", [
  ["path", { d: "M21 15V6", key: "h1cx4g" }],
  ["path", { d: "M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", key: "8saifv" }],
  ["path", { d: "M12 12H3", key: "18klou" }],
  ["path", { d: "M16 6H3", key: "1wxfjs" }],
  ["path", { d: "M12 18H3", key: "11ftsu" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const LockOpen = createLucideIcon("LockOpen", [
  ["rect", { width: "18", height: "11", x: "3", y: "11", rx: "2", ry: "2", key: "1w4ew1" }],
  ["path", { d: "M7 11V7a5 5 0 0 1 9.9-1", key: "1mm8w8" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Lock = createLucideIcon("Lock", [
  ["rect", { width: "18", height: "11", x: "3", y: "11", rx: "2", ry: "2", key: "1w4ew1" }],
  ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4", key: "fwvmzm" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const LogOut = createLucideIcon("LogOut", [
  ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", key: "1uf3rs" }],
  ["polyline", { points: "16 17 21 12 16 7", key: "1gabdz" }],
  ["line", { x1: "21", x2: "9", y1: "12", y2: "12", key: "1uyos4" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Mail = createLucideIcon("Mail", [
  ["rect", { width: "20", height: "16", x: "2", y: "4", rx: "2", key: "18n3k1" }],
  ["path", { d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7", key: "1ocrg3" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const MapPin = createLucideIcon("MapPin", [
  [
    "path",
    {
      d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",
      key: "1r0f0z"
    }
  ],
  ["circle", { cx: "12", cy: "10", r: "3", key: "ilqhr7" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const MessageSquare = createLucideIcon("MessageSquare", [
  ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", key: "1lielz" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const MicVocal = createLucideIcon("MicVocal", [
  [
    "path",
    {
      d: "m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12",
      key: "80a601"
    }
  ],
  [
    "path",
    {
      d: "M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2-2.072-.356-2.775-3.369-1.5-4.5",
      key: "j0ngtp"
    }
  ],
  ["circle", { cx: "16", cy: "7", r: "5", key: "d08jfb" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Moon = createLucideIcon("Moon", [
  ["path", { d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z", key: "a7tn18" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Music2 = createLucideIcon("Music2", [
  ["circle", { cx: "8", cy: "18", r: "4", key: "1fc0mg" }],
  ["path", { d: "M12 18V2l7 4", key: "g04rme" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Pause = createLucideIcon("Pause", [
  ["rect", { x: "14", y: "4", width: "4", height: "16", rx: "1", key: "zuxfzm" }],
  ["rect", { x: "6", y: "4", width: "4", height: "16", rx: "1", key: "1okwgv" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const PenLine = createLucideIcon("PenLine", [
  ["path", { d: "M12 20h9", key: "t2du7b" }],
  [
    "path",
    {
      d: "M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z",
      key: "1ykcvy"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Phone = createLucideIcon("Phone", [
  [
    "path",
    {
      d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
      key: "foiqr5"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Pin = createLucideIcon("Pin", [
  ["path", { d: "M12 17v5", key: "bb1du9" }],
  [
    "path",
    {
      d: "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z",
      key: "1nkz8b"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Repeat1 = createLucideIcon("Repeat1", [
  ["path", { d: "m17 2 4 4-4 4", key: "nntrym" }],
  ["path", { d: "M3 11v-1a4 4 0 0 1 4-4h14", key: "84bu3i" }],
  ["path", { d: "m7 22-4-4 4-4", key: "1wqhfi" }],
  ["path", { d: "M21 13v1a4 4 0 0 1-4 4H3", key: "1rx37r" }],
  ["path", { d: "M11 10h1v4", key: "70cz1p" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Repeat = createLucideIcon("Repeat", [
  ["path", { d: "m17 2 4 4-4 4", key: "nntrym" }],
  ["path", { d: "M3 11v-1a4 4 0 0 1 4-4h14", key: "84bu3i" }],
  ["path", { d: "m7 22-4-4 4-4", key: "1wqhfi" }],
  ["path", { d: "M21 13v1a4 4 0 0 1-4 4H3", key: "1rx37r" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Reply = createLucideIcon("Reply", [
  ["polyline", { points: "9 17 4 12 9 7", key: "hvgpf2" }],
  ["path", { d: "M20 18v-2a4 4 0 0 0-4-4H4", key: "5vmcpk" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Search = createLucideIcon("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Send = createLucideIcon("Send", [
  [
    "path",
    {
      d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
      key: "1ffxy3"
    }
  ],
  ["path", { d: "m21.854 2.147-10.94 10.939", key: "12cjpa" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Settings = createLucideIcon("Settings", [
  [
    "path",
    {
      d: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",
      key: "1qme2f"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const ShieldCheck = createLucideIcon("ShieldCheck", [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Shield = createLucideIcon("Shield", [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Shuffle = createLucideIcon("Shuffle", [
  ["path", { d: "m18 14 4 4-4 4", key: "10pe0f" }],
  ["path", { d: "m18 2 4 4-4 4", key: "pucp1d" }],
  ["path", { d: "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22", key: "1ailkh" }],
  ["path", { d: "M2 6h1.972a4 4 0 0 1 3.6 2.2", key: "km57vx" }],
  ["path", { d: "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45", key: "os18l9" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const SkipBack = createLucideIcon("SkipBack", [
  ["polygon", { points: "19 20 9 12 19 4 19 20", key: "o2sva" }],
  ["line", { x1: "5", x2: "5", y1: "19", y2: "5", key: "1ocqjk" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const SkipForward = createLucideIcon("SkipForward", [
  ["polygon", { points: "5 4 15 12 5 20 5 4", key: "16p6eg" }],
  ["line", { x1: "19", x2: "19", y1: "5", y2: "19", key: "futhcm" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const SlidersVertical = createLucideIcon("SlidersVertical", [
  ["line", { x1: "4", x2: "4", y1: "21", y2: "14", key: "1p332r" }],
  ["line", { x1: "4", x2: "4", y1: "10", y2: "3", key: "gb41h5" }],
  ["line", { x1: "12", x2: "12", y1: "21", y2: "12", key: "hf2csr" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "3", key: "1kfi7u" }],
  ["line", { x1: "20", x2: "20", y1: "21", y2: "16", key: "1lhrwl" }],
  ["line", { x1: "20", x2: "20", y1: "12", y2: "3", key: "16vvfq" }],
  ["line", { x1: "2", x2: "6", y1: "14", y2: "14", key: "1uebub" }],
  ["line", { x1: "10", x2: "14", y1: "8", y2: "8", key: "1yglbp" }],
  ["line", { x1: "18", x2: "22", y1: "16", y2: "16", key: "1jxqpz" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Sparkles = createLucideIcon("Sparkles", [
  [
    "path",
    {
      d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
      key: "4pj2yx"
    }
  ],
  ["path", { d: "M20 3v4", key: "1olli1" }],
  ["path", { d: "M22 5h-4", key: "1gvqau" }],
  ["path", { d: "M4 17v2", key: "vumght" }],
  ["path", { d: "M5 18H3", key: "zchphs" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const SquarePen = createLucideIcon("SquarePen", [
  ["path", { d: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", key: "1m0v6g" }],
  [
    "path",
    {
      d: "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",
      key: "ohrbg2"
    }
  ]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Sun = createLucideIcon("Sun", [
  ["circle", { cx: "12", cy: "12", r: "4", key: "4exip2" }],
  ["path", { d: "M12 2v2", key: "tus03m" }],
  ["path", { d: "M12 20v2", key: "1lh1kg" }],
  ["path", { d: "m4.93 4.93 1.41 1.41", key: "149t6j" }],
  ["path", { d: "m17.66 17.66 1.41 1.41", key: "ptbguv" }],
  ["path", { d: "M2 12h2", key: "1t8f8n" }],
  ["path", { d: "M20 12h2", key: "1q8mjw" }],
  ["path", { d: "m6.34 17.66-1.41 1.41", key: "1m8zz5" }],
  ["path", { d: "m19.07 4.93-1.41 1.41", key: "1shlcs" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Undo2 = createLucideIcon("Undo2", [
  ["path", { d: "M9 14 4 9l5-5", key: "102s5s" }],
  ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11", key: "f3b9sd" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const UserCheck = createLucideIcon("UserCheck", [
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
  ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
  ["polyline", { points: "16 11 18 13 22 9", key: "1pwet4" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const UserPlus = createLucideIcon("UserPlus", [
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
  ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }],
  ["line", { x1: "19", x2: "19", y1: "8", y2: "14", key: "1bvyxn" }],
  ["line", { x1: "22", x2: "16", y1: "11", y2: "11", key: "1shjgl" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const UserSearch = createLucideIcon("UserSearch", [
  ["circle", { cx: "10", cy: "7", r: "4", key: "e45bow" }],
  ["path", { d: "M10.3 15H7a4 4 0 0 0-4 4v2", key: "3bnktk" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["path", { d: "m21 21-1.9-1.9", key: "1g2n9r" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const User = createLucideIcon("User", [
  ["path", { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2", key: "975kel" }],
  ["circle", { cx: "12", cy: "7", r: "4", key: "17ys0d" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Wifi = createLucideIcon("Wifi", [
  ["path", { d: "M12 20h.01", key: "zekei9" }],
  ["path", { d: "M2 8.82a15 15 0 0 1 20 0", key: "dnpr2z" }],
  ["path", { d: "M5 12.859a10 10 0 0 1 14 0", key: "1x1e6c" }],
  ["path", { d: "M8.5 16.429a5 5 0 0 1 7 0", key: "1bycff" }]
]);
/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);
function mapItunesTrack(item) {
  if (!item.trackId || !item.trackName) return null;
  const thumb = item.artworkUrl100 ? item.artworkUrl100.replace("100x100bb", "600x600bb") : void 0;
  return {
    id: `itunes_${item.trackId}`,
    title: item.trackName,
    artist: item.artistName || "Unknown Artist",
    album: item.collectionName,
    durationSeconds: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1e3) : void 0,
    thumbnailUrl: thumb,
    previewUrl: item.previewUrl,
    explicit: item.trackExplicitness === "explicit"
  };
}
async function searchMusicSongs(query, limit = 18) {
  const q = query.trim();
  if (!q) return [];
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=${limit}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Search request failed");
    const data = await res.json();
    const songs = (data.results ?? []).map(mapItunesTrack).filter((s) => s !== null && Boolean(s.previewUrl));
    return songs;
  } catch {
    return FALLBACK_SONGS.filter(
      (s) => s.title.toLowerCase().includes(q.toLowerCase()) || s.artist.toLowerCase().includes(q.toLowerCase())
    );
  }
}
async function fetchMusicSuggestions(query) {
  const q = query.trim();
  if (!q) return [];
  try {
    const songs = await searchMusicSongs(q, 8);
    const seen = /* @__PURE__ */ new Set();
    const suggestions = [];
    for (const s of songs) {
      const label = `${s.title} - ${s.artist}`;
      if (!seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        suggestions.push(label);
      }
      if (suggestions.length >= 6) break;
    }
    return suggestions;
  } catch {
    return [];
  }
}
async function fetchHomeMusicSections() {
  const shelves = [
    { title: "Trending Now", query: "Arijit Singh" },
    { title: "Late Night Vibes", query: "The Weeknd" },
    { title: "Global Hits", query: "Dua Lipa" },
    { title: "Chill & Lo-Fi", query: "lofi beats" }
  ];
  const results = await Promise.allSettled(
    shelves.map(async (shelf) => {
      const songs = await searchMusicSongs(shelf.query, 10);
      return { title: shelf.title, songs };
    })
  );
  const populated = [];
  for (const r of results) {
    if (r.status === "fulfilled" && r.value.songs.length > 0) {
      populated.push(r.value);
    }
  }
  if (populated.length > 0) return populated;
  return [
    { title: "Quick Picks", songs: FALLBACK_SONGS.slice(0, 4) },
    { title: "Featured Tracks", songs: FALLBACK_SONGS.slice(2) }
  ];
}
async function fetchLyrics(song) {
  var _a, _b;
  try {
    const params = new URLSearchParams({
      track_name: song.title,
      artist_name: song.artist
    });
    if (song.durationSeconds) {
      params.set("duration", String(song.durationSeconds));
    }
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    const synced = ((_a = data.syncedLyrics) == null ? void 0 : _a.trim()) ?? "";
    const plain = ((_b = data.plainLyrics) == null ? void 0 : _b.trim()) ?? "";
    return synced || plain || null;
  } catch {
    return null;
  }
}
function parseLyrics(raw) {
  const pattern = /^\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]\s*(.*)$/;
  const lines = [];
  for (const rawLine of raw.split("\n")) {
    const trimmed = rawLine.trim();
    const match = trimmed.match(pattern);
    if (match) {
      const min = parseInt(match[1], 10) || 0;
      const sec = parseInt(match[2], 10) || 0;
      const frac = (match[3] ?? "0").padEnd(3, "0").slice(0, 3);
      const ms = parseInt(frac, 10) || 0;
      lines.push({
        timeMs: min * 6e4 + sec * 1e3 + ms,
        text: (match[4] ?? "").trim()
      });
    } else if (trimmed.length > 0) {
      lines.push({ timeMs: null, text: trimmed });
    }
  }
  return lines;
}
const FALLBACK_SONGS = [
  {
    id: "local_1",
    title: "Midnight Echoes",
    artist: "OXMI Collective",
    album: "Neon Horizons",
    durationSeconds: 198
  },
  {
    id: "local_2",
    title: "Starlight Drive",
    artist: "Aarav Sen",
    album: "City Lights",
    durationSeconds: 214
  },
  {
    id: "local_3",
    title: "Electric Blue",
    artist: "Maya Verma",
    album: "After Hours",
    durationSeconds: 185
  },
  {
    id: "local_4",
    title: "Velvet Rain",
    artist: "Rohan Nair",
    album: "Monsoon Tapes",
    durationSeconds: 232
  },
  {
    id: "local_5",
    title: "Static Dreams",
    artist: "Nadia Khan",
    album: "Parallel Waves",
    durationSeconds: 204
  }
];
const CACHE_KEY = "oxmi_full_track_cache_v2";
const LEGACY_CACHE_KEYS = ["oxmi_full_track_cache_v1"];
const memoryCache = /* @__PURE__ */ new Map();
let cacheLoaded = false;
const STOP_WORDS = /* @__PURE__ */ new Set([
  "the",
  "and",
  "for",
  "from",
  "with",
  "feat",
  "featuring",
  "ft",
  "official",
  "audio",
  "video",
  "song",
  "music",
  "dj",
  "mc"
]);
function loadCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    for (const oldKey of LEGACY_CACHE_KEYS) {
      localStorage.removeItem(oldKey);
    }
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    Object.entries(obj).forEach(([k, v]) => {
      if (v && (v.videoId || v.streamUrl)) memoryCache.set(k, v);
    });
  } catch {
  }
}
function saveCache(key, value) {
  memoryCache.set(key, value);
  try {
    const entries = Array.from(memoryCache.entries()).slice(-120);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
  }
}
function normalize(str) {
  return str.toLowerCase().replace(/['"`’‘“”]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function coreTitleOf(rawTitle) {
  const stripped = rawTitle.replace(/[\(\[][^\)\]]*[\)\]]/g, " ");
  return normalize(stripped) || normalize(rawTitle);
}
function splitArtists(rawArtist) {
  return rawArtist.split(/,|&|\/|\bfeat\.?\b|\bfeaturing\b|\bft\.?\b|\bx\b/i).map((p) => normalize(p)).filter((p) => p.length >= 2 && !STOP_WORDS.has(p));
}
async function resolveViaClientYouTubeApi(song) {
  return null;
}
async function resolveViaServer(song) {
  const base = "".replace(/\/$/, "");
  const isCapacitorLocal = !base && (window.location.protocol === "capacitor:" || window.location.protocol === "file:" || window.location.hostname === "localhost" && window.location.port === "");
  if (isCapacitorLocal) return null;
  try {
    const params = new URLSearchParams({
      title: song.title,
      artist: song.artist
    });
    if (song.album) params.set("album", song.album);
    if (song.durationSeconds) params.set("duration", String(song.durationSeconds));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8e3);
    const res = await fetch(`${base}/api/music/resolve?${params.toString()}`, {
      signal: controller.signal
    });
    window.clearTimeout(timeout);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.source === "youtube" && data.videoId) {
      const candidates = Array.isArray(data.candidates) && data.candidates.length > 0 ? data.candidates : [{ videoId: data.videoId, title: data.title, durationSeconds: data.durationSeconds }];
      return {
        source: "youtube",
        videoId: data.videoId,
        candidates,
        durationSeconds: data.durationSeconds ?? song.durationSeconds
      };
    }
    return null;
  } catch {
    return null;
  }
}
async function resolveViaAudius(song) {
  try {
    const coreTitle = coreTitleOf(song.title);
    const artists = splitArtists(song.artist);
    const primaryArtist = artists[0] ?? "";
    const q = `${coreTitle} ${primaryArtist}`.trim();
    if (!q) return null;
    const res = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=10`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const req = normalize(song.title);
    const match = (data.data ?? []).find((item) => {
      var _a;
      if (!item.id || !item.duration || item.duration < 60) return false;
      const it = normalize(item.title ?? "");
      const ia = normalize(((_a = item.user) == null ? void 0 : _a.name) ?? "");
      for (const kw of ["remix", "slowed", "reverb", "cover", "mashup", "8d", "sped up"]) {
        if (it.includes(kw) && !req.includes(kw)) return false;
      }
      const titleHit = coreTitle.length >= 3 && it.includes(coreTitle);
      const artistHit = artists.some((a) => {
        if (a.length < 3) return false;
        return it.includes(a) || ia.includes(a);
      });
      const durationOk = !song.durationSeconds || song.durationSeconds <= 30 || Math.abs(item.duration - song.durationSeconds) <= 25;
      return titleHit && artistHit && durationOk;
    });
    if (!match) return null;
    return {
      source: "audius",
      streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(match.id)}/stream`,
      durationSeconds: match.duration
    };
  } catch {
    return null;
  }
}
async function resolveFullTrack(song) {
  loadCache();
  const key = song.id;
  const cached = memoryCache.get(key);
  if (cached) return cached;
  const clientYt = await resolveViaClientYouTubeApi();
  if (clientYt) {
    saveCache(key, clientYt);
    return clientYt;
  }
  const serverYt = await resolveViaServer(song);
  if (serverYt) {
    saveCache(key, serverYt);
    return serverYt;
  }
  const audius = await resolveViaAudius(song);
  if (audius) {
    saveCache(key, audius);
    return audius;
  }
  return {
    source: "preview",
    streamUrl: song.previewUrl,
    durationSeconds: 30
  };
}
const MUSIC_KEYS = {
  saved: "oxmi_music_saved_v1",
  likes: "oxmi_music_likes_v1",
  recents: "oxmi_music_recents_v1",
  lyricsCache: "oxmi_music_lyrics_v1",
  settings: "oxmi_music_settings_v1"
};
const DEFAULT_SETTINGS = {
  audioQuality: "auto",
  autoRadio: true,
  sleepMinutes: 30,
  wifiOnlyDownload: false,
  showLyrics: true
};
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
let ytApiPromise = null;
function loadYouTubeIframeApi() {
  var _a;
  if ((_a = window.YT) == null ? void 0 : _a.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => {
      ytApiPromise = null;
      reject(new Error("YouTube IFrame API load timeout"));
    }, 12e3);
    window.onYouTubeIframeAPIReady = () => {
      var _a2;
      window.clearTimeout(timeout);
      prev == null ? void 0 : prev();
      if ((_a2 = window.YT) == null ? void 0 : _a2.Player) resolve(window.YT);
      else {
        ytApiPromise = null;
        reject(new Error("YouTube IFrame API unavailable"));
      }
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        ytApiPromise = null;
        script.remove();
        reject(new Error("Failed to load YouTube IFrame API script"));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}
const MusicContext = reactExports.createContext(null);
function parkHostElement(host) {
  host.style.position = "fixed";
  host.style.left = "auto";
  host.style.top = "auto";
  host.style.right = "0";
  host.style.bottom = "0";
  host.style.width = "200px";
  host.style.height = "112px";
  host.style.borderRadius = "0";
  host.style.clipPath = "none";
  host.style.opacity = "0.001";
  host.style.pointerEvents = "none";
  host.style.zIndex = "-1";
  host.style.overflow = "hidden";
}
function getOrCreateYtHost() {
  let host = document.getElementById("oxmi-yt-player-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "oxmi-yt-player-host";
    parkHostElement(host);
    document.body.appendChild(host);
  }
  return host;
}
function MusicProvider({ children }) {
  const audioRef = reactExports.useRef(null);
  const ytHostRef = reactExports.useRef(null);
  const ytPlayerRef = reactExports.useRef(null);
  const ytReadyRef = reactExports.useRef(false);
  const ytCreatingRef = reactExports.useRef(false);
  const ytPollRef = reactExports.useRef(null);
  const sleepTimerRef = reactExports.useRef(null);
  const fallbackTimerRef = reactExports.useRef(null);
  const resolveSeqRef = reactExports.useRef(0);
  const handleTrackEndedRef = reactExports.useRef(() => {
  });
  const currentSongRef = reactExports.useRef(null);
  const playbackSourceRef = reactExports.useRef(null);
  const desiredYtVideoIdRef = reactExports.useRef(null);
  const ytCandidatesRef = reactExports.useRef([]);
  const ytCandidateIdxRef = reactExports.useRef(0);
  const shouldPlayRef = reactExports.useRef(false);
  const ytMismatchFixCountRef = reactExports.useRef(0);
  const [queue, setQueue] = reactExports.useState([]);
  const [currentIndex, setCurrentIndex] = reactExports.useState(-1);
  const [playbackSource, setPlaybackSource] = reactExports.useState(null);
  const [youtubeVideoId, setYoutubeVideoId] = reactExports.useState(null);
  const [ytVideoConfirmed, setYtVideoConfirmed] = reactExports.useState(false);
  const [isPlaying, setIsPlaying] = reactExports.useState(false);
  const [isBuffering, setIsBuffering] = reactExports.useState(false);
  const [positionSec, setPositionSec] = reactExports.useState(0);
  const [durationSec, setDurationSec] = reactExports.useState(0);
  const [shuffleEnabled, setShuffleEnabled] = reactExports.useState(false);
  const [repeatMode, setRepeatMode] = reactExports.useState("off");
  const [error, setError] = reactExports.useState(null);
  const [playerOpen, setPlayerOpen] = reactExports.useState(false);
  const [ytSlotReg, setYtSlotReg] = reactExports.useState(null);
  const [likedSongs, setLikedSongs] = reactExports.useState(() => readJson(MUSIC_KEYS.likes, []));
  const [recentSongs, setRecentSongs] = reactExports.useState(() => readJson(MUSIC_KEYS.recents, []));
  const [savedSongs, setSavedSongs] = reactExports.useState(() => readJson(MUSIC_KEYS.saved, []));
  const [settings, setSettings] = reactExports.useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson(MUSIC_KEYS.settings, {})
  }));
  const [sleepMode, setSleepMode] = reactExports.useState("off");
  const [sleepEndsAt, setSleepEndsAt] = reactExports.useState(null);
  const currentSong = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;
  currentSongRef.current = currentSong;
  reactExports.useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.likes, JSON.stringify(likedSongs));
  }, [likedSongs]);
  reactExports.useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.recents, JSON.stringify(recentSongs));
  }, [recentSongs]);
  reactExports.useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.saved, JSON.stringify(savedSongs));
  }, [savedSongs]);
  reactExports.useEffect(() => {
    localStorage.setItem(MUSIC_KEYS.settings, JSON.stringify(settings));
  }, [settings]);
  reactExports.useEffect(() => {
    const host = ytHostRef.current ?? document.getElementById("oxmi-yt-player-host");
    if (!host) return;
    ytHostRef.current = host;
    const shouldDock = playerOpen && Boolean(ytSlotReg == null ? void 0 : ytSlotReg.slot) && playbackSource === "youtube" && Boolean(youtubeVideoId);
    if (!shouldDock || !(ytSlotReg == null ? void 0 : ytSlotReg.slot)) {
      parkHostElement(host);
      return;
    }
    const { slot, scrollContainer, header } = ytSlotReg;
    const syncRect = () => {
      const rect = slot.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        parkHostElement(host);
        return;
      }
      const containerTop = header ? header.getBoundingClientRect().bottom : scrollContainer ? scrollContainer.getBoundingClientRect().top : 0;
      const containerBottom = scrollContainer ? scrollContainer.getBoundingClientRect().bottom : window.innerHeight;
      const clipTop = Math.max(0, containerTop - rect.top);
      const clipBottom = Math.max(0, rect.bottom - containerBottom);
      if (clipTop + clipBottom >= rect.height - 6) {
        parkHostElement(host);
        return;
      }
      host.style.position = "fixed";
      host.style.right = "auto";
      host.style.bottom = "auto";
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      host.style.width = `${rect.width}px`;
      host.style.height = `${rect.height}px`;
      host.style.borderRadius = "24px";
      host.style.overflow = "hidden";
      host.style.zIndex = "55";
      host.style.clipPath = clipTop > 0 || clipBottom > 0 ? `inset(${clipTop}px 0px ${clipBottom}px 0px round 24px)` : "none";
      host.style.opacity = ytVideoConfirmed ? "1" : "0.001";
      host.style.pointerEvents = ytVideoConfirmed ? "auto" : "none";
    };
    syncRect();
    const rafId = window.requestAnimationFrame(syncRect);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncRect) : null;
    ro == null ? void 0 : ro.observe(slot);
    if (scrollContainer) ro == null ? void 0 : ro.observe(scrollContainer);
    window.addEventListener("resize", syncRect);
    window.addEventListener("scroll", syncRect, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro == null ? void 0 : ro.disconnect();
      window.removeEventListener("resize", syncRect);
      window.removeEventListener("scroll", syncRect, true);
    };
  }, [playerOpen, ytSlotReg, playbackSource, youtubeVideoId, ytVideoConfirmed]);
  const stopTimers = () => {
    if (fallbackTimerRef.current) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (ytPollRef.current) {
      window.clearInterval(ytPollRef.current);
      ytPollRef.current = null;
    }
  };
  const pauseAllEngines = reactExports.useCallback(() => {
    var _a, _b;
    shouldPlayRef.current = false;
    (_a = audioRef.current) == null ? void 0 : _a.pause();
    if (ytReadyRef.current) {
      try {
        (_b = ytPlayerRef.current) == null ? void 0 : _b.pauseVideo();
      } catch {
      }
    }
    stopTimers();
    setIsPlaying(false);
  }, []);
  const addRecent = reactExports.useCallback((song) => {
    setRecentSongs((prev) => [song, ...prev.filter((s) => s.id !== song.id)].slice(0, 30));
  }, []);
  const playHtmlAudio = reactExports.useCallback(
    (url, source, fallbackDuration) => {
      var _a, _b;
      const audio = audioRef.current;
      if (!audio) return;
      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      setYtVideoConfirmed(false);
      playbackSourceRef.current = source;
      setPlaybackSource(source);
      setYoutubeVideoId(null);
      if (ytReadyRef.current) {
        try {
          (_a = ytPlayerRef.current) == null ? void 0 : _a.pauseVideo();
          (_b = ytPlayerRef.current) == null ? void 0 : _b.stopVideo();
        } catch {
        }
      }
      stopTimers();
      shouldPlayRef.current = true;
      setDurationSec(fallbackDuration ?? 180);
      setIsBuffering(true);
      audio.src = url;
      audio.load();
      audio.play().then(() => {
        if (playbackSourceRef.current !== source) return;
        setIsPlaying(true);
        setIsBuffering(false);
      }).catch(() => {
        if (playbackSourceRef.current !== source) return;
        setIsBuffering(false);
        setIsPlaying(false);
        setError("Tap play again to start audio in your browser.");
      });
    },
    []
  );
  const loadSpecificVideoId = reactExports.useCallback((player, videoId) => {
    ytMismatchFixCountRef.current = 0;
    setYtVideoConfirmed(false);
    setYoutubeVideoId(videoId);
    setPositionSec(0);
    setIsBuffering(true);
    try {
      player.loadVideoById({ videoId, startSeconds: 0 });
      if (shouldPlayRef.current) {
        player.playVideo();
      }
    } catch {
    }
  }, []);
  const startYtPolling = reactExports.useCallback(() => {
    if (ytPollRef.current) window.clearInterval(ytPollRef.current);
    ytPollRef.current = window.setInterval(() => {
      var _a, _b;
      const p = ytPlayerRef.current;
      const desired = desiredYtVideoIdRef.current;
      if (!p || !ytReadyRef.current || !desired || playbackSourceRef.current !== "youtube") return;
      try {
        const loadedId = (_b = (_a = p.getVideoData) == null ? void 0 : _a.call(p)) == null ? void 0 : _b.video_id;
        if (loadedId && loadedId !== desired && ytMismatchFixCountRef.current < 3) {
          ytMismatchFixCountRef.current += 1;
          p.loadVideoById({ videoId: desired, startSeconds: 0 });
          if (shouldPlayRef.current) p.playVideo();
          return;
        }
        if (loadedId && loadedId === desired) {
          setYtVideoConfirmed(true);
        }
        const ct = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(ct) && ct >= 0) setPositionSec(ct);
        if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
      } catch {
      }
    }, 350);
  }, []);
  const fallbackAfterYouTubeError = reactExports.useCallback(() => {
    const nextIdx = ytCandidateIdxRef.current + 1;
    const candidates = ytCandidatesRef.current;
    const desiredNow = desiredYtVideoIdRef.current;
    if (desiredNow && nextIdx < candidates.length && ytPlayerRef.current && ytReadyRef.current) {
      ytCandidateIdxRef.current = nextIdx;
      const nextCand = candidates[nextIdx];
      desiredYtVideoIdRef.current = nextCand.videoId;
      if (nextCand.durationSeconds && nextCand.durationSeconds > 30) {
        setDurationSec(nextCand.durationSeconds);
      }
      loadSpecificVideoId(ytPlayerRef.current, nextCand.videoId);
      startYtPolling();
      return;
    }
    setIsBuffering(false);
    setYtVideoConfirmed(false);
    const s = currentSongRef.current;
    if (s == null ? void 0 : s.previewUrl) {
      setError("Full embed unavailable for this song — playing 30s preview.");
      playHtmlAudio(s.previewUrl, "preview", 30);
    } else {
      desiredYtVideoIdRef.current = null;
      playbackSourceRef.current = null;
      setPlaybackSource(null);
      setYoutubeVideoId(null);
      setIsPlaying(false);
      setError("This track could not be played right now.");
    }
  }, [loadSpecificVideoId, playHtmlAudio, startYtPolling]);
  const fallbackAfterYouTubeErrorRef = reactExports.useRef(fallbackAfterYouTubeError);
  fallbackAfterYouTubeErrorRef.current = fallbackAfterYouTubeError;
  const ensureYouTubeAndPlay = reactExports.useCallback(
    async (candidates, expectedDuration, seq) => {
      var _a;
      const firstId = (_a = candidates[0]) == null ? void 0 : _a.videoId;
      if (!firstId) return;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
      }
      stopTimers();
      ytCandidatesRef.current = candidates;
      ytCandidateIdxRef.current = 0;
      desiredYtVideoIdRef.current = firstId;
      shouldPlayRef.current = true;
      ytMismatchFixCountRef.current = 0;
      playbackSourceRef.current = "youtube";
      setPlaybackSource("youtube");
      setYoutubeVideoId(firstId);
      setYtVideoConfirmed(false);
      setDurationSec(expectedDuration ?? 210);
      setIsBuffering(true);
      let YT;
      try {
        YT = await loadYouTubeIframeApi();
      } catch {
        if (seq !== void 0 && seq !== resolveSeqRef.current) return;
        fallbackAfterYouTubeErrorRef.current();
        return;
      }
      if (seq !== void 0 && seq !== resolveSeqRef.current || desiredYtVideoIdRef.current !== firstId || playbackSourceRef.current !== "youtube") {
        return;
      }
      const host = getOrCreateYtHost();
      ytHostRef.current = host;
      if (ytPlayerRef.current && ytReadyRef.current) {
        loadSpecificVideoId(ytPlayerRef.current, firstId);
        startYtPolling();
        return;
      }
      if (ytCreatingRef.current) {
        return;
      }
      ytCreatingRef.current = true;
      const mountTarget = document.createElement("div");
      host.innerHTML = "";
      host.appendChild(mountTarget);
      ytPlayerRef.current = new YT.Player(mountTarget, {
        width: "100%",
        height: "100%",
        videoId: firstId,
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (e) => {
            var _a2, _b, _c;
            ytReadyRef.current = true;
            ytCreatingRef.current = false;
            const desired = desiredYtVideoIdRef.current;
            if (!desired || playbackSourceRef.current !== "youtube") {
              try {
                e.target.pauseVideo();
                e.target.stopVideo();
              } catch {
              }
              return;
            }
            const loadedId = (_c = (_b = (_a2 = e.target).getVideoData) == null ? void 0 : _b.call(_a2)) == null ? void 0 : _c.video_id;
            if (loadedId !== desired) {
              loadSpecificVideoId(e.target, desired);
            } else {
              setYtVideoConfirmed(true);
              if (shouldPlayRef.current) e.target.playVideo();
              else e.target.pauseVideo();
            }
            startYtPolling();
          },
          onStateChange: (e) => {
            var _a2, _b, _c;
            const desired = desiredYtVideoIdRef.current;
            if (!desired || playbackSourceRef.current !== "youtube") {
              if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING) {
                try {
                  e.target.pauseVideo();
                } catch {
                }
              }
              return;
            }
            const loadedId = (_c = (_b = (_a2 = e.target).getVideoData) == null ? void 0 : _b.call(_a2)) == null ? void 0 : _c.video_id;
            if (loadedId && loadedId !== desired && (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING || e.data === YT.PlayerState.CUED)) {
              if (ytMismatchFixCountRef.current < 3) {
                ytMismatchFixCountRef.current += 1;
                e.target.loadVideoById({ videoId: desired, startSeconds: 0 });
                if (shouldPlayRef.current) e.target.playVideo();
              }
              return;
            }
            if (e.data === YT.PlayerState.PLAYING) {
              ytMismatchFixCountRef.current = 0;
              setYtVideoConfirmed(true);
              setIsBuffering(false);
              setIsPlaying(true);
              setError(null);
              const d = e.target.getDuration();
              if (Number.isFinite(d) && d > 0) setDurationSec(d);
              startYtPolling();
            } else if (e.data === YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (e.data === YT.PlayerState.BUFFERING) {
              setIsBuffering(true);
            } else if (e.data === YT.PlayerState.ENDED) {
              setIsPlaying(false);
              setIsBuffering(false);
              handleTrackEndedRef.current();
            }
          },
          onError: () => {
            ytCreatingRef.current = false;
            if (playbackSourceRef.current !== "youtube") return;
            fallbackAfterYouTubeErrorRef.current();
          }
        }
      });
    },
    [loadSpecificVideoId, startYtPolling]
  );
  const loadAndPlay = reactExports.useCallback(
    async (song) => {
      const seq = ++resolveSeqRef.current;
      pauseAllEngines();
      desiredYtVideoIdRef.current = null;
      ytCandidatesRef.current = [];
      ytCandidateIdxRef.current = 0;
      playbackSourceRef.current = null;
      setError(null);
      setPositionSec(0);
      setDurationSec(song.durationSeconds ?? 180);
      setIsBuffering(true);
      setPlaybackSource(null);
      setYoutubeVideoId(null);
      setYtVideoConfirmed(false);
      addRecent(song);
      const resolved = await resolveFullTrack(song);
      if (seq !== resolveSeqRef.current) return;
      if (resolved.source === "youtube" && resolved.videoId) {
        const candidates = resolved.candidates && resolved.candidates.length > 0 ? resolved.candidates : [{ videoId: resolved.videoId, durationSeconds: resolved.durationSeconds }];
        await ensureYouTubeAndPlay(candidates, resolved.durationSeconds ?? song.durationSeconds, seq);
      } else if (resolved.source === "audius" && resolved.streamUrl) {
        playHtmlAudio(resolved.streamUrl, "audius", resolved.durationSeconds ?? song.durationSeconds);
      } else if (song.previewUrl) {
        setError("Full stream unavailable — playing 30s preview.");
        playHtmlAudio(song.previewUrl, "preview", 30);
      } else {
        playbackSourceRef.current = "offline";
        setPlaybackSource("offline");
        setIsBuffering(false);
        setIsPlaying(true);
        setError("Offline track — playback timer simulated");
        fallbackTimerRef.current = window.setInterval(() => {
          setPositionSec((p) => p + 1);
        }, 1e3);
      }
    },
    [addRecent, ensureYouTubeAndPlay, pauseAllEngines, playHtmlAudio]
  );
  const handleTrackEnded = reactExports.useCallback(() => {
    if (sleepMode === "endOfTrack") {
      pauseAllEngines();
      setSleepMode("off");
      setSleepEndsAt(null);
      return;
    }
    if (repeatMode === "one" && currentSong) {
      if (playbackSourceRef.current === "youtube" && ytPlayerRef.current && ytReadyRef.current) {
        shouldPlayRef.current = true;
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo();
      } else {
        void loadAndPlay(currentSong);
      }
      return;
    }
    if (queue.length === 0) return;
    if (shuffleEnabled && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setCurrentIndex(nextIdx);
      void loadAndPlay(queue[nextIdx]);
      return;
    }
    if (currentIndex < queue.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      void loadAndPlay(queue[nextIdx]);
    } else if (repeatMode === "all") {
      setCurrentIndex(0);
      void loadAndPlay(queue[0]);
    } else {
      pauseAllEngines();
    }
  }, [
    sleepMode,
    repeatMode,
    currentSong,
    queue,
    shuffleEnabled,
    currentIndex,
    loadAndPlay,
    pauseAllEngines
  ]);
  reactExports.useEffect(() => {
    handleTrackEndedRef.current = handleTrackEnded;
  }, [handleTrackEnded]);
  reactExports.useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    const onTimeUpdate = () => {
      if (playbackSourceRef.current !== "youtube") setPositionSec(audio.currentTime || 0);
    };
    const onLoadedMeta = () => {
      if (playbackSourceRef.current !== "youtube" && Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationSec(audio.duration);
      }
    };
    const onWaiting = () => {
      if (playbackSourceRef.current !== "youtube") setIsBuffering(true);
    };
    const onPlaying = () => {
      if (playbackSourceRef.current !== "youtube") {
        setIsBuffering(false);
        setIsPlaying(true);
      }
    };
    const onPause = () => {
      if (playbackSourceRef.current !== "youtube") setIsPlaying(false);
    };
    const onError = () => {
      var _a;
      if (playbackSourceRef.current === "audius" && ((_a = currentSongRef.current) == null ? void 0 : _a.previewUrl)) {
        setError("Playing 30s preview fallback.");
        playHtmlAudio(currentSongRef.current.previewUrl, "preview", 30);
      } else if (playbackSourceRef.current !== "youtube" && playbackSourceRef.current !== null) {
        setIsBuffering(false);
        setIsPlaying(false);
        setError("Could not load audio stream for this track.");
      }
    };
    const onEnded = () => {
      if (playbackSourceRef.current !== "youtube" && playbackSourceRef.current !== null) {
        handleTrackEndedRef.current();
      }
    };
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMeta);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);
    return () => {
      var _a;
      stopTimers();
      audio.pause();
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMeta);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
      try {
        (_a = ytPlayerRef.current) == null ? void 0 : _a.destroy();
      } catch {
      }
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
      ytCreatingRef.current = false;
      const host = document.getElementById("oxmi-yt-player-host");
      if (host == null ? void 0 : host.parentElement) host.parentElement.removeChild(host);
    };
  }, [playHtmlAudio]);
  reactExports.useEffect(() => {
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepMode === "minutes" && sleepEndsAt) {
      const remaining = Math.max(0, sleepEndsAt - Date.now());
      sleepTimerRef.current = window.setTimeout(() => {
        pauseAllEngines();
        setSleepMode("off");
        setSleepEndsAt(null);
      }, remaining);
    }
    return () => {
      if (sleepTimerRef.current) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
    };
  }, [sleepMode, sleepEndsAt, pauseAllEngines]);
  const playQueue = reactExports.useCallback(
    (songs, startIndex) => {
      if (songs.length === 0) return;
      const idx = Math.max(0, Math.min(startIndex, songs.length - 1));
      setQueue(songs);
      setCurrentIndex(idx);
      void loadAndPlay(songs[idx]);
    },
    [loadAndPlay]
  );
  const togglePlay = reactExports.useCallback(() => {
    var _a, _b, _c;
    if (!currentSong) return;
    if (isPlaying) {
      pauseAllEngines();
    } else if (playbackSourceRef.current === "youtube" && desiredYtVideoIdRef.current && ytPlayerRef.current && ytReadyRef.current) {
      shouldPlayRef.current = true;
      const loadedId = (_c = (_b = (_a = ytPlayerRef.current).getVideoData) == null ? void 0 : _b.call(_a)) == null ? void 0 : _c.video_id;
      if (loadedId && loadedId !== desiredYtVideoIdRef.current) {
        loadSpecificVideoId(ytPlayerRef.current, desiredYtVideoIdRef.current);
      } else {
        ytPlayerRef.current.playVideo();
      }
      setIsPlaying(true);
      startYtPolling();
    } else if (audioRef.current && audioRef.current.src) {
      shouldPlayRef.current = true;
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => void loadAndPlay(currentSong));
    } else {
      void loadAndPlay(currentSong);
    }
  }, [currentSong, isPlaying, pauseAllEngines, loadSpecificVideoId, startYtPolling, loadAndPlay]);
  const seek = reactExports.useCallback(
    (seconds) => {
      const maxD = durationSec || 30;
      const clamped = Math.max(0, Math.min(seconds, maxD));
      setPositionSec(clamped);
      if (playbackSourceRef.current === "youtube" && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(clamped, true);
      } else if (audioRef.current && audioRef.current.src) {
        audioRef.current.currentTime = clamped;
      }
    },
    [durationSec]
  );
  const next = reactExports.useCallback(() => {
    if (queue.length === 0) return;
    let nextIdx = (currentIndex + 1) % queue.length;
    if (shuffleEnabled && queue.length > 1) {
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
    }
    setCurrentIndex(nextIdx);
    void loadAndPlay(queue[nextIdx]);
  }, [queue, shuffleEnabled, currentIndex, loadAndPlay]);
  const previous = reactExports.useCallback(() => {
    if (queue.length === 0) return;
    if (positionSec > 3) {
      seek(0);
      return;
    }
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    setCurrentIndex(prevIdx);
    void loadAndPlay(queue[prevIdx]);
  }, [queue, positionSec, seek, currentIndex, loadAndPlay]);
  const seekToIndex = reactExports.useCallback(
    (index) => {
      if (index < 0 || index >= queue.length) return;
      setCurrentIndex(index);
      void loadAndPlay(queue[index]);
    },
    [queue, loadAndPlay]
  );
  const cycleRepeat = reactExports.useCallback(() => {
    setRepeatMode((prev) => prev === "off" ? "all" : prev === "all" ? "one" : "off");
  }, []);
  const stopAndClear = reactExports.useCallback(() => {
    var _a;
    resolveSeqRef.current++;
    desiredYtVideoIdRef.current = null;
    ytCandidatesRef.current = [];
    ytCandidateIdxRef.current = 0;
    playbackSourceRef.current = null;
    pauseAllEngines();
    if (audioRef.current) audioRef.current.removeAttribute("src");
    if (ytReadyRef.current) {
      try {
        (_a = ytPlayerRef.current) == null ? void 0 : _a.stopVideo();
      } catch {
      }
    }
    setQueue([]);
    setCurrentIndex(-1);
    setPlaybackSource(null);
    setYoutubeVideoId(null);
    setYtVideoConfirmed(false);
    setPositionSec(0);
    setDurationSec(0);
    setPlayerOpen(false);
    setError(null);
  }, [pauseAllEngines]);
  const isLiked = reactExports.useCallback(
    (songId) => likedSongs.some((s) => s.id === songId),
    [likedSongs]
  );
  const toggleLike = reactExports.useCallback((song) => {
    setLikedSongs(
      (prev) => prev.some((s) => s.id === song.id) ? prev.filter((s) => s.id !== song.id) : [song, ...prev]
    );
  }, []);
  const isSaved = reactExports.useCallback(
    (songId) => savedSongs.some((s) => s.song.id === songId),
    [savedSongs]
  );
  const saveSong = reactExports.useCallback((song) => {
    setSavedSongs((prev) => {
      const filtered = prev.filter((s) => s.song.id !== song.id);
      return [
        { song, savedAt: (/* @__PURE__ */ new Date()).toISOString(), fileSizeBytes: Math.round(3.8 * 1024 * 1024) },
        ...filtered
      ];
    });
  }, []);
  const removeSavedSong = reactExports.useCallback((songId) => {
    setSavedSongs((prev) => prev.filter((s) => s.song.id !== songId));
  }, []);
  const clearSavedSongs = reactExports.useCallback(() => setSavedSongs([]), []);
  const setSleepTimer = reactExports.useCallback((mode, minutes = 30) => {
    setSleepMode(mode);
    if (mode === "minutes") {
      setSleepEndsAt(Date.now() + minutes * 60 * 1e3);
    } else {
      setSleepEndsAt(null);
    }
  }, []);
  const updateSettings = reactExports.useCallback((partial) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);
  const getLyricsFor = reactExports.useCallback(async (song) => {
    const cache = readJson(MUSIC_KEYS.lyricsCache, {});
    if (cache[song.id]) return cache[song.id];
    const lyrics = await fetchLyrics(song);
    if (lyrics) {
      cache[song.id] = lyrics;
      try {
        localStorage.setItem(MUSIC_KEYS.lyricsCache, JSON.stringify(cache));
      } catch {
      }
    }
    return lyrics;
  }, []);
  const registerYtSlot = reactExports.useCallback((reg) => {
    setYtSlotReg(reg);
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    MusicContext.Provider,
    {
      value: {
        queue,
        currentIndex,
        currentSong,
        playbackSource,
        youtubeVideoId,
        isPlaying,
        isBuffering,
        positionSec,
        durationSec,
        shuffleEnabled,
        repeatMode,
        error,
        playerOpen,
        setPlayerOpen,
        registerYtSlot,
        likedSongs,
        recentSongs,
        savedSongs,
        settings,
        sleepMode,
        sleepEndsAt,
        playQueue,
        togglePlay,
        seek,
        next,
        previous,
        seekToIndex,
        setShuffle: setShuffleEnabled,
        cycleRepeat,
        stopAndClear,
        isLiked,
        toggleLike,
        isSaved,
        saveSong,
        removeSavedSong,
        clearSavedSongs,
        setSleepTimer,
        updateSettings,
        getLyricsFor
      },
      children
    }
  );
}
function useMusic() {
  const ctx = reactExports.useContext(MusicContext);
  if (!ctx) throw new Error("useMusic must be used inside MusicProvider");
  return ctx;
}
const DISAPPEARING_MODES = {
  after_view: {
    value: "after_view",
    label: "After viewing",
    shortLabel: "After viewing",
    description: "Deleted for both sides after seen when chat or app closes."
  },
  "24h": {
    value: "24h",
    label: "24 hours",
    shortLabel: "24h",
    description: "Messages auto-delete for both sides 24 hours after sending."
  },
  "7d": {
    value: "7d",
    label: "7 days",
    shortLabel: "7d",
    description: "Messages auto-delete for both sides 7 days after sending."
  },
  "28d": {
    value: "28d",
    label: "28 days",
    shortLabel: "28d",
    description: "Default: messages auto-delete for both sides after 28 days."
  }
};
function expiresAtFromMode(mode, nowMs = Date.now()) {
  const hour = 60 * 60 * 1e3;
  const day = 24 * hour;
  switch (mode) {
    case "24h":
      return nowMs + day;
    case "7d":
      return nowMs + 7 * day;
    case "after_view":
    case "28d":
    default:
      return nowMs + 28 * day;
  }
}
const APP_CONSTANTS = {
  appName: "OXMI CHAT",
  logoUrl: "/images/oxmi_logo.png",
  quickReactions: ["❤️", "😂", "😮", "😢", "🙏", "👍", "🔥"],
  maxBioLength: 160,
  maxMessageLength: 2e3
};
function createChatId(uidA, uidB) {
  const sorted = [uidA, uidB].sort();
  return `${sorted[0]}_${sorted[1]}`;
}
function extractPeerUidFromChatId(chatId, currentUid) {
  if (!chatId || !currentUid) return null;
  const prefix = `${currentUid}_`;
  if (chatId.startsWith(prefix)) {
    const peer = chatId.slice(prefix.length);
    return peer && peer !== currentUid ? peer : null;
  }
  const suffix = `_${currentUid}`;
  if (chatId.endsWith(suffix)) {
    const peer = chatId.slice(0, chatId.length - suffix.length);
    return peer && peer !== currentUid ? peer : null;
  }
  return null;
}
const USERNAME_REGEX = new RegExp("^(?![._])(?!.*[._]{2})[a-z0-9._]{3,24}(?<![._])$");
const EMAIL_REGEX = /^[\w.\-+]+@([\w-]+\.)+[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,18}$/;
const Validators = {
  normalizeUsername(value) {
    return value.trim().toLowerCase();
  },
  isValidUsernameFormat(value) {
    const raw = value.trim();
    if (!raw || /\s/.test(raw)) return false;
    return USERNAME_REGEX.test(raw.toLowerCase());
  },
  fullName(value) {
    const v = value.trim();
    if (!v) return "Full name is required.";
    if (v.length < 2) return "Enter at least 2 characters.";
    if (v.length > 50) return "Name must be under 50 characters.";
    return null;
  },
  username(value) {
    const raw = value.trim();
    if (!raw) return "Username is required.";
    if (!this.isValidUsernameFormat(raw)) return "Invalid username";
    return null;
  },
  chatPassword(value) {
    const v = value.trim();
    if (!v) return "Password is required.";
    if (v.length < 4) return "Password must be at least 4 characters.";
    if (v.length > 32) return "Password must be under 32 characters.";
    return null;
  },
  email(value) {
    const v = value.trim();
    if (!v) return "Email address is required.";
    if (!EMAIL_REGEX.test(v)) return "Enter a valid email address.";
    return null;
  },
  phone(value) {
    const v = value.trim();
    if (!v) return "Phone number is required.";
    if (!PHONE_REGEX.test(v)) return "Enter a valid phone number.";
    return null;
  },
  dateOfBirth(isoDate) {
    if (!isoDate) return "Please select your date of birth.";
    const dob = new Date(isoDate);
    if (Number.isNaN(dob.getTime())) return "Please enter a valid date of birth.";
    const now = /* @__PURE__ */ new Date();
    if (dob > now) return "Date of birth cannot be in the future.";
    let age = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || m === 0 && now.getDate() < dob.getDate()) age--;
    if (age < 13) return "You must be at least 13 years old to join.";
    if (age > 120) return "Please enter a valid date of birth.";
    return null;
  },
  password(value) {
    if (!value) return "Password is required.";
    if (value.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
      return "Include both letters and numbers.";
    }
    return null;
  },
  bioOptional(value) {
    if (value.trim().length > 160) return "Bio must be under 160 characters.";
    return null;
  },
  addressOptional(value) {
    if (value.trim().length > 200) return "Address must be under 200 characters.";
    return null;
  }
};
function sha256HexSync(input) {
  const K = new Uint32Array([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 128;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 4294967296), false);
  let h0 = 1779033703, h1 = 3144134277, h2 = 1013904242, h3 = 2773480762;
  let h4 = 1359893119, h5 = 2600822924, h6 = 528734635, h7 = 1541459225;
  const w = new Uint32Array(64);
  const rotr = (n, b) => n >>> b | n << 32 - b;
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const temp1 = h + S1 + ch + K[i] + w[i] >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b >>> 0;
    h2 = h2 + c >>> 0;
    h3 = h3 + d >>> 0;
    h4 = h4 + e >>> 0;
    h5 = h5 + f >>> 0;
    h6 = h6 + g >>> 0;
    h7 = h7 + h >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, "0")).join("");
}
const PinHashHelper = {
  hashSecret(secret) {
    const normalized = secret.trim();
    const saltBytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(saltBytes);
    } else {
      for (let i = 0; i < 16; i++) saltBytes[i] = Math.floor(Math.random() * 256);
    }
    const saltHex = Array.from(saltBytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    return `${saltHex}$${sha256HexSync(`${saltHex}:${normalized}`)}`;
  },
  verifySecret(candidate, storedHash) {
    const normalized = candidate.trim();
    if (!normalized || !storedHash.includes("$")) return false;
    const parts = storedHash.split("$");
    if (parts.length !== 2) return false;
    const [saltHex, expectedHex] = parts;
    const actualHex = sha256HexSync(`${saltHex}:${normalized}`);
    if (actualHex.length !== expectedHex.length) return false;
    let diff = 0;
    for (let i = 0; i < actualHex.length; i++) {
      diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
    }
    return diff === 0;
  }
};
const DateFormatter = {
  formatMessageTime(ts) {
    if (!ts) return "";
    return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  },
  formatChatListTime(ts) {
    if (!ts) return "";
    const local = new Date(ts);
    const now = /* @__PURE__ */ new Date();
    const diffMs = now.getTime() - local.getTime();
    const diffDays = Math.floor(diffMs / 864e5);
    if (local.getFullYear() === now.getFullYear() && local.getMonth() === now.getMonth() && local.getDate() === now.getDate()) {
      return local.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const localStart = new Date(local.getFullYear(), local.getMonth(), local.getDate()).getTime();
    if ((todayStart - localStart) / 864e5 === 1) return "Yesterday";
    if (diffDays < 7) return local.toLocaleDateString([], { weekday: "short" });
    return local.toLocaleDateString([], { day: "numeric", month: "short" });
  },
  formatLastSeen(ts) {
    if (!ts) return "Offline";
    const diffMin = Math.floor((Date.now() - ts) / 6e4);
    if (diffMin < 1) return "Last seen just now";
    if (diffMin < 60) return `Last seen ${diffMin}m ago`;
    const local = new Date(ts);
    const now = /* @__PURE__ */ new Date();
    if (local.getFullYear() === now.getFullYear() && local.getMonth() === now.getMonth() && local.getDate() === now.getDate()) {
      return `Last seen today at ${local.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    }
    return `Last seen ${local.toLocaleDateString([], { day: "numeric", month: "short" })}`;
  },
  formatRelative(ts) {
    if (!ts) return "";
    const diffSec = Math.floor((Date.now() - ts) / 1e3);
    if (diffSec < 45) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(ts).toLocaleDateString([], { day: "numeric", month: "short" });
  },
  formatDob(iso) {
    if (!iso) return "Select date";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
  },
  formatDayHeader(ts) {
    const local = new Date(ts);
    const now = /* @__PURE__ */ new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dateOnly = new Date(local.getFullYear(), local.getMonth(), local.getDate()).getTime();
    const dayDiff = Math.round((today - dateOnly) / 864e5);
    if (dayDiff === 0) return "Today";
    if (dayDiff === 1) return "Yesterday";
    if (local.getFullYear() === now.getFullYear()) {
      return local.toLocaleDateString([], { day: "numeric", month: "short" });
    }
    return local.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
  },
  isSameDay(a, b) {
    const da = new Date(a);
    const db = new Date(b);
    return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
  },
  formatSeconds(seconds) {
    if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return "0:00";
    const s = Math.floor(seconds);
    const m = Math.floor(s / 60);
    const rem = String(s % 60).padStart(2, "0");
    return `${m}:${rem}`;
  }
};
const DEMO_LOGIN_EMAIL = "demo@oxmichat.app";
const DEMO_LOGIN_PASSWORD = "Password123";
function createSeedDatabase() {
  const now = Date.now();
  const min = 60 * 1e3;
  const hr = 60 * min;
  const day = 24 * hr;
  const users = {
    user_me: {
      uid: "user_me",
      fullName: "Aarav Mehta",
      username: "aarav_oxmi",
      photoUrl: "",
      bio: "Building ideas, listening to late-night playlists, and keeping the circle close.",
      followersCount: 3,
      followingCount: 3,
      createdAt: now - 45 * day,
      updatedAt: now - 2 * day
    },
    user_priya: {
      uid: "user_priya",
      fullName: "Priya Sharma",
      username: "priya.s",
      photoUrl: "",
      bio: "Product designer & lo-fi enthusiast. Always up for good music recommendations.",
      followersCount: 128,
      followingCount: 64,
      createdAt: now - 90 * day,
      updatedAt: now - 1 * day
    },
    user_kabir: {
      uid: "user_kabir",
      fullName: "Kabir Verma",
      username: "kabir_v",
      photoUrl: "",
      bio: "Night owl developer, photography & coffee.",
      followersCount: 84,
      followingCount: 51,
      createdAt: now - 70 * day,
      updatedAt: now - 3 * day
    },
    user_ananya: {
      uid: "user_ananya",
      fullName: "Ananya Rao",
      username: "ananya.rao",
      photoUrl: "",
      bio: "Travel stories, acoustic sessions, and quiet weekends.",
      followersCount: 215,
      followingCount: 92,
      createdAt: now - 120 * day,
      updatedAt: now - 4 * hr
    },
    user_rohan: {
      uid: "user_rohan",
      fullName: "Rohan Kapoor",
      username: "rohan_k",
      photoUrl: "",
      bio: "Film scores, cricket, and midnight drives.",
      followersCount: 49,
      followingCount: 43,
      createdAt: now - 30 * day,
      updatedAt: now - 6 * hr
    },
    user_zoya: {
      uid: "user_zoya",
      fullName: "Zoya Khan",
      username: "zoya.creates",
      photoUrl: "",
      bio: "Motion designer exploring clean interfaces and indie pop.",
      followersCount: 162,
      followingCount: 77,
      createdAt: now - 60 * day,
      updatedAt: now - 12 * hr
    }
  };
  const defaultPwHash = PinHashHelper.hashSecret(DEMO_LOGIN_PASSWORD);
  const privateData = {
    user_me: {
      email: DEMO_LOGIN_EMAIL,
      phoneNumber: "+91 98765 43210",
      dateOfBirth: "1999-05-14",
      address: "Mumbai, Maharashtra",
      passwordHash: defaultPwHash
    },
    user_priya: {
      email: "priya@oxmichat.app",
      phoneNumber: "+91 98111 22334",
      dateOfBirth: "2000-08-22",
      address: "Bengaluru, Karnataka",
      passwordHash: defaultPwHash
    },
    user_kabir: {
      email: "kabir@oxmichat.app",
      phoneNumber: "+91 98222 33445",
      dateOfBirth: "1998-02-11",
      address: "Delhi, India",
      passwordHash: defaultPwHash
    },
    user_ananya: {
      email: "ananya@oxmichat.app",
      phoneNumber: "+91 98333 44556",
      dateOfBirth: "2001-11-03",
      address: "Pune, Maharashtra",
      passwordHash: defaultPwHash
    },
    user_rohan: {
      email: "rohan@oxmichat.app",
      phoneNumber: "+91 98444 55667",
      dateOfBirth: "1997-07-19",
      address: "Jaipur, Rajasthan",
      passwordHash: defaultPwHash
    },
    user_zoya: {
      email: "zoya@oxmichat.app",
      phoneNumber: "+91 98555 66778",
      dateOfBirth: "2000-03-28",
      address: "Hyderabad, Telangana",
      passwordHash: defaultPwHash
    }
  };
  const presence = {
    user_me: { isOnline: true, lastSeen: now },
    user_priya: { isOnline: true, lastSeen: now },
    user_kabir: { isOnline: false, lastSeen: now - 18 * min },
    user_ananya: { isOnline: true, lastSeen: now },
    user_rohan: { isOnline: false, lastSeen: now - 3 * hr },
    user_zoya: { isOnline: true, lastSeen: now }
  };
  const chatPriyaId = createChatId("user_me", "user_priya");
  const chatKabirId = createChatId("user_me", "user_kabir");
  const chatAnanyaId = createChatId("user_me", "user_ananya");
  const priyaMessages = [
    {
      id: "m_p_1",
      chatId: chatPriyaId,
      senderId: "user_priya",
      recipientId: "user_me",
      text: "Hey Aarav! Have you checked out the new OXMI Music tab yet?",
      createdAt: now - 3 * hr,
      disappearingMode: "28d",
      readBy: ["user_priya", "user_me"],
      deletedFor: [],
      reactions: { user_me: "🔥" }
    },
    {
      id: "m_p_2",
      chatId: chatPriyaId,
      senderId: "user_me",
      recipientId: "user_priya",
      text: "Just tried it — the synced lyrics and sleep timer are super smooth.",
      createdAt: now - 2.5 * hr,
      disappearingMode: "28d",
      readBy: ["user_me", "user_priya"],
      replyToMessageId: "m_p_1",
      replyToText: "Hey Aarav! Have you checked out the new OXMI Music tab yet?",
      replyToSenderId: "user_priya",
      replyToSenderName: "Priya Sharma",
      deletedFor: [],
      reactions: {}
    },
    {
      id: "m_p_3",
      chatId: chatPriyaId,
      senderId: "user_priya",
      recipientId: "user_me",
      text: "Nice! Let me know what playlist you put together for tonight.",
      createdAt: now - 14 * min,
      disappearingMode: "28d",
      readBy: ["user_priya"],
      deletedFor: [],
      reactions: {}
    }
  ];
  const kabirMessages = [
    {
      id: "m_k_1",
      chatId: chatKabirId,
      senderId: "user_kabir",
      recipientId: "user_me",
      text: "Switched this chat to 24h disappearing mode for testing.",
      createdAt: now - 1 * day,
      disappearingMode: "24h",
      expiresAt: now + 2 * hr,
      readBy: ["user_kabir", "user_me"],
      deletedFor: [],
      reactions: { user_me: "👍" }
    },
    {
      id: "m_k_2",
      chatId: chatKabirId,
      senderId: "user_me",
      recipientId: "user_kabir",
      text: "Works cleanly! Are we still on for coffee tomorrow at 5?",
      createdAt: now - 5 * hr,
      disappearingMode: "24h",
      expiresAt: now + 19 * hr,
      readBy: ["user_me", "user_kabir"],
      deletedFor: [],
      reactions: {}
    }
  ];
  const ananyaMessages = [
    {
      id: "m_a_1",
      chatId: chatAnanyaId,
      senderId: "user_ananya",
      recipientId: "user_me",
      text: "Sent you the weekend trip shots! Love the new dark navy theme.",
      createdAt: now - 2 * day,
      disappearingMode: "28d",
      readBy: ["user_ananya", "user_me"],
      deletedFor: [],
      reactions: { user_me: "❤️" }
    }
  ];
  const chats = {
    [chatPriyaId]: {
      chatId: chatPriyaId,
      participants: ["user_me", "user_priya"],
      participantMeta: {
        user_me: { uid: "user_me", fullName: "Aarav Mehta", username: "aarav_oxmi", photoUrl: "" },
        user_priya: { uid: "user_priya", fullName: "Priya Sharma", username: "priya.s", photoUrl: "" }
      },
      lastMessage: priyaMessages[priyaMessages.length - 1].text,
      lastMessageId: priyaMessages[priyaMessages.length - 1].id,
      lastMessageSenderId: "user_priya",
      lastMessageAt: now - 14 * min,
      unreadCounts: { user_me: 1, user_priya: 0 },
      pinnedMessage: {
        messageId: "m_p_2",
        text: "Just tried it — the synced lyrics and sleep timer are super smooth.",
        senderId: "user_me",
        senderName: "Aarav Mehta",
        pinnedBy: "user_priya",
        pinnedAt: now - 2 * hr
      },
      disappearingMode: "28d"
    },
    [chatKabirId]: {
      chatId: chatKabirId,
      participants: ["user_me", "user_kabir"],
      participantMeta: {
        user_me: { uid: "user_me", fullName: "Aarav Mehta", username: "aarav_oxmi", photoUrl: "" },
        user_kabir: { uid: "user_kabir", fullName: "Kabir Verma", username: "kabir_v", photoUrl: "" }
      },
      lastMessage: kabirMessages[kabirMessages.length - 1].text,
      lastMessageId: kabirMessages[kabirMessages.length - 1].id,
      lastMessageSenderId: "user_me",
      lastMessageAt: now - 5 * hr,
      unreadCounts: { user_me: 0, user_kabir: 0 },
      disappearingMode: "24h"
    },
    [chatAnanyaId]: {
      chatId: chatAnanyaId,
      participants: ["user_me", "user_ananya"],
      participantMeta: {
        user_me: { uid: "user_me", fullName: "Aarav Mehta", username: "aarav_oxmi", photoUrl: "" },
        user_ananya: { uid: "user_ananya", fullName: "Ananya Rao", username: "ananya.rao", photoUrl: "" }
      },
      lastMessage: ananyaMessages[ananyaMessages.length - 1].text,
      lastMessageId: ananyaMessages[ananyaMessages.length - 1].id,
      lastMessageSenderId: "user_ananya",
      lastMessageAt: now - 2 * day,
      unreadCounts: { user_me: 0, user_ananya: 0 },
      disappearingMode: "28d"
    }
  };
  const notifications = {
    user_me: [
      {
        id: `msg_active_${chatPriyaId}`,
        type: "message",
        senderId: "user_priya",
        senderName: "Priya Sharma",
        senderUsername: "priya.s",
        senderPhotoUrl: "",
        chatId: chatPriyaId,
        preview: "Nice! Let me know what playlist you put together for tonight.",
        messageCount: 1,
        isRead: false,
        createdAt: now - 14 * min
      },
      {
        id: "notif_follow_zoya",
        type: "follow",
        senderId: "user_zoya",
        senderName: "Zoya Khan",
        senderUsername: "zoya.creates",
        senderPhotoUrl: "",
        preview: "",
        messageCount: 1,
        isRead: false,
        createdAt: now - 2 * hr
      },
      {
        id: "notif_follow_ananya",
        type: "follow",
        senderId: "user_ananya",
        senderName: "Ananya Rao",
        senderUsername: "ananya.rao",
        senderPhotoUrl: "",
        preview: "",
        messageCount: 1,
        isRead: true,
        createdAt: now - 3 * day
      }
    ]
  };
  return {
    currentUid: "user_me",
    users,
    privateData,
    presence,
    followers: {
      user_me: ["user_priya", "user_ananya", "user_zoya"],
      user_priya: ["user_me"],
      user_kabir: ["user_me"],
      user_ananya: ["user_me"],
      user_rohan: [],
      user_zoya: []
    },
    following: {
      user_me: ["user_priya", "user_kabir", "user_ananya"],
      user_priya: ["user_me"],
      user_ananya: ["user_me"],
      user_zoya: ["user_me"],
      user_kabir: [],
      user_rohan: []
    },
    chats,
    messages: {
      [chatPriyaId]: priyaMessages,
      [chatKabirId]: kabirMessages,
      [chatAnanyaId]: ananyaMessages
    },
    notifications,
    privacySettings: {
      user_me: {
        lockedChats: {},
        hiddenChats: {},
        hiddenUsers: {},
        blockedUsers: {}
      }
    }
  };
}
const STORAGE_KEY = "oxmi_chat_db_v1";
const THEME_KEY = "oxmi_chat_theme_v1";
const EMPTY_PRIVACY = {
  lockedChats: {},
  hiddenChats: {},
  hiddenUsers: {},
  blockedUsers: {}
};
function loadDatabase() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.users && parsed.chats) return parsed;
    }
  } catch {
  }
  return createSeedDatabase();
}
const OxmiContext = reactExports.createContext(null);
function OxmiProvider({ children }) {
  const [db, setDb] = reactExports.useState(() => loadDatabase());
  const [theme, setTheme] = reactExports.useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" ? "light" : "dark";
  });
  const [typingPeers, setTypingPeers] = reactExports.useState({});
  const [toast, setToast] = reactExports.useState(null);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
    }
  }, [db]);
  reactExports.useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  const showToast = reactExports.useCallback(
    (message, type = "info") => {
      const id = Date.now();
      setToast({ id, message, type });
      window.setTimeout(() => {
        setToast((prev) => (prev == null ? void 0 : prev.id) === id ? null : prev);
      }, 3200);
    },
    []
  );
  const dismissToast = reactExports.useCallback(() => setToast(null), []);
  const toggleTheme = reactExports.useCallback(() => setTheme((t) => t === "dark" ? "light" : "dark"), []);
  const currentUid = db.currentUid;
  const currentUser = currentUid ? db.users[currentUid] ?? null : null;
  const privacy = currentUid && db.privacySettings[currentUid] || EMPTY_PRIVACY;
  const isUsernameAvailable = reactExports.useCallback(
    (username, excludeUid) => {
      const norm = Validators.normalizeUsername(username);
      if (!Validators.isValidUsernameFormat(norm)) return false;
      return !Object.values(db.users).some(
        (u) => u.uid !== excludeUid && u.username.toLowerCase() === norm
      );
    },
    [db.users]
  );
  const login = reactExports.useCallback(
    (email, password) => {
      const normEmail = email.trim().toLowerCase();
      const entry = Object.entries(db.privateData).find(
        ([, info2]) => info2.email.toLowerCase() === normEmail
      );
      if (!entry) {
        throw new Error("No account found with that email address.");
      }
      const [uid, info] = entry;
      if (!PinHashHelper.verifySecret(password, info.passwordHash)) {
        throw new Error("Incorrect password. Please try again.");
      }
      setDb((prev) => ({
        ...prev,
        currentUid: uid,
        presence: { ...prev.presence, [uid]: { isOnline: true, lastSeen: Date.now() } }
      }));
    },
    [db.privateData]
  );
  const register = reactExports.useCallback(
    (payload) => {
      const normUsername = Validators.normalizeUsername(payload.username);
      const normEmail = payload.email.trim().toLowerCase();
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error("Invalid username");
      }
      if (!isUsernameAvailable(normUsername)) {
        throw new Error("Username already taken");
      }
      const emailTaken = Object.values(db.privateData).some(
        (p) => p.email.toLowerCase() === normEmail
      );
      if (emailTaken) {
        throw new Error("An account with this email already exists.");
      }
      const uid = `user_${Date.now()}`;
      const now = Date.now();
      const newUser = {
        uid,
        fullName: payload.fullName.trim(),
        username: normUsername,
        photoUrl: "",
        bio: "",
        followersCount: 0,
        followingCount: 0,
        createdAt: now,
        updatedAt: now
      };
      const newPriv = {
        email: normEmail,
        phoneNumber: payload.phoneNumber.trim(),
        dateOfBirth: payload.dateOfBirth,
        address: payload.address.trim(),
        passwordHash: PinHashHelper.hashSecret(payload.password)
      };
      setDb((prev) => ({
        ...prev,
        currentUid: uid,
        users: { ...prev.users, [uid]: newUser },
        privateData: { ...prev.privateData, [uid]: newPriv },
        presence: { ...prev.presence, [uid]: { isOnline: true, lastSeen: now } },
        followers: { ...prev.followers, [uid]: [] },
        following: { ...prev.following, [uid]: [] },
        notifications: { ...prev.notifications, [uid]: [] },
        privacySettings: { ...prev.privacySettings, [uid]: { ...EMPTY_PRIVACY } }
      }));
    },
    [db.privateData, isUsernameAvailable]
  );
  const logout = reactExports.useCallback(() => {
    setDb((prev) => {
      if (!prev.currentUid) return prev;
      return {
        ...prev,
        currentUid: null,
        presence: {
          ...prev.presence,
          [prev.currentUid]: { isOnline: false, lastSeen: Date.now() }
        }
      };
    });
  }, []);
  const resetPassword = reactExports.useCallback(
    (email) => {
      const norm = email.trim().toLowerCase();
      const exists = Object.values(db.privateData).some((p) => p.email.toLowerCase() === norm);
      if (!exists) {
        throw new Error("No account found with that email address.");
      }
    },
    [db.privateData]
  );
  const getUser = reactExports.useCallback((uid) => db.users[uid], [db.users]);
  const getPrivateInfo = reactExports.useCallback((uid) => db.privateData[uid], [db.privateData]);
  const updateProfile = reactExports.useCallback(
    (data) => {
      if (!currentUid) return;
      const normUsername = Validators.normalizeUsername(data.username);
      if (!Validators.isValidUsernameFormat(normUsername)) {
        throw new Error("Invalid username");
      }
      if (!isUsernameAvailable(normUsername, currentUid)) {
        throw new Error("Username already taken");
      }
      setDb((prev) => {
        const user = prev.users[currentUid];
        if (!user) return prev;
        const updatedUser = {
          ...user,
          fullName: data.fullName.trim(),
          username: normUsername,
          bio: data.bio.trim(),
          photoUrl: data.photoUrl,
          updatedAt: Date.now()
        };
        const updatedChats = { ...prev.chats };
        Object.keys(updatedChats).forEach((cid) => {
          const c = updatedChats[cid];
          if (c.participants.includes(currentUid)) {
            updatedChats[cid] = {
              ...c,
              participantMeta: {
                ...c.participantMeta,
                [currentUid]: {
                  uid: currentUid,
                  fullName: updatedUser.fullName,
                  username: updatedUser.username,
                  photoUrl: updatedUser.photoUrl
                }
              }
            };
          }
        });
        const priv = prev.privateData[currentUid];
        return {
          ...prev,
          users: { ...prev.users, [currentUid]: updatedUser },
          chats: updatedChats,
          privateData: priv ? {
            ...prev.privateData,
            [currentUid]: {
              ...priv,
              phoneNumber: data.phoneNumber ?? priv.phoneNumber,
              dateOfBirth: data.dateOfBirth ?? priv.dateOfBirth,
              address: data.address ?? priv.address
            }
          } : prev.privateData
        };
      });
    },
    [currentUid, isUsernameAvailable]
  );
  const isFollowing = reactExports.useCallback(
    (targetUid) => {
      if (!currentUid) return false;
      return (db.following[currentUid] ?? []).includes(targetUid);
    },
    [currentUid, db.following]
  );
  const toggleFollow = reactExports.useCallback(
    (targetUid) => {
      if (!currentUid || currentUid === targetUid) return;
      setDb((prev) => {
        const myFollowing = prev.following[currentUid] ?? [];
        const targetFollowers = prev.followers[targetUid] ?? [];
        const currentlyFollowing = myFollowing.includes(targetUid);
        const nextMyFollowing = currentlyFollowing ? myFollowing.filter((id) => id !== targetUid) : [...myFollowing, targetUid];
        const nextTargetFollowers = currentlyFollowing ? targetFollowers.filter((id) => id !== currentUid) : Array.from(/* @__PURE__ */ new Set([...targetFollowers, currentUid]));
        const me = prev.users[currentUid];
        const target = prev.users[targetUid];
        if (!me || !target) return prev;
        const nextUsers = {
          ...prev.users,
          [currentUid]: { ...me, followingCount: nextMyFollowing.length },
          [targetUid]: { ...target, followersCount: nextTargetFollowers.length }
        };
        const nextNotifs = { ...prev.notifications };
        if (!currentlyFollowing) {
          const items = nextNotifs[targetUid] ?? [];
          nextNotifs[targetUid] = [
            {
              id: `notif_follow_${currentUid}_${Date.now()}`,
              type: "follow",
              senderId: currentUid,
              senderName: me.fullName,
              senderUsername: me.username,
              senderPhotoUrl: me.photoUrl,
              preview: "",
              messageCount: 1,
              isRead: false,
              createdAt: Date.now()
            },
            ...items
          ];
        }
        return {
          ...prev,
          users: nextUsers,
          following: { ...prev.following, [currentUid]: nextMyFollowing },
          followers: { ...prev.followers, [targetUid]: nextTargetFollowers },
          notifications: nextNotifs
        };
      });
    },
    [currentUid]
  );
  const getFollowers = reactExports.useCallback(
    (uid) => (db.followers[uid] ?? []).map((id) => db.users[id]).filter(Boolean),
    [db.followers, db.users]
  );
  const getFollowing = reactExports.useCallback(
    (uid) => (db.following[uid] ?? []).map((id) => db.users[id]).filter(Boolean),
    [db.following, db.users]
  );
  const isUserHidden = reactExports.useCallback(
    (targetUid) => {
      if (!targetUid || !currentUid) return false;
      if (privacy.hiddenUsers[targetUid]) return true;
      const cid = createChatId(currentUid, targetUid);
      return Boolean(privacy.hiddenChats[cid]);
    },
    [currentUid, privacy]
  );
  const isChatLocked = reactExports.useCallback((chatId) => Boolean(privacy.lockedChats[chatId]), [privacy]);
  const isBlockedByMe = reactExports.useCallback(
    (targetUid) => Boolean(privacy.blockedUsers[targetUid]),
    [privacy]
  );
  const verifyChatLockPassword = reactExports.useCallback(
    (chatId, password) => {
      const hash = privacy.lockedChats[chatId];
      if (!hash) return false;
      return PinHashHelper.verifySecret(password, hash);
    },
    [privacy]
  );
  const matchingHiddenUserIds = reactExports.useCallback(
    (query) => {
      const trimmed = query.trim();
      if (trimmed.length < 4 || !currentUid) return [];
      const seen = /* @__PURE__ */ new Set();
      const out = [];
      Object.entries(privacy.hiddenUsers).forEach(([peerUid, hash]) => {
        if (PinHashHelper.verifySecret(trimmed, hash) && !seen.has(peerUid)) {
          seen.add(peerUid);
          out.push(peerUid);
        }
      });
      Object.entries(privacy.hiddenChats).forEach(([cid, hash]) => {
        if (!PinHashHelper.verifySecret(trimmed, hash)) return;
        const peer = extractPeerUidFromChatId(cid, currentUid);
        if (peer && !seen.has(peer)) {
          seen.add(peer);
          out.push(peer);
        }
      });
      return out;
    },
    [currentUid, privacy]
  );
  const updatePrivacy = reactExports.useCallback(
    (updater) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        privacySettings: {
          ...prev.privacySettings,
          [currentUid]: updater(prev.privacySettings[currentUid] ?? EMPTY_PRIVACY)
        }
      }));
    },
    [currentUid]
  );
  const lockChat = reactExports.useCallback(
    (chatId, password) => {
      const hash = PinHashHelper.hashSecret(password);
      updatePrivacy((p) => ({ ...p, lockedChats: { ...p.lockedChats, [chatId]: hash } }));
    },
    [updatePrivacy]
  );
  const unlockChat = reactExports.useCallback(
    (chatId) => {
      updatePrivacy((p) => {
        const next = { ...p.lockedChats };
        delete next[chatId];
        return { ...p, lockedChats: next };
      });
    },
    [updatePrivacy]
  );
  const hideProfile = reactExports.useCallback(
    (peerUid, password) => {
      if (!currentUid) return;
      const hash = PinHashHelper.hashSecret(password);
      const cid = createChatId(currentUid, peerUid);
      updatePrivacy((p) => ({
        ...p,
        hiddenUsers: { ...p.hiddenUsers, [peerUid]: hash },
        hiddenChats: { ...p.hiddenChats, [cid]: hash }
      }));
    },
    [currentUid, updatePrivacy]
  );
  const blockUser = reactExports.useCallback(
    (targetUid) => {
      if (!currentUid) return;
      updatePrivacy((p) => ({ ...p, blockedUsers: { ...p.blockedUsers, [targetUid]: true } }));
      if ((db.following[currentUid] ?? []).includes(targetUid)) {
        toggleFollow(targetUid);
      }
    },
    [currentUid, db.following, toggleFollow, updatePrivacy]
  );
  const unblockUser = reactExports.useCallback(
    (targetUid) => {
      updatePrivacy((p) => {
        const next = { ...p.blockedUsers };
        delete next[targetUid];
        return { ...p, blockedUsers: next };
      });
    },
    [updatePrivacy]
  );
  const suggestedUsers = reactExports.useMemo(
    () => Object.values(db.users).filter(
      (u) => u.uid !== currentUid && !isUserHidden(u.uid) && !isBlockedByMe(u.uid)
    ),
    [db.users, currentUid, isUserHidden, isBlockedByMe]
  );
  const searchUsers = reactExports.useCallback(
    (query) => {
      const q = query.trim().toLowerCase();
      return Object.values(db.users).filter((u) => {
        if (u.uid === currentUid) return false;
        if (isUserHidden(u.uid)) return false;
        if (!q) return true;
        return u.fullName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
      });
    },
    [db.users, currentUid, isUserHidden]
  );
  const visibleConversations = reactExports.useMemo(() => {
    if (!currentUid) return [];
    return Object.values(db.chats).filter((c) => {
      if (!c.participants.includes(currentUid)) return false;
      const peerUid = c.participants.find((id) => id !== currentUid) ?? currentUid;
      if (privacy.hiddenChats[c.chatId] || isUserHidden(peerUid)) return false;
      return true;
    }).sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  }, [db.chats, currentUid, privacy.hiddenChats, isUserHidden]);
  const unreadChatsCount = reactExports.useMemo(() => {
    if (!currentUid) return 0;
    return visibleConversations.reduce((sum, c) => {
      const peerUid = c.participants.find((id) => id !== currentUid) ?? currentUid;
      if (privacy.blockedUsers[peerUid]) return sum;
      return sum + (c.unreadCounts[currentUid] ?? 0);
    }, 0);
  }, [visibleConversations, currentUid, privacy.blockedUsers]);
  const ensureConversation = reactExports.useCallback(
    (peerUid) => {
      if (!currentUid) return "";
      const chatId = createChatId(currentUid, peerUid);
      if (db.chats[chatId]) return chatId;
      const me = db.users[currentUid];
      const peer = db.users[peerUid];
      if (!me || !peer) return chatId;
      const newChat = {
        chatId,
        participants: [currentUid, peerUid],
        participantMeta: {
          [currentUid]: { uid: me.uid, fullName: me.fullName, username: me.username, photoUrl: me.photoUrl },
          [peerUid]: { uid: peer.uid, fullName: peer.fullName, username: peer.username, photoUrl: peer.photoUrl }
        },
        lastMessage: "",
        lastMessageId: "",
        lastMessageSenderId: "",
        lastMessageAt: Date.now(),
        unreadCounts: { [currentUid]: 0, [peerUid]: 0 },
        disappearingMode: "28d"
      };
      setDb((prev) => ({
        ...prev,
        chats: { ...prev.chats, [chatId]: newChat },
        messages: { ...prev.messages, [chatId]: prev.messages[chatId] ?? [] }
      }));
      return chatId;
    },
    [currentUid, db.chats, db.users]
  );
  const getMessages = reactExports.useCallback(
    (chatId) => {
      const now = Date.now();
      return (db.messages[chatId] ?? []).filter((m) => {
        if (currentUid && m.deletedFor.includes(currentUid)) return false;
        if (m.expiresAt && m.expiresAt <= now) return false;
        return true;
      });
    },
    [db.messages, currentUid]
  );
  const setLocalTyping = reactExports.useCallback((_chatId, _isTyping) => {
  }, []);
  const sendMessage = reactExports.useCallback(
    (chatId, peerUid, text, replyTo) => {
      var _a;
      if (!currentUid || !text.trim()) return;
      const trimmed = text.trim();
      const now = Date.now();
      const msgId = `msg_${now}_${Math.random().toString(36).slice(2, 7)}`;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        const mode = (chat == null ? void 0 : chat.disappearingMode) ?? "28d";
        const me = prev.users[currentUid];
        const peer = prev.users[peerUid];
        const replySenderName = replyTo ? replyTo.senderId === currentUid ? (me == null ? void 0 : me.fullName) ?? "You" : (peer == null ? void 0 : peer.fullName) ?? "User" : void 0;
        const newMsg = {
          id: msgId,
          chatId,
          senderId: currentUid,
          recipientId: peerUid,
          text: trimmed,
          createdAt: now,
          expiresAt: expiresAtFromMode(mode, now),
          disappearingMode: mode,
          readBy: [currentUid],
          replyToMessageId: replyTo == null ? void 0 : replyTo.id,
          replyToText: replyTo == null ? void 0 : replyTo.text,
          replyToSenderId: replyTo == null ? void 0 : replyTo.senderId,
          replyToSenderName: replySenderName,
          deletedFor: [],
          reactions: {}
        };
        const existingMsgs = prev.messages[chatId] ?? [];
        const updatedChat = chat ? {
          ...chat,
          lastMessage: trimmed,
          lastMessageId: msgId,
          lastMessageSenderId: currentUid,
          lastMessageAt: now,
          unreadCounts: {
            ...chat.unreadCounts,
            [currentUid]: 0,
            [peerUid]: (chat.unreadCounts[peerUid] ?? 0) + 1
          }
        } : {
          chatId,
          participants: [currentUid, peerUid],
          participantMeta: {
            [currentUid]: {
              uid: currentUid,
              fullName: (me == null ? void 0 : me.fullName) ?? "User",
              username: (me == null ? void 0 : me.username) ?? "user",
              photoUrl: (me == null ? void 0 : me.photoUrl) ?? ""
            },
            [peerUid]: {
              uid: peerUid,
              fullName: (peer == null ? void 0 : peer.fullName) ?? "User",
              username: (peer == null ? void 0 : peer.username) ?? "user",
              photoUrl: (peer == null ? void 0 : peer.photoUrl) ?? ""
            }
          },
          lastMessage: trimmed,
          lastMessageId: msgId,
          lastMessageSenderId: currentUid,
          lastMessageAt: now,
          unreadCounts: { [currentUid]: 0, [peerUid]: 1 },
          disappearingMode: "28d"
        };
        return {
          ...prev,
          chats: { ...prev.chats, [chatId]: updatedChat },
          messages: { ...prev.messages, [chatId]: [...existingMsgs, newMsg] }
        };
      });
      if (!privacy.blockedUsers[peerUid] && ((_a = db.presence[peerUid]) == null ? void 0 : _a.isOnline)) {
        const key = `${chatId}:${peerUid}`;
        window.setTimeout(() => {
          setTypingPeers((prev) => ({ ...prev, [key]: true }));
        }, 700);
        window.setTimeout(() => {
          setTypingPeers((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
        }, 2300);
      }
    },
    [currentUid, db.presence, privacy.blockedUsers]
  );
  const editMessage = reactExports.useCallback((chatId, messageId, newText) => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    setDb((prev) => {
      const msgs = (prev.messages[chatId] ?? []).map(
        (m) => m.id === messageId ? { ...m, text: trimmed, isEdited: true, editedAt: Date.now() } : m
      );
      const chat = prev.chats[chatId];
      const nextChat = chat && chat.lastMessageId === messageId ? { ...chat, lastMessage: trimmed } : chat;
      return {
        ...prev,
        messages: { ...prev.messages, [chatId]: msgs },
        chats: nextChat ? { ...prev.chats, [chatId]: nextChat } : prev.chats
      };
    });
  }, []);
  const unsendMessage = reactExports.useCallback((chatId, messageId) => {
    setDb((prev) => {
      var _a;
      const msgs = (prev.messages[chatId] ?? []).map(
        (m) => m.id === messageId ? { ...m, text: "Message unsent", isUnsent: true, unsentAt: Date.now(), reactions: {} } : m
      );
      const chat = prev.chats[chatId];
      const nextChat = chat && chat.lastMessageId === messageId ? { ...chat, lastMessage: "Message unsent" } : chat;
      const clearedPin = ((_a = nextChat == null ? void 0 : nextChat.pinnedMessage) == null ? void 0 : _a.messageId) === messageId ? { ...nextChat, pinnedMessage: null } : nextChat;
      return {
        ...prev,
        messages: { ...prev.messages, [chatId]: msgs },
        chats: clearedPin ? { ...prev.chats, [chatId]: clearedPin } : prev.chats
      };
    });
  }, []);
  const deleteMessageForMe = reactExports.useCallback(
    (chatId, messageId) => {
      if (!currentUid) return;
      setDb((prev) => {
        const msgs = (prev.messages[chatId] ?? []).map(
          (m) => m.id === messageId ? { ...m, deletedFor: Array.from(/* @__PURE__ */ new Set([...m.deletedFor, currentUid])) } : m
        );
        return { ...prev, messages: { ...prev.messages, [chatId]: msgs } };
      });
    },
    [currentUid]
  );
  const toggleReaction = reactExports.useCallback(
    (chatId, messageId, emoji) => {
      if (!currentUid) return;
      setDb((prev) => {
        const msgs = (prev.messages[chatId] ?? []).map((m) => {
          if (m.id !== messageId) return m;
          const next = { ...m.reactions };
          if (next[currentUid] === emoji) {
            delete next[currentUid];
          } else {
            next[currentUid] = emoji;
          }
          return { ...m, reactions: next };
        });
        return { ...prev, messages: { ...prev.messages, [chatId]: msgs } };
      });
    },
    [currentUid]
  );
  const pinMessage = reactExports.useCallback(
    (chatId, message) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        const sender = prev.users[message.senderId];
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              pinnedMessage: {
                messageId: message.id,
                text: message.text,
                senderId: message.senderId,
                senderName: (sender == null ? void 0 : sender.fullName) ?? "User",
                pinnedBy: currentUid,
                pinnedAt: Date.now()
              }
            }
          }
        };
      });
    },
    [currentUid]
  );
  const unpinMessage = reactExports.useCallback((chatId) => {
    setDb((prev) => {
      const chat = prev.chats[chatId];
      if (!chat) return prev;
      return { ...prev, chats: { ...prev.chats, [chatId]: { ...chat, pinnedMessage: null } } };
    });
  }, []);
  const setDisappearingMode = reactExports.useCallback(
    (chatId, mode) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              disappearingMode: mode,
              disappearingUpdatedBy: currentUid,
              disappearingUpdatedAt: Date.now()
            }
          }
        };
      });
    },
    [currentUid]
  );
  const markChatRead = reactExports.useCallback(
    (chatId) => {
      if (!currentUid) return;
      setDb((prev) => {
        const chat = prev.chats[chatId];
        if (!chat) return prev;
        const needsUnreadReset = (chat.unreadCounts[currentUid] ?? 0) > 0;
        const nextNotifs = (prev.notifications[currentUid] ?? []).map(
          (n) => n.chatId === chatId && !n.isRead ? { ...n, isRead: true } : n
        );
        const nextMsgs = (prev.messages[chatId] ?? []).map(
          (m) => m.senderId !== currentUid && !m.readBy.includes(currentUid) ? { ...m, readBy: [...m.readBy, currentUid], seenAt: Date.now() } : m
        );
        if (!needsUnreadReset && nextMsgs.every((m, idx) => m === (prev.messages[chatId] ?? [])[idx])) {
          return prev;
        }
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [chatId]: {
              ...chat,
              unreadCounts: { ...chat.unreadCounts, [currentUid]: 0 }
            }
          },
          messages: { ...prev.messages, [chatId]: nextMsgs },
          notifications: { ...prev.notifications, [currentUid]: nextNotifs }
        };
      });
    },
    [currentUid]
  );
  const flushAfterViewMessages = reactExports.useCallback((chatId, viewedIds) => {
    if (viewedIds.length === 0) return;
    const set = new Set(viewedIds);
    setDb((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [chatId]: (prev.messages[chatId] ?? []).filter((m) => !set.has(m.id))
      }
    }));
  }, []);
  const visibleNotifications = reactExports.useMemo(() => {
    if (!currentUid) return [];
    return (db.notifications[currentUid] ?? []).filter((n) => {
      if (n.chatId && privacy.hiddenChats[n.chatId]) return false;
      if (isUserHidden(n.senderId) || isBlockedByMe(n.senderId)) return false;
      return true;
    });
  }, [db.notifications, currentUid, privacy.hiddenChats, isUserHidden, isBlockedByMe]);
  const unreadNotifsCount = reactExports.useMemo(
    () => visibleNotifications.filter((n) => !n.isRead).length,
    [visibleNotifications]
  );
  const markNotificationRead = reactExports.useCallback(
    (id) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [currentUid]: (prev.notifications[currentUid] ?? []).map(
            (n) => n.id === id ? { ...n, isRead: true } : n
          )
        }
      }));
    },
    [currentUid]
  );
  const markChatNotificationRead = reactExports.useCallback(
    (chatId) => {
      if (!currentUid) return;
      setDb((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          [currentUid]: (prev.notifications[currentUid] ?? []).map(
            (n) => n.chatId === chatId ? { ...n, isRead: true } : n
          )
        }
      }));
    },
    [currentUid]
  );
  const markAllNotificationsRead = reactExports.useCallback(() => {
    if (!currentUid) return;
    setDb((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [currentUid]: (prev.notifications[currentUid] ?? []).map((n) => ({ ...n, isRead: true }))
      }
    }));
  }, [currentUid]);
  const value = {
    db,
    theme,
    toggleTheme,
    currentUid,
    currentUser,
    privacy,
    unreadChatsCount,
    unreadNotifsCount,
    typingPeers,
    setLocalTyping,
    login,
    register,
    logout,
    resetPassword,
    isUsernameAvailable,
    getUser,
    getPrivateInfo,
    updateProfile,
    isFollowing,
    toggleFollow,
    getFollowers,
    getFollowing,
    suggestedUsers,
    searchUsers,
    isUserHidden,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    matchingHiddenUserIds,
    lockChat,
    unlockChat,
    hideProfile,
    blockUser,
    unblockUser,
    visibleConversations,
    ensureConversation,
    getMessages,
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
    flushAfterViewMessages,
    visibleNotifications,
    markNotificationRead,
    markChatNotificationRead,
    markAllNotificationsRead,
    toast,
    showToast,
    dismissToast
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiContext.Provider, { value, children });
}
function useOxmi() {
  const ctx = reactExports.useContext(OxmiContext);
  if (!ctx) throw new Error("useOxmi must be used inside OxmiProvider");
  return ctx;
}
function OxmiBrandLogo({
  size = 32,
  showWordmark = false,
  axis = "horizontal"
}) {
  const emblem = /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "shrink-0 overflow-hidden shadow-lg shadow-[#7C3AED]/30 ring-1 ring-white/10",
      style: { width: size, height: size, borderRadius: Math.round(size * 0.28) },
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src: APP_CONSTANTS.logoUrl,
          alt: "OXMI CHAT",
          className: "h-full w-full object-cover",
          referrerPolicy: "no-referrer",
          onError: (e) => {
            const el = e.currentTarget;
            el.style.display = "none";
            const parent = el.parentElement;
            if (parent && !parent.querySelector(".oxmi-fallback-mark")) {
              const div = document.createElement("div");
              div.className = "oxmi-fallback-mark flex h-full w-full items-center justify-center oxmi-brand-gradient text-white font-display font-extrabold";
              div.style.fontSize = `${Math.round(size * 0.44)}px`;
              div.textContent = "O";
              parent.appendChild(div);
            }
          }
        }
      )
    }
  );
  if (!showWordmark) return emblem;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: axis === "horizontal" ? "inline-flex items-center gap-2.5" : "inline-flex flex-col items-center gap-3",
      children: [
        emblem,
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: `oxmi-accent-text font-display font-extrabold tracking-wide whitespace-nowrap ${axis === "horizontal" ? "text-lg" : "text-2xl"}`,
            children: APP_CONSTANTS.appName
          }
        )
      ]
    }
  );
}
const AVATAR_GRADIENTS = [
  "from-[#7C3AED] to-[#2563EB]",
  "from-[#6D28D9] to-[#0EA5E9]",
  "from-[#4F46E5] to-[#EC4899]",
  "from-[#2563EB] to-[#06B6D4]",
  "from-[#9333EA] to-[#3B82F6]"
];
function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "O";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
function colorIndex(name) {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return sum % AVATAR_GRADIENTS.length;
}
function OxmiAvatar({
  name,
  imageUrl,
  size = 44,
  showStatus = false,
  isOnline = false,
  showGradientRing = false
}) {
  const initials = getInitials(name);
  const grad = AVATAR_GRADIENTS[colorIndex(name)];
  const dotSize = Math.max(10, Math.round(size * 0.24));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative shrink-0",
      style: { width: size, height: size },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `h-full w-full rounded-full ${showGradientRing ? "p-[2px] oxmi-brand-gradient" : ""}`,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: `flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${grad} font-display font-bold text-white select-none`,
                style: { fontSize: Math.max(11, Math.round(size * 0.36)) },
                children: imageUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "img",
                  {
                    src: imageUrl,
                    alt: name,
                    className: "h-full w-full object-cover",
                    referrerPolicy: "no-referrer"
                  }
                ) : initials
              }
            )
          }
        ),
        showStatus && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            "aria-label": isOnline ? "Online" : "Offline",
            className: `absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-[#070A14] ${isOnline ? "bg-[#22C55E]" : "bg-[#64748B]"}`,
            style: { width: dotSize, height: dotSize }
          }
        )
      ]
    }
  );
}
function TypingIndicator({ compact = false }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA]", children: [
    !compact && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "typing" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-0.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" })
    ] })
  ] });
}
function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-center px-6 py-12 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#60A5FA] dark:bg-[#151D30]", children: icon }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: title }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 max-w-xs text-sm text-slate-600 dark:text-[#94A3B8]", children: subtitle }),
    actionLabel && onAction && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: onAction,
        className: "mt-5 inline-flex items-center justify-center rounded-xl oxmi-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#7C3AED]/25 transition hover:opacity-95 active:scale-[0.98]",
        children: actionLabel
      }
    )
  ] });
}
function AuthScreen() {
  const [view, setView] = reactExports.useState("login");
  if (view === "register") return /* @__PURE__ */ jsxRuntimeExports.jsx(RegisterForm, { onBack: () => setView("login") });
  if (view === "forgot") return /* @__PURE__ */ jsxRuntimeExports.jsx(ForgotForm, { onBack: () => setView("login") });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    LoginForm,
    {
      onGoRegister: () => setView("register"),
      onGoForgot: () => setView("forgot")
    }
  );
}
function LoginForm({
  onGoRegister,
  onGoForgot
}) {
  const { login, showToast } = useOxmi();
  const [email, setEmail] = reactExports.useState(DEMO_LOGIN_EMAIL);
  const [password, setPassword] = reactExports.useState(DEMO_LOGIN_PASSWORD);
  const [showPw, setShowPw] = reactExports.useState(false);
  const handleSubmit = (e) => {
    e.preventDefault();
    const err = Validators.email(email);
    if (err) {
      showToast(err, "error");
      return;
    }
    if (!password) {
      showToast("Password is required.", "error");
      return;
    }
    try {
      login(email, password);
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : "Login failed", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-5 py-10 dark:bg-[#070A14]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-[#24304A] dark:bg-[#111827]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiBrandLogo, { size: 72, showWordmark: true, axis: "vertical" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2.5 text-sm text-slate-600 dark:text-[#94A3B8]", children: "Welcome back to your private circle" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "mt-7 space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-1.5 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]", children: "Email Address" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "email",
              value: email,
              onChange: (e) => setEmail(e.target.value),
              placeholder: "you@example.com",
              className: "w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-1.5 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]", children: "Password" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: showPw ? "text" : "password",
              value: password,
              onChange: (e) => setPassword(e.target.value),
              placeholder: "Enter your password",
              className: "w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowPw((s) => !s),
              "aria-label": "Toggle password",
              className: "absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748B]",
              children: showPw ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "h-4 w-4" })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onGoForgot,
          className: "text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]",
          children: "Forgot Password?"
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95 active:scale-[0.99]",
          children: "Log In"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-5 text-center text-xs text-slate-500 dark:text-[#64748B]", children: [
      "Demo account pre-filled (",
      DEMO_LOGIN_EMAIL,
      " / ",
      DEMO_LOGIN_PASSWORD,
      ")"
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-5 text-center text-sm text-slate-600 dark:text-[#94A3B8]", children: [
      "New to OXMI CHAT?",
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onGoRegister,
          className: "font-bold text-[#2563EB] hover:underline dark:text-[#60A5FA]",
          children: "Create Account"
        }
      )
    ] })
  ] }) });
}
function RegisterForm({ onBack }) {
  const { register, isUsernameAvailable, showToast } = useOxmi();
  const [fullName, setFullName] = reactExports.useState("");
  const [username, setUsername] = reactExports.useState("");
  const [dob, setDob] = reactExports.useState("2000-01-15");
  const [phone, setPhone] = reactExports.useState("");
  const [email, setEmail] = reactExports.useState("");
  const [password, setPassword] = reactExports.useState("");
  const [confirmPassword, setConfirmPassword] = reactExports.useState("");
  const [address, setAddress] = reactExports.useState("");
  const usernameValidFormat = username.trim().length > 0 && Validators.isValidUsernameFormat(username);
  const usernameAvailable = usernameValidFormat && isUsernameAvailable(username);
  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = [
      Validators.fullName(fullName),
      Validators.username(username),
      Validators.dateOfBirth(dob),
      Validators.phone(phone),
      Validators.email(email),
      Validators.password(password),
      password !== confirmPassword ? "Passwords do not match." : null,
      Validators.addressOptional(address)
    ].filter(Boolean);
    if (errs.length > 0) {
      showToast(errs[0], "error");
      return;
    }
    try {
      register({ fullName, username, dateOfBirth: dob, phoneNumber: phone, email, password, address });
      showToast("Account created! Welcome to OXMI CHAT.", "success");
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : "Registration failed", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 py-8 dark:bg-[#070A14]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#24304A] dark:bg-[#111827] sm:p-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: onBack,
        className: "mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-4 w-4" }),
          "Back to Log In"
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Join OXMI CHAT" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm text-slate-600 dark:text-[#94A3B8]", children: "Only your name, username, photo, and bio are visible to friends. Private details stay private." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "mt-6 space-y-3.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3.5 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(User, { className: "h-4 w-4" }), label: "Full Name *", value: fullName, onChange: setFullName, placeholder: "Your full name" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(AtSign, { className: "h-4 w-4" }), label: "Username *", value: username, onChange: setUsername, placeholder: "unique_username" }),
          username.trim().length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "p",
            {
              className: `mt-1 text-xs font-medium ${!usernameValidFormat ? "text-[#EF4444]" : usernameAvailable ? "text-[#22C55E]" : "text-[#EF4444]"}`,
              children: !usernameValidFormat ? "Use 3–24 lowercase letters, numbers, . or _" : usernameAvailable ? `@${username.trim().toLowerCase()} is available` : "Username already taken"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3.5 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { className: "h-4 w-4" }), label: "Date of Birth * (Private)", type: "date", value: dob, onChange: setDob }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { className: "h-4 w-4" }), label: "Phone * (Private)", type: "tel", value: phone, onChange: setPhone, placeholder: "+91 98765 43210" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-4 w-4" }), label: "Email Address * (Private)", type: "email", value: email, onChange: setEmail, placeholder: "you@example.com" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3.5 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-4 w-4" }), label: "Password *", type: "password", value: password, onChange: setPassword, placeholder: "8+ chars, letters & numbers" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-4 w-4" }), label: "Confirm Password *", type: "password", value: confirmPassword, onChange: setConfirmPassword, placeholder: "Re-enter password" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(InputField, { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MapPin, { className: "h-4 w-4" }), label: "Address (Optional & Private)", value: address, onChange: setAddress, placeholder: "City, State" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 p-3 text-xs text-slate-700 dark:text-[#CBD5E1]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#60A5FA]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Phone, email, date of birth, and address are never shown to other users." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95",
          children: "Create Account"
        }
      )
    ] })
  ] }) });
}
function ForgotForm({ onBack }) {
  const { resetPassword, showToast } = useOxmi();
  const [email, setEmail] = reactExports.useState("");
  const [sent, setSent] = reactExports.useState(false);
  const handleSubmit = (e) => {
    e.preventDefault();
    const err = Validators.email(email);
    if (err) {
      showToast(err, "error");
      return;
    }
    try {
      resetPassword(email);
      setSent(true);
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : "Unable to send reset link", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-5 py-10 dark:bg-[#070A14]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-[#24304A] dark:bg-[#111827]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: onBack,
        className: "mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-4 w-4" }),
          "Back to Log In"
        ]
      }
    ),
    sent ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-6 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-8 w-8" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Reset Link Sent" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-2 text-sm text-slate-600 dark:text-[#94A3B8]", children: [
        "Check ",
        email.trim(),
        " for instructions to reset your password."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onBack,
          className: "mt-6 w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white",
          children: "Back to Log In"
        }
      )
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Forgot your password?" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-slate-600 dark:text-[#94A3B8]", children: "Enter your registered email address and we will send you a secure reset link." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        InputField,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-4 w-4" }),
          label: "Email Address",
          type: "email",
          value: email,
          onChange: setEmail,
          placeholder: "you@example.com"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white",
          children: "Send Reset Link"
        }
      )
    ] })
  ] }) });
}
function InputField({
  icon,
  label,
  value,
  onChange,
  placeholder,
  type = "text"
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748B]", children: icon }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          type,
          value,
          onChange: (e) => onChange(e.target.value),
          placeholder,
          className: "w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
        }
      )
    ] })
  ] });
}
function PasswordModal({
  open,
  mode,
  title,
  subtitle,
  confirmLabel,
  onClose,
  onConfirm,
  verifyFn
}) {
  const [value, setValue] = reactExports.useState("");
  const [confirmVal, setConfirmVal] = reactExports.useState("");
  const [show, setShow] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  if (!open) return null;
  const resetAndClose = () => {
    setValue("");
    setConfirmVal("");
    setError(null);
    onClose();
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (mode === "set") {
      const err = Validators.chatPassword(trimmed);
      if (err) {
        setError(err);
        return;
      }
      if (trimmed !== confirmVal.trim()) {
        setError("Passwords do not match.");
        return;
      }
      setValue("");
      setConfirmVal("");
      setError(null);
      onConfirm(trimmed);
    } else {
      if (!trimmed) {
        setError("Enter your password.");
        return;
      }
      if (verifyFn && !verifyFn(trimmed)) {
        setError("Incorrect password. Try again.");
        return;
      }
      setValue("");
      setError(null);
      onConfirm(trimmed);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#24304A] dark:bg-[#111827]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-5 w-5" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: title }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: resetAndClose,
          "aria-label": "Close dialog",
          className: "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8]", children: subtitle }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "mt-5 space-y-3.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: show ? "text" : "password",
            autoFocus: true,
            value,
            onChange: (e) => {
              setValue(e.target.value);
              setError(null);
            },
            placeholder: mode === "set" ? "Enter secret password (4+ chars)" : "Enter password",
            className: "w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setShow((s) => !s),
            "aria-label": show ? "Hide password" : "Show password",
            className: "absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 dark:text-[#94A3B8]",
            children: show ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "h-4 w-4" })
          }
        )
      ] }),
      mode === "set" && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          type: show ? "text" : "password",
          value: confirmVal,
          onChange: (e) => {
            setConfirmVal(e.target.value);
            setError(null);
          },
          placeholder: "Confirm secret password",
          className: "w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
        }
      ),
      error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-medium text-[#EF4444]", children: error }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2 pt-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: resetAndClose,
            className: "rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]",
            children: "Cancel"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "submit",
            className: "rounded-xl oxmi-brand-gradient px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95",
            children: confirmLabel
          }
        )
      ] })
    ] })
  ] }) });
}
function HomeScreen({
  onOpenChat,
  onOpenProfile,
  onOpenSearch,
  onOpenNotifications,
  onGoChats,
  onGoMusic
}) {
  const {
    db,
    currentUid,
    suggestedUsers,
    visibleConversations,
    unreadNotifsCount,
    isChatLocked,
    verifyChatLockPassword,
    typingPeers
  } = useOxmi();
  const [unlockTarget, setUnlockTarget] = reactExports.useState(null);
  const handleChatClick = (chat) => {
    const peerUid = chat.participants.find((id) => id !== currentUid) ?? "";
    const peer = chat.participantMeta[peerUid] ?? { fullName: "OXMI User" };
    if (isChatLocked(chat.chatId)) {
      setUnlockTarget({ chatId: chat.chatId, peerUid, peerName: peer.fullName });
    } else {
      onOpenChat(chat.chatId, peerUid, true);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col overflow-y-auto", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85 md:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "md:hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiBrandLogo, { size: 30, showWordmark: true, axis: "horizontal" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "hidden font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] md:block", children: "Home" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onGoMusic,
            title: "OXMI Music",
            "aria-label": "Open OXMI Music",
            className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-5 w-5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: onOpenNotifications,
            title: "Notifications",
            "aria-label": "Open Notifications",
            className: "relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { className: "h-5 w-5" }),
              unreadNotifsCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-bold text-white", children: unreadNotifsCount > 99 ? "99+" : unreadNotifsCount })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onOpenSearch,
            title: "Search users",
            "aria-label": "Search users",
            className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-5 w-5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-4xl space-y-6 px-4 py-5 pb-28 md:px-6 md:pb-10", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: onOpenSearch,
          className: "flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-500 transition hover:border-[#7C3AED]/50 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#64748B]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-4 w-4 shrink-0" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Search @username or name..." })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mb-3 px-0.5 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Suggested Friends" }),
        suggestedUsers.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#94A3B8]", children: "Invite friends to OXMI CHAT to see them here." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-3 overflow-x-auto pb-2", children: suggestedUsers.map((user) => {
          var _a;
          const online = ((_a = db.presence[user.uid]) == null ? void 0 : _a.isOnline) ?? false;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => onOpenProfile(user.uid),
              className: "flex w-32 shrink-0 flex-col items-center rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-[#7C3AED]/50 dark:border-[#24304A] dark:bg-[#151D30]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  OxmiAvatar,
                  {
                    name: user.fullName,
                    imageUrl: user.photoUrl,
                    size: 56,
                    showStatus: true,
                    isOnline: online,
                    showGradientRing: online
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-2.5 w-full truncate text-[13px] font-semibold text-slate-900 dark:text-[#F8FAFC]", children: user.fullName }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "w-full truncate text-[11px] text-slate-500 dark:text-[#64748B]", children: [
                  "@",
                  user.username
                ] })
              ]
            },
            user.uid
          );
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2.5 flex items-center justify-between px-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Recent Conversations" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onGoChats,
              className: "text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]",
              children: "See all"
            }
          )
        ] }),
        visibleConversations.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          EmptyState,
          {
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-6 w-6" }),
            title: "No conversations yet",
            subtitle: "Search for a friend and tap Message to start chatting instantly.",
            actionLabel: "Find Friends",
            onAction: onOpenSearch
          }
        ) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: visibleConversations.slice(0, 6).map((chat, idx) => {
          var _a;
          const peerUid = chat.participants.find((id) => id !== currentUid) ?? "";
          const peer = chat.participantMeta[peerUid] ?? {
            fullName: "OXMI User",
            photoUrl: ""
          };
          const locked = isChatLocked(chat.chatId);
          const online = ((_a = db.presence[peerUid]) == null ? void 0 : _a.isOnline) ?? false;
          const unread = chat.unreadCounts[currentUid ?? ""] ?? 0;
          const typing = !locked && Boolean(typingPeers[`${chat.chatId}:${peerUid}`]);
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleChatClick(chat),
              className: `flex w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${idx > 0 ? "border-t border-slate-100 dark:border-[#24304A]" : ""}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  OxmiAvatar,
                  {
                    name: peer.fullName,
                    imageUrl: peer.photoUrl,
                    size: 48,
                    showStatus: true,
                    isOnline: online
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate text-[15px] font-semibold text-slate-900 dark:text-[#F8FAFC]", children: peer.fullName }),
                    locked && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-3.5 w-3.5 shrink-0 text-[#60A5FA]" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-0.5 truncate text-[13px]", children: locked ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "italic text-[#60A5FA]", children: "Locked chat · tap to unlock" }) : typing ? /* @__PURE__ */ jsxRuntimeExports.jsx(TypingIndicator, { compact: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: unread > 0 ? "font-semibold text-slate-900 dark:text-[#F8FAFC]" : "text-slate-500 dark:text-[#94A3B8]",
                      children: chat.lastMessage || "Tap to say hello"
                    }
                  ) })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 flex-col items-end gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: `tabular-nums text-[11px] ${unread > 0 ? "font-semibold text-[#60A5FA]" : "text-slate-400 dark:text-[#64748B]"}`,
                      children: DateFormatter.formatChatListTime(chat.lastMessageAt)
                    }
                  ),
                  unread > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums rounded-full oxmi-brand-gradient px-2 py-0.5 text-[10px] font-bold text-white", children: unread > 99 ? "99+" : unread })
                ] })
              ]
            },
            chat.chatId
          );
        }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: Boolean(unlockTarget),
        mode: "verify",
        title: unlockTarget ? `Unlock ${unlockTarget.peerName}` : "Unlock Chat",
        subtitle: "Enter your chat lock password to open this conversation.",
        confirmLabel: "Unlock",
        verifyFn: (pw) => unlockTarget ? verifyChatLockPassword(unlockTarget.chatId, pw) : false,
        onClose: () => setUnlockTarget(null),
        onConfirm: () => {
          if (unlockTarget) {
            onOpenChat(unlockTarget.chatId, unlockTarget.peerUid, true);
            setUnlockTarget(null);
          }
        }
      }
    )
  ] });
}
function ChatsScreen({
  activeChat,
  onSelectChat,
  onCloseChat,
  onOpenSearch,
  onOpenProfile,
  onOpenHiddenProfile
}) {
  const {
    db,
    currentUid,
    visibleConversations,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    matchingHiddenUserIds,
    lockChat,
    unlockChat,
    hideProfile,
    blockUser,
    unblockUser,
    typingPeers,
    showToast
  } = useOxmi();
  const [query, setQuery] = reactExports.useState("");
  const [menuChat, setMenuChat] = reactExports.useState(null);
  const [pwModal, setPwModal] = reactExports.useState(null);
  const handleQueryChange = (val) => {
    const trimmed = val.trim();
    if (trimmed.length >= 4) {
      const matched = matchingHiddenUserIds(trimmed);
      if (matched.length > 0) {
        setQuery("");
        onOpenHiddenProfile(matched[0]);
        return;
      }
    }
    setQuery(val);
  };
  const filtered = reactExports.useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleConversations.filter((c) => {
      if (!q) return true;
      const peerUid = c.participants.find((id) => id !== currentUid) ?? "";
      const peer = c.participantMeta[peerUid];
      const locked = isChatLocked(c.chatId);
      return (peer == null ? void 0 : peer.fullName.toLowerCase().includes(q)) || (peer == null ? void 0 : peer.username.toLowerCase().includes(q)) || !locked && c.lastMessage.toLowerCase().includes(q);
    });
  }, [visibleConversations, query, currentUid, isChatLocked]);
  const handleRowClick = (chat) => {
    var _a;
    const peerUid = chat.participants.find((id) => id !== currentUid) ?? "";
    const peerName = ((_a = chat.participantMeta[peerUid]) == null ? void 0 : _a.fullName) ?? "OXMI User";
    if (isChatLocked(chat.chatId)) {
      setPwModal({ type: "unlock_open", chatId: chat.chatId, peerUid, peerName });
    } else {
      onSelectChat(chat.chatId, peerUid, true);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `flex h-full w-full flex-col border-r border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#0B0F1B] md:w-80 lg:w-96 ${activeChat ? "hidden md:flex" : "flex"}`,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-[#24304A]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Chats" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: onOpenSearch,
                title: "New chat",
                "aria-label": "Start new chat",
                className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(SquarePen, { className: "h-5 w-5" })
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: query,
                onChange: (e) => handleQueryChange(e.target.value),
                placeholder: "Search chats...",
                className: "w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
              }
            ),
            query && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setQuery(""),
                className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
              }
            )
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto pb-24 md:pb-4", children: filtered.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            EmptyState,
            {
              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-6 w-6" }),
              title: query ? "No matching chats" : "Start a conversation",
              subtitle: query ? "Try searching a friend’s name or @username." : "Find a friend and send your first real-time message.",
              actionLabel: query ? void 0 : "Search Users",
              onAction: query ? void 0 : onOpenSearch
            }
          ) : filtered.map((chat) => {
            var _a;
            const peerUid = chat.participants.find((id) => id !== currentUid) ?? "";
            const peer = chat.participantMeta[peerUid] ?? {
              fullName: "OXMI User",
              photoUrl: ""
            };
            const locked = isChatLocked(chat.chatId);
            const blocked = isBlockedByMe(peerUid);
            const online = !blocked && (((_a = db.presence[peerUid]) == null ? void 0 : _a.isOnline) ?? false);
            const unread = blocked ? 0 : chat.unreadCounts[currentUid ?? ""] ?? 0;
            const typing = !blocked && !locked && Boolean(typingPeers[`${chat.chatId}:${peerUid}`]);
            const isActive = (activeChat == null ? void 0 : activeChat.chatId) === chat.chatId;
            const isMine = chat.lastMessageSenderId === currentUid;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: `group flex items-center gap-3 border-b border-slate-100 px-3.5 py-3 transition dark:border-[#24304A]/60 ${isActive ? "bg-[#7C3AED]/10 dark:bg-[#151D30]" : "hover:bg-slate-50 dark:hover:bg-[#151D30]/60"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleRowClick(chat),
                      className: "flex min-w-0 flex-1 items-center gap-3 text-left",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          OxmiAvatar,
                          {
                            name: peer.fullName,
                            imageUrl: peer.photoUrl,
                            size: 48,
                            showStatus: !blocked,
                            isOnline: online
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-1.5", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate text-[14.5px] font-semibold text-slate-900 dark:text-[#F8FAFC]", children: peer.fullName }),
                              locked && /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-3.5 w-3.5 shrink-0 text-[#60A5FA]" }),
                              blocked && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 text-[11px] font-semibold text-[#EF4444]", children: "· Blocked" })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "span",
                              {
                                className: `tabular-nums shrink-0 text-[11px] ${unread > 0 ? "font-semibold text-[#60A5FA]" : "text-slate-400 dark:text-[#64748B]"}`,
                                children: DateFormatter.formatChatListTime(chat.lastMessageAt)
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-0.5 flex items-center justify-between gap-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 flex-1 truncate text-[13px]", children: blocked ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "italic text-[#EF4444]", children: "Blocked · tap menu to manage" }) : locked ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "italic text-[#60A5FA]", children: "Locked chat · tap to unlock" }) : typing ? /* @__PURE__ */ jsxRuntimeExports.jsx(TypingIndicator, { compact: true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "span",
                              {
                                className: unread > 0 ? "font-semibold text-slate-900 dark:text-[#F8FAFC]" : "text-slate-500 dark:text-[#94A3B8]",
                                children: chat.lastMessage ? isMine ? `You: ${chat.lastMessage}` : chat.lastMessage : "New conversation"
                              }
                            ) }),
                            unread > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums shrink-0 rounded-full oxmi-brand-gradient px-1.5 py-0.5 text-[10px] font-bold text-white", children: unread > 99 ? "99+" : unread })
                          ] })
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => setMenuChat(chat),
                      "aria-label": `Options for ${peer.fullName}`,
                      className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-[#1B253D] dark:hover:text-white",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(EllipsisVertical, { className: "h-4 w-4" })
                    }
                  )
                ]
              },
              chat.chatId
            );
          }) })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `min-w-0 flex-1 ${activeChat ? "flex" : "hidden md:flex"}`, children: activeChat ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      ChatRoom,
      {
        chatId: activeChat.chatId,
        peerUid: activeChat.peerUid,
        initiallyUnlocked: activeChat.unlocked,
        onBack: onCloseChat,
        onOpenProfile
      },
      activeChat.chatId
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center bg-[#F8FAFC] dark:bg-[#070A14]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-7 w-7" }),
        title: "Select a conversation",
        subtitle: "Choose a chat from the left or search for a friend to start messaging.",
        actionLabel: "Find Friends",
        onAction: onOpenSearch
      }
    ) }) }),
    menuChat && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4",
        onClick: () => setMenuChat(null),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl",
            onClick: (e) => e.stopPropagation(),
            children: (() => {
              var _a;
              const peerUid = menuChat.participants.find((id) => id !== currentUid) ?? "";
              const peerName = ((_a = menuChat.participantMeta[peerUid]) == null ? void 0 : _a.fullName) ?? "User";
              const locked = isChatLocked(menuChat.chatId);
              const blocked = isBlockedByMe(peerUid);
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-[#24304A] sm:hidden" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "px-3 py-2 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: peerName }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setMenuChat(null);
                      setPwModal(
                        locked ? { type: "lock_remove", chatId: menuChat.chatId, peerName } : { type: "lock_set", chatId: menuChat.chatId, peerName }
                      );
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                    children: [
                      locked ? /* @__PURE__ */ jsxRuntimeExports.jsx(LockOpen, { className: "h-4 w-4 text-[#60A5FA]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { className: "h-4 w-4 text-[#60A5FA]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: locked ? "Unlock / Remove Lock" : "Lock Chat" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setMenuChat(null);
                      setPwModal({ type: "hide_set", peerUid, peerName });
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "h-4 w-4 text-[#7C3AED]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Hide Profile" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setMenuChat(null);
                      if (blocked) {
                        unblockUser(peerUid);
                        showToast(`${peerName} has been unblocked`, "success");
                      } else {
                        blockUser(peerUid);
                        showToast(`${peerName} has been blocked`, "info");
                      }
                    },
                    className: `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-[#1B253D] ${blocked ? "text-[#60A5FA]" : "text-[#EF4444]"}`,
                    children: [
                      blocked ? /* @__PURE__ */ jsxRuntimeExports.jsx(LockOpen, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { className: "h-4 w-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: blocked ? "Unblock User" : "Block User" })
                    ]
                  }
                )
              ] });
            })()
          }
        )
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: (pwModal == null ? void 0 : pwModal.type) === "unlock_open",
        mode: "verify",
        title: pwModal ? `Unlock ${pwModal.peerName}` : "Unlock Chat",
        subtitle: "Enter your chat lock password to open this conversation.",
        confirmLabel: "Unlock",
        verifyFn: (pw) => (pwModal == null ? void 0 : pwModal.type) === "unlock_open" ? verifyChatLockPassword(pwModal.chatId, pw) : false,
        onClose: () => setPwModal(null),
        onConfirm: () => {
          if ((pwModal == null ? void 0 : pwModal.type) === "unlock_open") {
            onSelectChat(pwModal.chatId, pwModal.peerUid, true);
          }
          setPwModal(null);
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: (pwModal == null ? void 0 : pwModal.type) === "lock_set",
        mode: "set",
        title: "Lock Chat",
        subtitle: "Set a password required to open this chat and hide message previews.",
        confirmLabel: "Lock Chat",
        onClose: () => setPwModal(null),
        onConfirm: (pw) => {
          if ((pwModal == null ? void 0 : pwModal.type) === "lock_set") {
            lockChat(pwModal.chatId, pw);
            showToast("Chat locked successfully", "success");
          }
          setPwModal(null);
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: (pwModal == null ? void 0 : pwModal.type) === "lock_remove",
        mode: "verify",
        title: "Remove Chat Lock",
        subtitle: "Enter your current lock password to unlock this chat.",
        confirmLabel: "Remove Lock",
        verifyFn: (pw) => (pwModal == null ? void 0 : pwModal.type) === "lock_remove" ? verifyChatLockPassword(pwModal.chatId, pw) : false,
        onClose: () => setPwModal(null),
        onConfirm: () => {
          if ((pwModal == null ? void 0 : pwModal.type) === "lock_remove") {
            unlockChat(pwModal.chatId);
            showToast("Chat lock removed", "success");
          }
          setPwModal(null);
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: (pwModal == null ? void 0 : pwModal.type) === "hide_set",
        mode: "set",
        title: pwModal ? `Hide ${pwModal.peerName}` : "Hide Profile",
        subtitle: "Set a secret password to hide this profile everywhere. Type it in Search to open the profile directly.",
        confirmLabel: "Hide",
        onClose: () => setPwModal(null),
        onConfirm: (pw) => {
          if ((pwModal == null ? void 0 : pwModal.type) === "hide_set") {
            if (matchingHiddenUserIds(pw).length > 0) {
              showToast("This password is already used for another hidden profile.", "error");
            } else {
              hideProfile(pwModal.peerUid, pw);
              showToast("Profile hidden everywhere.", "success");
              if ((activeChat == null ? void 0 : activeChat.peerUid) === pwModal.peerUid) onCloseChat();
            }
          }
          setPwModal(null);
        }
      }
    )
  ] });
}
function ChatRoom({
  chatId,
  peerUid,
  initiallyUnlocked,
  onBack,
  onOpenProfile
}) {
  var _a, _b;
  const {
    db,
    currentUid,
    getUser,
    getMessages,
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
    flushAfterViewMessages,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    typingPeers,
    showToast
  } = useOxmi();
  const peer = getUser(peerUid);
  const chat = db.chats[chatId];
  const messages = getMessages(chatId);
  const locked = isChatLocked(chatId);
  const blocked = isBlockedByMe(peerUid);
  const online = !blocked && (((_a = db.presence[peerUid]) == null ? void 0 : _a.isOnline) ?? false);
  const peerTyping = !blocked && Boolean(typingPeers[`${chatId}:${peerUid}`]);
  const [unlocked, setUnlocked] = reactExports.useState(initiallyUnlocked || !locked);
  const [text, setText] = reactExports.useState("");
  const [replyTo, setReplyTo] = reactExports.useState(null);
  const [editingMsg, setEditingMsg] = reactExports.useState(null);
  const [activeMsgMenu, setActiveMsgMenu] = reactExports.useState(null);
  const [timerMenuOpen, setTimerMenuOpen] = reactExports.useState(false);
  const [highlightedId, setHighlightedId] = reactExports.useState(null);
  const viewedAfterViewRef = reactExports.useRef(/* @__PURE__ */ new Set());
  const bottomRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (unlocked) {
      markChatRead(chatId);
      messages.forEach((m) => {
        if (m.disappearingMode === "after_view" && m.senderId !== currentUid) {
          viewedAfterViewRef.current.add(m.id);
        }
      });
    }
  }, [chatId, unlocked, messages.length, currentUid, markChatRead]);
  reactExports.useEffect(() => {
    const ids = viewedAfterViewRef.current;
    return () => {
      if (ids.size > 0) {
        flushAfterViewMessages(chatId, Array.from(ids));
      }
    };
  }, [chatId, flushAfterViewMessages]);
  reactExports.useEffect(() => {
    var _a2;
    (_a2 = bottomRef.current) == null ? void 0 : _a2.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, peerTyping]);
  if (!unlocked) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center bg-[#F8FAFC] p-6 dark:bg-[#070A14]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: true,
        mode: "verify",
        title: `Unlock ${(peer == null ? void 0 : peer.fullName) ?? "Chat"}`,
        subtitle: "Enter your chat lock password to view messages.",
        confirmLabel: "Unlock",
        verifyFn: (pw) => verifyChatLockPassword(chatId, pw),
        onClose: onBack,
        onConfirm: () => setUnlocked(true)
      }
    ) });
  }
  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    if (editingMsg) {
      editMessage(chatId, editingMsg.id, trimmed);
      setEditingMsg(null);
      setText("");
    } else {
      sendMessage(chatId, peerUid, trimmed, replyTo);
      setReplyTo(null);
      setText("");
    }
  };
  const jumpToMessage = (id) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedId(id);
      window.setTimeout(() => setHighlightedId(null), 1600);
    }
  };
  const currentMode = (chat == null ? void 0 : chat.disappearingMode) ?? "28d";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full w-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onBack,
            "aria-label": "Back to chats",
            className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30] md:hidden",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => onOpenProfile(peerUid),
            className: "flex min-w-0 items-center gap-2.5 text-left",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                OxmiAvatar,
                {
                  name: (peer == null ? void 0 : peer.fullName) ?? "OXMI User",
                  imageUrl: peer == null ? void 0 : peer.photoUrl,
                  size: 40,
                  showStatus: !blocked,
                  isOnline: online
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]", children: (peer == null ? void 0 : peer.fullName) ?? "OXMI User" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: peerTyping ? /* @__PURE__ */ jsxRuntimeExports.jsx(TypingIndicator, {}) : blocked ? "Blocked" : online ? "Online" : DateFormatter.formatLastSeen((_b = db.presence[peerUid]) == null ? void 0 : _b.lastSeen) })
              ] })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => setTimerMenuOpen(true),
          title: "Disappearing messages timer",
          className: "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#24304A] dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3.5 w-3.5 text-[#60A5FA]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: DISAPPEARING_MODES[currentMode].shortLabel })
          ]
        }
      ) })
    ] }),
    (chat == null ? void 0 : chat.pinnedMessage) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-2 dark:border-[#24304A] dark:bg-[#111827]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => jumpToMessage(chat.pinnedMessage.messageId),
          className: "flex min-w-0 flex-1 items-center gap-2 text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Pin, { className: "h-3.5 w-3.5 shrink-0 text-[#60A5FA]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]", children: [
                "Pinned · ",
                chat.pinnedMessage.senderName
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-slate-700 dark:text-[#CBD5E1]", children: chat.pinnedMessage.text })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => unpinMessage(chatId),
          "aria-label": "Unpin message",
          className: "rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1B253D]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-3.5 w-3.5" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto px-4 py-4", children: messages.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-6 w-6" }),
        title: `Say hello to ${(peer == null ? void 0 : peer.fullName) ?? "your friend"}`,
        subtitle: `Messages auto-delete after ${DISAPPEARING_MODES[currentMode].label.toLowerCase()}.`
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-2xl flex-col gap-2", children: [
      messages.map((msg, idx) => {
        const isMine = msg.senderId === currentUid;
        const prev = idx > 0 ? messages[idx - 1] : null;
        const showDay = !prev || !DateFormatter.isSameDay(prev.createdAt, msg.createdAt);
        const grouped = Object.entries(msg.reactions).reduce(
          (acc, [uid, emoji]) => {
            if (!emoji) return acc;
            acc[emoji] = acc[emoji] ? [...acc[emoji], uid] : [uid];
            return acc;
          },
          {}
        );
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(React.Fragment, { children: [
          showDay && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-3 flex justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-slate-400 dark:text-[#64748B]", children: DateFormatter.formatDayHeader(msg.createdAt) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              id: `msg-${msg.id}`,
              className: `flex flex-col ${isMine ? "items-end" : "items-start"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    onClick: () => !msg.isUnsent && setActiveMsgMenu(msg),
                    className: `max-w-[82%] cursor-pointer rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed transition ${highlightedId === msg.id ? "ring-2 ring-[#60A5FA]" : ""} ${msg.isUnsent ? "border border-dashed border-slate-300 bg-transparent italic text-slate-400 dark:border-[#24304A] dark:text-[#64748B]" : isMine ? "oxmi-sent-bubble text-white rounded-br-md shadow-sm" : "bg-white text-slate-900 border border-slate-200 rounded-bl-md dark:border-[#24304A] dark:bg-[#1B2438] dark:text-[#F8FAFC]"}`,
                    children: [
                      msg.replyToMessageId && !msg.isUnsent && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          type: "button",
                          onClick: (e) => {
                            e.stopPropagation();
                            jumpToMessage(msg.replyToMessageId);
                          },
                          className: `mb-2 block w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${isMine ? "bg-white/15 text-white/90" : "bg-slate-100 text-slate-600 dark:bg-[#111827] dark:text-[#94A3B8]"}`,
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: msg.replyToSenderName ?? "Reply" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate opacity-85", children: msg.replyToText })
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "whitespace-pre-wrap break-words", children: msg.text }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: `mt-1 flex items-center justify-end gap-1.5 text-[10px] ${isMine && !msg.isUnsent ? "text-white/75" : "text-slate-400 dark:text-[#64748B]"}`,
                          children: [
                            msg.isEdited && !msg.isUnsent && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Edited" }),
                            msg.disappearingMode === "after_view" && !msg.isUnsent && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "After viewing" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums", children: DateFormatter.formatMessageTime(msg.createdAt) })
                          ]
                        }
                      )
                    ]
                  }
                ),
                Object.keys(grouped).length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 flex flex-wrap gap-1 px-1", children: Object.entries(grouped).map(([emoji, uids]) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => toggleReaction(chatId, msg.id, emoji),
                    className: `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${currentUid && uids.includes(currentUid) ? "border-[#7C3AED]/60 bg-[#7C3AED]/15 text-slate-900 dark:text-white" : "border-slate-200 bg-white text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]"}`,
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: emoji }),
                      uids.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums", children: uids.length })
                    ]
                  },
                  emoji
                )) })
              ]
            }
          )
        ] }, msg.id);
      }),
      peerTyping && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 flex justify-start", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-[#24304A] dark:bg-[#1B2438]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(TypingIndicator, { compact: true }) }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref: bottomRef })
    ] }) }),
    (replyTo || editingMsg) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-slate-200 bg-slate-100 px-4 py-2 dark:border-[#24304A] dark:bg-[#111827]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]", children: editingMsg ? "Editing message" : `Replying to ${(replyTo == null ? void 0 : replyTo.senderId) === currentUid ? "yourself" : (peer == null ? void 0 : peer.fullName) ?? "user"}` }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-slate-600 dark:text-[#94A3B8]", children: editingMsg ? editingMsg.text : replyTo == null ? void 0 : replyTo.text })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => {
            setReplyTo(null);
            setEditingMsg(null);
            setText("");
          },
          className: "rounded-lg p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-[#1B253D]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
        }
      )
    ] }),
    blocked ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-500 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#94A3B8]", children: "You blocked this user. Unblock them from their profile to send messages." }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "form",
      {
        onSubmit: handleSubmit,
        className: "flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5 pb-safe dark:border-[#24304A] dark:bg-[#0B0F1B]",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: text,
              onChange: (e) => setText(e.target.value),
              maxLength: APP_CONSTANTS.maxMessageLength,
              placeholder: editingMsg ? "Update message..." : "Message...",
              className: "flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "submit",
              disabled: !text.trim(),
              "aria-label": "Send message",
              className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/25 transition hover:opacity-95 disabled:opacity-40",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4" })
            }
          )
        ]
      }
    ),
    activeMsgMenu && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4",
        onClick: () => setActiveMsgMenu(null),
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl",
            onClick: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-3 flex items-center justify-between gap-1 rounded-2xl bg-slate-100 p-2 dark:bg-[#151D30]", children: APP_CONSTANTS.quickReactions.map((emoji) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    toggleReaction(chatId, activeMsgMenu.id, emoji);
                    setActiveMsgMenu(null);
                  },
                  className: "flex h-9 w-9 items-center justify-center rounded-xl text-xl transition hover:scale-110 hover:bg-white dark:hover:bg-[#1B253D]",
                  children: emoji
                },
                emoji
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setReplyTo(activeMsgMenu);
                      setEditingMsg(null);
                      setActiveMsgMenu(null);
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Reply, { className: "h-4 w-4 text-[#60A5FA]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Reply" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      var _a2;
                      (_a2 = navigator.clipboard) == null ? void 0 : _a2.writeText(activeMsgMenu.text);
                      showToast("Message copied", "success");
                      setActiveMsgMenu(null);
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-4 w-4 text-slate-400" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copy" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      pinMessage(chatId, activeMsgMenu);
                      showToast("Message pinned", "success");
                      setActiveMsgMenu(null);
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Pin, { className: "h-4 w-4 text-[#60A5FA]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Pin Message" })
                    ]
                  }
                ),
                activeMsgMenu.senderId === currentUid && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        setEditingMsg(activeMsgMenu);
                        setReplyTo(null);
                        setText(activeMsgMenu.text);
                        setActiveMsgMenu(null);
                      },
                      className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "h-4 w-4 text-[#60A5FA]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Edit Message" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        unsendMessage(chatId, activeMsgMenu.id);
                        setActiveMsgMenu(null);
                      },
                      className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-slate-100 dark:hover:bg-[#1B253D]",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Undo2, { className: "h-4 w-4" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Unsend for Everyone" })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      deleteMessageForMe(chatId, activeMsgMenu.id);
                      setActiveMsgMenu(null);
                    },
                    className: "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-slate-100 dark:hover:bg-[#1B253D]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Delete for Me" })
                    ]
                  }
                )
              ] })
            ]
          }
        )
      }
    ),
    timerMenuOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4",
        onClick: () => setTimerMenuOpen(false),
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl",
            onClick: (e) => e.stopPropagation(),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Disappearing Messages" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-[#94A3B8]", children: "Choose when new messages auto-delete for both sides." }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-2", children: Object.keys(DISAPPEARING_MODES).map((mode) => {
                const item = DISAPPEARING_MODES[mode];
                const active = currentMode === mode;
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      setDisappearingMode(chatId, mode);
                      setTimerMenuOpen(false);
                      showToast(`Disappearing timer set to ${item.label}`, "success");
                    },
                    className: `w-full rounded-2xl border p-3 text-left transition ${active ? "border-[#7C3AED] bg-[#7C3AED]/10" : "border-slate-200 hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]"}`,
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: item.label }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]", children: item.description })
                    ]
                  },
                  mode
                );
              }) })
            ]
          }
        )
      }
    )
  ] });
}
function SearchScreen({
  onBack,
  onOpenProfile,
  onOpenHiddenProfile
}) {
  const { db, searchUsers, matchingHiddenUserIds } = useOxmi();
  const [query, setQuery] = reactExports.useState("");
  const handleChange = (val) => {
    const trimmed = val.trim();
    if (trimmed.length >= 4) {
      const matched = matchingHiddenUserIds(trimmed);
      if (matched.length > 0) {
        setQuery("");
        onOpenHiddenProfile(matched[0]);
        return;
      }
    }
    setQuery(val);
  };
  const results = searchUsers(query);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onBack,
          "aria-label": "Back",
          className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            autoFocus: true,
            type: "text",
            value: query,
            onChange: (e) => handleChange(e.target.value),
            placeholder: "Search @username or name...",
            className: "w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          }
        ),
        query && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setQuery(""),
            className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-4 pb-24", children: results.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(UserSearch, { className: "h-6 w-6" }),
        title: query ? "No matching users" : "No users yet",
        subtitle: query ? "Try another name or username." : "Invite your friends to create an OXMI CHAT account."
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: results.map((user, idx) => {
      var _a;
      const online = ((_a = db.presence[user.uid]) == null ? void 0 : _a.isOnline) ?? false;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => onOpenProfile(user.uid),
          className: `flex w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${idx > 0 ? "border-t border-slate-100 dark:border-[#24304A]" : ""}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              OxmiAvatar,
              {
                name: user.fullName,
                imageUrl: user.photoUrl,
                size: 48,
                showStatus: true,
                isOnline: online
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-semibold text-slate-900 dark:text-[#F8FAFC]", children: user.fullName }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]", children: [
                "@",
                user.username,
                " ·",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: online ? "text-[#22C55E]" : "text-slate-400 dark:text-[#64748B]", children: online ? "Online" : "Offline" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4 text-slate-400 dark:text-[#64748B]" })
          ]
        },
        user.uid
      );
    }) }) })
  ] });
}
function NotificationsScreen({
  onBack,
  onOpenChat,
  onOpenProfile
}) {
  const {
    visibleNotifications,
    markNotificationRead,
    markChatNotificationRead,
    markAllNotificationsRead
  } = useOxmi();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onBack,
            "aria-label": "Back",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Notifications" })
      ] }),
      visibleNotifications.some((n) => !n.isRead) && /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: markAllNotificationsRead,
          className: "text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]",
          children: "Mark all read"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-4 pb-24", children: visibleNotifications.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(BellOff, { className: "h-6 w-6" }),
        title: "All caught up",
        subtitle: "New messages and followers will appear here."
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: visibleNotifications.map((notif, idx) => {
      const isMessage = notif.type === "message";
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => {
            if (!notif.isRead) {
              if (isMessage && notif.chatId) {
                markChatNotificationRead(notif.chatId);
              } else {
                markNotificationRead(notif.id);
              }
            }
            if (isMessage && notif.chatId) {
              onOpenChat(notif.chatId, notif.senderId);
            } else {
              onOpenProfile(notif.senderId);
            }
          },
          className: `flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${idx > 0 ? "border-t border-slate-100 dark:border-[#24304A]" : ""} ${!notif.isRead ? "bg-[#7C3AED]/8" : ""}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                OxmiAvatar,
                {
                  name: notif.senderName,
                  imageUrl: notif.senderPhotoUrl,
                  size: 46
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: `absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-[#151D30] ${isMessage ? "bg-[#2563EB]" : "bg-[#7C3AED]"}`,
                  children: isMessage ? /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-2.5 w-2.5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(UserPlus, { className: "h-2.5 w-2.5" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "line-clamp-2 text-sm text-slate-800 dark:text-[#F8FAFC]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-bold", children: notif.senderName }),
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: notif.isRead ? "text-slate-500 dark:text-[#94A3B8]" : "", children: isMessage ? notif.messageCount > 1 ? `sent ${notif.messageCount} messages: ${notif.preview}` : `sent: ${notif.preview}` : "started following you" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 tabular-nums text-xs text-slate-400 dark:text-[#64748B]", children: DateFormatter.formatRelative(notif.createdAt) })
            ] }),
            !notif.isRead && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2 w-2 shrink-0 rounded-full bg-[#60A5FA]" })
          ]
        },
        notif.id
      );
    }) }) })
  ] });
}
function ProfileScreen({
  uid,
  openedViaHiddenPassword = false,
  onBack,
  onOpenChat,
  onOpenProfile
}) {
  var _a, _b;
  const {
    db,
    theme,
    toggleTheme,
    currentUid,
    getUser,
    isFollowing,
    toggleFollow,
    isBlockedByMe,
    isUserHidden,
    blockUser,
    unblockUser,
    hideProfile,
    matchingHiddenUserIds,
    ensureConversation,
    logout,
    showToast
  } = useOxmi();
  const [subView, setSubView] = reactExports.useState("main");
  const [hideModalOpen, setHideModalOpen] = reactExports.useState(false);
  const user = getUser(uid);
  const isOwn = currentUid === uid;
  if (!user) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { className: "h-6 w-6" }),
        title: "User not found",
        subtitle: "This profile is no longer available."
      }
    );
  }
  if (subView === "edit" && isOwn) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(EditProfileView, { onBack: () => setSubView("main") });
  }
  if (subView === "blocked" && isOwn) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      BlockedUsersView,
      {
        onBack: () => setSubView("main"),
        onOpenProfile
      }
    );
  }
  if (subView === "followers" || subView === "following") {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ConnectionsView,
      {
        uid,
        initialTab: subView,
        onBack: () => setSubView("main"),
        onOpenProfile
      }
    );
  }
  const following = isFollowing(uid);
  const blocked = isBlockedByMe(uid);
  const hidden = isUserHidden(uid);
  const online = !blocked && (((_a = db.presence[uid]) == null ? void 0 : _a.isOnline) ?? false);
  const statusText = blocked ? "Blocked" : online ? "Online" : DateFormatter.formatLastSeen((_b = db.presence[uid]) == null ? void 0 : _b.lastSeen);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A] dark:bg-[#0B0F1B]/85", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        onBack && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onBack,
            "aria-label": "Back",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: isOwn ? "Profile" : "User Profile" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", children: isOwn && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: toggleTheme,
            title: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
            "aria-label": "Toggle theme",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: theme === "dark" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "h-4.5 w-4.5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "h-4.5 w-4.5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setSubView("edit"),
            title: "Edit Profile",
            "aria-label": "Edit Profile",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "h-4.5 w-4.5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: logout,
            title: "Log Out",
            "aria-label": "Log Out",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-[#EF4444] hover:bg-red-500/10",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { className: "h-4.5 w-4.5" })
          }
        )
      ] }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-2xl space-y-4 px-4 py-6 pb-28 md:pb-10", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-3xl border border-slate-200 bg-white p-6 text-center dark:border-[#24304A] dark:bg-[#151D30]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          OxmiAvatar,
          {
            name: user.fullName,
            imageUrl: user.photoUrl,
            size: 92,
            showStatus: !blocked,
            isOnline: online,
            showGradientRing: online
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: user.fullName }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-0.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA]", children: [
          "@",
          user.username
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "p",
          {
            className: `mt-1.5 text-xs font-medium ${blocked ? "text-[#EF4444]" : online ? "text-[#22C55E]" : "text-slate-500 dark:text-[#94A3B8]"}`,
            children: statusText
          }
        ),
        user.bio && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-[#CBD5E1]", children: user.bio }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 py-3 dark:divide-[#24304A] dark:border-[#24304A]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => setSubView("followers"),
              className: "rounded-xl py-1 transition hover:bg-slate-50 dark:hover:bg-[#1B253D]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums block font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: user.followersCount }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-slate-500 dark:text-[#94A3B8]", children: "Followers" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => setSubView("following"),
              className: "rounded-xl py-1 transition hover:bg-slate-50 dark:hover:bg-[#1B253D]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums block font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: user.followingCount }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-slate-500 dark:text-[#94A3B8]", children: "Following" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 flex flex-wrap justify-center gap-2.5", children: isOwn ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSubView("edit"),
            className: "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "h-4 w-4" }),
              "Edit Profile"
            ]
          }
        ) : blocked ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              unblockUser(uid);
              showToast(`${user.fullName} has been unblocked`, "success");
            },
            className: "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#60A5FA] hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(LockOpen, { className: "h-4 w-4" }),
              "Unblock User"
            ]
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => toggleFollow(uid),
              className: `inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${following ? "border border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]" : "oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/25 hover:opacity-95"}`,
              children: [
                following ? /* @__PURE__ */ jsxRuntimeExports.jsx(UserCheck, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(UserPlus, { className: "h-4 w-4" }),
                following ? "Following" : "Follow"
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                const chatId = ensureConversation(uid);
                onOpenChat(chatId, uid);
              },
              className: "inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-4 w-4" }),
                "Message"
              ]
            }
          )
        ] }) })
      ] }),
      isOwn ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => setSubView("blocked"),
              className: "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { className: "h-5 w-5 text-[#EF4444]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: "Blocked Users" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: "Manage blocked accounts and unblock anytime" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4 text-slate-400" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: toggleTheme,
              className: "flex w-full items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                  theme === "dark" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "h-5 w-5 text-[#60A5FA]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "h-5 w-5 text-[#F59E0B]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: "Appearance" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: theme === "dark" ? "Dark theme active" : "Light theme active" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4 text-slate-400" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#24304A] dark:bg-[#151D30]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { className: "mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]", children: "Your email, phone number, date of birth, and address are kept private and visible only to you in Edit Profile." })
        ] })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: [
        !hidden && !openedViaHiddenPassword && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setHideModalOpen(true),
            className: "flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { className: "h-4.5 w-4.5 text-[#7C3AED]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Hide Profile" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              if (blocked) {
                unblockUser(uid);
                showToast(`${user.fullName} has been unblocked`, "success");
              } else {
                blockUser(uid);
                showToast(`${user.fullName} has been blocked`, "info");
              }
            },
            className: `flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3.5 text-left text-sm font-medium hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D] ${blocked ? "text-[#60A5FA]" : "text-[#EF4444]"}`,
            children: [
              blocked ? /* @__PURE__ */ jsxRuntimeExports.jsx(LockOpen, { className: "h-4.5 w-4.5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { className: "h-4.5 w-4.5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: blocked ? "Unblock User" : "Block User" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      PasswordModal,
      {
        open: hideModalOpen,
        mode: "set",
        title: `Hide ${user.fullName}`,
        subtitle: "Set a secret password to hide this profile everywhere. Type it in Search to open the profile directly.",
        confirmLabel: "Hide",
        onClose: () => setHideModalOpen(false),
        onConfirm: (pw) => {
          if (matchingHiddenUserIds(pw).length > 0) {
            showToast("This password is already used for another hidden profile.", "error");
            return;
          }
          hideProfile(uid, pw);
          setHideModalOpen(false);
          showToast("Profile hidden everywhere.", "success");
          onBack == null ? void 0 : onBack();
        }
      }
    )
  ] });
}
function EditProfileView({ onBack }) {
  const { currentUser, currentUid, getPrivateInfo, isUsernameAvailable, updateProfile, showToast } = useOxmi();
  const priv = currentUid ? getPrivateInfo(currentUid) : void 0;
  const [fullName, setFullName] = reactExports.useState((currentUser == null ? void 0 : currentUser.fullName) ?? "");
  const [username, setUsername] = reactExports.useState((currentUser == null ? void 0 : currentUser.username) ?? "");
  const [bio, setBio] = reactExports.useState((currentUser == null ? void 0 : currentUser.bio) ?? "");
  const [photoUrl, setPhotoUrl] = reactExports.useState((currentUser == null ? void 0 : currentUser.photoUrl) ?? "");
  const [phone, setPhone] = reactExports.useState((priv == null ? void 0 : priv.phoneNumber) ?? "");
  const [dob, setDob] = reactExports.useState((priv == null ? void 0 : priv.dateOfBirth) ?? "");
  const [address, setAddress] = reactExports.useState((priv == null ? void 0 : priv.address) ?? "");
  if (!currentUser) return null;
  const normUsername = Validators.normalizeUsername(username);
  const unchanged = normUsername === currentUser.username.toLowerCase();
  const validFormat = Validators.isValidUsernameFormat(username);
  const available = unchanged || validFormat && isUsernameAvailable(username, currentUser.uid);
  const handleAvatarUpload = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx == null ? void 0 : ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoUrl(canvas.toDataURL("image/jpeg", 0.8));
      };
      if (typeof reader.result === "string") img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };
  const handleSave = (e) => {
    e.preventDefault();
    const err = Validators.fullName(fullName) || Validators.username(username) || Validators.bioOptional(bio) || (phone ? Validators.phone(phone) : null) || Validators.addressOptional(address);
    if (err) {
      showToast(err, "error");
      return;
    }
    try {
      updateProfile({ fullName, username, bio, photoUrl, phoneNumber: phone, dateOfBirth: dob, address });
      showToast("Profile saved successfully!", "success");
      onBack();
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : "Unable to save profile", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onBack,
          "aria-label": "Back",
          className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Edit Profile" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSave, className: "mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiAvatar, { name: fullName, imageUrl: photoUrl, size: 96, showGradientRing: true }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full oxmi-brand-gradient border-2 border-white text-white shadow-md dark:border-[#070A14]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "file",
                accept: "image/*",
                className: "hidden",
                onChange: (e) => {
                  var _a;
                  const file = (_a = e.target.files) == null ? void 0 : _a[0];
                  if (file) handleAvatarUpload(file);
                }
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]", children: "Change Profile Photo" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#24304A] dark:bg-[#151D30]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xs font-bold text-slate-500 dark:text-[#94A3B8]", children: "Public Profile" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Full Name", value: fullName, onChange: setFullName }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Username", value: username, onChange: setUsername }),
          !unchanged && username.trim().length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: `mt-1 text-xs font-medium ${available ? "text-[#22C55E]" : "text-[#EF4444]"}`, children: !validFormat ? "Invalid username" : available ? "Available" : "Username already taken" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]", children: [
            "Bio (",
            bio.length,
            "/",
            APP_CONSTANTS.maxBioLength,
            ")"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              rows: 3,
              maxLength: APP_CONSTANTS.maxBioLength,
              value: bio,
              onChange: (e) => setBio(e.target.value),
              placeholder: "Write something about yourself...",
              className: "w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#24304A] dark:bg-[#151D30]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xs font-bold text-slate-500 dark:text-[#94A3B8]", children: "Private Information (Only You)" }),
        (priv == null ? void 0 : priv.email) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#24304A] dark:bg-[#111827]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-slate-500 dark:text-[#64748B]", children: "Email (Private)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-slate-700 dark:text-[#CBD5E1]", children: priv.email })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Phone Number", value: phone, onChange: setPhone }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Date of Birth", type: "date", value: dob, onChange: setDob }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Field, { label: "Address (Optional)", value: address, onChange: setAddress })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "submit",
          className: "w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95",
          children: "Save Changes"
        }
      )
    ] })
  ] });
}
function Field({
  label,
  value,
  onChange,
  type = "text"
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]", children: label }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "input",
      {
        type,
        value,
        onChange: (e) => onChange(e.target.value),
        className: "w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
      }
    )
  ] });
}
function BlockedUsersView({
  onBack,
  onOpenProfile
}) {
  const { privacy, isUserHidden, getUser, unblockUser, showToast } = useOxmi();
  const ids = Object.keys(privacy.blockedUsers).filter(
    (id) => privacy.blockedUsers[id] && !isUserHidden(id)
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onBack,
          className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Blocked Users" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto w-full max-w-2xl flex-1 overflow-y-auto p-4 pb-24", children: ids.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Ban, { className: "h-6 w-6" }),
        title: "No blocked users",
        subtitle: "Users you block will appear here so you can unblock them anytime."
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: ids.map((id, idx) => {
      const user = getUser(id);
      if (!user) return null;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: `flex items-center gap-3 px-4 py-3 ${idx > 0 ? "border-t border-slate-100 dark:border-[#24304A]" : ""}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => onOpenProfile(id),
                className: "flex min-w-0 flex-1 items-center gap-3 text-left",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiAvatar, { name: user.fullName, imageUrl: user.photoUrl, size: 44 }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-semibold text-slate-900 dark:text-[#F8FAFC]", children: user.fullName }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "truncate text-xs text-slate-500 dark:text-[#94A3B8]", children: [
                      "@",
                      user.username
                    ] })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  unblockUser(id);
                  showToast(`${user.fullName} has been unblocked`, "success");
                },
                className: "rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#60A5FA] hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]",
                children: "Unblock"
              }
            )
          ]
        },
        id
      );
    }) }) })
  ] });
}
function ConnectionsView({
  uid,
  initialTab,
  onBack,
  onOpenProfile
}) {
  const { db, getFollowers, getFollowing, isUserHidden } = useOxmi();
  const [tab, setTab] = reactExports.useState(initialTab);
  const list = (tab === "followers" ? getFollowers(uid) : getFollowing(uid)).filter(
    (u) => !isUserHidden(u.uid)
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "border-b border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 px-4 py-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onBack,
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Connections" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 px-4", children: ["followers", "following"].map((t) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => setTab(t),
          className: `border-b-2 py-2.5 text-sm font-semibold capitalize transition ${tab === t ? "border-[#60A5FA] text-[#2563EB] dark:text-[#60A5FA]" : "border-transparent text-slate-500 dark:text-[#94A3B8]"}`,
          children: t
        },
        t
      )) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto w-full max-w-2xl flex-1 overflow-y-auto p-4 pb-24", children: list.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
      EmptyState,
      {
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(UserCheck, { className: "h-6 w-6" }),
        title: tab === "followers" ? "No followers yet" : "Not following anyone yet",
        subtitle: tab === "followers" ? "People who follow this account will appear here." : "Accounts followed by this user will appear here."
      }
    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: list.map((u, idx) => {
      var _a;
      const online = ((_a = db.presence[u.uid]) == null ? void 0 : _a.isOnline) ?? false;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => onOpenProfile(u.uid),
          className: `flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D] ${idx > 0 ? "border-t border-slate-100 dark:border-[#24304A]" : ""}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              OxmiAvatar,
              {
                name: u.fullName,
                imageUrl: u.photoUrl,
                size: 44,
                showStatus: true,
                isOnline: online
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-semibold text-slate-900 dark:text-[#F8FAFC]", children: u.fullName }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "truncate text-xs text-slate-500 dark:text-[#94A3B8]", children: [
                "@",
                u.username
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4 text-slate-400" })
          ]
        },
        u.uid
      );
    }) }) })
  ] });
}
function MusicScreen() {
  const {
    currentSong,
    isPlaying,
    savedSongs,
    likedSongs,
    recentSongs,
    isSaved,
    playQueue
  } = useMusic();
  const [query, setQuery] = reactExports.useState("");
  const [submittedQuery, setSubmittedQuery] = reactExports.useState("");
  const [suggestions, setSuggestions] = reactExports.useState([]);
  const [searchResults, setSearchResults] = reactExports.useState([]);
  const [searching, setSearching] = reactExports.useState(false);
  const [sections, setSections] = reactExports.useState([]);
  const [loadingHome, setLoadingHome] = reactExports.useState(true);
  const [settingsOpen, setSettingsOpen] = reactExports.useState(false);
  reactExports.useEffect(() => {
    let active = true;
    fetchHomeMusicSections().then((res) => {
      if (active) {
        setSections(res);
        setLoadingHome(false);
      }
    }).catch(() => {
      if (active) setLoadingHome(false);
    });
    return () => {
      active = false;
    };
  }, []);
  reactExports.useEffect(() => {
    if (!query.trim() || submittedQuery) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetchMusicSuggestions(query).then(setSuggestions);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query, submittedQuery]);
  const runSearch = async (term) => {
    const q = term.trim();
    if (!q) return;
    setQuery(q);
    setSubmittedQuery(q);
    setSuggestions([]);
    setSearching(true);
    try {
      const songs = await searchMusicSongs(q, 20);
      setSearchResults(songs);
    } finally {
      setSearching(false);
    }
  };
  if (settingsOpen) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(MusicSettingsView, { onBack: () => setSettingsOpen(false) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85 md:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "OXMI Music" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => setSettingsOpen(true),
          title: "Music settings",
          "aria-label": "Music settings",
          className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { className: "h-5 w-5" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-5xl space-y-6 px-4 py-4 pb-40 md:px-6 md:pb-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "form",
          {
            onSubmit: (e) => {
              e.preventDefault();
              runSearch(query);
            },
            className: "relative",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  value: query,
                  onChange: (e) => {
                    setQuery(e.target.value);
                    if (submittedQuery) setSubmittedQuery("");
                  },
                  placeholder: "Search song, artist or album...",
                  className: "w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
                }
              ),
              (query || submittedQuery) && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    setQuery("");
                    setSubmittedQuery("");
                    setSuggestions([]);
                    setSearchResults([]);
                  },
                  "aria-label": "Clear search",
                  className: "absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
                }
              )
            ]
          }
        ),
        suggestions.length > 0 && !submittedQuery && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-[#24304A] dark:bg-[#111827]", children: suggestions.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => runSearch(s),
            className: "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-3.5 w-3.5 text-slate-400" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: s })
            ]
          },
          s
        )) })
      ] }),
      submittedQuery ? /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h2", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: [
          "Results for “",
          submittedQuery,
          "”"
        ] }),
        searching ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-center py-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-6 w-6 animate-spin text-[#7C3AED]" }) }) : searchResults.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "py-10 text-center text-sm text-slate-500 dark:text-[#94A3B8]", children: "No matching tracks found. Try another search." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: searchResults.map((song, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          SongRow,
          {
            song,
            active: (currentSong == null ? void 0 : currentSong.id) === song.id,
            playing: (currentSong == null ? void 0 : currentSong.id) === song.id && isPlaying,
            saved: isSaved(song.id),
            bordered: idx > 0,
            onPlay: () => playQueue(searchResults, idx)
          },
          song.id
        )) })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        savedSongs.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SongListSection,
          {
            title: "Saved in OXMI",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(BookmarkCheck, { className: "h-4 w-4 text-[#22C55E]" }),
            songs: savedSongs.map((s) => s.song),
            currentSongId: currentSong == null ? void 0 : currentSong.id,
            isPlaying,
            isSaved,
            onPlay: playQueue
          }
        ),
        recentSongs.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SongListSection,
          {
            title: "Recently played",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(History, { className: "h-4 w-4 text-[#7C3AED]" }),
            songs: recentSongs.slice(0, 6),
            currentSongId: currentSong == null ? void 0 : currentSong.id,
            isPlaying,
            isSaved,
            onPlay: playQueue
          }
        ),
        likedSongs.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SongListSection,
          {
            title: "Liked songs",
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Heart, { className: "h-4 w-4 text-[#EF4444]" }),
            songs: likedSongs.slice(0, 8),
            currentSongId: currentSong == null ? void 0 : currentSong.id,
            isPlaying,
            isSaved,
            onPlay: playQueue
          }
        ),
        loadingHome ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-center py-14", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-7 w-7 animate-spin text-[#7C3AED]" }) }) : sections.map((section) => /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mb-3 px-0.5 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: section.title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-3.5 overflow-x-auto pb-2", children: section.songs.map((song, idx) => {
            const active = (currentSong == null ? void 0 : currentSong.id) === song.id;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => playQueue(section.songs, idx),
                className: "group w-36 shrink-0 text-left sm:w-40",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-[#24304A] dark:bg-[#1B253D]", children: [
                    song.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "img",
                      {
                        src: song.thumbnailUrl,
                        alt: song.title,
                        className: "h-full w-full object-cover transition duration-300 group-hover:scale-105",
                        referrerPolicy: "no-referrer"
                      }
                    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-10 w-10" }) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: `absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-lg transition ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`,
                        children: active && isPlaying ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "ml-0.5 h-4 w-4" })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "p",
                    {
                      className: `mt-2 truncate text-[13.5px] font-semibold ${active ? "text-[#2563EB] dark:text-[#60A5FA]" : "text-slate-900 dark:text-[#F8FAFC]"}`,
                      children: song.title
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-slate-500 dark:text-[#94A3B8]", children: song.artist })
                ]
              },
              song.id
            );
          }) })
        ] }, section.title))
      ] })
    ] })
  ] });
}
function SongListSection({
  title,
  icon,
  songs,
  currentSongId,
  isPlaying,
  isSaved,
  onPlay
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2.5 flex items-center gap-2 px-0.5", children: [
      icon,
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: title })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: songs.map((song, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      SongRow,
      {
        song,
        active: currentSongId === song.id,
        playing: currentSongId === song.id && isPlaying,
        saved: isSaved(song.id),
        bordered: idx > 0,
        onPlay: () => onPlay(songs, idx)
      },
      song.id
    )) })
  ] });
}
function SongRow({
  song,
  active,
  playing,
  saved,
  bordered,
  onPlay
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      type: "button",
      onClick: onPlay,
      className: `flex w-full items-center gap-3.5 px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${bordered ? "border-t border-slate-100 dark:border-[#24304A]" : ""}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#1B253D]", children: song.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: song.thumbnailUrl,
            alt: song.title,
            className: "h-full w-full object-cover",
            referrerPolicy: "no-referrer"
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-5 w-5" }) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "p",
            {
              className: `truncate text-sm font-semibold ${active ? "text-[#2563EB] dark:text-[#60A5FA]" : "text-slate-900 dark:text-[#F8FAFC]"}`,
              children: song.title
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "truncate text-xs text-slate-500 dark:text-[#94A3B8]", children: [
            song.artist,
            song.durationSeconds ? ` · ${DateFormatter.formatSeconds(song.durationSeconds)}` : ""
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-2", children: [
          saved && /* @__PURE__ */ jsxRuntimeExports.jsx(BookmarkCheck, { className: "h-4 w-4 text-[#22C55E]" }),
          active && playing && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex h-4 items-end gap-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2 w-0.5 animate-pulse bg-[#7C3AED]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-4 w-0.5 animate-pulse bg-[#2563EB]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-0.5 animate-pulse bg-[#60A5FA]" })
          ] })
        ] })
      ]
    }
  );
}
function MusicMiniPlayer() {
  const {
    currentSong,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    togglePlay,
    next,
    stopAndClear,
    setPlayerOpen
  } = useMusic();
  if (!currentSong) return null;
  const pct = durationSec > 0 ? Math.min(100, positionSec / durationSec * 100) : 0;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#24304A] dark:bg-[#111827]/95", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-0.5 w-full bg-slate-200 dark:bg-[#24304A]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "h-full oxmi-brand-gradient transition-[width] duration-150",
        style: { width: `${pct}%` }
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 px-3 py-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => setPlayerOpen(true),
          className: "flex min-w-0 flex-1 items-center gap-3 text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-[#1B253D]", children: currentSong.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: currentSong.thumbnailUrl,
                alt: currentSong.title,
                className: "h-full w-full object-cover",
                referrerPolicy: "no-referrer"
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-5 w-5" }) }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: currentSong.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-slate-500 dark:text-[#94A3B8]", children: currentSong.artist })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: togglePlay,
            "aria-label": isPlaying ? "Pause" : "Play",
            className: "flex h-9 w-9 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-sm",
            children: isBuffering ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-4 w-4 animate-spin" }) : isPlaying ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "ml-0.5 h-4 w-4" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: next,
            "aria-label": "Next track",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(SkipForward, { className: "h-4 w-4" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: stopAndClear,
            "aria-label": "Close player",
            className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
          }
        )
      ] })
    ] })
  ] });
}
function FullPlayerModal() {
  const {
    queue,
    currentSong,
    playbackSource,
    isPlaying,
    isBuffering,
    positionSec,
    durationSec,
    shuffleEnabled,
    repeatMode,
    error,
    playerOpen,
    setPlayerOpen,
    registerYtSlot,
    togglePlay,
    seek,
    next,
    previous,
    seekToIndex,
    setShuffle,
    cycleRepeat,
    stopAndClear,
    isLiked,
    toggleLike,
    isSaved,
    saveSong,
    removeSavedSong,
    sleepMode,
    sleepEndsAt,
    setSleepTimer,
    getLyricsFor
  } = useMusic();
  const { showToast } = useOxmi();
  const [showLyrics, setShowLyrics] = reactExports.useState(false);
  const [showQueue, setShowQueue] = reactExports.useState(false);
  const [showSleep, setShowSleep] = reactExports.useState(false);
  const [lyricsRaw, setLyricsRaw] = reactExports.useState(null);
  const [lyricsLoading, setLyricsLoading] = reactExports.useState(false);
  const [lyricsForId, setLyricsForId] = reactExports.useState(null);
  const ytContainerRef = React.useRef(null);
  const modalScrollRef = React.useRef(null);
  const modalHeaderRef = React.useRef(null);
  reactExports.useEffect(() => {
    if (playerOpen && !showLyrics && !showSleep && playbackSource === "youtube" && ytContainerRef.current) {
      registerYtSlot({
        slot: ytContainerRef.current,
        scrollContainer: modalScrollRef.current,
        header: modalHeaderRef.current
      });
    } else {
      registerYtSlot(null);
    }
    return () => registerYtSlot(null);
  }, [playerOpen, showLyrics, showSleep, playbackSource, registerYtSlot]);
  reactExports.useEffect(() => {
    if (!playerOpen || !showLyrics || !currentSong) return;
    if (lyricsForId === currentSong.id) return;
    setLyricsForId(currentSong.id);
    setLyricsRaw(null);
    setLyricsLoading(true);
    getLyricsFor(currentSong).then((res) => {
      setLyricsRaw(res);
      setLyricsLoading(false);
    }).catch(() => setLyricsLoading(false));
  }, [playerOpen, showLyrics, currentSong, lyricsForId, getLyricsFor]);
  if (!playerOpen || !currentSong) return null;
  const liked = isLiked(currentSong.id);
  const saved = isSaved(currentSong.id);
  const lines = lyricsRaw ? parseLyrics(lyricsRaw) : [];
  const hasTiming = lines.some((l) => l.timeMs !== null);
  let activeLineIdx = -1;
  if (hasTiming) {
    const ms = positionSec * 1e3;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].timeMs;
      if (t !== null && t <= ms) activeLineIdx = i;
    }
  }
  const sleepLabel = sleepMode === "off" ? "Sleep" : sleepMode === "endOfTrack" ? "End" : sleepEndsAt ? `${Math.max(1, Math.ceil((sleepEndsAt - Date.now()) / 6e4))}m` : "Timer";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: modalScrollRef,
      className: "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "header",
          {
            ref: modalHeaderRef,
            className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setPlayerOpen(false),
                  "aria-label": "Collapse player",
                  className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "h-6 w-6" })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Now Playing" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setShowLyrics((v) => !v),
                    title: "Lyrics",
                    "aria-label": "Toggle lyrics",
                    className: `flex h-9 w-9 items-center justify-center rounded-xl transition ${showLyrics ? "bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#60A5FA]" : "text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"}`,
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(MicVocal, { className: "h-4.5 w-4.5" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: stopAndClear,
                    title: "Stop music",
                    "aria-label": "Stop music",
                    className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4.5 w-4.5" })
                  }
                )
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex w-full max-w-md flex-1 flex-col items-center px-6 py-6 pb-12", children: [
          !showLyrics ? playbackSource === "youtube" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              ref: ytContainerRef,
              className: "relative aspect-video w-full overflow-hidden rounded-3xl border border-slate-200 bg-black shadow-2xl dark:border-[#24304A]",
              children: [
                currentSong.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "img",
                  {
                    src: currentSong.thumbnailUrl,
                    alt: currentSong.title,
                    className: "h-full w-full object-cover opacity-55",
                    referrerPolicy: "no-referrer"
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-14 w-14" }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-black/35", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-8 w-8 animate-spin text-white" }) })
              ]
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "aspect-square w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-2xl dark:border-[#24304A] dark:bg-[#1B253D]", children: currentSong.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: currentSong.thumbnailUrl,
              alt: currentSong.title,
              className: "h-full w-full object-cover",
              referrerPolicy: "no-referrer"
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full w-full items-center justify-center bg-gradient-to-br from-[#7C3AED]/30 to-[#2563EB]/30 text-[#60A5FA]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-20 w-20" }) }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-80 w-full overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 dark:border-[#24304A] dark:bg-[#151D30]", children: lyricsLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-6 w-6 animate-spin text-[#7C3AED]" }) }) : lines.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-full items-center justify-center text-center text-sm text-slate-500 dark:text-[#94A3B8]", children: "No lyrics found for this track." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: lines.map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "p",
            {
              className: `leading-snug transition ${i === activeLineIdx ? "text-lg font-extrabold text-[#2563EB] dark:text-[#60A5FA]" : "text-sm font-medium text-slate-500 dark:text-[#94A3B8]"}`,
              children: line.text || "♪"
            },
            i
          )) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 w-full text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: currentSong.title }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 text-sm text-slate-500 dark:text-[#94A3B8]", children: [
              currentSong.artist,
              playbackSource === "youtube" || playbackSource === "audius" ? " · Full track" : playbackSource === "preview" ? " · 30s preview" : ""
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 w-full", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "range",
                min: 0,
                max: durationSec || 30,
                step: 0.1,
                value: Math.min(positionSec, durationSec || 30),
                onChange: (e) => seek(parseFloat(e.target.value)),
                className: "oxmi-slider w-full",
                style: {
                  background: `linear-gradient(to right, #7C3AED ${positionSec / (durationSec || 30) * 100}%, rgba(100,116,139,0.28) ${positionSec / (durationSec || 30) * 100}%)`,
                  height: "4px",
                  borderRadius: "9999px"
                }
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1.5 flex justify-between tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: DateFormatter.formatSeconds(positionSec) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: DateFormatter.formatSeconds(durationSec) })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex w-full items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setShuffle(!shuffleEnabled),
                "aria-label": "Shuffle",
                className: `p-2 ${shuffleEnabled ? "text-[#7C3AED]" : "text-slate-500 dark:text-[#94A3B8]"}`,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Shuffle, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: previous,
                "aria-label": "Previous",
                className: "p-2 text-slate-900 dark:text-[#F8FAFC]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(SkipBack, { className: "h-7 w-7" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: togglePlay,
                "aria-label": isPlaying ? "Pause" : "Play",
                className: "flex h-16 w-16 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-xl shadow-[#7C3AED]/30 transition active:scale-95",
                children: isBuffering ? /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { className: "h-7 w-7 animate-spin" }) : isPlaying ? /* @__PURE__ */ jsxRuntimeExports.jsx(Pause, { className: "h-7 w-7" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "ml-1 h-7 w-7" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: next,
                "aria-label": "Next",
                className: "p-2 text-slate-900 dark:text-[#F8FAFC]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(SkipForward, { className: "h-7 w-7" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: cycleRepeat,
                "aria-label": "Repeat",
                className: `p-2 ${repeatMode !== "off" ? "text-[#7C3AED]" : "text-slate-500 dark:text-[#94A3B8]"}`,
                children: repeatMode === "one" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Repeat1, { className: "h-5 w-5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Repeat, { className: "h-5 w-5" })
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex w-full items-center justify-around", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => toggleLike(currentSong),
                "aria-label": "Like song",
                className: "flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30]",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  Heart,
                  {
                    className: `h-5 w-5 ${liked ? "fill-[#EF4444] text-[#EF4444]" : "text-slate-600 dark:text-[#CBD5E1]"}`
                  }
                )
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  if (saved) {
                    removeSavedSong(currentSong.id);
                    showToast("Removed from OXMI library", "info");
                  } else {
                    saveSong(currentSong);
                    showToast("Saved inside OXMI Music", "success");
                  }
                },
                "aria-label": "Save inside OXMI",
                className: "flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30]",
                children: saved ? /* @__PURE__ */ jsxRuntimeExports.jsx(BookmarkCheck, { className: "h-5 w-5 text-[#22C55E]" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-5 w-5 text-slate-600 dark:text-[#CBD5E1]" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setShowSleep(true),
                className: `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#151D30] ${sleepMode !== "off" ? "text-[#7C3AED] dark:text-[#60A5FA]" : "text-slate-600 dark:text-[#CBD5E1]"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "h-4 w-4" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: sleepLabel })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setShowQueue((q) => !q),
                "aria-label": "Toggle queue",
                className: `flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-[#151D30] ${showQueue ? "text-[#7C3AED] dark:text-[#60A5FA]" : "text-slate-600 dark:text-[#CBD5E1]"}`,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ListMusic, { className: "h-5 w-5" })
              }
            )
          ] }),
          error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-center text-xs text-[#EF4444]", children: error }),
          showQueue && queue.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 w-full space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Up Next" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]", children: queue.map((s, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              SongRow,
              {
                song: s,
                active: s.id === currentSong.id,
                playing: s.id === currentSong.id && isPlaying,
                saved: isSaved(s.id),
                bordered: idx > 0,
                onPlay: () => seekToIndex(idx)
              },
              `${s.id}_${idx}`
            )) })
          ] })
        ] }),
        showSleep && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4",
            onClick: () => setShowSleep(false),
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl",
                onClick: (e) => e.stopPropagation(),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]", children: "Sleep Timer" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs text-slate-500 dark:text-[#94A3B8]", children: "Music will pause automatically when the timer ends." }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-1", children: [
                    { mode: "off", label: "Off" },
                    { mode: "minutes", minutes: 15, label: "15 minutes" },
                    { mode: "minutes", minutes: 30, label: "30 minutes" },
                    { mode: "minutes", minutes: 45, label: "45 minutes" },
                    { mode: "minutes", minutes: 60, label: "60 minutes" },
                    { mode: "endOfTrack", label: "End of track" }
                  ].map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        setSleepTimer(opt.mode, opt.minutes);
                        setShowSleep(false);
                        showToast(`Sleep timer: ${opt.label}`, "info");
                      },
                      className: "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: opt.label }),
                        (opt.mode === "off" && sleepMode === "off" || opt.mode === "endOfTrack" && sleepMode === "endOfTrack") && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4 text-[#7C3AED]" })
                      ]
                    },
                    opt.label
                  )) })
                ]
              }
            )
          }
        )
      ]
    }
  );
}
function MusicSettingsView({ onBack }) {
  const { settings, savedSongs, updateSettings, clearSavedSongs } = useMusic();
  const { showToast } = useOxmi();
  const totalBytes = savedSongs.reduce((sum, s) => sum + s.fileSizeBytes, 0);
  const sizeLabel = `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: onBack,
          "aria-label": "Back",
          className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]", children: "Music Settings" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto w-full max-w-xl space-y-4 px-4 py-6 pb-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-[#24304A] dark:border-[#24304A] dark:bg-[#151D30]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 p-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(SlidersVertical, { className: "h-5 w-5 text-[#7C3AED]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: "Audio quality" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: "Choose streaming quality preference" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "select",
            {
              value: settings.audioQuality,
              onChange: (e) => updateSettings({ audioQuality: e.target.value }),
              className: "rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "auto", children: "Auto" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "high", children: "High" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "low", children: "Low" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToggleRow,
          {
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-5 w-5 text-[#7C3AED]" }),
            title: "Automatic suggestions",
            subtitle: "Play similar radio tracks when queue ends",
            checked: settings.autoRadio,
            onChange: (v) => updateSettings({ autoRadio: v })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToggleRow,
          {
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MicVocal, { className: "h-5 w-5 text-[#7C3AED]" }),
            title: "Lyrics",
            subtitle: "Show lyrics button in player",
            checked: settings.showLyrics,
            onChange: (v) => updateSettings({ showLyrics: v })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-[#24304A] dark:border-[#24304A] dark:bg-[#151D30]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-3 p-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "h-5 w-5 text-[#7C3AED]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: "Default sleep timer" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: "Preset duration for sleep timer" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "select",
            {
              value: settings.sleepMinutes,
              onChange: (e) => updateSettings({ sleepMinutes: Number(e.target.value) }),
              className: "rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]",
              children: [15, 30, 45, 60].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: m, children: [
                m,
                " min"
              ] }, m))
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToggleRow,
          {
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Wifi, { className: "h-5 w-5 text-[#7C3AED]" }),
            title: "Download on Wi-Fi only",
            subtitle: "Pause offline saves on cellular data",
            checked: settings.wifiOnlyDownload,
            onChange: (v) => updateSettings({ wifiOnlyDownload: v })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 p-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Folder, { className: "h-5 w-5 text-[#7C3AED]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: "Saved in OXMI" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]", children: [
              savedSongs.length,
              " tracks · ",
              sizeLabel
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            disabled: savedSongs.length === 0,
            onClick: () => {
              clearSavedSongs();
              showToast("Cleared saved tracks", "info");
            },
            className: "flex w-full items-center gap-3 p-4 text-left text-sm font-semibold text-[#EF4444] transition hover:bg-red-500/5 disabled:opacity-40",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-5 w-5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear all saved tracks" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-1 text-xs leading-relaxed text-slate-500 dark:text-[#64748B]", children: "Saved tracks remain inside OXMI CHAT. Suggestions use the iTunes Search API, full tracks play via YouTube / Audius with preview fallback, and lyrics load from LRCLIB." })
    ] })
  ] });
}
function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      type: "button",
      onClick: () => onChange(!checked),
      className: "flex w-full items-center justify-between gap-3 p-4 text-left",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          icon,
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]", children: title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-[#94A3B8]", children: subtitle })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: `relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-[#7C3AED]" : "bg-slate-300 dark:bg-[#24304A]"}`,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: `inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${checked ? "translate-x-5.5" : "translate-x-0.5"}`
              }
            )
          }
        )
      ]
    }
  );
}
function AppShell() {
  const { currentUid, unreadChatsCount, unreadNotifsCount, toast, dismissToast } = useOxmi();
  const [tab, setTab] = reactExports.useState("home");
  const [overlay, setOverlay] = reactExports.useState(null);
  const [activeChat, setActiveChat] = reactExports.useState(null);
  if (!currentUid) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AuthScreen, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToastBanner, { toast, onDismiss: dismissToast })
    ] });
  }
  const openChat = (chatId, peerUid, unlocked = true) => {
    setOverlay(null);
    setActiveChat({ chatId, peerUid, unlocked });
    setTab("chats");
  };
  const openProfile = (uid, hidden = false) => {
    if (uid === currentUid && !hidden) {
      setOverlay(null);
      setTab("profile");
      return;
    }
    setOverlay({ type: "profile", uid, hidden });
  };
  const navItems = [
    { id: "home", label: "Home", icon: /* @__PURE__ */ jsxRuntimeExports.jsx(House, { className: "h-5 w-5" }) },
    {
      id: "chats",
      label: "Chats",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "h-5 w-5" }),
      badge: unreadChatsCount
    },
    { id: "music", label: "Music", icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Music2, { className: "h-5 w-5" }) },
    { id: "profile", label: "Profile", icon: /* @__PURE__ */ jsxRuntimeExports.jsx(User, { className: "h-5 w-5" }) }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-dvh w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#070A14]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#0B0F1B] md:flex", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-slate-200 px-5 py-4 dark:border-[#24304A]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiBrandLogo, { size: 32, showWordmark: true, axis: "horizontal" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("nav", { className: "flex-1 space-y-1 p-3", children: [
        navItems.map((item) => {
          const active = !overlay && tab === item.id;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => {
                setOverlay(null);
                setTab(item.id);
              },
              className: `flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${active ? "oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/20" : "text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-3", children: [
                  item.icon,
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.label })
                ] }),
                item.badge && item.badge > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: `tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold ${active ? "bg-white/25 text-white" : "bg-[#7C3AED] text-white"}`,
                    children: item.badge > 99 ? "99+" : item.badge
                  }
                ) : null
              ]
            },
            item.id
          );
        }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-3 border-t border-slate-200 dark:border-[#24304A]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setOverlay({ type: "search" }),
            className: `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${(overlay == null ? void 0 : overlay.type) === "search" ? "bg-slate-100 text-[#2563EB] dark:bg-[#151D30] dark:text-[#60A5FA]" : "text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-5 w-5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Search" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setOverlay({ type: "notifications" }),
            className: `flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${(overlay == null ? void 0 : overlay.type) === "notifications" ? "bg-slate-100 text-[#2563EB] dark:bg-[#151D30] dark:text-[#60A5FA]" : "text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { className: "h-5 w-5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Notifications" })
              ] }),
              unreadNotifsCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums rounded-full bg-[#7C3AED] px-2 py-0.5 text-[10px] font-bold text-white", children: unreadNotifsCount > 99 ? "99+" : unreadNotifsCount })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 flex-1 flex-col overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "min-h-0 flex-1 overflow-hidden", children: (overlay == null ? void 0 : overlay.type) === "search" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        SearchScreen,
        {
          onBack: () => setOverlay(null),
          onOpenProfile: (uid) => openProfile(uid, false),
          onOpenHiddenProfile: (uid) => openProfile(uid, true)
        }
      ) : (overlay == null ? void 0 : overlay.type) === "notifications" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        NotificationsScreen,
        {
          onBack: () => setOverlay(null),
          onOpenChat: (chatId, peerUid) => openChat(chatId, peerUid, false),
          onOpenProfile: (uid) => openProfile(uid, false)
        }
      ) : (overlay == null ? void 0 : overlay.type) === "profile" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        ProfileScreen,
        {
          uid: overlay.uid,
          openedViaHiddenPassword: overlay.hidden,
          onBack: () => setOverlay(null),
          onOpenChat: (chatId, peerUid) => openChat(chatId, peerUid, false),
          onOpenProfile: (uid) => openProfile(uid, false)
        }
      ) : tab === "home" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        HomeScreen,
        {
          onOpenChat: openChat,
          onOpenProfile: (uid) => openProfile(uid, false),
          onOpenSearch: () => setOverlay({ type: "search" }),
          onOpenNotifications: () => setOverlay({ type: "notifications" }),
          onGoChats: () => setTab("chats"),
          onGoMusic: () => setTab("music")
        }
      ) : tab === "chats" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        ChatsScreen,
        {
          activeChat,
          onSelectChat: (chatId, peerUid, unlocked = true) => setActiveChat({ chatId, peerUid, unlocked }),
          onCloseChat: () => setActiveChat(null),
          onOpenSearch: () => setOverlay({ type: "search" }),
          onOpenProfile: (uid) => openProfile(uid, false),
          onOpenHiddenProfile: (uid) => openProfile(uid, true)
        }
      ) : tab === "music" ? /* @__PURE__ */ jsxRuntimeExports.jsx(MusicScreen, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(
        ProfileScreen,
        {
          uid: currentUid,
          onOpenChat: (chatId, peerUid) => openChat(chatId, peerUid, false),
          onOpenProfile: (uid) => openProfile(uid, false)
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(MusicMiniPlayer, {}),
      !(tab === "chats" && activeChat && !overlay) && /* @__PURE__ */ jsxRuntimeExports.jsx("nav", { className: "grid shrink-0 grid-cols-4 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md dark:border-[#24304A] dark:bg-[#0B0F1B]/95 md:hidden", children: navItems.map((item) => {
        const active = !overlay && tab === item.id;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => {
              setOverlay(null);
              setTab(item.id);
            },
            className: `relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${active ? "text-[#7C3AED] dark:text-[#60A5FA]" : "text-slate-500 dark:text-[#94A3B8]"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative", children: [
                item.icon,
                item.badge && item.badge > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "tabular-nums absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[9px] font-bold text-white", children: item.badge > 99 ? "99+" : item.badge }) : null
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.label })
            ]
          },
          item.id
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(FullPlayerModal, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ToastBanner, { toast, onDismiss: dismissToast })
  ] });
}
function ToastBanner({
  toast,
  onDismiss
}) {
  if (!toast) return null;
  const bg = toast.type === "error" ? "bg-[#EF4444]" : toast.type === "success" ? "bg-[#16A34A]" : "bg-[#1B253D] border border-[#24304A]";
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed left-1/2 top-4 z-[60] flex max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-white shadow-xl", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `flex items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-lg ${bg}`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: toast.message }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: onDismiss, "aria-label": "Dismiss toast", className: "opacity-80 hover:opacity-100", children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) })
  ] }) });
}
function App() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(OxmiProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(MusicProvider, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(AppShell, {}) }) });
}
clientExports.createRoot(document.getElementById("root")).render(
  /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.StrictMode, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(App, {}) })
);

/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-43e44e5a'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "robot-avatar.jpg",
    "revision": "68558fc8180b6440c0bf0c90514c5aa0"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "77dc3b1bad7421fe2671d9ac0c5d1044"
  }, {
    "url": "pwa-512x512.png",
    "revision": "00baecfa6fec9ea24b3119f4ee755f78"
  }, {
    "url": "pwa-192x192.png",
    "revision": "552329babdd22bf7b4d283a522b878ac"
  }, {
    "url": "index.html",
    "revision": "2f1ac3c852d4dcc49305adc4aca6dd45"
  }, {
    "url": "icon.svg",
    "revision": "6d41215d3a3b081749c2482b2ea3397f"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8d93623908d602661bc72527a346997e"
  }, {
    "url": "src/assets/images/robot_avatar_1798549392535.jpg",
    "revision": "68558fc8180b6440c0bf0c90514c5aa0"
  }, {
    "url": "src/assets/images/offai_icon_1798549393198.jpg",
    "revision": "d2626280d05379feb50657c470694268"
  }, {
    "url": "assets/purify.es-tjoRqKlB.js",
    "revision": null
  }, {
    "url": "assets/index.es-CyanVelt.js",
    "revision": null
  }, {
    "url": "assets/index-NJGvvWF8.css",
    "revision": null
  }, {
    "url": "assets/index-B4MV-l7l.js",
    "revision": null
  }, {
    "url": "assets/html2canvas-JH6L-vt8.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8d93623908d602661bc72527a346997e"
  }, {
    "url": "icon.svg",
    "revision": "6d41215d3a3b081749c2482b2ea3397f"
  }, {
    "url": "manifest.json",
    "revision": "f49f8af34a49584b8e46e4a0f047f4ba"
  }, {
    "url": "pwa-192x192.png",
    "revision": "552329babdd22bf7b4d283a522b878ac"
  }, {
    "url": "pwa-512x512.png",
    "revision": "00baecfa6fec9ea24b3119f4ee755f78"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "77dc3b1bad7421fe2671d9ac0c5d1044"
  }, {
    "url": "robot-avatar.jpg",
    "revision": "68558fc8180b6440c0bf0c90514c5aa0"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(({
    url
  }) => url.pathname.startsWith("/api/"), new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-stylesheets",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 16,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-webfonts",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 64,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));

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
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "3341627df65627bca0d9d4498692974d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "071c7f5e8270ea0c5bd913c273ede0ce"
  }, {
    "url": "pwa-192x192.png",
    "revision": "575e5a194ca9c91d9e5a5fee9291649b"
  }, {
    "url": "privacy-policy.html",
    "revision": "128d714c2f577bccfc070b1b3c3d973d"
  }, {
    "url": "playstore-icon-512x512.png",
    "revision": "df0f9726335cf6988bdec82adcf705f3"
  }, {
    "url": "playstore-feature-graphic-1024x500.png",
    "revision": "7e77c7ec513e63d53737150fc0f8dba5"
  }, {
    "url": "index.html",
    "revision": "8ea3fe7b5a08aff0b109427b229e5c3f"
  }, {
    "url": "icon.svg",
    "revision": "03be4848c6b195de83538931eb309fe5"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "da9f895bcd08d1718fdcdbe84d87a579"
  }, {
    "url": "src/assets/images/tournament_splash_bg_1796325025368.jpg",
    "revision": "137acb3d694b6d9276c030924bc4966c"
  }, {
    "url": "src/assets/images/portrait_zayn_1796630768223.jpg",
    "revision": "3322f3fc0e9ab3823477ddc47457f8f9"
  }, {
    "url": "src/assets/images/portrait_tiago_1796630767514.jpg",
    "revision": "b9a97d31b7e38dab203cd37fb2e5deb6"
  }, {
    "url": "src/assets/images/portrait_tariq_1796630769430.jpg",
    "revision": "ad59aa741d99dfec1f524c6a166b4950"
  }, {
    "url": "src/assets/images/portrait_taehyun_1796325025848.jpg",
    "revision": "538d9272c39b28e6b76ab8f49841d967"
  }, {
    "url": "src/assets/images/portrait_santiago_1796630768932.jpg",
    "revision": "8db8a0f555ee6e0a573399835c0688da"
  }, {
    "url": "src/assets/images/portrait_renji_1796325025903.jpg",
    "revision": "f065041a25fc451150dc261a5c846c34"
  }, {
    "url": "src/assets/images/portrait_mateus_1796325026523.jpg",
    "revision": "c8f49c74fc8c2fc2bb3513418e457b4e"
  }, {
    "url": "src/assets/images/portrait_kwame_1796630768765.jpg",
    "revision": "f932ad8c3623d708e76dc9e9ee3e3cce"
  }, {
    "url": "src/assets/images/portrait_kane_1796326740365.jpg",
    "revision": "c34d0774afd55b8cf6957fc29e8dd934"
  }, {
    "url": "src/assets/images/portrait_eltigre_1796325027008.jpg",
    "revision": "70659ce927f59b9fda389aca8192d964"
  }, {
    "url": "src/assets/images/portrait_arjun_1796630766821.jpg",
    "revision": "bf78660cd9019fdf80817902d56eee9f"
  }, {
    "url": "src/assets/images/portrait_akane_1796326740621.jpg",
    "revision": "907d0b59f099b3c4eeb88d169286edf5"
  }, {
    "url": "src/assets/images/iron_fist_icon_1796325025957.jpg",
    "revision": "eb3a5a68d9cb7e53202ffcc603f5f583"
  }, {
    "url": "assets/web-C7SRC01k.js",
    "revision": null
  }, {
    "url": "assets/web-B-Ms3sil.js",
    "revision": null
  }, {
    "url": "assets/index-DqYtau20.js",
    "revision": null
  }, {
    "url": "assets/index-BsyHTTwg.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "da9f895bcd08d1718fdcdbe84d87a579"
  }, {
    "url": "icon.svg",
    "revision": "03be4848c6b195de83538931eb309fe5"
  }, {
    "url": "privacy-policy.html",
    "revision": "128d714c2f577bccfc070b1b3c3d973d"
  }, {
    "url": "pwa-192x192.png",
    "revision": "575e5a194ca9c91d9e5a5fee9291649b"
  }, {
    "url": "pwa-512x512.png",
    "revision": "071c7f5e8270ea0c5bd913c273ede0ce"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "3341627df65627bca0d9d4498692974d"
  }, {
    "url": "manifest.webmanifest",
    "revision": "ada0301458d2ba429800f92f2c7fd442"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));

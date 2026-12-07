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
    "revision": "247b88fd68ee7c1cdea5bbee202e8a62"
  }, {
    "url": "pwa-512x512.png",
    "revision": "e80096240a5c4762d0c6b98c589fb0fc"
  }, {
    "url": "pwa-192x192.png",
    "revision": "9b9c4c2cf60c9b68a0a6d74d676b13e0"
  }, {
    "url": "privacy-policy.html",
    "revision": "128d714c2f577bccfc070b1b3c3d973d"
  }, {
    "url": "index.html",
    "revision": "440cd15480f7be69b67fdf5cf0243cf6"
  }, {
    "url": "icon.svg",
    "revision": "03be4848c6b195de83538931eb309fe5"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "43da4f8fca31a0014248b1ea7ab18d11"
  }, {
    "url": "src/assets/images/tournament_splash_bg_1796325025368.jpg",
    "revision": "83be5e3b71c3579ecaa863ff0f4dd718"
  }, {
    "url": "src/assets/images/portrait_zayn_1796630768223.jpg",
    "revision": "f2b658f9aee757852cf158652a992f51"
  }, {
    "url": "src/assets/images/portrait_tiago_1796630767514.jpg",
    "revision": "367ac58240aeaa49b108c1f1bbf5e0eb"
  }, {
    "url": "src/assets/images/portrait_tariq_1796630769430.jpg",
    "revision": "abc48fcc329a0df70c3a461788a6c657"
  }, {
    "url": "src/assets/images/portrait_taehyun_1796325025848.jpg",
    "revision": "444fccc47bbe2a006e8fbbcee691258a"
  }, {
    "url": "src/assets/images/portrait_santiago_1796630768932.jpg",
    "revision": "748cd8cd0f75a23a43a6891a6e00d60d"
  }, {
    "url": "src/assets/images/portrait_renji_1796325025903.jpg",
    "revision": "987219c9e741dffc3e16aed7b402c84e"
  }, {
    "url": "src/assets/images/portrait_mateus_1796325026523.jpg",
    "revision": "f0c690ed05483347f7de4f06f4aa7e07"
  }, {
    "url": "src/assets/images/portrait_kwame_1796630768765.jpg",
    "revision": "e45cc95b7f4a4a0e35ac1ba31a7b3db0"
  }, {
    "url": "src/assets/images/portrait_kane_1796326740365.jpg",
    "revision": "072a7b4db2596e0d653b2fa8295ae4c8"
  }, {
    "url": "src/assets/images/portrait_eltigre_1796325027008.jpg",
    "revision": "9ac2e305001643ffb7cb292b0fbbe08f"
  }, {
    "url": "src/assets/images/portrait_arjun_1796630766821.jpg",
    "revision": "4f9d0aec120d616fe7488cff21a7e691"
  }, {
    "url": "src/assets/images/portrait_akane_1796326740621.jpg",
    "revision": "a549ae0887caa4c134f64b8b90443705"
  }, {
    "url": "src/assets/images/iron_fist_icon_1796325025957.jpg",
    "revision": "0d685d544b1c51fd02cedb4168ca2840"
  }, {
    "url": "assets/web-sCl68HCP.js",
    "revision": null
  }, {
    "url": "assets/web-C0QbqiJX.js",
    "revision": null
  }, {
    "url": "assets/vendor-three-CiAb0S-c.js",
    "revision": null
  }, {
    "url": "assets/vendor-react-BT-pv7oj.js",
    "revision": null
  }, {
    "url": "assets/vendor-icons-CgIeH4gc.js",
    "revision": null
  }, {
    "url": "assets/vendor-firebase-DSUkNP6y.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-Dl_DZoUm.js",
    "revision": null
  }, {
    "url": "assets/index-CagJRwpe.js",
    "revision": null
  }, {
    "url": "assets/index-BsyHTTwg.css",
    "revision": null
  }, {
    "url": "assets/engine-CE7DvtUb.js",
    "revision": null
  }, {
    "url": "assets/UpgradeDojoModal-D177JGhn.js",
    "revision": null
  }, {
    "url": "assets/StoreModal-DRhlM-Op.js",
    "revision": null
  }, {
    "url": "assets/SettingsModal-CBJ4DzcO.js",
    "revision": null
  }, {
    "url": "assets/RewardsAchievementsModal-DJzgBtrV.js",
    "revision": null
  }, {
    "url": "assets/RewardedAdModal-OoluVWx2.js",
    "revision": null
  }, {
    "url": "assets/PrivacyPolicyModal-CUqnbaQP.js",
    "revision": null
  }, {
    "url": "assets/LuckyWheelModal-tYi0FMVh.js",
    "revision": null
  }, {
    "url": "assets/LeaderboardModal-Bdbs7E85.js",
    "revision": null
  }, {
    "url": "assets/FighterHUD-CW-9ZMLl.js",
    "revision": null
  }, {
    "url": "assets/CommandListModal-G8HaY2UA.js",
    "revision": null
  }, {
    "url": "assets/CharacterSelect-DH3i6gmO.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "43da4f8fca31a0014248b1ea7ab18d11"
  }, {
    "url": "icon.svg",
    "revision": "03be4848c6b195de83538931eb309fe5"
  }, {
    "url": "privacy-policy.html",
    "revision": "128d714c2f577bccfc070b1b3c3d973d"
  }, {
    "url": "pwa-192x192.png",
    "revision": "9b9c4c2cf60c9b68a0a6d74d676b13e0"
  }, {
    "url": "pwa-512x512.png",
    "revision": "e80096240a5c4762d0c6b98c589fb0fc"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "247b88fd68ee7c1cdea5bbee202e8a62"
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

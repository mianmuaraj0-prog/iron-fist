# Iron Fist III — Google Play Store Listing, ASO/SEO & Release Guide

## 1. Google Play Store Listing Copy

### App Title (≤ 30 characters)
`Iron Fist III: 3D Arena` *(23 chars)*

### Short Description (≤ 80 characters)
`52 3D martial artists, 100 story stages, skill trees & fair-play PvP combat.` *(78 chars)*

### Full App Description
Step into the ring in **Iron Fist III: 3D Fighting Arena**, a next-generation cross-platform martial arts fighting game inspired by classic tournament arcade fighters and built for responsive 60/120 FPS combat on mobile and desktop.

Choose from **52 realistic martial artists**—each sculpted with lifelike male and female anatomy, expressive faces, distinct fighting stances, unique combo chains, skill trees, and cinematic slow-motion Finishers.

**KEY FEATURES**
- **52 Realistic 3D Fighters & Unique Styles:** Master Mishima Karate, Taekwondo, Muay Thai, Boxing, Kung Fu, Capoeira, Judo, Krav Maga, Pencak Silat, Wrestling, and more with authentic multi-hit combo strings, launchers, low sweeps, counters, and unblockable throws.
- **100-Stage Escalating Story Campaign:** Battle from Stage 1 (**180 seconds**) through Stage 25 (**120s**), Stage 50 (**90s**), Stage 75 (**60s**), up to the Stage 100 Grandmaster showdown (**30 seconds**) with unique stage rewards.
- **14 Dynamic 3D World Arenas:** Fight across Rooftop Helipads, Moonlit Temples, Cyber Neon Cities, Underground Arenas, Snowy Peaks, Stadiums, Deserts, and Dojo Sanctuaries featuring collectible Gold, Gems, XP, and Spirit Pickups.
- **7 Complete Game Modes:** Story Mode (100 Stages), Career Mode, Arcade Cup Tournament, Endless Survival Waves, Fair-Play Ranked Mode, 2P Custom Versus, and Combo Training Lab.
- **Global Online Multiplayer & Social Hub:** Sign in with **Google**, **Facebook**, or **Guest Cloud Save** to sync progress across devices, add friends by Player ID, join Clans, climb global Leaderboards, duel in private WebRTC rooms, and communicate with live in-match Voice Chat.
- **Deep Fair-Play Progression & Battle Pass:** Earn Gold and Gems after every bout, upgrade Skill Trees, unlock costumes/gloves/auras, complete Daily & Weekly Missions, collect Achievements, and level up through seasonal Battle Pass tiers—with zero pay-to-win stats in Ranked Fair-Play mode.
- **Adaptive 60/120 FPS Performance:** Auto-tuning Low, Medium, and High graphics presets, full-screen zero-scroll responsive layout, customizable on-screen arcade touch pad, and keyboard/gamepad support.

Enter the arena, master every fighter's command list, and claim the Iron Fist Championship!

---

## 2. ASO & Search Keywords Strategy

### Primary Target Keywords
- `3D fighting game`
- `martial arts fighting game`
- `arcade tournament fighter`
- `realistic 3D combat game`
- `online PvP fighting game`
- `100 stage story fighter`

### Long-Tail & Secondary Keywords
- `karate taekwondo boxing muay thai 3D game`
- `combo air juggle fighting arena`
- `60fps 120fps low end android fighting game`
- `fair to play ranked fighting game`
- `cross platform multiplayer fighting game`
- `cloud save google login fighting game`

### Store Tags / Categories
- Primary Category: **Action → Fighting**
- Tags: `Fighting`, `3D`, `Martial Arts`, `Multiplayer`, `Arcade`, `Tournament`, `Offline & Online`

---

## 3. Feature Graphic Text (`store-assets/playstore-feature-graphic-1024x500.png`)
- **Primary Headline:** `IRON FIST III`
- **Subheadline:** `3D MARTIAL ARTS TOURNAMENT`
- **Callout Tagline:** `52 FIGHTERS · 100 STORY STAGES · ONLINE PVP & VOICE CHAT`

---

## 4. Screenshot Captions (Recommended 6 Landscape Captures, 1920x1080)
1. **52 Realistic Martial Artists:** *"Battle across 14 sculpted 3D arenas with lifelike anatomy, lighting, and cloth motion."*
2. **100-Stage Story Campaign:** *"Race the shrinking tournament clock from 180s to the 30s Stage 100 Grandmaster finale."*
3. **Deep Combos & Slow-Mo Finishers:** *"Chain unique combo routes, air juggles, parry counters, and cinematic Rage Finishers."*
4. **Online PvP, Clans & Voice Chat:** *"Challenge friends by Player ID, duel in private rooms, and climb global leaderboards."*
5. **Google Cloud Save & Progression:** *"Level up Skill Trees, unlock outfits, complete Battle Pass tiers, and sync across devices."*
6. **60/120 FPS Responsive Controls:** *"Full-screen zero-scroll arcade touch controls, keyboard, and gamepad support."*

---

## 5. Privacy Policy Summary (Also hosted at `/privacy-policy.html`)
**Effective Date:** December 16, 2026

- **Local & Cloud Save Data:** Preferences, unlocked fighters/cosmetics, Story Stage progress, and match stats save locally and sync to Firebase Authentication & Cloud Firestore when signed in with Google, Facebook, or Guest Cloud Save.
- **Online Multiplayer & Voice Chat:** Real-time PvP rooms and optional live Voice Chat operate over WebRTC signaled via Firestore; voice audio is never recorded or stored on servers.
- **Google AdMob:** Optional rewarded video ads and banners on Android use Google AdMob (Google LLC) subject to Google's Privacy Policy.
- **Support Contact:** `islifeknowlage@gmail.com`

---

## 6. Generating the Signed Android AAB & Release APK

On a local workstation with **JDK 17+** and **Android Studio / Android SDK (API 36)**:

1. **Configure Live AdMob IDs & Firebase Authorized Domains:**
   - Replace the test AdMob App ID in `android/gradle.properties` (`ADMOB_ANDROID_APP_ID=...`).
   - Ensure your production web/PWA hostnames are listed under **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.
2. **Generate Upload Keystore:**
   ```bash
   keytool -genkey -v -keystore android/release-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias ironfist3
   ```
3. **Configure Signing:**
   ```bash
   cp android/keystore.properties.example android/keystore.properties
   ```
4. **Build Signed AAB & Release APK:**
   ```bash
   npm install
   npm run android:aab   # Outputs android/app/build/outputs/bundle/release/app-release.aab
   npm run android:apk   # Outputs android/app/build/outputs/apk/release/app-release.apk
   ```
5. **Upload to Google Play Console:**
   - Upload `app-release.aab`, `store-assets/playstore-icon-512x512.png`, `store-assets/playstore-feature-graphic-1024x500.png`, and link your hosted `/privacy-policy.html` URL.

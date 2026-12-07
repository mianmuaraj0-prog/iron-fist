# Iron Fist III — Google Play Store Listing & Release Guide

## 1. Store Listing Copy

### App Title (≤ 30 characters)
`Iron Fist III: 3D Arena`

### Short Description (≤ 80 characters)
`Realistic 3D martial arts tournament fighting game with combos & air juggles.` *(79 chars)*

### Full App Description
Step into the arena in **Iron Fist III**, a fast-paced 3D martial arts fighting game built for precision strikers, combo specialists, and tournament competitors.

Choose from four realistic martial artists—each sculpted with authentic fighting stances, fluid combat animations, and distinct martial arts disciplines including Mishima-Style Karate, ITF Taekwondo, Capoeira, and Heavyweight Lucha Libre.

**KEY FEATURES**
- **Realistic 3D Martial Artists:** Detailed athletic proportions, high-resolution woven fabric and skin textures, smooth idle stances, natural footwork, and dynamic cloth and combat motion.
- **Deep Technical Combat System:** Chain light and heavy punches and kicks, execute 3D sidesteps to evade linear strikes, time high/low guards, launch rivals skyward for air juggles, and unleash devastating Rage Arts when your meter peaks.
- **Multiple Tournament Modes:**
  - **1P Arcade:** Battle adaptive CPU rivals across Easy, Normal, and Hard difficulties in Best-of-3 tournament rounds.
  - **Practice Lab:** Sharpen multi-hit combos, frame timing, and low sweeps with automatic health regeneration.
  - **2P Local Versus:** Connect a keyboard or external controller for head-to-head local play.
- **Ergonomic Mobile Touch Controls:** Responsive multi-touch virtual joystick with dedicated Guard, 3D Sidestep, Launcher, Sweep, and classic 4-button diamond combat layout.
- **Tuned for Every Android Device:** Auto-detecting Low, Medium, and High graphics presets, optional FPS readout, dynamic camera tracking, and offline local save progression tracking your Rank, Win Streak, Best Combo, and Arena Gold.

Enter the ring, master every command list, and claim the title of King of the Iron Arena!

---

## 2. Store Listing Keywords / Tags
- 3D fighting game
- martial arts tournament
- arcade fighter
- karate taekwondo capoeira combat
- offline fighting game
- combo air juggle arena
- realistic 3D martial artist

---

## 3. Feature Graphic Text (`store-assets/playstore-feature-graphic-1024x500.png`)
- **Primary Headline:** `IRON FIST III`
- **Subheadline:** `3D MARTIAL ARTS TOURNAMENT`
- **Callout Tagline:** `REALISTIC 3D COMBAT · AIR JUGGLES · 3D SIDESTEPS`

---

## 4. Screenshot Captions (Recommended 6 Landscape Captures, 1920x1080)
1. **3D Martial Arts Combat:** *"Step into moonlit temples and high-altitude arenas in cinematic 3D."*
2. **Chain Combos & Air Juggles:** *"Launch rivals skyward and link multi-hit aerial combos."*
3. **4 Distinct Fighting Styles:** *"Master Karate, Taekwondo, Capoeira, and Lucha Libre."*
4. **3D Sidestep & Guard Mechanics:** *"Evade heavy strikes in 3D space and punish openings with Counter Hits."*
5. **Responsive Touch Controls:** *"Precision virtual joystick and classic 4-button arcade layout."*
6. **Rage Arts & Tournament Rank:** *"Unleash Rage finishers, earn Arena Gold, and climb the ranks."*

---

## 5. Privacy Policy Content (Also hosted at `/privacy-policy.html`)
**Effective Date:** December 3, 2026

**1. Local Data Storage**
Iron Fist III stores your audio preferences, graphics quality settings, touch control options, match statistics, and earned Arena Gold locally on your device. No account registration is required, and we do not collect or transmit personal profiles to developer servers.

**2. Google AdMob Advertising**
The Android edition of Iron Fist III integrates Google AdMob (Google LLC) to serve banner and optional rewarded video advertisements. Google AdMob may collect your device Advertising ID (AAID), IP-derived approximate location, and ad interaction diagnostics in accordance with Google's Privacy Policy.

**3. User Controls & Opt-Out**
You can reset or opt out of personalized advertisements at any time in your Android settings under *Settings → Google → Ads*. You may erase all locally saved game progress inside the in-game Settings screen.

**4. Contact**
For privacy inquiries or Play Store support requests, contact: `islifeknowlage@gmail.com`.

---

## 6. Remaining Steps to Generate the Signed AAB & Release APK

Because this cloud workspace does not include the Android SDK (`ANDROID_HOME`) or Java JDK (`keytool`), run the final Android compilation steps on a local machine with **JDK 17+** and **Android Studio / Android SDK (API 36)** installed:

1. **Configure Live AdMob IDs:**
   - Replace the test AdMob App ID in `android/gradle.properties` (`ADMOB_ANDROID_APP_ID=...`).
   - Create `.env` from `.env.example` with your live `VITE_ADMOB_BANNER_ID`, `VITE_ADMOB_REWARDED_ID`, and `VITE_ADMOB_TEST_MODE="false"`.
2. **Generate Your Upload Signing Keystore:**
   ```bash
   keytool -genkey -v -keystore android/release-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias ironfist3
   ```
3. **Create Signing Config:**
   ```bash
   cp android/keystore.properties.example android/keystore.properties
   ```
   Edit `android/keystore.properties` with your keystore password, key alias, and key password.
4. **Build Signed AAB & Release APK:**
   ```bash
   npm install
   npm run android:aab   # Outputs android/app/build/outputs/bundle/release/app-release.aab
   npm run android:apk   # Outputs android/app/build/outputs/apk/release/app-release.apk
   ```
   Or run `bash scripts/build-android-release.sh`.
5. **Upload to Google Play Console:**
   - Upload `android/app/build/outputs/bundle/release/app-release.aab` to Play Console.
   - Upload `store-assets/playstore-icon-512x512.png` (App Icon) and `store-assets/playstore-feature-graphic-1024x500.png` (Feature Graphic).
   - Host `public/privacy-policy.html` on your public site URL and paste that URL into Play Console's App Content → Privacy Policy form.

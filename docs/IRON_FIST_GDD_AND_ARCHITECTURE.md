# Iron Fist III — Complete Game Design Document (GDD), Architecture & ASO/SEO Blueprint

## 1. Game Design Document (GDD) & ASO/SEO/Marketing Strategy

### Core Vision
**Iron Fist III** is a free-tier, cross-platform 3D martial arts fighter running natively in modern web browsers, installable as a PWA on iOS/macOS/Windows/Linux, and packaged for Android via Capacitor. Built for **60 FPS minimum and 120 FPS high-refresh displays**, it pairs crisp realistic PBR articulated 3D combat with **Fair-to-Play PvP** (all Ranked & Online matches normalize upgrade stats while allowing full expression of Skill Trees, attributes, and 100-Stage progression in PvE).

### Core Game Modes (7 Distinct Pillars)
1. **Story Mode (100 Stages)**: Five global chapters (`1–20`, `21–40`, `41–60`, `61–80`, `81–100`) featuring an accelerating countdown pressure curve:
   - Stage 1 = **180s** -> Stage 25 = **120s** -> Stage 50 = **90s** -> Stage 75 = **60s** -> Stage 100 = **30s** (piecewise linear interpolation).
   - Boss encounters every 10th stage and milestone fighter/cosmetic/skill-point unlocks at key stages (Stages 10, 20, 25, 35, 50, 65, 75, 85, 90, 100).
2. **Career Mode**: Single-bout progression across difficulty tiers (`easy`, `normal`, `hard`) awarding Gold, Gems, Rank Points, Fighter Mastery XP, and Player Level XP.
3. **Tournament Mode**: Multi-stage Championship Cups (`World Iron Open`, `Grand Slam Circuit`, `Apex Invitational`).
4. **Survival Mode**: Endless wave gauntlet with HP recovery carryover, escalating opponent stats, and continuous stage rotation.
5. **Ranked Mode**: Fair-Play stat-normalized competitive ladder (`fairPlayNormalized = true`) tracking MMR (`rankedMmr`), Wins, and Losses.
6. **Custom Match Mode**: Local `vs CPU` or `Local 2P` keyboard duel, plus `Online Room` & `Team Battle (2v2 / 3v3)` via Multiplayer Hub.
7. **Training Mode**: Infinite timer (`∞`) practice lab with auto-regenerating training dummy HP and combo/frame experimentation.

### ASO & SEO Strategy
- **Primary Store Title**: `Iron Fist III — 3D Martial Arts` (30 chars max App Store / Play Store sweet spot).
- **High-Intent Keywords**: `3d fighting game`, `martial arts tournament`, `120 fps fighting game`, `tekken style mobile game`, `online 1v1 fighting`, `fair play pvp fighter`, `story mode fighting 100 stages`, `kung fu karate mma 3d game`.
- **Short Store Description**: `52 global 3D fighters, 100 dynamic-clock stages, Skill Trees, Battle Pass & live 120 FPS WebRTC PvP with Voice Chat!`
- **Viral Growth Loop**:
  - **YouTube Shorts / Long-Form**: Daily combo tutorials per fighting style (`Wing Chun`, `Capoeira`, `Silat`, `Krav Maga`), Stage 100 (`30s` clock) no-damage speedruns, and Top Clan Tournament highlights.
  - **TikTok Strategy**: Split-screen "Real Martial Art vs Iron Fist III 3D Finisher" hooks, sub-15s Rage Finisher slow-mo edits, and Player ID (`IF-XXXXXX`) challenge callouts for viewer 1v1 rooms.

---

## 2. Development Roadmap

- **Phase 1 — Foundation & Core 3D Engine (Live)**: Three.js PBR procedural textures, 60/120 FPS loop, directional shadows, hit-stop, hit-sparks, slow-mo KO cinematics, and Capacitor/PWA shell.
- **Phase 2 — 100-Stage Saga, 52 Fighters & 14 Biomes (Live)**: Piecewise linear countdown clock (`180s -> 30s`), 4 added biomes (`Mountain`, `Snow`, `Underground`, `Futuristic`), 40 additional original global martial artists with per-fighter Skill Trees.
- **Phase 3 — Live Multiplayer, Social & Auth (Live)**: Google, Facebook & Guest sign-in, Cloud Save cross-device merge, Player ID (`IF-XXXXXX`) search, Friend Requests, Clans + Clan Chat, Global Chat, and WebRTC P2P Match Rooms + Voice Chat.
- **Phase 4 — Seasons & Live Ops (Live & Ongoing)**: Season 1 Iron Crown Battle Pass, Weekly Missions, Daily Missions, Special Events, and fair-play Ranked MMR ladders.

---

## 3. Database Structure (Firebase Firestore)

All rules live in `/firestore.rules` and are validated against `/firebase-blueprint.json`:
- `/users/{uid}` (Private owner-only doc):
  - Full `SaveData` JSON (`playerId`, `coins`, `gems`, `points`, `skillPoints`, `storyStageCleared`, `bestSurvivalWave`, `rankedMmr`, `battlePassXp`, `battlePassPremium`, `unlockedFighters`, `unlockedStages`, `unlockedCosmetics`, `fighterSkillNodes`, `lastUpdated`).
- `/leaderboard/{uid}` (Authenticated read, owner write):
  - `displayName`, `rankTitle`, `favoriteFighterId`, `wins`, `points`, `level`, `powerRating`, `rankedMmr`.
- `/publicProfiles/{uid}` (Authenticated read, owner write):
  - `playerId` (`IF-XXXXXX`), `displayName`, `rankTitle`, `level`, `wins`, `rankedMmr`, `favoriteFighterId`, `clanId`, `clanTag`.
- `/friendRequests/{reqId}` (Participant read/update/delete):
  - `fromUid`, `fromPlayerId`, `fromName`, `toUid`, `toPlayerId`, `toName`, `status` (`pending | accepted | declined`).
- `/clans/{clanId}`, `/clans/{clanId}/members/{uid}`, `/clans/{clanId}/messages/{msgId}`:
  - Clan metadata, member rosters, and real-time alliance chat.
- `/globalChat/{msgId}`:
  - Bounded lobby messages (`<= 240` chars, server timestamps).
- `/rooms/{roomId}`, `/rooms/{roomId}/messages/{msgId}`, `/rooms/{roomId}/signals/{sigId}`:
  - Real-time match lobbies (`1v1` & `teamBattle`), room chat, and WebRTC SDP/ICE signaling.

---

## 4. Firebase Backend Architecture

- **Zero Server Cost on Free Spark Plan**: Client-authenticated Firestore queries + WebRTC P2P DataChannels/Audio eliminate paid dedicated relay servers while preventing cross-user tampering via strict Eight-Pillars Firestore security rules.
- **Cross-Platform Auth**: Google Sign-In (`GoogleAuthProvider`), Facebook Sign-In (`FacebookAuthProvider`), and instant Guest Play (`signInAnonymously`).
- **Offline-First + Cloud Conflict Resolution**: `localStorage` (`iron_fist_3_save_v4`) writes instantaneously at 0ms latency; `mergeCloudSave()` merges unlocked fighters, stages, cosmetics, Skill Tree nodes, max progression milestones, and timestamped currency on login.

---

## 5. Unity 3D Project Structure (Cross-Platform Native Mirror)

For teams porting the WebGL/Three.js client logic into a companion Unity 6 URP project targeting Android/iOS/PC consoles:
```
Assets/
  _Project/
    Scripts/
      Core/          # GameLoopManager (60/120Hz Application.targetFrameRate), SaveMergeService
      Combat/        # FighterController, HitboxFrameData, ParryCounterSystem, RageFinisher
      Progression/   # StoryLadder100SO, CountdownCurve (180s->30s), SkillTreeGraph, BattlePassS1
      Network/       # FirebaseAuthBridge, FirestoreMatchmaker, WebRTCDataChannelBridge, VoiceChat
      UI/            # SafeAreaHUD, ClampedHealthBars, ResponsiveGridDock
    Art/
      Fighters/      # 52 Modular Humanoid PBR Rigs + Style Animations
      Arenas/        # 14 Baked Lighting Scenes (Stadium, Mountain, Snow, Underground, Futuristic...)
    Audio/           # FMOD/AudioMixer Dynamic Stage Stems & Foley
```

---

## 6. UI/UX Wireframes

- **Viewport Lock (`100dvh`, `overflow-x-hidden`)**: Zero horizontal scrollbars across 360px portrait phones, iPads, 1366px laptops, and 4K monitors.
- **Title Hub**: Top-left Metallic Emblem + Player Card (`LV`, `Rank`, `IF-XXXXXX`, `Gold`, `Gems`, `MMR`, `Story X/100`) · Top-right Utility Bar (`Online & Login`, `Store`, `Skills & Dojo`, `Spin`, `Rankings`, `Battle Pass`, `Move List`, `Settings`, `Mute`) · Bottom 7-Mode Grid + Primary Play CTA.
- **Character & Arena Select**: Top Biome Filter + 14-Stage Strip · Desktop P1/CPU Spotlight Cards · Region-Filtered Searchable 52-Fighter Grid · Rage Start Toggle & Fight CTA.
- **Live Match HUD**: Skewed Dual Health & Rage Meters · Dynamic Center Clock (Red pulse `<10s`, `∞` Training) · Inline Touch Pause & WebRTC Voice Mic Toggle · Clamp-Responsive Touch Controls (`>=44px` hit targets).

---

## 7. Multiplayer Architecture

- **Matchmaking & Room Discovery**: Players host public lobbies or private 6-character Room Code sessions (`1v1` or `2v2/3v3 Team Battle`) in `/rooms/{roomId}`.
- **WebRTC Signaling**: `WebRtcSessionManager` exchanges SDP `offer`/`answer` and trickle `ice` candidates over `/rooms/{roomId}/signals`.
- **Sub-Frame State & Input Sync**:
  - **Host (P1)** runs authoritative combat physics/hit-detection and broadcasts compact `NetCombatFrame` snapshots (`x, y, z, vx, vy, hp, rageMeter, moveId, moveTimer, phase`) at 30Hz over an unreliable/unordered `RTCDataChannel`.
  - **Guest (P2)** transmits movement axes and combat button packets (`{ type: 'move' | 'action' }`) to the Host, ensuring responsive controls without split-brain KO desync.
- **Integrated Voice Chat**: Optional push-to-enable microphone `MediaStream` attached to the live `RTCPeerConnection` with mid-match HUD mute toggle.

---

## 8. Character Roster (52 Original Global Fighters)

- **East Asia (12)**: Renji Kazama (Japan), Taehyun Baek (South Korea), Akane Hayate (Japan), Ryuichi Takeda (Japan), Mei-Ling Zhou (China), Haruto Kurosawa (Japan), Jin-Woo Kang (Korea), Liang Chen (Taiwan), Sora Takahashi (Japan), Min-Seo Yoon (Korea), Bao-Zhi Wu (Hong Kong), Kenji Morita (Japan).
- **South Asia (10)**: Arjun Verma (India), Veeresh Rathore (India), Vikramjit Gill (India), Devika Nair (India), Kabir Qureshi (Pakistan), Rohan Deshmukh (India), Ananya Sen (India), Farhan Siddiqui (Bangladesh), Zorawar Sandhu (India), Meera Krishnan (India).
- **Europe (10)**: Kane Vance (UK), Viktor Volkov (Eastern Europe), Elena Novak (Czechia), Lukas Lindqvist (Sweden), Matteo Conti (Italy), Chloe Dubois (France), Stefan Weber (Germany), Nikolai Petrov (Bulgaria), Astrid Solberg (Norway), Dmitri Orlov (Ukraine).
- **Americas (10)**: Mateus Silva (Brazil), Tiago Costa (Brazil), Zayn Mercer (USA), Santiago Morales (Spain/LatAm), El Tigre Rojas (Mexico), Marcus Holloway (USA), Camila Vargas (Colombia), Diego Mendoza (Argentina), Jade Moreau (Canada), Rafael Teixeira (Brazil).
- **Middle East & Africa (10)**: Tariq Al-Mansoor (Egypt), Kwame Mensah (Ghana), Nadia Al-Harbi (Jordan), Kofi Boateng (Ghana), Layla Haddad (Morocco), Amara Okafor (Nigeria), Omar Al-Farsi (Oman), Zuri Diallo (Senegal), Samir Haddad (Tunisia), Thabo Ndlovu (South Africa).

---

## 9. Economy System (Fair-to-Play)

- **Currencies**:
  - **Arena Gold (`coins`)**: Earned every match, pickups, Daily Check-In, Missions, Lucky Wheel; unlocks fighters, stages, gear, and Dojo attributes (`Lv 1–10`).
  - **Premium Gems (`gems`)**: Earned through Story Clears, Level Ups, Achievements, Events, Missions, and Stage Gem Pickups; unlocks Battle Pass Premium (`25 Gems`) and fast-track cosmetics/boosters.
  - **Rank Points (`points`)**: Competitive currency convertible to Gold or usable directly in the Store.
  - **Skill Points (`skillPoints`)**: Earned via Level-Ups, Story Stages, Battle Pass, and Weekly Missions to unlock 12-node per-fighter Skill Trees across `Strike`, `Guard`, `Agility`, and `Spirit`.
- **Fair-Play Integrity**: Ranked PvP and Online Rooms enforce `fairPlayNormalized = true` (every fighter competes on balanced base stats regardless of PvE upgrade/Skill Tree investment; purchases provide cosmetics and PvE variety only).

---

## 10. Full Source Code Plan

- `src/game/fighters.ts` — 52 fighter profiles, move lists, 14 arena configs, `getStageCountdownSeconds()`, `STORY_STAGES_100`, `TOURNAMENTS`.
- `src/game/arena.ts` & `src/game/textures.ts` — Procedural PBR textures & 14 distinct 3D world stages.
- `src/game/models.ts` — Articulated human 3D rigs with equipped skins, masks, gloves, hairstyles, accessories, and combat VFX trails.
- `src/game/engine.ts` — 60/120 FPS Three.js combat simulation, hitboxes, parries, juggles, slow-mo finishers, survival waves, and WebRTC netcode hooks.
- `src/game/catalog.ts` — Cosmetic catalog, Skill Tree DAG (`12 nodes`), Battle Pass S1 (`15 tiers`), Daily/Weekly Missions, Currency Exchange.
- `src/game/storage.ts` — Versioned `localStorage` persistence, `computeFighterCombatStats()`, `mergeCloudSave()`, and progression evaluators.
- `src/game/leaderboard.ts` & `src/game/multiplayer.ts` — Google/Facebook/Guest auth, Cloud Save, Player ID discovery, Friends, Clans, Global/Room Chat, and `WebRtcSessionManager`.
- `src/components/*` — Lazy-loaded responsive UI screens (`TitleScreen`, `CharacterSelect`, `FighterHUD`, `StageLadderModal`, `SocialMultiplayerModal`, `StoreModal`, `UpgradeDojoModal`, `RewardsAchievementsModal`, `LeaderboardModal`, `SettingsModal`).

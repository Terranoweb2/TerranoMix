# TerranoMix - Roadmap de Développement

## État Actuel (MVP v0.1.0)

### Fonctionnalités Implémentées
- [x] Interface professionnelle sombre (React + Vite + TypeScript)
- [x] Layout : Header, Sidebar, Canvas, Inspector, ControlBar
- [x] Gestion des scènes (création, sélection)
- [x] Gestion des sources (webcam, vidéo, image, écran, couleur, navigateur)
- [x] Canvas vidéo avec drag-and-drop et resize
- [x] Transitions basiques (Cut, Fade, Wipe, Slide, Zoom)
- [x] Mixeur audio avec VU meters
- [x] Boutons Record/Go Live (UI)
- [x] Backend Node.js avec Socket.io
- [x] Build Electron Windows

---

## Phase 2 : Fonctionnalités Core (Priorité Haute)

### 2.1 Streaming Réel vers Plateformes
**Durée estimée : 3-5 jours**

```
Fichiers à créer/modifier :
- backend/src/services/ffmpeg.ts       # Service FFmpeg pour encodage
- backend/src/services/rtmp.ts         # Gestion connexions RTMP
- frontend/src/components/streaming/StreamSettings.tsx
- frontend/src/components/streaming/StreamStatus.tsx
```

**Tâches :**
- [ ] Intégrer FFmpeg pour encodage H.264/AAC
- [ ] Implémenter connexion RTMP vers YouTube/Twitch
- [ ] Ajouter configuration bitrate/résolution
- [ ] Afficher stats temps réel (bitrate, dropped frames, latence)
- [ ] Gestion multi-destinations (streaming simultané)

### 2.2 Enregistrement Local
**Durée estimée : 2-3 jours**

```
Fichiers à créer/modifier :
- backend/src/services/recorder.ts
- frontend/src/components/recording/RecordingSettings.tsx
- frontend/src/components/recording/RecordingStatus.tsx
```

**Tâches :**
- [ ] Enregistrement MP4/MKV via MediaRecorder API
- [ ] Sélection dossier de destination
- [ ] Choix format et qualité
- [ ] Affichage durée et taille fichier
- [ ] Enregistrement ISO (sources individuelles)

### 2.3 Capture d'Écran Avancée
**Durée estimée : 2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/sources/ScreenCapture.tsx
- frontend/src/hooks/useScreenCapture.ts
```

**Tâches :**
- [ ] Liste des écrans/fenêtres disponibles (via Electron desktopCapturer)
- [ ] Preview avant sélection
- [ ] Capture audio système (Windows)
- [ ] Option curseur visible/invisible

### 2.4 Transitions Animées
**Durée estimée : 2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/transitions/TransitionPreview.tsx
- frontend/src/utils/transitions.ts
- frontend/src/components/canvas/TransitionLayer.tsx
```

**Tâches :**
- [ ] Animations CSS/WebGL pour transitions
- [ ] Preview en temps réel des transitions
- [ ] Stingers personnalisés (vidéo avec alpha)
- [ ] Ajout transitions : Iris, Push, Cube 3D

---

## Phase 3 : Titrage et Overlays

### 3.1 Système de Titres (Lower Thirds)
**Durée estimée : 3-4 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/titles/TitleEditor.tsx
- frontend/src/components/titles/TitlePresets.tsx
- frontend/src/components/titles/LowerThird.tsx
- frontend/src/stores/titlesStore.ts
```

**Tâches :**
- [ ] Éditeur de titres avec preview temps réel
- [ ] Templates prédéfinis (news, sports, gaming)
- [ ] Personnalisation : police, couleurs, ombres
- [ ] Animations entrée/sortie (slide, fade, scale)
- [ ] Variables dynamiques (heure, date, compteur)

### 3.2 Ticker/Crawl
**Durée estimée : 1-2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/titles/Ticker.tsx
```

**Tâches :**
- [ ] Texte défilant horizontal
- [ ] Vitesse configurable
- [ ] Support multi-lignes
- [ ] Import depuis fichier texte

### 3.3 Overlays et Logos
**Durée estimée : 1 jour**

```
Fichiers à créer/modifier :
- frontend/src/components/overlays/LogoOverlay.tsx
- frontend/src/components/overlays/WatermarkManager.tsx
```

**Tâches :**
- [ ] Ajout logos/watermarks avec positionnement
- [ ] Opacité et taille ajustables
- [ ] Support PNG avec transparence

---

## Phase 4 : Audio Professionnel

### 4.1 Mixeur Audio Avancé
**Durée estimée : 3 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/audio/AdvancedMixer.tsx
- frontend/src/components/audio/ChannelStrip.tsx
- frontend/src/components/audio/AudioEffects.tsx
- frontend/src/hooks/useWebAudio.ts
```

**Tâches :**
- [ ] Égaliseur paramétrique (5 bandes)
- [ ] Compresseur avec visualisation
- [ ] Noise gate
- [ ] Délai de synchronisation par source
- [ ] Pan stéréo
- [ ] Monitoring séparé

### 4.2 Audio Routing
**Durée estimée : 2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/audio/AudioRouter.tsx
- frontend/src/components/audio/DeviceSelector.tsx
```

**Tâches :**
- [ ] Sélection entrées/sorties audio
- [ ] Routing flexible (source → bus → output)
- [ ] Support multi-carte son

---

## Phase 5 : Appels Vidéo Distants

### 5.1 WebRTC Guests
**Durée estimée : 4-5 jours**

```
Fichiers à créer/modifier :
- backend/src/services/webrtc.ts
- backend/src/services/signaling.ts
- frontend/src/components/guests/GuestPanel.tsx
- frontend/src/components/guests/GuestInvite.tsx
- frontend/src/components/guests/GuestView.tsx
```

**Tâches :**
- [ ] Serveur signaling WebRTC
- [ ] Génération liens d'invitation
- [ ] Vue invité avec prompteur
- [ ] Support jusqu'à 4 invités simultanés
- [ ] Contrôles individuels (mute, volume)
- [ ] Layout automatique (grid, côte-à-côte)

### 5.2 Intégration Zoom/Teams (optionnel)
**Durée estimée : 3-4 jours**

**Tâches :**
- [ ] Capture flux Zoom via NDI ou virtual camera
- [ ] Intégration API Teams (si disponible)

---

## Phase 6 : NDI Support

### 6.1 NDI Receive
**Durée estimée : 2-3 jours**

```
Fichiers à créer/modifier :
- backend/src/services/ndi.ts
- frontend/src/components/sources/NDISource.tsx
- frontend/src/components/sources/NDIDiscovery.tsx
```

**Tâches :**
- [ ] Découverte sources NDI sur réseau
- [ ] Réception flux NDI comme source
- [ ] Configuration bande passante

### 6.2 NDI Send
**Durée estimée : 1-2 jours**

**Tâches :**
- [ ] Envoi sortie programme via NDI
- [ ] Envoi sources individuelles

---

## Phase 7 : Contrôle et Automation

### 7.1 Raccourcis Clavier
**Durée estimée : 2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/settings/HotkeyManager.tsx
- frontend/src/stores/hotkeyStore.ts
- frontend/src/hooks/useHotkeys.ts
```

**Tâches :**
- [ ] Assignation raccourcis personnalisés
- [ ] Profils de raccourcis (Gaming, Broadcast, Sports)
- [ ] Affichage raccourcis au survol
- [ ] Command palette (Ctrl+K)

### 7.2 Contrôleur Web Tactile
**Durée estimée : 3-4 jours**

```
Fichiers à créer/modifier :
- frontend/src/pages/TouchController.tsx
- frontend/src/components/controller/ControlButton.tsx
- frontend/src/components/controller/ControlSlider.tsx
```

**Tâches :**
- [ ] Interface responsive pour tablettes
- [ ] Boutons personnalisables (scènes, transitions, sources)
- [ ] Sliders pour audio
- [ ] Synchronisation temps réel via WebSocket
- [ ] QR code pour connexion rapide

### 7.3 Scripting API
**Durée estimée : 3-4 jours**

```
Fichiers à créer/modifier :
- backend/src/services/scripting.ts
- frontend/src/components/scripting/ScriptEditor.tsx
- docs/api-reference.md
```

**Tâches :**
- [ ] API JavaScript pour contrôle programmatique
- [ ] Éditeur de scripts intégré
- [ ] Événements (onSceneChange, onStreamStart, etc.)
- [ ] Timers et déclencheurs

---

## Phase 8 : Outils Pro

### 8.1 Correction Couleur
**Durée estimée : 3 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/color/ColorCorrection.tsx
- frontend/src/components/color/ColorWheels.tsx
- frontend/src/components/color/Scopes.tsx
```

**Tâches :**
- [ ] Roues de couleur (Lift/Gamma/Gain)
- [ ] Histogramme RGB
- [ ] Waveform monitor
- [ ] Vectorscope
- [ ] LUTs personnalisées

### 8.2 Chroma Key Avancé
**Durée estimée : 2 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/effects/ChromaKey.tsx
- frontend/src/shaders/chromakey.glsl
```

**Tâches :**
- [ ] Sélection couleur par pipette
- [ ] Ajustement tolérance/douceur
- [ ] Suppression des reflets verts
- [ ] Remplacement fond virtuel

### 8.3 Instant Replay
**Durée estimée : 4-5 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/replay/ReplayController.tsx
- frontend/src/components/replay/ReplayTimeline.tsx
- backend/src/services/replayBuffer.ts
```

**Tâches :**
- [ ] Buffer circulaire des dernières X secondes
- [ ] Contrôles Mark In/Out
- [ ] Lecture ralentie (0.25x - 1x)
- [ ] Support multi-caméras

---

## Phase 9 : Social et Communauté

### 9.1 Intégration Chat (TerranoSocial)
**Durée estimée : 3-4 jours**

```
Fichiers à créer/modifier :
- frontend/src/components/social/ChatWidget.tsx
- frontend/src/components/social/ChatOverlay.tsx
- backend/src/services/youtube-chat.ts
- backend/src/services/twitch-chat.ts
```

**Tâches :**
- [ ] Connexion API YouTube/Twitch chat
- [ ] Affichage messages en overlay
- [ ] Modération intégrée
- [ ] Alertes donations/follows

### 9.2 Analytics Dashboard
**Durée estimée : 2-3 jours**

```
Fichiers à créer/modifier :
- frontend/src/pages/Analytics.tsx
- frontend/src/components/analytics/ViewerChart.tsx
```

**Tâches :**
- [ ] Statistiques viewers temps réel
- [ ] Historique des streams
- [ ] Métriques techniques (bitrate moyen, drops)

---

## Phase 10 : Cloud et Collaboration

### 10.1 Sauvegarde Cloud
**Durée estimée : 2-3 jours**

```
Fichiers à créer/modifier :
- backend/src/services/cloud-sync.ts
- frontend/src/components/settings/CloudSync.tsx
```

**Tâches :**
- [ ] Synchronisation projets (Supabase/Firebase)
- [ ] Versioning des configurations
- [ ] Restauration de projets

### 10.2 Mode Collaboratif
**Durée estimée : 4-5 jours**

```
Fichiers à créer/modifier :
- backend/src/services/collaboration.ts
- frontend/src/components/collab/UserCursors.tsx
- frontend/src/components/collab/CollabChat.tsx
```

**Tâches :**
- [ ] Multi-utilisateurs sur même projet
- [ ] Curseurs distants visibles
- [ ] Chat intégré équipe
- [ ] Permissions (admin, opérateur, viewer)

---

## Priorités Recommandées

### Sprint 1 (Semaines 1-2)
1. **Streaming Réel** - Fonctionnalité la plus demandée
2. **Enregistrement Local** - Essentiel pour tout utilisateur
3. **Capture d'Écran** - Amélioration source existante

### Sprint 2 (Semaines 3-4)
4. **Système de Titres** - Différenciateur clé
5. **Raccourcis Clavier** - UX critique
6. **Mixeur Audio Avancé** - Qualité pro

### Sprint 3 (Semaines 5-6)
7. **WebRTC Guests** - Fonctionnalité unique
8. **Contrôleur Tactile** - Flexibilité
9. **Correction Couleur** - Outils pro

### Sprint 4 (Semaines 7-8)
10. **NDI Support** - Interopérabilité
11. **Chroma Key** - Production vidéo
12. **Intégration Chat** - Engagement viewers

---

## Architecture Technique Suggérée

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (Electron/React)                │
├─────────────────────────────────────────────────────────────┤
│  Components    │  Stores (Zustand)  │  Hooks               │
│  - Canvas      │  - appStore        │  - useWebRTC         │
│  - Audio       │  - audioStore      │  - useFFmpeg         │
│  - Titles      │  - streamStore     │  - useNDI            │
│  - Social      │  - titlesStore     │  - useHotkeys        │
└────────────────┴───────────────────┴──────────────────────┘
                              │
                              │ WebSocket / IPC
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     BACKEND (Node.js)                        │
├─────────────────────────────────────────────────────────────┤
│  Services                                                    │
│  - FFmpegService    (encodage, streaming RTMP)              │
│  - WebRTCService    (appels invités)                        │
│  - NDIService       (découverte, send/receive)              │
│  - RecorderService  (enregistrement local)                  │
│  - ChatService      (YouTube, Twitch, custom)               │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     EXTERNAL SERVICES                        │
├─────────────────────────────────────────────────────────────┤
│  - YouTube/Twitch/Facebook (RTMP)                           │
│  - Supabase (auth, database, storage)                       │
│  - STUN/TURN servers (WebRTC)                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Estimation Globale

| Phase | Fonctionnalités | Durée Estimée |
|-------|----------------|---------------|
| 2 | Core (Streaming, Recording, Screen) | 9-12 jours |
| 3 | Titrage et Overlays | 5-7 jours |
| 4 | Audio Pro | 5-6 jours |
| 5 | Appels Vidéo | 7-9 jours |
| 6 | NDI | 3-5 jours |
| 7 | Contrôle/Automation | 8-10 jours |
| 8 | Outils Pro | 9-13 jours |
| 9 | Social | 5-7 jours |
| 10 | Cloud/Collab | 6-8 jours |

**Total estimé : 57-77 jours de développement**

---

## Prochaine Étape Immédiate

Commencer par **Phase 2.1 : Streaming Réel** car c'est la fonctionnalité fondamentale d'un logiciel de production vidéo en direct.

# 🎥 Optimisation du Streaming TerranoMix

## Problème Actuel

**Symptômes:**
- Images qui balancent (saccades)
- Instabilité du lecteur
- Ralentissements et crashes

**Cause Principale:**
Paramètres de streaming inadaptés au temps réel et aux capacités du serveur VPS.

---

## 🔍 Analyse des Paramètres Actuels

### Configuration Par Défaut (Problématique)
```typescript
const DEFAULT_STREAM_CONFIG = {
  width: 1920,        // ❌ Trop élevé pour streaming temps réel
  height: 1080,       // ❌ Full HD demande beaucoup de ressources
  fps: 30,            // ✅ OK
  videoBitrate: 4500, // ❌ Trop élevé, peut saturer la connexion
  audioBitrate: 160,  // ✅ OK
  preset: 'veryfast', // ⚠️ Peut être trop lent pour temps réel
  keyframeInterval: 2 // ✅ OK
};
```

### Problèmes Identifiés

1. **Résolution Trop Élevée (1920x1080)**
   - Encoding gourmand en CPU
   - Bande passante importante
   - Latence accrue

2. **Bitrate Video Trop Élevé (4500kbps)**
   - Peut saturer l'upload du VPS
   - Buffer overflow possible
   - Frames droppées

3. **Preset 'veryfast' Insuffisant**
   - Pour streaming temps réel, besoin de 'ultrafast'
   - Compromis qualité/performance

4. **Manque de Paramètres CBR**
   - Pas de constant bitrate
   - Variations causent instabilité

---

## ✅ Solutions Recommandées

### Configuration Optimisée Pour Streaming

```typescript
// Profil STABLE - 720p 30fps
const OPTIMIZED_STREAM_CONFIG = {
  width: 1280,          // 720p - excellent compromis
  height: 720,
  fps: 30,
  videoBitrate: 2500,   // Stable pour la plupart des connexions
  audioBitrate: 128,    // Suffisant pour voix/musique
  preset: 'ultrafast',  // Priorité à la vitesse
  keyframeInterval: 2   // Keyframe toutes les 2 secondes
};

// Profil PERFORMANCE - 480p 30fps (pour VPS limité)
const PERFORMANCE_STREAM_CONFIG = {
  width: 854,           // 480p - très stable
  height: 480,
  fps: 30,
  videoBitrate: 1500,   // Très stable
  audioBitrate: 96,
  preset: 'ultrafast',
  keyframeInterval: 2
};

// Profil QUALITE - 1080p 30fps (serveur puissant uniquement)
const QUALITY_STREAM_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 30,
  videoBitrate: 3500,   // Réduit vs 4500
  audioBitrate: 160,
  preset: 'fast',       // Plus lent mais meilleure qualité
  keyframeInterval: 2
};
```

### Paramètres FFmpeg Optimisés

```bash
# Ajouts recommandés pour stabilité:

# 1. Constant Bitrate (CBR)
-b:v 2500k
-minrate 2500k
-maxrate 2500k
-bufsize 5000k

# 2. Thread optimization
-threads 4

# 3. Tune for streaming
-tune zerolatency

# 4. Pixel format
-pix_fmt yuv420p

# 5. Rate control
-rc:v vbr_hq
-crf 23

# 6. GOP (Group of Pictures)
-g 60              # Keyframe every 2s at 30fps
-keyint_min 60
-sc_threshold 0    # Disable scene detection

# 7. Audio sync
-async 1
-vsync 1
```

---

## 🛠️ Modifications à Appliquer

### 1. Modifier le Fichier de Configuration

**Fichier:** `backend/src/services/ffmpeg.ts`

**Changements:**

```typescript
// Ligne 38-46: Remplacer par
const DEFAULT_STREAM_CONFIG: Partial<StreamConfig> = {
  width: 1280,          // ✅ 720p stable
  height: 720,
  fps: 30,
  videoBitrate: 2500,   // ✅ Réduit de 4500
  audioBitrate: 128,    // ✅ Réduit de 160
  preset: 'ultrafast',  // ✅ Changé de 'veryfast'
  keyframeInterval: 2,
};
```

### 2. Ajouter Paramètres de Stabilité

**Dans la fonction `startStreaming` (ligne ~146-174), ajouter:**

```typescript
// Après '-preset', fullConfig.preset,
'-tune', 'zerolatency',        // Optimisation temps réel
'-threads', '4',                // Limiter threads CPU
'-pix_fmt', 'yuv420p',         // Format compatible
```

**Pour le bitrate (ligne ~150-152), remplacer par:**

```typescript
// CBR pour stabilité
'-b:v', `${fullConfig.videoBitrate}k`,
'-minrate', `${fullConfig.videoBitrate}k`,
'-maxrate', `${fullConfig.videoBitrate}k`,
'-bufsize', `${fullConfig.videoBitrate * 2}k`,
```

**Ajouter contrôle GOP:**

```typescript
// Après keyint_min
'-sc_threshold', '0',          // Désactive détection scène
'-profile:v', 'main',          // Profil H.264 compatible
'-level', '4.0',               // Niveau H.264
```

### 3. Optimiser Audio

```typescript
// Remplacer les paramètres audio (ligne ~156-160):
'-c:a', 'aac',
'-b:a', `${fullConfig.audioBitrate}k`,
'-ar', '44100',
'-ac', '2',
'-async', '1',                 // Sync audio
'-af', 'aresample=async=1',    // Resample adaptatif
```

---

## 📊 Résultats Attendus

### Avant Optimisation
- ❌ Saccades fréquentes
- ❌ CPU > 80%
- ❌ Frames droppées
- ❌ Latence > 3s
- ❌ Crashes fréquents

### Après Optimisation
- ✅ Streaming fluide
- ✅ CPU < 50%
- ✅ Pas de frames droppées
- ✅ Latence < 2s
- ✅ Stable 24/7

---

## 🎯 Configuration Recommandée par Plateforme

### YouTube Live
```typescript
{
  width: 1280,
  height: 720,
  fps: 30,
  videoBitrate: 2500,
  audioBitrate: 128,
  preset: 'ultrafast',
  keyframeInterval: 2
}
```

### Twitch
```typescript
{
  width: 1280,
  height: 720,
  fps: 30,
  videoBitrate: 2500,  // Max 6000 pour partenaires
  audioBitrate: 128,
  preset: 'ultrafast',
  keyframeInterval: 2
}
```

### Facebook Live
```typescript
{
  width: 1280,
  height: 720,
  fps: 30,
  videoBitrate: 2000,  // FB recommande 2000-4000
  audioBitrate: 128,
  preset: 'ultrafast',
  keyframeInterval: 2
}
```

### RTMP Local (VPS)
```typescript
{
  width: 854,          // 480p pour VPS basique
  height: 480,
  fps: 30,
  videoBitrate: 1500,
  audioBitrate: 96,
  preset: 'ultrafast',
  keyframeInterval: 2
}
```

---

## 🔧 Tests de Performance

### Test 1: Vérifier CPU Usage
```bash
ssh root@72.61.198.188 "top -bn1 | grep ffmpeg"
```
**Objectif:** < 50% CPU

### Test 2: Monitorer Frames
```bash
# Dans les logs FFmpeg, chercher:
# fps=30.0 (stable)
# speed=1.0x (temps réel)
# drop=0 (pas de frames droppées)
```

### Test 3: Mesurer Latence
```bash
# Temps entre émission et réception
# Objectif: < 2-3 secondes
```

### Test 4: Vérifier Réseau
```bash
ssh root@72.61.198.188 "iftop -t -s 10"
```
**Objectif:** Bande passante < 3 Mbps pour 2500kbps

---

## 📝 Checklist de Déploiement

- [ ] Modifier `DEFAULT_STREAM_CONFIG` dans `ffmpeg.ts`
- [ ] Ajouter paramètres `-tune zerolatency`
- [ ] Activer CBR (minrate = maxrate = bitrate)
- [ ] Ajouter `-threads 4`
- [ ] Désactiver scene detection `-sc_threshold 0`
- [ ] Rebuild backend: `npm run build`
- [ ] Upload sur VPS
- [ ] Restart PM2: `pm2 restart terranomix-backend`
- [ ] Tester streaming
- [ ] Monitorer CPU/RAM
- [ ] Vérifier logs pour errors/warnings

---

## 🆘 Troubleshooting

### Problème: Toujours des saccades
**Solution:**
- Réduire à 480p (854x480)
- Baisser bitrate à 1500kbps
- Vérifier connexion réseau VPS

### Problème: CPU trop élevé
**Solution:**
- Passer à preset 'superfast' ou 'ultrafast'
- Réduire résolution
- Limiter threads à 2

### Problème: Latence excessive
**Solution:**
- Réduire bufsize
- Activer `-fflags nobuffer`
- Réduire keyframeInterval à 1

### Problème: Qualité médiocre
**Solution:**
- Augmenter bitrate progressivement
- Passer à preset 'veryfast' si CPU le permet
- Vérifier que pix_fmt est yuv420p

---

## 📚 Ressources

**FFmpeg Documentation:**
- https://ffmpeg.org/ffmpeg-codecs.html#libx264
- https://trac.ffmpeg.org/wiki/StreamingGuide
- https://trac.ffmpeg.org/wiki/EncodingForStreamingSites

**Recommendations Plateformes:**
- YouTube: https://support.google.com/youtube/answer/2853702
- Twitch: https://stream.twitch.tv/encoding/
- Facebook: https://www.facebook.com/fbgaminghome/creators/stream-setup

---

**Date:** 17 décembre 2025
**Version:** 1.0
**Statut:** 🔧 À implémenter

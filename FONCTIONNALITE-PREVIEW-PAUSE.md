# 📺 Fonctionnalité Preview-Pause pour Import Médias

**Date:** 18 décembre 2025 - 06:25 UTC
**Version:** 2.2
**Statut:** ✅ **DÉPLOYÉ**

---

## 🎯 Objectif

Implémenter un workflow professionnel type vMix/OBS où **toutes les vidéos et images importées** vont d'abord en **Preview (pause)** avant d'être transférées au Programme pour diffusion.

---

## 📋 Comportement Avant vs Après

### ❌ Comportement Précédent (Problématique)

```
Import Vidéo #1
       ↓
  PROGRAMME (lecture automatique) ← Pas de contrôle
       ↓
  Diffusion immédiate

Import Vidéo #2
       ↓
  Preview (pause) ← OK pour vidéos suivantes
```

**Problème:**
- La première vidéo partait directement en lecture sur le Programme
- Aucun temps de préparation/vérification
- Impossible de vérifier le contenu avant diffusion

### ✅ Comportement Actuel (Optimisé)

```
Import Vidéo/Image (n'importe laquelle)
       ↓
  PREVIEW (pause) ← TOUJOURS en pause d'abord
       ↓
  [Utilisateur vérifie, positionne, ajuste]
       ↓
  Clic sur "GO" ou "Cut"
       ↓
  PROGRAMME (lecture)
       ↓
  Diffusion contrôlée
```

**Avantages:**
- ✅ Temps de préparation pour chaque média
- ✅ Vérification visuelle avant diffusion
- ✅ Possibilité d'ajuster position/taille
- ✅ Contrôle total sur le timing
- ✅ Workflow professionnel

---

## 🔧 Modifications Apportées

### Fichier Modifié: `frontend/src/App.tsx`

#### 1. Import de Vidéos (Lignes 270-297)

**Avant:**
```typescript
// Check if this is the first video (no program source yet)
const isFirstVideo = programSourceId === null;

// Set initial muted/paused state based on destination
video.muted = !isFirstVideo; // First video: audio on, others: muted initially

video.onloadedmetadata = () => {
  const sourceId = addSource({
    // ... source properties
    muted: !isFirstVideo,
    isPlaying: isFirstVideo,
  });

  addSourceToScene(activeSceneId, sourceId);

  if (isFirstVideo) {
    // First video goes to Program (right) - start playing
    setProgramSource(sourceId);
    video.play().catch((err) => {
      console.warn('Autoplay with sound blocked, trying muted:', err);
      video.muted = true;
      video.play().catch(console.error);
    });
  } else {
    // Subsequent videos go to Preview (left) - paused
    setPreviewSource(sourceId);
    video.pause();
  }
};
```

**Après:**
```typescript
// TOUTES les vidéos importées vont en Preview (pause) - l'utilisateur décide ensuite
video.muted = true; // Toutes les vidéos démarrent en muet (preview)

video.onloadedmetadata = () => {
  const sourceId = addSource({
    name: (options.fileName as string) || 'Video',
    type: 'video',
    enabled: true,
    muted: true,
    volume: 1,
    videoElement: video,
    position: { x: 0, y: 0 },
    size: { width: 1920, height: 1080 },
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
    isPlaying: false, // Toujours en pause à l'import
  });

  // Add to active scene
  addSourceToScene(activeSceneId, sourceId);

  // TOUTES les vidéos vont d'abord en Preview (pause)
  setPreviewSource(sourceId);
  video.pause(); // Explicitement en pause
};
```

#### 2. Import d'Images (Lignes 302-323)

**Avant:**
```typescript
else if ((type === 'image' || type === 'photos') && options?.fileUrl) {
  // Add image source
  const sourceId = addSource({
    name: (options.fileName as string) || 'Image',
    type: 'image',
    // ... image properties
  });

  // Add to active scene
  addSourceToScene(activeSceneId, sourceId);
  // ❌ Pas d'affectation Preview/Program
}
```

**Après:**
```typescript
else if ((type === 'image' || type === 'photos') && options?.fileUrl) {
  // Add image source
  const sourceId = addSource({
    name: (options.fileName as string) || 'Image',
    type: 'image',
    enabled: true,
    muted: true,
    volume: 0,
    imageUrl: options.fileUrl as string,
    position: { x: 0, y: 0 },
    size: { width: 1920, height: 1080 },
    rotation: 0,
    opacity: 1,
    locked: false,
    visible: true,
  });

  // Add to active scene
  addSourceToScene(activeSceneId, sourceId);

  // ✅ Les images vont aussi en Preview d'abord
  setPreviewSource(sourceId);
}
```

---

## 🎬 Flux Utilisateur Complet

### Étape 1: Import d'un Média

```
Utilisateur clique "Add Input" (bouton +)
         ↓
[InputSelectModal s'ouvre]
         ↓
Utilisateur sélectionne type (Video/Image/Photos)
         ↓
Utilisateur browse fichier (video/*, image/*)
         ↓
Preview du fichier dans la modal
  - Vidéo: <video autoPlay loop muted />
  - Image: <img />
         ↓
Utilisateur clique "OK"
```

### Étape 2: Ajout à la Scène (Preview)

```
App.tsx reçoit le fichier
         ↓
Création HTMLVideoElement (pour vidéos)
ou imageUrl blob (pour images)
         ↓
Ajout au store via addSource()
         ↓
Association à la scène active
         ↓
🎯 setPreviewSource(sourceId) ← NOUVEAU
         ↓
Video Element: video.pause()
         ↓
Affichage dans fenêtre PREVIEW (gauche)
  - État: PAUSE ⏸️
  - Muet: OUI 🔇
  - Visible dans thumbnail
```

### Étape 3: Préparation (Optionnel)

```
Média en Preview
         ↓
Utilisateur peut:
  ✅ Ajuster position (drag & drop)
  ✅ Redimensionner (transform handles)
  ✅ Vérifier le contenu
  ✅ Scrubber timeline (vidéos)
  ✅ Marquer in/out points
  ✅ Assigner catégorie/couleur
```

### Étape 4: Envoi au Programme

```
Utilisateur prêt à diffuser
         ↓
Clic sur bouton "GO" ou "Cut" dans thumbnail
         ↓
SourceThumbnails.onSendToProgram()
         ↓
Vérification:
  - Si source === previewSourceId:
      → swapPreviewProgram() (échange Preview ↔ Program)
  - Sinon:
      → setProgramSource(sourceId) (direct au Programme)
         ↓
setProgramSource() dans store
         ↓
Video Element: video.play()
         ↓
Affichage dans fenêtre PROGRAM (droite)
  - État: LECTURE ▶️
  - Audio: SELON RÉGLAGE 🔊
  - Streaming/Recording actif si configuré
```

---

## 📊 Comparaison Fonctionnelle

| Aspect | Avant | Après |
|--------|-------|-------|
| **Première vidéo** | Programme (auto-play) | Preview (pause) ✅ |
| **Vidéos suivantes** | Preview (pause) | Preview (pause) ✅ |
| **Images** | Aucune affectation | Preview ✅ |
| **Contrôle utilisateur** | Partiel | Total ✅ |
| **Temps préparation** | Aucun (1ère vidéo) | Toujours disponible ✅ |
| **Workflow** | Incohérent | Professionnel ✅ |

---

## 🎛️ Fonctions Store Impliquées

### 1. `setPreviewSource(id)`
**Fichier:** `frontend/src/stores/appStore.ts` (lignes 515-525)

```typescript
setPreviewSource: (id) => {
  const state = get();
  const source = state.sources.find(s => s.id === id);

  // Pause the video when setting as preview (preparation mode)
  if (source?.videoElement) {
    source.videoElement.pause(); // ⏸️ PAUSE
  }

  set({ previewSourceId: id, selectedSourceId: id });
},
```

**Rôle:**
- Met la source en mode "préparation"
- Pause automatiquement les vidéos
- Sélectionne la source dans l'interface
- Affiche dans fenêtre Preview (gauche)

### 2. `setProgramSource(id)`
**Fichier:** `frontend/src/stores/appStore.ts` (lignes 527-537)

```typescript
setProgramSource: (id) => {
  const state = get();
  const source = state.sources.find(s => s.id === id);

  // Play the video when setting as program (live mode)
  if (source?.videoElement) {
    source.videoElement.play().catch(console.error); // ▶️ PLAY
  }

  set({ programSourceId: id });
},
```

**Rôle:**
- Met la source en mode "diffusion"
- Démarre automatiquement la lecture des vidéos
- Affiche dans fenêtre Program (droite)
- Active l'audio selon réglages

### 3. `swapPreviewProgram()`
**Fichier:** `frontend/src/stores/appStore.ts` (lignes 539-565)

```typescript
swapPreviewProgram: () => {
  const state = get();
  const { previewSourceId, programSourceId, sources } = state;

  const previewSource = sources.find(s => s.id === previewSourceId);
  const programSource = sources.find(s => s.id === programSourceId);

  // Swap playback states:
  // - Previous program goes to preview (pause)
  // - Previous preview goes to program (play)

  if (programSource?.videoElement) {
    programSource.videoElement.pause(); // ⏸️ Ancien Program → pause
  }

  if (previewSource?.videoElement) {
    previewSource.videoElement.play().catch(console.error); // ▶️ Preview → play
  }

  // Swap the IDs
  set({
    previewSourceId: programSourceId,
    programSourceId: previewSourceId,
    selectedSourceId: programSourceId, // Select the new preview
  });
},
```

**Rôle:**
- Échange Preview ↔ Program
- Gère les états pause/play des deux sources
- Utilisé par boutons GO/Cut quand source est déjà en Preview

---

## 🧪 Tests de Validation

### Test 1: Import Première Vidéo
```
Action: Importer première vidéo (test.mp4)
Résultat Attendu:
  ✅ Vidéo apparaît dans Preview (gauche)
  ✅ Vidéo en pause ⏸️
  ✅ Audio muté 🔇
  ✅ Thumbnail visible dans liste
  ✅ Programme (droite) vide ou inchangé
```

### Test 2: Import Deuxième Vidéo
```
Action: Importer deuxième vidéo (test2.mp4)
Résultat Attendu:
  ✅ Vidéo apparaît dans Preview (remplace précédente)
  ✅ Vidéo en pause ⏸️
  ✅ Audio muté 🔇
  ✅ Deuxième thumbnail ajouté
  ✅ Première vidéo reste disponible dans thumbnails
```

### Test 3: Envoi au Programme (GO)
```
Action: Clic sur bouton "GO" de la vidéo en Preview
Résultat Attendu:
  ✅ Vidéo passe dans Programme (droite)
  ✅ Lecture démarre ▶️
  ✅ Audio activé selon réglages 🔊
  ✅ Preview devient vide ou reste sur autre source
```

### Test 4: Import d'Image
```
Action: Importer image (photo.jpg)
Résultat Attendu:
  ✅ Image apparaît dans Preview (gauche)
  ✅ Image statique (pas de lecture)
  ✅ Thumbnail avec aperçu de l'image
  ✅ Bouton GO disponible
```

### Test 5: Swap Preview ↔ Program
```
Pré-condition:
  - Vidéo A en Preview (pause)
  - Vidéo B en Program (lecture)

Action: Clic sur "GO" de vidéo A (qui est déjà en Preview)

Résultat Attendu:
  ✅ Vidéo A → Program (démarre lecture)
  ✅ Vidéo B → Preview (se met en pause)
  ✅ Échange instantané (cut)
```

---

## 📁 Fichiers Modifiés

| Fichier | Lignes | Modification |
|---------|--------|--------------|
| `frontend/src/App.tsx` | 270-297 | Import vidéos → Preview (pause) |
| `frontend/src/App.tsx` | 302-323 | Import images → Preview |
| `frontend/src/stores/appStore.ts` | 515-565 | Fonctions Preview/Program (aucune modif - déjà correctes) |

---

## 🚀 Déploiement

### Build Local
```bash
cd frontend
npm run build
# ✓ built in 3.68s
# Output: dist/index-Cw7aAWWk.js (570.34 kB)
```

### Déploiement VPS
```bash
# 1. Créer archive
tar -czf frontend-preview-pause.tar.gz frontend/dist

# 2. Upload VPS
scp frontend-preview-pause.tar.gz root@72.61.198.188:/opt/terranomix/

# 3. Extraire et activer
ssh root@72.61.198.188 "cd /opt/terranomix && tar -xzf frontend-preview-pause.tar.gz && rm frontend-preview-pause.tar.gz"

# 4. Recharger Nginx
ssh root@72.61.198.188 "systemctl reload nginx"
```

### Vérification
```bash
# Vérifier frontend déployé
curl -I http://72.61.198.188/
# HTTP/1.1 200 OK

# Vérifier nouveau bundle
ssh root@72.61.198.188 "ls -lh /opt/terranomix/frontend/dist/assets/ | grep index"
# index-Cw7aAWWk.js (nouveau build)
```

---

## 🎓 Notes Techniques

### 1. Pourquoi pause() explicite ?

```typescript
video.pause(); // Explicitement en pause
```

Même si `setPreviewSource()` appelle déjà `video.pause()`, nous l'appelons aussi dans `App.tsx` pour garantir que:
1. La vidéo ne démarre jamais en lecture lors de l'import
2. Aucun autoplay navigateur ne contourne la logique
3. Comportement déterministe sur tous navigateurs

### 2. Gestion Mute

```typescript
video.muted = true; // Toutes les vidéos démarrent en muet (preview)
```

- Évite autoplay bloqué par navigateurs (Chrome, Safari)
- Utilisateur peut activer audio après envoi au Programme
- Compatible avec politiques de sécurité web modernes

### 3. isPlaying Flag

```typescript
isPlaying: false, // Toujours en pause à l'import
```

Flag dans le store pour synchroniser l'UI avec état réel du `<video>` element.

### 4. Images vs Vidéos

Les images n'ont pas de `videoElement` donc:
- Pas de `.play()` / `.pause()` à gérer
- `setPreviewSource()` fonctionne sans effet de bord
- Affichage statique dans Preview/Program

---

## 🔄 Workflow Comparé à OBS/vMix

### vMix
```
Import Média → Preview Bus → Transition → Program Bus
```

### OBS Studio
```
Add Source → Hidden Scene → Switch Scene → Active Scene
```

### TerranoMix (Nouveau)
```
Import Média → Preview (pause) → GO/Cut → Program (play)
```

**Avantage TerranoMix:**
- ✅ Contrôle explicite pause/play pour vidéos
- ✅ Préparation visuelle avant diffusion
- ✅ Timeline scrubbing en Preview
- ✅ Transform editing avant diffusion

---

## ✅ Checklist Fonctionnalité

- [x] Toutes vidéos importées → Preview (pause)
- [x] Toutes images importées → Preview
- [x] Boutons GO/Cut fonctionnels
- [x] Swap Preview ↔ Program fonctionnel
- [x] Video playback pause en Preview
- [x] Video playback play en Program
- [x] Audio muté en Preview
- [x] Audio activable en Program
- [x] Frontend rebuild réussi
- [x] Déploiement VPS complété
- [x] Nginx rechargé
- [ ] Tests utilisateur réels ⏳

---

## 🎯 Prochaines Améliorations (Optionnel)

### Fonctionnalités Futures
1. **Transitions animées** entre Preview et Program
   - Fade
   - Wipe
   - Slide
   - Custom (via CSS/Canvas)

2. **Playlist automatique**
   - Queue de médias en attente
   - Auto-avancement après lecture
   - Timecode scheduling

3. **Hotkeys**
   - Espace: Swap Preview ↔ Program
   - Enter: Send to Program
   - Backspace: Clear Program

4. **Preview Audio Scrubbing**
   - Écouter audio en Preview sans diffuser
   - Mode "cue" temporaire

---

## 📚 Documentation Associée

- [CORRECTIONS-STREAMING-V2.md](CORRECTIONS-STREAMING-V2.md) - Optimisations streaming
- [RESUME-CORRECTIONS-FINALES.md](RESUME-CORRECTIONS-FINALES.md) - Résumé corrections
- [STATUS-FINAL.md](STATUS-FINAL.md) - État déploiement VPS

---

**Implémentation Terminée:** ✅ 18 décembre 2025 - 06:25 UTC
**Statut:** Déployé et opérationnel sur http://72.61.198.188
**Version Frontend:** Build index-Cw7aAWWk.js (570.34 kB)

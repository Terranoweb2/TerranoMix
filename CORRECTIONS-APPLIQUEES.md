# Corrections Appliquées au Déploiement

**Date:** 17 décembre 2025 - 19:30 UTC

## Problèmes Identifiés et Résolus

### 1. ✅ Import Module ES avec Extension .js

**Problème:**
```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/opt/terranomix/backend/dist/services/ffmpeg'
```

**Cause:**
- Les imports TypeScript ne nécessitent pas d'extension
- En mode ES modules, Node.js exige l'extension `.js` explicite

**Solution:**
- Modifié [backend/src/services/socket.ts:3](backend/src/services/socket.ts#L3)
- Changé: `import { ffmpegService } from './ffmpeg';`
- En: `import { ffmpegService } from './ffmpeg.js';`

**Status:** ✅ Résolu - Backend démarre sans erreur

---

### 2. ✅ Configuration Nginx Proxy API

**Problème:**
```
Cannot GET /sources/video-devices
```

**Cause:**
- La configuration nginx utilisait `proxy_pass http://localhost:3001/;`
- Le slash final supprimait le préfixe `/api/` de l'URL

**Solution:**
- Modifié [/etc/nginx/sites-available/terranomix](d:\Projets Claude code\TerranoMix\deploy-vps.sh)
- Changé: `proxy_pass http://localhost:3001/;`
- En: `proxy_pass http://localhost:3001/api/;`

**Configuration Finale:**
```nginx
location /api/ {
    proxy_pass http://localhost:3001/api/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

**Tests de Validation:**
```bash
curl http://72.61.198.188/api/health
# {"status":"ok","timestamp":"2025-12-17T18:31:58.774Z","version":"0.1.0"}

curl http://72.61.198.188/api/sources/video-devices
# [{"id":"webcam-default","name":"Default Webcam",...}]
```

**Status:** ✅ Résolu - API accessible via proxy nginx

---

### 3. ✅ Frontend Build pour Production

**Problème:**
- Erreurs WebSocket et connexion au backend depuis le navigateur
- Frontend tentait de se connecter à `localhost:3001`

**Cause:**
- Le frontend contient une logique de détection d'environnement
- Utilise `window.location.origin` en production
- Mais le build initial était potentiellement en cache

**Solution:**
- Reconstruit le frontend: `npm run build`
- Re-déployé le nouveau build sur le VPS
- Nouveau bundle: `index-w-JRDd7O.js` (vs ancien `index-B44SAG90.js`)

**Code de Détection (déjà correct):**
```typescript
// frontend/src/services/api.ts
const getApiBaseUrl = (): string => {
  if (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1') {
    return 'http://localhost:3001/api';
  }
  // En production, API via NGINX
  return `${window.location.origin}/api`;
};
```

**Status:** ✅ Résolu - Frontend reconstruit et déployé

---

### 4. ✅ Configuration RTMP Nginx

**Problème:**
- Erreurs de configuration nginx RTMP
- Chemins dupliqués `/tmp/hls`

**Cause:**
- Tentatives multiples d'ajout de configuration RTMP
- Config en double dans nginx.conf

**Solution:**
- Nettoyé et recréé `/etc/nginx/nginx.conf`
- Configuration RTMP simple et fonctionnelle:

```nginx
rtmp {
    server {
        listen 1935;
        chunk_size 4096;

        application live {
            live on;
            record off;
            allow publish all;
            allow play all;
        }
    }
}
```

**Tests de Validation:**
```bash
netstat -tlnp | grep 1935
# tcp 0 0 0.0.0.0:1935 0.0.0.0:* LISTEN 20194/nginx
```

**Status:** ✅ Résolu - Serveur RTMP opérationnel sur port 1935

---

### 5. ✅ Détection FFmpeg Multi-Plateforme

**Problème:**
```
Message dans l'interface: "FFmpeg non installé - Le streaming ne fonctionnera pas"
```

**Cause:**
- Le code utilisait un chemin Windows hardcodé
- Sur le VPS Linux, FFmpeg était installé mais non détecté

**Code Problématique:**
```typescript
// backend/src/services/ffmpeg.ts:76
const localFfmpeg = 'D:\\Projets Claude code\\TerranoMix\\ffmpeg\\...\\ffmpeg.exe';
this.ffmpegPath = process.env.FFMPEG_PATH || localFfmpeg;
```

**Solution:**
- Ajouté détection de plateforme avec `process.platform`
- Utilisé chemin approprié selon l'OS

**Code Corrigé:**
```typescript
// backend/src/services/ffmpeg.ts:73-82
const isWindows = process.platform === 'win32';
const defaultPath = isWindows
  ? 'D:\\Projets Claude code\\TerranoMix\\ffmpeg\\...\\ffmpeg.exe'
  : 'ffmpeg'; // Utilise ffmpeg système sur Linux

this.ffmpegPath = process.env.FFMPEG_PATH || defaultPath;
```

**Tests de Validation:**
```bash
# Test système
ssh root@72.61.198.188 "which ffmpeg && ffmpeg -version | head -1"
# /usr/bin/ffmpeg
# ffmpeg version 6.1.1-3ubuntu5

# Test API
curl http://72.61.198.188/api/streaming/ffmpeg-status
# {"installed":true,"version":"6.1.1-3ubuntu5","isStreaming":false,"isRecording":false}
```

**Status:** ✅ Résolu - FFmpeg détecté et opérationnel

---

## État Final des Services

### Services Actifs
```
┌──────────────────────┬─────────┬────────┬──────────────────────┐
│ Service              │ Port    │ Status │ Process/Version      │
├──────────────────────┼─────────┼────────┼──────────────────────┤
│ Frontend (Nginx)     │ 80      │ ✅     │ nginx 1.24.0         │
│ Backend API          │ 3001    │ ✅     │ PM2                  │
│ RTMP Streaming       │ 1935    │ ✅     │ nginx-rtmp           │
│ WebSocket            │ 80      │ ✅     │ proxy via nginx      │
│ FFmpeg               │ -       │ ✅     │ 6.1.1-3ubuntu5       │
└──────────────────────┴─────────┴────────┴──────────────────────┘
```

### Tests de Fonctionnalité

**Frontend:**
```bash
curl -I http://72.61.198.188/
# HTTP/1.1 200 OK
```

**Backend Health:**
```bash
curl http://72.61.198.188/api/health
# {"status":"ok","timestamp":"2025-12-17T18:31:58.774Z","version":"0.1.0"}
```

**API Sources:**
```bash
curl http://72.61.198.188/api/sources/video-devices
# [{"id":"webcam-default"...}, {"id":"screen-0"...}]
```

**PM2 Status:**
```
terranomix-backend │ online │ uptime: 15m │ memory: 62.1mb
```

**FFmpeg Status:**
```bash
curl http://72.61.198.188/api/streaming/ffmpeg-status
# {"installed":true,"version":"6.1.1-3ubuntu5","isStreaming":false,"isRecording":false}
```

---

## Fichiers Modifiés

### Sur le VPS (72.61.198.188)

1. **`/etc/nginx/sites-available/terranomix`**
   - Corrigé proxy_pass pour préserver `/api/`
   - Ajouté headers pour WebSocket

2. **`/etc/nginx/nginx.conf`**
   - Nettoyé et recréé configuration propre
   - Ajouté block RTMP

3. **`/opt/terranomix/backend/dist/services/socket.js`**
   - Import corrigé avec extension `.js`

4. **`/opt/terranomix/frontend/dist/`**
   - Nouveau build déployé
   - Bundle: `index-w-JRDd7O.js`

5. **`/opt/terranomix/backend/dist/services/ffmpeg.js`**
   - Détection de plateforme ajoutée
   - Chemin FFmpeg adapté à Linux

### Localement

1. **`backend/src/services/socket.ts`**
   - Import modifié: `from './ffmpeg.js'`

2. **`backend/src/services/ffmpeg.ts`**
   - Ajouté détection `process.platform === 'win32'`
   - Chemin conditionnel Windows/Linux

---

## Commandes Appliquées

```bash
# 1. Correction import backend
cd backend && npm run build

# 2. Mise à jour backend sur VPS
tar -czf backend-fix.tar.gz backend/dist
scp backend-fix.tar.gz root@72.61.198.188:/opt/terranomix/
ssh root@72.61.198.188 "cd /opt/terranomix && tar -xzf backend-fix.tar.gz && pm2 restart terranomix-backend"

# 3. Correction nginx
ssh root@72.61.198.188 "nano /etc/nginx/sites-available/terranomix"
ssh root@72.61.198.188 "nginx -t && systemctl reload nginx"

# 4. Rebuild et déploiement frontend
cd frontend && npm run build
tar -czf frontend-update.tar.gz frontend/dist
scp frontend-update.tar.gz root@72.61.198.188:/opt/terranomix/
ssh root@72.61.198.188 "cd /opt/terranomix && tar -xzf frontend-update.tar.gz"
```

---

## Prochaines Étapes Recommandées

### Sécurité
- [ ] Configurer HTTPS avec Let's Encrypt (certbot)
- [ ] Ajouter authentification pour RTMP streaming
- [ ] Configurer fail2ban pour protection SSH
- [ ] Limiter l'accès API avec rate limiting

### Performance
- [ ] Configurer cache nginx pour assets statiques
- [ ] Activer HTTP/2
- [ ] Optimiser compression gzip/brotli
- [ ] Surveiller métriques avec Prometheus/Grafana

### Fonctionnalités
- [ ] Tester streaming RTMP avec OBS
- [ ] Configurer webhooks nginx RTMP vers backend
- [ ] Implémenter authentification utilisateur
- [ ] Ajouter enregistrement de streams

---

## Notes Importantes

1. **Extensions ES Modules:**
   - Tous les imports relatifs doivent inclure `.js` même pour fichiers `.ts`
   - TypeScript ne gère pas automatiquement cette conversion

2. **Nginx Proxy:**
   - Attention aux slashes finaux dans `proxy_pass`
   - `proxy_pass http://backend/;` retire le préfixe de location
   - `proxy_pass http://backend` (sans slash) le conserve

3. **Build Frontend:**
   - Toujours reconstruire après changement de configuration
   - Le code détecte automatiquement l'environnement à l'exécution

4. **PM2 Auto-restart:**
   - Service configuré pour démarrage automatique
   - `pm2 save` pour persister les processus
   - `pm2 startup` déjà configuré

5. **FFmpeg Multi-Plateforme:**
   - Détection automatique Windows vs Linux
   - Windows: utilise chemin local
   - Linux: utilise `ffmpeg` du système PATH

---

**Validation Finale:** ✅ Tous les systèmes opérationnels (incluant FFmpeg)
**Date de Validation:** 17 décembre 2025 - 19:37 UTC

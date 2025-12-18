# TerranoMix - Statut du Déploiement VPS

## 🎉 Déploiement Réussi!

**Date:** 17 décembre 2025
**Dernière mise à jour:** 17 décembre 2025 - 19:32 UTC
**Serveur:** 72.61.198.188
**Status:** ✅ En ligne et fonctionnel - Tous systèmes opérationnels

---

## 📋 Services Déployés

### Frontend
- **URL:** http://72.61.198.188
- **Status:** ✅ En ligne
- **Framework:** React + Vite
- **Emplacement:** `/opt/terranomix/frontend/dist`

### Backend API
- **URL:** http://72.61.198.188/api
- **URL Directe:** http://72.61.198.188:3001
- **Status:** ✅ En ligne
- **Version:** 0.1.0
- **Health Check:** http://72.61.198.188/api/health
- **Emplacement:** `/opt/terranomix/backend`
- **Process Manager:** PM2

### Streaming RTMP
- **URL:** rtmp://72.61.198.188/live
- **Port:** 1935
- **Status:** ✅ Configuré
- **Module:** nginx-rtmp

### WebSocket
- **URL:** ws://72.61.198.188/socket.io
- **Status:** ✅ Configuré
- **Protocol:** Socket.IO

---

## 🔧 Infrastructure

### Serveur
- **OS:** Ubuntu 24.04 LTS (Noble)
- **Kernel:** 6.8.0-88-generic
- **Node.js:** v20.19.6
- **NPM:** 10.8.2

### Services Installés
- ✅ Nginx 1.24.0 (avec module RTMP)
- ✅ FFmpeg 6.1.1
- ✅ PM2 6.0.14
- ✅ Node.js 20.19.6
- ✅ Build Tools (gcc, g++, make)

### Pare-feu (UFW)
- ✅ Port 22 (SSH) - Ouvert
- ✅ Port 80 (HTTP) - Ouvert
- ✅ Port 443 (HTTPS) - Ouvert
- ✅ Port 1935 (RTMP) - Ouvert
- ✅ Port 3001 (Backend) - Accessible via proxy

---

## 📁 Structure des Fichiers

```
/opt/terranomix/
├── backend/
│   ├── dist/           # Code compilé
│   ├── src/            # Code source TypeScript
│   └── package.json
├── frontend/
│   ├── dist/           # Build de production
│   ├── src/            # Code source React
│   └── package.json
├── shared/             # Code partagé
├── logs/               # Logs PM2
│   ├── backend-out.log
│   └── backend-error.log
└── ecosystem.config.js # Configuration PM2
```

---

## 🎯 Comment Utiliser

### Accéder à l'Application
Ouvrez votre navigateur et allez à: **http://72.61.198.188**

### Streaming RTMP

Pour streamer vers le serveur, utilisez un logiciel comme OBS Studio:

**Configuration OBS:**
- **Service:** Personnalisé
- **Serveur:** `rtmp://72.61.198.188/live`
- **Clé de stream:** `[votre-cle-unique]`

**Exemple avec FFmpeg:**
```bash
ffmpeg -i input.mp4 -c:v libx264 -c:a aac -f flv rtmp://72.61.198.188/live/stream_key
```

### Visionner un Stream
```
http://72.61.198.188/live/[stream_key]
```

---

## 🔐 Gestion du Serveur

### Se Connecter au VPS
```bash
ssh root@72.61.198.188
```

### Commandes PM2 Utiles

**Voir le statut:**
```bash
pm2 status
```

**Voir les logs en temps réel:**
```bash
pm2 logs terranomix-backend
```

**Redémarrer le backend:**
```bash
pm2 restart terranomix-backend
```

**Arrêter le backend:**
```bash
pm2 stop terranomix-backend
```

**Démarrer le backend:**
```bash
pm2 start terranomix-backend
```

**Monitorer les ressources:**
```bash
pm2 monit
```

### Commandes Nginx

**Tester la configuration:**
```bash
nginx -t
```

**Recharger nginx:**
```bash
systemctl reload nginx
```

**Redémarrer nginx:**
```bash
systemctl restart nginx
```

**Voir les logs nginx:**
```bash
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Vérifier les Ports Ouverts
```bash
netstat -tlnp | grep -E '(:80|:3001|:1935)'
```

---

## 🚀 Re-déploiement / Mise à Jour

### Méthode Rapide
1. Construire localement:
```bash
cd "d:\Projets Claude code\TerranoMix"
cd backend && npm run build && cd ..
cd frontend && npm run build && cd ..
```

2. Créer une archive:
```bash
tar -czf terranomix-update.tar.gz backend/dist frontend/dist
```

3. Uploader et déployer:
```bash
scp terranomix-update.tar.gz root@72.61.198.188:/opt/terranomix/
ssh root@72.61.198.188 "cd /opt/terranomix && tar -xzf terranomix-update.tar.gz && pm2 restart terranomix-backend && rm terranomix-update.tar.gz"
```

### Méthode avec Script
Exécuter le script de déploiement:
```bash
.\DEPLOY.bat
```

---

## 🛠️ Configuration

### Variables d'Environnement Backend
Les variables sont définies dans `/opt/terranomix/ecosystem.config.js`:
- `NODE_ENV=production`
- `PORT=3001`
- `CORS_ORIGIN=http://72.61.198.188`

### Configuration Nginx
- **Config principale:** `/etc/nginx/nginx.conf`
- **Config site:** `/etc/nginx/sites-available/terranomix`
- **Config RTMP:** Incluse dans nginx.conf

---

## 🔍 Dépannage

### Le Backend ne Démarre Pas
```bash
pm2 logs terranomix-backend
pm2 describe terranomix-backend
```

### Le Frontend ne Charge Pas
```bash
systemctl status nginx
tail -f /var/log/nginx/error.log
```

### Le Streaming RTMP ne Fonctionne Pas
```bash
# Vérifier que nginx écoute sur 1935
netstat -tlnp | grep 1935

# Tester avec ffmpeg
ffmpeg -re -i test.mp4 -c copy -f flv rtmp://72.61.198.188/live/test
```

### Vérifier la Connectivité
```bash
# Depuis votre machine locale
curl http://72.61.198.188/api/health

# Test de streaming
telnet 72.61.198.188 1935
```

---

## 📊 Monitoring

### Ressources Système
```bash
# Utilisation CPU/RAM
htop

# Espace disque
df -h

# Processus
ps aux | grep node
```

### Logs Application
```bash
# Logs backend
tail -f /opt/terranomix/logs/backend-out.log
tail -f /opt/terranomix/logs/backend-error.log

# Logs PM2
pm2 logs --lines 100
```

---

## 🔄 Auto-Démarrage

PM2 est configuré pour démarrer automatiquement au boot du serveur:
```bash
# Vérifier le service
systemctl status pm2-root

# Désactiver (si nécessaire)
pm2 unstartup systemd
```

---

## 📝 Notes Importantes

1. **Sécurité:** Actuellement, le streaming RTMP accepte toutes les connexions. En production, configurez une authentification.

2. **HTTPS:** Pour un déploiement en production, configurez un certificat SSL avec Let's Encrypt:
   ```bash
   apt-get install certbot python3-certbot-nginx
   certbot --nginx -d votre-domaine.com
   ```

3. **Backups:** Sauvegardez régulièrement `/opt/terranomix/`

4. **Mises à Jour:** Gardez le système et les packages à jour:
   ```bash
   apt-get update && apt-get upgrade
   ```

5. **Monitoring:** Envisagez d'installer un outil de monitoring comme Prometheus/Grafana

---

## 📞 Support

Pour tout problème:
1. Consultez les logs: `pm2 logs`
2. Vérifiez le statut des services: `systemctl status nginx` et `pm2 status`
3. Vérifiez la connectivité réseau et les ports ouverts

---

**Déployé avec succès le 17 décembre 2025** ✅

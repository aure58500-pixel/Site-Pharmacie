# Pharmacie du Parc : site vitrine 3D

Site statique en français pour une pharmacie, avec une scène 3D (Three.js) pilotée par le défilement : croix de pharmacie lumineuse, pilules et capsules en lévitation, flacons étiquetés, caducée et mortier, particules et sol brillant. Toute la géométrie est générée par le code, aucun modèle ni texture externe.

Le nom, l'adresse, le téléphone et le numéro d'inscription à l'Ordre sont des données fictives à remplacer.

## Lancer le site

Les modules ES nécessitent un serveur HTTP (l'ouverture directe du fichier ne fonctionne pas).

```bash
cd pharmacie-3d
python3 -m http.server 8080
# ou : npx serve
```

Ouvrez ensuite http://localhost:8080.

**Connexion Internet requise** : Three.js 0.160.0 est chargé depuis le CDN jsdelivr via une import map dans `index.html`. Sans accès au CDN ou sans WebGL, le site bascule automatiquement sur une version CSS simplifiée, avec tout le contenu accessible.

## Structure

```
pharmacie-3d/
  index.html        Contenu, import map, sections
  css/style.css     Thème, verre dépoli, responsive, solution de repli
  js/main.js        Démarrage, repli sans WebGL, menu, formulaire, animations d'apparition
  js/scene.js       Renderer, caméra, lumières, boucle de rendu
  js/objects.js     Objets 3D procéduraux
  js/scroll.js      Trajet de caméra lié au défilement, parallaxe, survol de la croix
```

## Personnalisation

- **Nom, adresse, téléphone, horaires** : modifiez `index.html` (le bloc Horaires et la fonction `initHours` de `js/main.js` pour l'indicateur ouvert/fermé).
- **Couleurs** : variables CSS au début de `css/style.css`. Les couleurs 3D sont dans `js/objects.js` et `js/scene.js` (valeurs hexadécimales).
- **Étiquettes des flacons** : tableau `specs` dans `createWorld` (`js/objects.js`).
- **Trajet de caméra** : tableau `KEYS` dans `js/scroll.js`, un point de vue par section (`data-scene`).
- **Formulaire** : validation côté client uniquement, aucun envoi. Branchez-le sur votre service (API, Formspree, etc.) dans `initForm`.

## Accessibilité et performances

Navigation au clavier, lien d'évitement, contrastes élevés, `prefers-reduced-motion` respecté, résolution plafonnée à 2x, rendu en pause quand l'onglet est masqué.

## Déploiement

Hébergez le dossier tel quel sur n'importe quel hébergeur statique (GitHub Pages, Netlify, Cloudflare Pages, serveur Nginx). Servez le site en HTTPS. Pour une utilisation hors ligne, copiez Three.js en local et modifiez l'import map.

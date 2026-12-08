# Pharmacie du Parc — expérience web 3D

Site vitrine immersif en français pour une pharmacie. L'interface associe une direction artistique premium à une scène Three.js pilotée par le défilement.

> **Démonstration :** le nom, les coordonnées, les horaires et les mentions professionnelles sont fictifs. Remplacez-les et faites valider le contenu par le pharmacien titulaire avant toute publication.

## Expérience

- narration 3D en cinq scènes : croix lumineuse, médicaments en lévitation, sélection officinale, bâton d'Asclépios et point de contact ;
- caméra synchronisée avec le défilement, parallaxe et éclairage dynamique ;
- qualité graphique adaptée aux capacités de l'appareil ;
- design responsive, navigation mobile accessible et progression latérale ;
- version statique complète si WebGL ou le CDN est indisponible ;
- arrêt des animations avec `prefers-reduced-motion` ;
- formulaire de démonstration avec validation locale et sans transmission de données.

Toute la géométrie et toutes les textures sont générées par le code. Aucun modèle 3D ou fichier image n'est nécessaire.

## Lancer le site

Les modules ES nécessitent un serveur HTTP :

```bash
cd Site-Pharmacie
python3 -m http.server 8080
```

Ouvrez ensuite [http://localhost:8080](http://localhost:8080).

Three.js 0.160.0 est chargé depuis jsDelivr. Une connexion Internet est nécessaire pour la 3D. Le contenu HTML/CSS reste disponible sans connexion ou sans WebGL.

## Structure

```text
Site-Pharmacie/
├── index.html        Contenu, métadonnées et structure accessible
├── css/style.css     Direction artistique, responsive et fallback
└── js/
    ├── main.js       Interface, validation et démarrage de la 3D
    ├── scene.js      Renderer, qualité, caméra et éclairage
    ├── objects.js    Monde 3D procédural et animations
    └── scroll.js     Trajet de caméra et interactions
```

## Personnalisation avant publication

1. Remplacez le nom, l'adresse, le téléphone, l'e-mail, les horaires et le numéro d'inscription à l'Ordre dans `index.html`.
2. Vérifiez les services proposés, notamment les actes de prévention, avec le pharmacien titulaire.
3. Mettez à jour la logique d'ouverture dans `initHours()` (`js/main.js`) si les horaires changent.
4. Branchez le formulaire sur un traitement sécurisé ou remplacez-le par le moyen de contact choisi. Il n'envoie actuellement aucune donnée.
5. Retirez la balise `robots noindex` et ajoutez l'URL canonique, les mentions légales et la politique de confidentialité après validation.

## Accessibilité et performance

Le site propose un lien d'évitement, des repères de navigation, des états de focus visibles, une gestion clavier du menu mobile, des zones d'annonce, un mode couleurs forcées et une réduction réelle du mouvement. Le rendu limite le ratio de pixels, adapte les ombres et les particules au matériel, et s'interrompt lorsque l'onglet est masqué.

## Déploiement

Le projet ne nécessite aucune compilation. Servez le dossier en HTTPS sur un hébergement statique tel que GitHub Pages, Netlify ou Cloudflare Pages. Pour supprimer la dépendance réseau, hébergez localement la version exacte de Three.js et mettez à jour l'import map dans `index.html`.

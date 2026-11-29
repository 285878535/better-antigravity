// Obsidian Prism -- Prism Dock 9-Locale Dictionary (Latin Pack: en, es, fr, de, tr)
(function (root) {
  'use strict';
  var G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);

  var KEYS = [
    // Shell & Nav (26)
    'dockTitle', 'dockTriggerTooltip', 'tabAppearance', 'tabWallpaper', 'tabWorkspace', 'tabMascot',
    'tabAi', 'tabSystem', 'railAddTooltip', 'actToggleTheme', 'actPin', 'actUnpin', 'actPeek', 'actClose',
    'searchPlaceholder', 'searchClear', 'modifiedPill', 'modifiedFilterEmpty', 'searchNoMatch',
    'searchDisabledModule', 'btnReenableModule', 'btnResetDefault', 'confirmCancel', 'confirmOk',
    'statusOffline', 'statusSaved',
    // Tab 1: Appearance (33)
    'appGrpTheme', 'appThemeMode', 'appThemeAuto', 'appThemeDark', 'appThemeLight', 'appThemeId',
    'appThemeClassic', 'appThemeHiddenNote', 'appGrpAtmosphere', 'appPalette', 'appDarkAuraStyle',
    'appDarkAura', 'appLightPreset', 'appAccentTone', 'appAmbient', 'appCornerStyle', 'appLogoInk',
    'appGrpTypo', 'appChatFont', 'appChatFontCustom', 'appCodeFont', 'appCodeFontCustom', 'appGrpMotion',
    'appHomeLayout', 'appHomeGlow', 'appHomeRipple', 'appConvRipple', 'appMotionLevel', 'appPerfMode',
    'appTargetFps', 'appAdvTitle', 'appCodeLigatures', 'appIgnoreReducedMotion',
    // Tab 2: Wallpaper (45)
    'wpMasterEnable', 'wpSlotDark', 'wpSlotLight', 'wpSlotSync', 'wpSubGallery', 'wpSubOptics',
    'wpCuratedWorlds', 'wpWorldCaustics', 'wpWorldBlinds', 'wpWorldMica', 'wpWorldFacets',
    'wpWorldMeridian', 'wpLocalImport', 'wpPickFile', 'wpPathPlaceholder', 'wpApplyPath',
    'wpSteamTitle', 'wpSteamDetect', 'wpSteamAuth', 'wpSteamScan', 'wpSteamEmpty', 'wpRecentTitle',
    'wpOpticsMood', 'wpMoodAuto', 'wpMoodEditorial', 'wpMoodFocus', 'wpMoodImmersive', 'wpOpticsStage',
    'wpStageMelt', 'wpStageIsland', 'wpStageAperture', 'wpOpacity', 'wpBlur', 'wpDim', 'wpConvOverlay',
    'wpScale', 'wpSaturation', 'wpFit', 'wpFitCover', 'wpFitContain', 'wpPauseBlur', 'wpDisableTitle',
    'wpDisableDesc', 'wpDisableBtn', 'wpDisableClearCache',
    // Tab 3: Workspace (27)
    'wsGrpTelemetry', 'wsTelModule', 'wsTelQuota', 'wsGrpModelInput', 'wsPickerMode', 'wsPicker2d',
    'wsPickerOff', 'wsPicker3d', 'wsDlcInstall', 'wsDlcUninstall', 'wsDlcDisabledHint', 'wsEffortModule',
    'wsEffortMemory', 'wsComposerRestyle', 'wsPlaceholderStyle', 'wsSmoothCaret', 'wsGrpSidebar',
    'wsSidebarRestyle', 'wsSidebarCompact', 'wsSidebarNavFold', 'wsProjectPartitions', 'wsOmniModule',
    'wsLinkTarget', 'wsSidebarStudio', 'wsAdvTitle', 'wsScrollMotion', 'wsContextMenu',
    // Tab 4: Mascot (11)
    'masGrpRoster', 'masCrab', 'masMinis', 'masQuad', 'masQuadMinis', 'masOff', 'masCustomHint',
    'masDisableTitle', 'masDisableDesc', 'masDisableBtn', 'masDisableClearCache',
    // Tab 5: AI (42)
    'aiHostBridgeTitle', 'aiShowThinking', 'aiBridgeFallback', 'aiOpenNativeSettings', 'aiProfilesTitle',
    'aiProfileAdd', 'aiProfileEmpty', 'aiProfileName', 'aiProfileProtocol', 'aiProfileBaseUrl',
    'aiProfileApiKey', 'aiProfileApiKeyKeep', 'aiProfileDefaultModel', 'aiProfileTimeout',
    'aiProfileUseProxy', 'aiProfileTest', 'aiProfileTesting', 'aiProfileTestOk', 'aiProfileTestFail',
    'aiProfileEdit', 'aiProfileDelete', 'aiProfileInUseWarn', 'aiProfileUsedBy', 'aiThoughtTitle',
    'aiThoughtMode', 'aiThoughtOff', 'aiThoughtMachine', 'aiThoughtLlm', 'aiThoughtTrigger',
    'aiThoughtView', 'aiSuggesterTitle', 'aiSuggesterEnable', 'aiBindProfile', 'aiSelectProfile',
    'aiQuickAddProfile', 'aiModelOverride', 'aiModelOverrideHint', 'aiDisableTitle', 'aiDisableDesc',
    'aiDisableBtn', 'aiDisableClearCache', 'aiDisableClearKeys',
    // Tab 6: System (39)
    'sysSubManage', 'sysSubAbout', 'sysGrpLang', 'sysLanguage', 'sysHostLoc', 'sysGrpProxy',
    'sysProxySummary', 'sysGrpStorage', 'sysAutoArchive', 'sysArchiveNow', 'sysOpenArchiveDir',
    'sysSnapshotsTitle', 'sysSnapshotCreate', 'sysSnapshotRestore', 'sysSnapshotDiffTitle',
    'sysSnapshotEmpty', 'sysConfigIoTitle', 'sysExportConfig', 'sysImportConfig', 'sysResetAll',
    'sysAdvTitle', 'sysPollInterval', 'sysAutoRelaunch', 'sysModulesTitle', 'sysModuleCoreBadge',
    'sysModuleDepsLabel', 'sysDlcTitle', 'sysShowDlc', 'sysDlcImportZip', 'sysDlcOfflineEmpty',
    'sysAboutTitle', 'sysVersionLabel', 'sysCheckUpdate', 'sysUpdateReady', 'sysOpenNativeSettings',
    'sysAckTitle', 'sysAckPeriodic', 'sysUninstallBtn', 'sysUninstallConfirm',
  ];

  var ROWS = {
    en: [
      // Shell & Nav
      'Prism Dock', 'Toggle Prism Dock', 'Appearance', 'Wallpaper', 'Workspace', 'Mascot',
      'AI', 'System', 'Enable optional modules', 'Toggle light / dark theme', 'Pin dock', 'Unpin dock', 'Hold to peek', 'Close dock',
      'Search all settings...', 'Clear search', '{n} mod', 'No modified settings yet', 'No matching settings found',
      'Matches live in a disabled module', 'Re-enable module', 'Reset default', 'Cancel', 'Confirm',
      'Daemon offline; unavailable', 'Saved and applied live',
      // Tab 1: Appearance
      'Theme & Mode', 'Color Mode', 'Auto', 'Dark', 'Light', 'Theme Pack',
      'Classic Obsidian', 'Built-in Classic is active; extra theme packs appear here once installed', 'Atmosphere & Surface', 'Palette', 'Dark Aura Style',
      'Dark Aura Intensity', 'Light Paper Surface', 'Accent Tone', 'Ambient Glow', 'Corner Style', 'Logo Tint',
      'Typography', 'Chat Font', 'Custom Chat Font', 'Code Font', 'Custom Code Font', 'Motion & Performance',
      'Home Layout', 'Home Edge Glow', 'Home Ripple', 'Chat Ripple', 'Motion Level', 'Performance Mode',
      'Target FPS', 'Advanced Appearance', 'Code Ligatures', 'Ignore Reduced Motion',
      // Tab 2: Wallpaper
      'Enable Wallpaper', 'Dark Slot', 'Light Slot', 'Sync Dark & Light', 'Gallery & Media', 'Optics & Tuning',
      'Curated Optical Worlds', 'Obsidian Caustics', 'Daylight Blinds', 'Liquid Mica', 'Obsidian Facets',
      'Monolith Meridian', 'Local Image / Video', 'Choose Media', 'Local image or MP4/WebM path...', 'Apply Path',
      'Steam Workshop', 'Detect Steam Library', 'Authorize Folder', 'Scan Wallpapers', 'No compatible Steam wallpapers found', 'Recent Media',
      'Optics Mood', 'Auto', 'Editorial', 'Focus', 'Immersive', 'Stage Composition',
      'Melt', 'Island', 'Aperture', 'Reveal', 'Softness', 'Shield', 'Chat Scrim',
      'Scale', 'Saturation', 'Image Fit', 'Fill Crop', 'Fit Whole', 'Pause on Blur', 'Disable Wallpaper Module',
      'Immediately unloads injected wallpaper styles and media resources.', 'Disable Wallpaper', 'Also clear wallpaper cache',
      // Tab 3: Workspace
      'Telemetry & Quota', 'Status Telemetry', 'Quota Display', 'Model Picker & Input', 'Picker Mode', '2D Periodic Table',
      'Native List (Off)', '3D Keyboard', 'Install 3D Keyboard DLC', 'Uninstall 3D DLC', 'DLC controls are hidden in System settings', 'Reasoning Effort Slider',
      'Remember Effort per Model', 'Composer Restyle', 'Placeholder Style', 'Smooth Caret', 'Sidebar & Workbench',
      'Sidebar Restyle', 'Compact Sidebar Rows', 'Fold Navigation', 'Project Partitions', 'Omni Workbench',
      'External Link Target', 'Sidebar Studio Entry', 'Advanced Interaction', 'Scroll-to-Bottom Motion', 'Enhanced Context Menu',
      // Tab 4: Mascot
      'Mascot Roster', 'Classic Dual (Crab)', 'Dual + Mini Crabs', 'All Four (Quad)', 'Quad + Mini Crabs', 'All Resting (Off)', 'Fine-tune individual positions on the stage below',
      'Disable Mascot Module', 'Immediately unloads the stage canvas and animation timers.', 'Disable Mascot', 'Also clear mascot cache',
      // Tab 5: AI
      'Host Settings Bridge', 'Show Thinking', 'Open native settings if the host toggle is unavailable', 'Open Native Settings', 'LLM Endpoint Profiles',
      'Add Profile', 'No profiles yet. Click above to add one.', 'Profile Name', 'Protocol', 'Base URL',
      'API Key', 'Leave blank to keep existing key', 'Default Model', 'Timeout (ms)',
      'Use System Proxy', 'Test Connection', 'Testing...', 'Connected', 'Connection failed',
      'Edit', 'Delete', 'This profile is currently in use', 'Used by', 'Thought Translator',
      'Translation Mode', 'Off', 'Local Machine', 'LLM Polish', 'Trigger Timing',
      'Display Layout', 'Prompt Suggester', 'Enable Suggester', 'Bind Profile', 'Select Profile',
      'Quick Add Profile', 'Model Override (Optional)', 'Leave blank to use profile default model', 'Disable AI Module', 'Disables Thought Translator, Prompt Suggester, and related services.',
      'Disable AI', 'Also clear AI caches', 'Also clear saved API keys',
      // Tab 6: System
      'Manage & General', 'Modules & About', 'Language & Localization', 'Display Language', 'Host UI Localization', 'Network & Proxy',
      'Active Proxy Summary', 'Storage & Archive', 'Auto-Archive on Exit', 'Archive Now', 'Open Archive Folder',
      'Config Snapshots', 'Create Snapshot', 'Restore Snapshot', 'Snapshot Diff', 'No snapshots saved yet',
      'Config Import & Export', 'Export Safe Config', 'Import Config', 'Reset All to Defaults',
      'Daemon & Advanced', 'Poll Interval (ms)', 'Auto-Relaunch on Bare Start', 'Module Overview', 'Core',
      'Host Dependencies', 'Expansion Packs (DLC)', 'Show DLC Controls', 'Import DLC from ZIP', 'Online DLC catalog unavailable offline',
      'About Obsidian Prism', 'Version', 'Check for Updates', 'Update Ready', 'Open Native Settings',
      'Licenses & Credits', 'Periodic design & interaction credits to open-source contributors', 'Uninstall Obsidian Prism', 'Uninstall and remove injected files? Your config and wallpapers stay protected.',
    ],
    es: [
      // Shell & Nav
      'Prism Dock', 'Abrir / cerrar Prism Dock', 'Apariencia', 'Fondo', 'Espacio', 'Mascota',
      'IA', 'Sistema', 'Activar módulos opcionales', 'Cambiar tema claro / oscuro', 'Fijar panel', 'Soltar panel', 'Mantener para ver', 'Cerrar panel',
      'Buscar en todos los ajustes...', 'Limpiar búsqueda', '{n} camb.', 'Sin ajustes modificados', 'Sin resultados coincidentes',
      'Las coincidencias están en un módulo desactivado', 'Reactivar módulo', 'Restablecer', 'Cancelar', 'Confirmar',
      'Demonio desconectado', 'Guardado y aplicado al instante',
      // Tab 1: Appearance
      'Tema y modo', 'Modo de color', 'Auto', 'Oscuro', 'Claro', 'Paquete de tema',
      'Obsidiana Clásica', 'Classic integrado activo; otros temas aparecerán al instalarse', 'Atmósfera y superficie', 'Paleta', 'Estilo de aura oscura',
      'Intensidad del aura', 'Superficie clara', 'Tono de acento', 'Brillo ambiental', 'Estilo de esquinas', 'Tinte del logotipo',
      'Tipografía', 'Fuente de chat', 'Fuente de chat personalizada', 'Fuente de código', 'Fuente de código personalizada', 'Movimiento y rendimiento',
      'Diseño de inicio', 'Brillo en bordes', 'Onda en inicio', 'Onda en chat', 'Nivel de movimiento', 'Modo de rendimiento',
      'FPS objetivo', 'Apariencia avanzada', 'Ligaduras de código', 'Ignorar movimiento reducido',
      // Tab 2: Wallpaper
      'Activar fondo', 'Ranura oscura', 'Ranura clara', 'Sincronizar ranuras', 'Galería y medios', 'Óptica y ajuste',
      'Mundos ópticos integrados', 'Cáusticas Obsidiana', 'Persianas de Día', 'Mica Líquida', 'Facetas Obsidiana',
      'Meridiano Monolito', 'Imagen / vídeo local', 'Elegir archivo', 'Ruta local de imagen o MP4/WebM...', 'Aplicar ruta',
      'Steam Workshop', 'Detectar biblioteca Steam', 'Autorizar carpeta', 'Escanear fondos', 'No se hallaron fondos de Steam compatibles', 'Recientes',
      'Estilo óptico', 'Auto', 'Editorial', 'Enfoque', 'Inmersivo', 'Composición del escenario',
      'Fusión', 'Isla', 'Visor', 'Presencia', 'Suavidad', 'Velo', 'Velo del chat',
      'Escala', 'Saturación', 'Ajuste', 'Rellenar', 'Ajustar todo', 'Pausar al desenfocar', 'Desactivar módulo de fondo',
      'Descarga al instante los estilos y recursos del fondo de pantalla.', 'Desactivar fondo', 'Borrar también caché de fondo',
      // Tab 3: Workspace
      'Telemetría y cuota', 'Telemetría en barra', 'Vista de cuota', 'Selector de modelos y entrada', 'Modo del selector', 'Tabla periódica 2D',
      'Lista nativa (No)', 'Teclado 3D', 'Instalar DLC Teclado 3D', 'Desinstalar DLC 3D', 'Las opciones DLC están ocultas en Sistema', 'Control de razonamiento',
      'Recordar esfuerzo por modelo', 'Rediseño del editor', 'Estilo de texto guía', 'Cursor suave', 'Barra lateral y mesa',
      'Rediseño de barra lateral', 'Filas compactas', 'Plegar navegación', 'Particiones de proyecto', 'Mesa rápida Omni',
      'Apertura de enlaces', 'Acceso a Studio lateral', 'Interacción avanzada', 'Ritmo de desplazamiento', 'Menú contextual mejorado',
      // Tab 4: Mascot
      'Elenco de mascotas', 'Dúo clásico (Crab)', 'Dúo + mini cangrejos', 'Los cuatro (Quad)', 'Quad + mini cangrejos', 'En reposo (No)', 'Ajusta la posición individual en el escenario inferior',
      'Desactivar módulo mascota', 'Detiene al instante el lienzo del escenario y sus temporizadores.', 'Desactivar mascota', 'Borrar también caché de mascota',
      // Tab 5: AI
      'Puente con el host', 'Mostrar pensamiento', 'Abre los ajustes nativos si el interruptor no aparece', 'Abrir ajustes nativos', 'Perfiles de API LLM',
      'Añadir perfil', 'Aún no hay perfiles. Añade uno arriba.', 'Nombre del perfil', 'Protocolo', 'URL base',
      'Clave API', 'Déjalo vacío para conservar la clave actual', 'Modelo predeterminado', 'Tiempo límite (ms)',
      'Usar proxy del sistema', 'Probar conexión', 'Probando...', 'Conectado', 'Error de conexión',
      'Editar', 'Eliminar', 'Este perfil está en uso actualmente', 'Usado por', 'Traductor de pensamiento',
      'Modo de traducción', 'Desactivado', 'Traducción local', 'Pulido con LLM', 'Momento de disparo',
      'Diseño de vista', 'Sugeridor de prompts', 'Activar sugeridor', 'Vincular perfil', 'Elegir perfil',
      'Creación rápida', 'Anular modelo (opcional)', 'Vacío para usar el modelo del perfil', 'Desactivar módulo IA', 'Desactiva la traducción de pensamiento, el sugeridor y sus servicios.',
      'Desactivar IA', 'Borrar también cachés de IA', 'Borrar también claves API guardadas',
      // Tab 6: System
      'Gestión y general', 'Módulos y acerca de', 'Idioma y localización', 'Idioma de interfaz', 'Localización del host', 'Red y proxy',
      'Resumen del proxy activo', 'Almacenamiento y archivo', 'Autoarchivar al salir', 'Archivar ahora', 'Abrir carpeta de archivo',
      'Instantáneas de ajuste', 'Crear instantánea', 'Restaurar instantánea', 'Comparar cambios', 'Sin instantáneas guardadas',
      'Importar y exportar', 'Exportar ajuste seguro', 'Importar ajuste', 'Restablecer todo',
      'Demonio y opciones', 'Intervalo de sondeo (ms)', 'Relanzar si inicia sin flags', 'Resumen de módulos', 'Núcleo',
      'Dependencias del host', 'Paquetes extra (DLC)', 'Mostrar controles DLC', 'Importar DLC desde ZIP', 'Catálogo en línea no disponible sin conexión',
      'Acerca de Obsidian Prism', 'Versión', 'Buscar actualización', 'Actualización lista', 'Abrir ajustes nativos',
      'Licencias y créditos', 'Agradecimientos a la comunidad por el diseño periódico', 'Desinstalar Obsidian Prism', '¿Desinstalar y quitar archivos inyectados? Tu configuración y fondos se conservan.',
    ],
    fr: [
      // Shell & Nav
      'Prism Dock', 'Ouvrir / fermer Prism Dock', 'Apparence', 'Fond', 'Espace', 'Mascotte',
      'IA', 'Système', 'Activer des modules optionnels', 'Basculer thème clair / sombre', 'Épingler', 'Détacher', 'Maintenir pour voir', 'Fermer',
      'Rechercher un paramètre...', 'Effacer la recherche', '{n} mod.', 'Aucun paramètre modifié', 'Aucun paramètre correspondant',
      'Résultats situés dans un module désactivé', 'Réactiver le module', 'Réinitialiser', 'Annuler', 'Confirmer',
      'Démon hors ligne', 'Enregistré et appliqué en direct',
      // Tab 1: Appearance
      'Thème et mode', 'Mode couleur', 'Auto', 'Sombre', 'Clair', 'Pack de thème',
      'Obsidienne Classique', 'Classic intégré actif ; d’autres thèmes apparaîtront après installation', 'Atmosphère et surface', 'Palette', 'Style d’aura sombre',
      'Intensité de l’aura', 'Surface claire', 'Teinte d’accentuation', 'Lueur ambiante', 'Style des coins', 'Teinte du logo',
      'Typographie', 'Police de discussion', 'Police de discussion perso', 'Police de code', 'Police de code perso', 'Mouvement et performances',
      'Disposition d’accueil', 'Lueur des bords', 'Onde d’accueil', 'Onde de discussion', 'Niveau d’animation', 'Mode de performance',
      'FPS cible', 'Apparence avancée', 'Ligatures de code', 'Ignorer mouvement réduit',
      // Tab 2: Wallpaper
      'Activer le fond d’écran', 'Emplacement sombre', 'Emplacement clair', 'Synchroniser les deux', 'Galerie et médias', 'Optique et réglage',
      'Mondes optiques intégrés', 'Caustiques Obsidienne', 'Stores de Jour', 'Mica Liquide', 'Facettes Obsidienne',
      'Méridien Monolithe', 'Image / vidéo locale', 'Choisir un média', 'Chemin local d’image ou MP4/WebM...', 'Appliquer',
      'Steam Workshop', 'Détecter Steam', 'Autoriser le dossier', 'Analyser les fonds', 'Aucun fond Steam compatible trouvé', 'Récents',
      'Ambiance optique', 'Auto', 'Éditorial', 'Focus', 'Immersif', 'Composition de scène',
      'Fondu', 'Îlot', 'Cadre', 'Présence', 'Douceur', 'Voile', 'Voile du chat',
      'Échelle', 'Saturation', 'Cadrage', 'Remplir', 'Adapter entier', 'Pause hors focus', 'Désactiver le module Fond',
      'Libère immédiatement les styles injectés et les médias du fond.', 'Désactiver le fond', 'Vider aussi le cache du fond',
      // Tab 3: Workspace
      'Télémétrie et quota', 'Télémétrie barre d’état', 'Affichage du quota', 'Sélecteur et saisie', 'Mode du sélecteur', 'Tableau périodique 2D',
      'Liste native (Désactivé)', 'Clavier 3D', 'Installer DLC Clavier 3D', 'Désinstaller DLC 3D', 'Entrées DLC masquées dans Système', 'Curseur d’effort',
      'Mémoriser l’effort par modèle', 'Refonte du champ de saisie', 'Style du texte guide', 'Curseur fluide', 'Barre latérale et atelier',
      'Refonte barre latérale', 'Lignes compactes', 'Replier la navigation', 'Partitions de projet', 'Atelier rapide Omni',
      'Cible des liens', 'Accès Studio latéral', 'Options avancées', 'Défilement vers le bas', 'Menu contextuel enrichi',
      // Tab 4: Mascot
      'Distribution des mascottes', 'Duo classique (Crab)', 'Duo + mini crabes', 'Les quatre (Quad)', 'Quad + mini crabes', 'Tout au repos (Désactivé)', 'Ajustez chaque position sur la scène ci-dessous',
      'Désactiver le module Mascotte', 'Décharge immédiatement le canevas et les minuteries d’animation.', 'Désactiver mascotte', 'Vider aussi le cache mascotte',
      // Tab 5: AI
      'Pont paramètres hôte', 'Afficher la réflexion', 'Ouvrez les paramètres natifs si le bouton est absent', 'Ouvrir paramètres natifs', 'Profils API LLM',
      'Ajouter un profil', 'Aucun profil. Cliquez ci-dessus pour en créer un.', 'Nom du profil', 'Protocole', 'URL de base',
      'Clé API', 'Laisser vide pour conserver la clé', 'Modèle par défaut', 'Délai max (ms)',
      'Utiliser le proxy système', 'Tester la connexion', 'Test en cours...', 'Connecté', 'Échec de connexion',
      'Modifier', 'Supprimer', 'Ce profil est actuellement utilisé', 'Utilisé par', 'Traducteur de réflexion',
      'Mode de traduction', 'Désactivé', 'Traduction locale', 'Polissage LLM', 'Déclenchement',
      'Mise en page', 'Suggestions de prompt', 'Activer les suggestions', 'Profil associé', 'Choisir un profil',
      'Ajout rapide', 'Forcer le modèle (optionnel)', 'Vide pour utiliser le modèle du profil', 'Désactiver le module IA', 'Désactive la traduction, les suggestions et leurs services en arrière-plan.',
      'Désactiver l’IA', 'Vider aussi les caches IA', 'Effacer aussi les clés API enregistrées',
      // Tab 6: System
      'Gestion et général', 'Modules et à propos', 'Langue et localisation', 'Langue d’affichage', 'Localisation de l’hôte', 'Réseau et proxy',
      'Résumé du proxy actif', 'Stockage et archives', 'Archivage auto à la sortie', 'Archiver maintenant', 'Ouvrir le dossier d’archives',
      'Instantanés de config', 'Créer un instantané', 'Restaurer l’instantané', 'Aperçu des écarts', 'Aucun instantané enregistré',
      'Import / export config', 'Exporter config sûre', 'Importer config', 'Tout réinitialiser',
      'Démon et options avancées', 'Intervalle d’écoute (ms)', 'Relancer si démarrage nu', 'Vue des modules', 'Cœur',
      'Dépendances hôte', 'Packs d’extension (DLC)', 'Afficher les contrôles DLC', 'Importer DLC depuis ZIP', 'Catalogue en ligne indisponible hors ligne',
      'À propos d’Obsidian Prism', 'Version', 'Vérifier les mises à jour', 'Mise à jour prête', 'Ouvrir paramètres natifs',
      'Licences et crédits', 'Merci aux contributeurs open source pour le design périodique', 'Désinstaller Obsidian Prism', 'Désinstaller et retirer les fichiers injectés ? Vos réglages et fonds restent protégés.',
    ],
    de: [
      // Shell & Nav
      'Prism Dock', 'Prism Dock umschalten', 'Darstellung', 'Hintergrund', 'Arbeitsbereich', 'Maskottchen',
      'KI', 'System', 'Optionale Module aktivieren', 'Hell / Dunkel wechseln', 'Anheften', 'Lösen', 'Halten für Vorschau', 'Schließen',
      'Alle Einstellungen suchen...', 'Suche leeren', '{n} geänd.', 'Keine geänderten Einstellungen', 'Keine passenden Einstellungen',
      'Treffer liegen in einem deaktivierten Modul', 'Modul aktivieren', 'Zurücksetzen', 'Abbrechen', 'Bestätigen',
      'Daemon offline; nicht verfügbar', 'Gespeichert und live aktiv',
      // Tab 1: Appearance
      'Design & Modus', 'Farbmodus', 'Auto', 'Dunkel', 'Hell', 'Design-Paket',
      'Klassisches Obsidian', 'Integriertes Classic aktiv; weitere Pakete erscheinen nach Installation', 'Atmosphäre & Fläche', 'Farbpalette', 'Dunkler Aura-Stil',
      'Aura-Stärke', 'Helle Papierfläche', 'Akzentton', 'Umgebungslicht', 'Eckenstil', 'Logo-Färbung',
      'Typografie', 'Chat-Schriftart', 'Eigene Chat-Schrift', 'Code-Schriftart', 'Eigene Code-Schrift', 'Bewegung & Leistung',
      'Startlayout', 'Start-Randleuchten', 'Start-Welle', 'Chat-Welle', 'Bewegungsstufe', 'Leistungsmodus',
      'Ziel-FPS', 'Erweiterte Optik', 'Code-Ligaturen', 'Bewegungsreduzierung ignorieren',
      // Tab 2: Wallpaper
      'Hintergrund aktivieren', 'Dunkler Slot', 'Heller Slot', 'Beide Slots teilen', 'Galerie & Medien', 'Optik & Regler',
      'Kuratierte Optikwelten', 'Obsidian-Kaustik', 'Tageslicht-Jalousie', 'Flüssiger Glimmer', 'Obsidian-Facetten',
      'Monolith-Meridian', 'Lokales Bild / Video', 'Medium wählen', 'Lokaler Bild- oder MP4/WebM-Pfad...', 'Pfad anwenden',
      'Steam Workshop', 'Steam-Bibliothek suchen', 'Ordner freigeben', 'Hintergründe scannen', 'Keine kompatiblen Steam-Hintergründe gefunden', 'Zuletzt genutzt',
      'Optik-Stimmung', 'Auto', 'Editorial', 'Fokus', 'Immersiv', 'Bühnen-Komposition',
      'Schmelze', 'Insel', 'Fenster', 'Sichtbarkeit', 'Weichheit', 'Leseschutz', 'Chat-Abdeckung',
      'Skalierung', 'Sättigung', 'Einpassung', 'Füllen', 'Ganz zeigen', 'Bei Fokusverlust pausieren', 'Hintergrundmodul deaktivieren',
      'Entlädt sofort alle injizierten Hintergrund-Stile und Medien.', 'Hintergrund deaktivieren', 'Hintergrund-Cache ebenfalls leeren',
      // Tab 3: Workspace
      'Telemetrie & Kontingent', 'Statusleisten-Telemetrie', 'Kontingent-Ansicht', 'Modellwahl & Eingabe', 'Auswahlmodus', '2D-Periodensystem',
      'Native Liste (Aus)', '3D-Tastatur', '3D-Tastatur-DLC installieren', '3D-DLC entfernen', 'DLC-Steuerung ist unter System ausgeblendet', 'Denktiefe-Regler',
      'Denktiefe je Modell merken', 'Eingabefeld-Stil', 'Platzhalter-Stil', 'Weicher Cursor', 'Seitenleiste & Werkbank',
      'Seitenleisten-Stil', 'Kompakte Zeilenhöhe', 'Navigation einklappen', 'Projekt-Partitionen', 'Omni-Werkbank',
      'Ziel für externe Links', 'Seitenleisten-Studio', 'Erweiterte Interaktion', 'Scroll-Tempo zum Ende', 'Erweitertes Kontextmenü',
      // Tab 4: Mascot
      'Maskottchen-Besetzung', 'Klassisches Duo (Crab)', 'Duo + Mini-Krabben', 'Alle vier (Quad)', 'Quad + Mini-Krabben', 'Alle ruhen (Aus)', 'Einzelpositionen lassen sich unten auf der Bühne anpassen',
      'Maskottchen deaktivieren', 'Entlädt sofort Bühnen-Canvas und Animationstimer.', 'Maskottchen deaktivieren', 'Maskottchen-Cache auch leeren',
      // Tab 5: AI
      'Host-Einstellungsbrücke', 'Denkprozess zeigen', 'Native Einstellungen öffnen, falls der Schalter fehlt', 'Native Einstellungen öffnen', 'LLM-API-Profile',
      'Profil hinzufügen', 'Noch keine Profile. Oben neues anlegen.', 'Profilname', 'Protokoll', 'Basis-URL',
      'API-Schlüssel', 'Leer lassen, um Schlüssel zu behalten', 'Standardmodell', 'Zeitlimit (ms)',
      'System-Proxy nutzen', 'Verbindung testen', 'Teste...', 'Verbunden', 'Verbindung fehlgeschlagen',
      'Bearbeiten', 'Löschen', 'Dieses Profil wird derzeit verwendet', 'Verwendet von', 'Denkprozess-Übersetzer',
      'Übersetzungsmodus', 'Aus', 'Lokale Maschine', 'LLM-Feinschliff', 'Auslösezeitpunkt',
      'Anzeige-Layout', 'Prompt-Vorschläge', 'Vorschläge aktivieren', 'Profil verknüpfen', 'Profil wählen',
      'Schnellprofil anlegen', 'Modell überschreiben (opt.)', 'Leer für Standardmodell des Profils', 'KI-Modul deaktivieren', 'Deaktiviert Übersetzer, Vorschläge und zugehörige Dienste.',
      'KI deaktivieren', 'KI-Caches ebenfalls leeren', 'Gespeicherte API-Schlüssel auch löschen',
      // Tab 6: System
      'Verwaltung & Allgemein', 'Module & Info', 'Sprache & Lokalisierung', 'Anzeigesprache', 'Host-UI-Lokalisierung', 'Netzwerk & Proxy',
      'Aktiver Proxy-Status', 'Speicher & Archiv', 'Beim Beenden archivieren', 'Jetzt archivieren', 'Archivordner öffnen',
      'Konfig-Schnappschüsse', 'Schnappschuss erstellen', 'Wiederherstellen', 'Änderungsvergleich', 'Noch keine Schnappschüsse',
      'Import & Export', 'Sichere Konfig exportieren', 'Konfig importieren', 'Alles zurücksetzen',
      'Daemon & Erweitert', 'Abfrageintervall (ms)', 'Neustart bei Start ohne Flags', 'Modulübersicht', 'Kern',
      'Host-Abhängigkeiten', 'Erweiterungen (DLC)', 'DLC-Steuerung zeigen', 'DLC aus ZIP importieren', 'Online-Katalog offline nicht verfügbar',
      'Über Obsidian Prism', 'Version', 'Nach Updates suchen', 'Update bereit', 'Native Einstellungen öffnen',
      'Lizenzen & Dank', 'Dank an Open-Source-Beitragende für Design & Periodensystem', 'Obsidian Prism deinstallieren', 'Deinstallieren und injizierte Dateien entfernen? Konfig und Hintergründe bleiben geschützt.',
    ],
    tr: [
      // Shell & Nav
      'Prism Dock', 'Prism Dock aç / kapat', 'Görünüm', 'Duvar Kağıdı', 'Çalışma Alanı', 'Maskot',
      'YZ', 'Sistem', 'İsteğe bağlı modülleri aç', 'Açık / koyu temayı değiştir', 'Paneli sabitle', 'Sabitlemeyi kaldır', 'Aslını görmek için basılı tut', 'Paneli kapat',
      'Tüm ayarlarda ara...', 'Aramayı temizle', '{n} değ.', 'Değiştirilen ayar yok', 'Eşleşen ayar bulunamadı',
      'Eşleşmeler devre dışı bir modülde', 'Modülü yeniden aç', 'Varsayılana dön', 'İptal', 'Onayla',
      'Servis çevrimdışı; kullanılamıyor', 'Kaydedildi ve anında uygulandı',
      // Tab 1: Appearance
      'Tema ve Mod', 'Renk Modu', 'Oto', 'Koyu', 'Açık', 'Tema Paketi',
      'Klasik Obsidyen', 'Yerleşik Classic etkin; ek temalar kurulduğunda burada görünür', 'Atmosfer ve Yüzey', 'Renk Paleti', 'Koyu Hare Stili',
      'Hare Yoğunluğu', 'Açık Kağıt Dokusu', 'Vurgu Tonu', 'Ortam Parıltısı', 'Köşe Stili', 'Logo Rengi',
      'Tipografi', 'Sohbet Yazı Tipi', 'Özel Sohbet Yazı Tipi', 'Kod Yazı Tipi', 'Özel Kod Yazı Tipi', 'Hareket ve Performans',
      'Ana Sayfa Düzeni', 'Kenar Parıltısı', 'Ana Sayfa Dalgası', 'Sohbet Dalgası', 'Hareket Düzeyi', 'Performans Modu',
      'Hedef FPS', 'Gelişmiş Görünüm', 'Kod Bitiştirmeleri', 'Azaltılmış Hareketi Yoksay',
      // Tab 2: Wallpaper
      'Duvar Kağıdını Aç', 'Koyu Yuva', 'Açık Yuva', 'Yuvaları Eşitle', 'Galeri ve Medya', 'Optik ve Ayar',
      'Özel Optik Dünyalar', 'Obsidyen Kostik', 'Gün Işığı Jaluzi', 'Sıvı Mika', 'Obsidyen Fasetler',
      'Monolit Meridyeni', 'Yerel Görsel / Video', 'Medya Seç', 'Yerel görsel veya MP4/WebM yolu...', 'Yolu Uygula',
      'Steam Atölyesi', 'Steam Kitaplığını Bul', 'Klasöre İzin Ver', 'Duvar Kağıtlarını Tara', 'Uyumlu Steam duvar kağıdı bulunamadı', 'Son Kullanılanlar',
      'Optik Havası', 'Oto', 'Editoryal', 'Odak', 'Sürükleyici', 'Sahne Yerleşimi',
      'Eriyik', 'Ada', 'Kadraj', 'Görünürlük', 'Yumuşaklık', 'Koruma Perdesi', 'Sohbet Perdesi',
      'Ölçek', 'Doygunluk', 'Yerleşim', 'Doldur ve Kırp', 'Tamamını Sığdır', 'Odak Kaybında Duraklat', 'Duvar Kağıdı Modülünü Kapat',
      'Enjekte edilen duvar kağıdı stillerini ve medya kaynaklarını hemen kaldırır.', 'Duvar Kağıdını Kapat', 'Duvar kağıdı önbelleğini de sil',
      // Tab 3: Workspace
      'Telemetri ve Kota', 'Durum Çubuğu Telemetrisi', 'Kota Görünümü', 'Model Seçimi ve Giriş', 'Seçici Modu', '2B Periyodik Tablo',
      'Yerel Liste (Kapalı)', '3B Klavye', '3B Klavye DLC Kur', '3B DLC Kaldır', 'DLC seçenekleri Sistem ayarlarında gizli', 'Düşünme Düzeyi Kaydırıcısı',
      'Model Başına Düzeyi Hatırla', 'Giriş Kutusu Yenileme', 'Yer Tutucu Stili', 'Akıcı İmleç', 'Kenar Çubuğu ve Tezgah',
      'Kenar Çubuğu Yenileme', 'Sıkı Satır Yüksekliği', 'Gezinmeyi Daralt', 'Proje Bölümleri', 'Omni Hızlı Tezgah',
      'Bağlantı Açma Hedefi', 'Kenar Çubuğu Studio', 'Gelişmiş Etkileşim', 'Alta Kaydırma Ritmi', 'Gelişmiş Sağ Tık Menüsü',
      // Tab 4: Mascot
      'Maskot Kadrosu', 'Klasik İkili (Crab)', 'İkili + Mini Yengeçler', 'Dördü Birden (Quad)', 'Quad + Mini Yengeçler', 'Tümü Dinlenmede (Kapalı)', 'Tekil konumları aşağıdaki sahneden ayarlayabilirsiniz',
      'Maskot Modülünü Kapat', 'Sahne tuvalini ve animasyon zamanlayıcılarını anında durdurur.', 'Maskotu Kapat', 'Maskot önbelleğini de sil',
      // Tab 5: AI
      'Ana Uygulama Köprüsü', 'Düşünmeyi Göster', 'Anahtar bulunamazsa yerel ayarları açın', 'Yerel Ayarları Aç', 'LLM API Profilleri',
      'Profil Ekle', 'Henüz profil yok. Yukarıdan ekleyin.', 'Profil Adı', 'Protokol', 'Temel URL',
      'API Anahtarı', 'Mevcut anahtarı korumak için boş bırakın', 'Varsayılan Model', 'Zaman Aşımı (ms)',
      'Sistem Vekili Kullan', 'Bağlantıyı Sına', 'Sınanıyor...', 'Bağlantı Başarılı', 'Bağlantı Başarısız',
      'Düzenle', 'Sil', 'Bu profil şu anda kullanılıyor', 'Kullananlar', 'Düşünce Çevirmeni',
      'Çeviri Modu', 'Kapalı', 'Yerel Makine', 'LLM İyileştirme', 'Tetikleme Zamanı',
      'Görünüm Düzeni', 'İstemi Önerici', 'Önericiyi Aç', 'Profil Bağla', 'Profil Seç',
      'Hızlı Profil Ekle', 'Model Geçersiz Kılma (İsteğe Bağlı)', 'Profil varsayılanı için boş bırakın', 'YZ Modülünü Kapat', 'Düşünce Çevirmeni, Önerici ve ilgili arka plan hizmetlerini durdurur.',
      'YZ Modülünü Kapat', 'YZ önbelleklerini de sil', 'Kayıtlı API anahtarlarını da sil',
      // Tab 6: System
      'Yönetim ve Genel', 'Modüller ve Hakkında', 'Dil ve Yerelleştirme', 'Arayüz Dili', 'Ana Arayüz Yerelleştirme', 'Ağ ve Vekil Sunucu',
      'Etkin Vekil Özeti', 'Depolama ve Arşiv', 'Çıkışta Otomatik Arşivle', 'Şimdi Arşivle', 'Arşiv Klasörünü Aç',
      'Yapılandırma Anlık Görüntüleri', 'Anlık Görüntü Al', 'Geri Yükle', 'Fark Önizlemesi', 'Kayıtlı anlık görüntü yok',
      'İçe / Dışa Aktarım', 'Güvenli Ayarı Dışa Aktar', 'Ayarı İçe Aktar', 'Tümünü Varsayılana Sıfırla',
      'Servis ve Gelişmiş', 'Yoklama Aralığı (ms)', 'Yalın Başlatmada Yeniden Başlat', 'Modül Özeti', 'Çekirdek',
      'Ana Bağımlılıklar', 'Genişletme Paketleri (DLC)', 'DLC Kontrollerini Göster', 'ZIP’ten DLC İçe Aktar', 'Çevrimdışı ortamda çevrimiçi katalog kullanılamaz',
      'Obsidian Prism Hakkında', 'Sürüm', 'Güncellemeleri Denetle', 'Güncelleme Hazır', 'Yerel Ayarları Aç',
      'Lisanslar ve Teşekkür', 'Periyodik tasarım ve etkileşim katkıları için açık kaynak topluluğuna teşekkürler', 'Obsidian Prism’i Kaldır', 'Kaldırılıp enjekte edilen dosyalar silinsin mi? Ayarlarınız ve duvar kağıtlarınız korunur.',
    ],
  };

  var PACKS = {};
  var langs = Object.keys(ROWS);
  for (var i = 0; i < langs.length; i++) {
    var lang = langs[i];
    var vals = ROWS[lang];
    var pack = {};
    for (var j = 0; j < KEYS.length; j++) pack[KEYS[j]] = vals[j] || '';
    PACKS[lang] = pack;
  }

  var reg = G ? (G.__agPrismDockI18n = G.__agPrismDockI18n || { packs: {} }) : { packs: {} };
  if (!reg.packs || typeof reg.packs !== 'object') reg.packs = {};
  for (var k = 0; k < langs.length; k++) reg.packs[langs[k]] = PACKS[langs[k]];

  if (typeof window !== 'undefined' && window !== G) {
    window.__agPrismDockI18n = reg;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = reg;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);

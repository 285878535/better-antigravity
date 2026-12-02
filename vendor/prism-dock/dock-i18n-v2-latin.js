// Obsidian Prism -- Prism Dock v2 9-Locale Extension Dictionary (Latin Pack: en, es, fr, de, tr)
(function(r){'use strict';
var G=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
var P=function(p,s){return s.split('|').map(function(k){return p+k;});};
var K=[].concat(
  'masSquadDesc|masCrabSub|masMinisSub|masQuadSub|masQuadMinisSub|masOffSub|masRosterHint|masRoleCrab|masRoleCat|masRoleDragon|masRoleWhale|masRoleMinis|masTavernHint|masTavernOn|masTavernOff|masTavern2dNote|masFooterNote'.split('|'),
  'dockResizeLabel|inputUnsaved|dirtyLeaveTitle|dirtyLeaveDesc|dirtyLeaveStay|dirtyLeaveDiscard|toastUndo|toastCleanCache'.split('|'),
  'modDisabledUndo|modRestored|modUndoExpired|modCleanCacheDesc|modCleanCacheConfirm|modCacheCleared|modAutoEnabledParent'.split('|'),
  'sysSubModules|sysSubGeneral|sysShowDlcToggle|sysShowDlcToggleHint|sysModGrpStandalone|sysModGrpEmbedded'.split('|'),
  'modDescWallpaper|modDescMascot|modDescAi|modDescTelemetry|modDescPeriodic|modDescEffort|modDescPartitions|modDescOmni|modDescSidebar'.split('|'),
  'modTagZero|modTagCss|modTagGpu|modTagHostDom|dlcStateNotInstalled|dlcStateSleeping|dlcBtnDisable|dlcInstalling|dlcUninstallTitle|dlcUninstallDesc|dlcUninstallBtn|dlcOfflineTitle|dlcSceneName|dlcPeriodic3dName'.split('|'),
  'sysResetTitle|sysResetProtectLead|sysResetKeepAi|sysResetKeepWp|sysResetKeepDlc|sysResetKeepMascot'.split('|'),
  P('er.','auth.w|auth.y|auth.a|net.w|net.y|net.a|dlc.w|dlc.y|dlc.a|host.w|host.y|host.a|cfg.w|cfg.y|cfg.a|gen.w|gen.y|gen.a'),
  P('errAct.','review-key|retry|review-url|choose-profile'),
  'wpSubScene|wpBottomAura|wpSearchPh|wpFilterAll|wpFilterBuiltin|wpFilterLocal|wpFilterSteam|wpFilterScene|wpFilterFav|wpFilterEmpty|wpFilterClear|wpRecentRemoved|wpRecentRestored|wpSceneDlcHiddenHint|wpSceneNoActive|wpSlotLightTag|wpSlotDarkTag'.split('|'),
  'wsSubTelemetry|wsSubModels|wsSubSidebar|wsAuto|wsOn|wsOff|wsCompact|wsBoth|wsDlcNo|wsDlcYes|wsDlcWake|wsDlcSleeping|wsDlcInOk|wsDlcUnOk|wsDlcUning|wsStudio|wsHost|wsSidePane|wsExternal|wsSmooth|wsInstant'.split('|'),
  'aiValidateSave|aiValidating|aiSaveAndLeave|aiFetchModels|aiFetchingModels|aiModelsLoaded|aiModelsEmpty|aiModelFilterPh|aiShowKey|aiHideKey|aiCopyKey|aiCopied|aiDisableProfile|aiEnableProfile|aiDisabledBadge|aiDeletedRebound|aiDisabledRebound|aiDeletedDegraded|aiDisabledDegraded|aiDeletedPlain|aiRestoredProfile|aiUndoExpired|aiThoughtFallbackNote|aiPausedNeedProfile|aiChooseProfileCta|aiPromptEnhancer|aiClearKeysBtn|aiClearKeysTitle|aiClearKeysDesc|aiClearKeysConfirm|aiKeysCleared'.split('|')
);
var R={
  en:[
    'Mascots|Crab+Cat|Dual+minis|All 4|All+minis|Hide only|Preset/Tavern|Ember Crab|Shadow Cat|Stardust Dragon|Abyssal Whale|Mini Crabs x3|Click spots|On Stage|Resting|2D stage|Disable anytime',
    'Resize dock|Unsaved|Unsaved edits|Leaving discards edits.|Stay|Discard|Undo|Clear Cache...',
    'Disabled "{name}" (data kept)|Restored "{name}"|Expired. Re-enable in Modules.|Temp cache only; personal data safe.|Clear ({size})|Cache cleared|Also enabled "{name}"',
    'Modules & Extensions|General & About|Show Downloadable Content|Hides uninstalled only; installed stay visible|Standalone Tabs|Embedded Modules',
    'Worlds, local & Steam|Pixel squad & stage|Translate & AI|Live quota|2D picker|Effort slider|Project groups|File preview|Sidebar tools',
    '0 B Disabled|Pure CSS|Canvas/GPU|Host DOM|Not Installed|Sleeping (enable parent)|Disable|Installing...|Uninstall Pack|Removes files; reinstall anytime.|Uninstall ({size})|Offline Import (.zip)|Steam Scene Engine|3D Periodic Keyboard',
    'Factory Reset|Keyless snapshot first; resets preferences only, keeping:|AI accounts & keys|Local & favorite wallpapers|Installed packs (DLC)|Mascot saves',
    'Auth rejected.|Invalid key.|Check key.|Connection failed.|Network or proxy error.|Check proxy.|Extension failed.|Download or lock error.|Import ZIP.|Settings failed.|Bridge unavailable.|Open in host.|Save failed.|Write or offline error.|Check rights.|Action failed.|Unexpected reply.|Try again.',
    'Check Key|Retry|Check URL|Choose Profile',
    'Scene Props|Bottom Ambient Glow|Search title or ID...|All|Built-in|Local|Steam Media|Scenes|★ Fav|No matching wallpapers|Clear Filters|Removed from Recent|Recent item restored|Downloadable content is hidden. Enable it in System > Modules or import an official ZIP.|No active scene wallpaper|Light Slot|Dark Slot',
    'Telemetry|Models & Input|Sidebar|Auto|On|Off|Compact|Both|3D Pack not installed|3D Pack installed|Wake 3D Pack|3D Pack sleeping|3D Pack installed|3D Pack removed|Uninstalling...|Studio|Host|Side Pane|External|Smooth|Instant',
    'Verify & Save|Verifying...|Verify, Save & Leave|Fetch Models|Fetching...|Loaded {count} models|No models returned; enter manually|Filter models...|Show Key|Hide Key|Copy Key|Copied|Disable|Enable|Disabled|Deleted "{name}", switched to "{next}"|Disabled "{name}", switched to "{next}"|Deleted "{name}", dependent features paused safely|Disabled "{name}", dependent features paused safely|Deleted "{name}"|Account restored|Undo expired|Safely switched to free local translation|Paused (select an account)|Choose Account|Prompt Enhancer|Clear All API Keys|Clear All Saved API Keys|Permanently clears saved API keys across your accounts. You will need to re-enter them to use AI features.|Clear Keys ({count} accounts)|All API keys cleared',
  ].join('|').split('|'),
  es:[
    'Mascotas|Cangrejo+Gato|Dúo+minis|Las 4|Todas+minis|Solo ocultar|Preajuste|Cangrejo|Gato sombra|Dragón estelar|Ballena abisal|Mini cangrejos x3|Pulsa focos|En escena|Reposo|Modo 2D|Desactiva cuando quieras',
    'Ancho|Sin guardar|Sin guardar|Salir borra cambios.|Seguir|Descartar|Deshacer|Limpiar caché...',
    '"{name}" apagado (datos guardados)|"{name}" restaurado|Expiró. Reactiva en Módulos.|Solo caché temporal; datos seguros.|Limpiar ({size})|Caché borrada|También se activó "{name}"',
    'Módulos y extensiones|General y acerca|Mostrar descargables|Oculta no instalados; instalados visibles|Pestañas propias|Módulos integrados',
    'Local y Steam|Mascotas y escena|Traducción e IA|Cuota en vivo|Selector 2D|Control rápido|Por proyecto|Vista previa|Barra lateral',
    '0 B Inactivo|Solo CSS|Canvas/GPU|DOM anfitrión|Sin instalar|En reposo (activa padre)|Desactivar|Instalando...|Desinstalar|Borra archivos; reinstalable.|Desinstalar ({size})|Importar ZIP|Motor Steam|Teclado 3D',
    'Restablecer|Copia sin claves primero; reinicia preferencias y conserva:|Cuentas IA y claves|Fondos locales y favoritos|Extensiones (DLC)|Datos de mascotas',
    'Auth rechazada.|Clave inválida.|Revisa clave.|Error de red.|Red o proxy.|Revisa proxy.|Error extensión.|Descarga o bloqueo.|Importa ZIP.|Ajustes no disponibles.|Puente inactivo.|Abre en la app.|Error al guardar.|Escritura o sin red.|Revisa permisos.|Error.|Respuesta inesperada.|Reintenta.',
    'Revisar clave|Reintentar|Revisar URL|Elegir perfil',
    'Escena|Resplandor ambiental inferior|Buscar título o ID...|Todo|Integrados|Local|Medios Steam|Escenas|★ Fav|Sin fondos coincidentes|Limpiar filtros|Quitado de recientes|Elemento restaurado|Contenido descargable oculto. Actívalo en Sistema o importa un ZIP oficial.|Sin escena activa|Ranura clara|Ranura oscura',
    'Telemetría|Modelos y entrada|Barra lateral|Auto|Activado|Desactivado|Compacto|Ambas|Paquete 3D no instalado|Paquete 3D instalado|Reactivar 3D|Paquete 3D en reposo|Paquete 3D instalado|Paquete 3D quitado|Quitando...|Studio|Nativo|Panel lateral|Externo|Suave|Instantáneo',
    'Verificar y guardar|Verificando...|Verificar, guardar y salir|Cargar modelos|Cargando...|{count} modelos cargados|Sin modelos; ingresa manualmente|Filtrar modelos...|Mostrar clave|Ocultar clave|Copiar clave|Copiado|Desactivar|Activar|Desactivado|"{name}" eliminado, cambiado a "{next}"|"{name}" desactivado, cambiado a "{next}"|"{name}" eliminado, funciones pausadas|"{name}" desactivado, funciones pausadas|"{name}" eliminado|Cuenta restaurada|Deshacer expirado|Cambiado a traducción local gratuita|En pausa (elige cuenta)|Elegir cuenta|Mejorador de prompts|Borrar todas las claves|Borrar todas las claves API|Borra permanentemente las claves API guardadas. Deberás volver a ingresarlas.|Borrar ({count} cuentas)|Claves API borradas',
  ].join('|').split('|'),
  fr:[
    'Mascottes|Crabe+Chat|Duo+minis|Les 4|Toutes+minis|Masquer seul|Préréglage|Crabe ardent|Chat d\'ombre|Dragon stellaire|Baleine abyssale|Mini crabes x3|Cliquez spots|En scène|Repos|Scène 2D|Désactivable',
    'Largeur|Non sauvé|Non sauvé|Quitter efface tout.|Rester|Ignorer|Annuler|Vider cache...',
    '« {name} » coupé (données gardées)|« {name} » restauré|Expiré. Réactivez dans Modules.|Cache temp. seul ; données sûres.|Vider ({size})|Cache vidé|« {name} » aussi activé',
    'Modules et extensions|Général et à propos|Contenu téléchargeable|Masque non installés ; installés visibles|Onglets propres|Modules intégrés',
    'Local et Steam|Compagnons|Traduction et IA|Quota direct|Sélecteur 2D|Curseur rapide|Par projet|Aperçu|Barre latérale',
    '0 B Inactif|CSS pur|Canvas/GPU|DOM hôte|Non installé|En veille (activer parent)|Désactiver|Installation...|Désinstaller|Supprime fichiers ; réinstallable.|Désinstaller ({size})|Importer ZIP|Moteur Steam|Clavier 3D',
    'Réinitialiser|Instantané sans clé d\'abord ; garde vos données :|Comptes IA et clés|Fonds locaux et favoris|Extensions (DLC)|Sauvegardes mascotte',
    'Accès refusé.|Clé invalide.|Vérifiez clé.|Erreur réseau.|Réseau ou proxy.|Vérifiez proxy.|Erreur extension.|Échec ou verrou.|Importez ZIP.|Paramètres indisponibles.|Passerelle inactive.|Ouvrez dans hôte.|Échec sauvegarde.|Écriture ou hors ligne.|Vérifiez droits.|Échec.|Réponse inattendue.|Réessayez.',
    'Vérifier clé|Réessayer|Vérifier URL|Choisir profil',
    'Scène|Lueur ambiante inférieure|Rechercher titre ou ID...|Tout|Intégrés|Local|Médias Steam|Scènes|★ Fav|Aucun fond correspondant|Effacer filtres|Retiré des récents|Élément restauré|Contenu téléchargeable masqué. Activez-le dans Système ou importez un ZIP officiel.|Aucune scène active|Emplacement clair|Emplacement sombre',
    'Télémétrie|Modèles et saisie|Barre latérale|Auto|Activé|Désactivé|Compact|Les deux|Pack 3D non installé|Pack 3D installé|Réveiller 3D|Pack 3D en veille|Pack 3D installé|Pack 3D retiré|Retrait...|Studio|Natif|Panneau latéral|Externe|Fluide|Instantané',
    'Vérifier et enregistrer|Vérification...|Vérifier, enregistrer et quitter|Charger les modèles|Chargement...|{count} modèles chargés|Aucun modèle ; saisissez manuellement|Filtrer modèles...|Afficher la clé|Masquer la clé|Copier la clé|Copié|Désactiver|Activer|Désactivé|« {name} » supprimé, basculé vers « {next} »|« {name} » désactivé, basculé vers « {next} »|« {name} » supprimé, fonctions en pause|« {name} » désactivé, fonctions en pause|« {name} » supprimé|Compte restauré|Annulation expirée|Basculé vers la traduction locale gratuite|En pause (choisir un compte)|Choisir compte|Améliorateur de prompt|Effacer toutes les clés|Effacer toutes les clés API|Efface définitivement les clés API enregistrées. Vous devrez les ressaisir.|Effacer ({count} comptes)|Clés API effacées',
  ].join('|').split('|'),
  de:[
    'Maskottchen|Krabbe+Katze|Duo+Minis|Alle 4|Alle+Minis|Nur ausblenden|Preset|Feuerkrabbe|Schattenkatze|Sternendrache|Tiefseewal|Mini-Krabben x3|Klick Spots|Aktiv|Ruhend|2D-Bühne|Jederzeit aus',
    'Breite|Ungespeichert|Ungespeichert|Verlassen verwirft.|Bleiben|Verwerfen|Rückgängig|Cache leeren...',
    '„{name}“ aus (Daten behalten)|„{name}“ zurück|Abgelaufen. In Module aktivieren.|Nur Temp-Cache; Daten sicher.|Leeren ({size})|Cache geleert|„{name}“ auch aktiv',
    'Module & Erweiterungen|Allgemein & Info|Herunterladbare Inhalte|Blendet nicht installierte aus; installierte sichtbar|Eigene Tabs|Eingebettete Module',
    'Lokal & Steam|Pixel-Team|Übersetzung & KI|Kontingent|2D-Auswahl|Regler|Nach Projekt|Vorschau|Seitenleiste',
    '0 B Inaktiv|Reines CSS|Canvas/GPU|Host-DOM|Nicht installiert|Ruhend (Eltern ein)|Deaktivieren|Installiere...|Deinstallieren|Entfernt Dateien; neu installierbar.|Deinstallieren ({size})|ZIP importieren|Steam-Engine|3D-Tastatur',
    'Werkseinstellungen|Schlüsselfreie Sicherung zuerst; bewahrt persönliche Daten:|KI-Konten & Schlüssel|Lokale & Favoriten|Erweiterungen (DLC)|Maskottchen-Daten',
    'Zugriff abgelehnt.|Schlüssel ungültig.|Prüfen.|Verbindungsfehler.|Netz oder Proxy.|Proxy prüfen.|Erweiterungsfehler.|Download oder Sperre.|ZIP importieren.|Einstellungen fehlen.|Brücke inaktiv.|In Host öffnen.|Speichern fehlgeschlagen.|Schreibfehler/offline.|Rechte prüfen.|Fehlgeschlagen.|Unerwartet.|Erneut.',
    'Prüfen|Erneut|URL prüfen|Profil wählen',
    'Szene|Unteres Umgebungslicht|Titel oder ID suchen...|Alle|Intern|Lokal|Steam-Medien|Szenen|★ Fav|Keine passenden Hintergründe|Filter leeren|Aus Verlauf entfernt|Eintrag wiederhergestellt|Herunterladbare Inhalte sind ausgeblendet. In System aktivieren oder offizielles ZIP importieren.|Keine aktive Szene|Heller Slot|Dunkler Slot',
    'Telemetrie|Modelle & Eingabe|Seitenleiste|Auto|Ein|Aus|Kompakt|Beide|3D-Paket nicht installiert|3D-Paket installiert|3D aktivieren|3D-Paket ruht|3D-Paket installiert|3D-Paket entfernt|Entferne...|Studio|Standard|Seitenpanel|Extern|Sanft|Sofort',
    'Prüfen & speichern|Prüfe...|Prüfen, speichern & verlassen|Modelle abrufen|Lade...|{count} Modelle geladen|Keine Modelle; manuell eingeben|Modelle filtern...|Schlüssel zeigen|Schlüssel verbergen|Schlüssel kopieren|Kopiert|Deaktivieren|Aktivieren|Deaktiviert|„{name}“ gelöscht, gewechselt zu „{next}“|„{name}“ aus, gewechselt zu „{next}“|„{name}“ gelöscht, Funktionen pausiert|„{name}“ aus, Funktionen pausiert|„{name}“ gelöscht|Konto wiederhergestellt|Rückgängig abgelaufen|Sicher auf lokale Übersetzung gewechselt|Pausiert (Konto wählen)|Konto wählen|Prompt-Optimierer|Alle API-Schlüssel löschen|Alle gespeicherten API-Schlüssel löschen|Löscht gespeicherte API-Schlüssel dauerhaft. Neueingabe erforderlich.|Löschen ({count} Konten)|Alle API-Schlüssel gelöscht',
  ].join('|').split('|'),
  tr:[
    'Maskotlar|Yengeç+Kedi|İkili+mini|4 maskot|Tümü+mini|Yalnızca gizle|Ön ayar|Ateş Yengeci|Gölge Kedi|Yıldız Ejderi|Derin Balina|Mini Yengeç x3|Spot tıkla|Sahnede|Dinlenmede|2B sahne|İstediğinizde kapatın',
    'Genişlik|Kaydedilmedi|Kaydedilmedi|Ayrılırsanız silinir.|Kal|Vazgeç|Geri Al|Önbellek Temizle...',
    '"{name}" kapalı (veri korundu)|"{name}" geri yüklendi|Süre doldu. Modüllerden açın.|Yalnızca geçici önbellek; veri güvende.|Temizle ({size})|Önbellek temizlendi|"{name}" de açıldı',
    'Modüller ve Uzantılar|Genel ve Hakkında|İndirilebilir İçerik|Yüklü olmayanı gizler; yüklüler görünür|Bağımsız Sekmeler|Gömülü Modüller',
    'Yerel ve Steam|Piksel kadro|Çeviri ve YZ|Canlı kota|2B seçici|Hızlı kaydırıcı|Proje grupları|Önizleme|Yan çubuk',
    '0 B Kapalı|Saf CSS|Canvas/GPU|Ana DOM|Yüklü Değil|Uykuda (üst modülü aç)|Kapat|Yükleniyor...|Uzantıyı Kaldır|Dosyaları siler; tekrar yüklenebilir.|Kaldır ({size})|ZIP İçe Aktar|Steam Motoru|3B Klavye',
    'Fabrika Ayarları|Önce anahtarsız kopya alır; kişisel verileri korur:|YZ hesapları ve anahtarlar|Yerel ve favori duvar kağıtları|Yüklü uzantılar (DLC)|Maskot kayıtları',
    'Kimlik reddedildi.|Anahtar geçersiz.|Anahtarı kontrol et.|Bağlantı hatası.|Ağ veya proxy.|Proxy kontrol et.|Uzantı hatası.|İndirme veya kilit.|ZIP içe aktar.|Ayarlar açılamadı.|Bağlantı yok.|Uygulamadan aç.|Kaydedilemedi.|Yazma/çevrimdışı.|İzinleri kontrol et.|Başarısız.|Beklenmeyen yanıt.|Tekrar.',
    'Anahtarı Kontrol|Tekrar|URL Kontrol|Profil Seç',
    'Sahne|Alt Ortam Işığı|Başlık veya ID ara...|Tümü|Yerleşik|Yerel|Steam Medya|Sahneler|★ Fav|Eşleşen duvar kağıdı yok|Filtreleri Temizle|Son kullanılanlardan kaldırıldı|Öğe geri yüklendi|İndirilebilir içerik gizli. Sistem > Modüllerden açın veya resmi ZIP içe aktarın.|Aktif sahne yok|Açık Yuva|Koyu Yuva',
    'Telemetri|Model ve Giriş|Kenar Çubuğu|Oto|Açık|Kapalı|Kompakt|İkisi|3B Paketi kurulu değil|3B Paketi kurulu|3B Uyandır|3B Paketi uykuda|3B Paketi kurulu|3B Paketi kaldırıldı|Kaldırılıyor...|Studio|Yerleşik|Yan Panel|Harici|Akıcı|Anlık',
    'Doğrula ve Kaydet|Doğrulanıyor...|Doğrula, Kaydet ve Çık|Modelleri Getir|Alınıyor...|{count} model yüklendi|Model dönmedi; elle girin|Modelleri filtrele...|Anahtarı Göster|Anahtarı Gizle|Anahtarı Kopyala|Kopyalandı|Devre Dışı|Etkinleştir|Kapalı|"{name}" silindi, "{next}" profiline geçildi|"{name}" kapatıldı, "{next}" profiline geçildi|"{name}" silindi, bağlı özellikler duraklatıldı|"{name}" kapatıldı, bağlı özellikler duraklatıldı|"{name}" silindi|Hesap geri yüklendi|Geri alma süresi doldu|Ücretsiz yerel çeviriye geçildi|Duraklatıldı (hesap seçin)|Hesap Seç|İstem Geliştirici|Tüm API Anahtarlarını Sil|Tüm Kayıtlı API Anahtarlarını Sil|Kayıtlı API anahtarlarını kalıcı olarak siler. Yeniden girmeniz gerekir.|Sil ({count} hesap)|Tüm API anahtarları silindi',
  ].join('|').split('|'),
};
var reg=G?(G.__agPrismDockI18n=G.__agPrismDockI18n||{packs:{}}):{packs:{}};
if(!reg.packs||typeof reg.packs!=='object')reg.packs={};
for(var l in R){var v=R[l],t=reg.packs[l]||(reg.packs[l]={});for(var j=0;j<K.length;j++)t[K[j]]=v[j]||'';}
if(typeof window!=='undefined'&&window!==G)window.__agPrismDockI18n=reg;
if(typeof module==='object'&&module.exports)module.exports=reg;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);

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
  P('errAct.','review-key|retry|review-url|choose-profile')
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
  ].join('|').split('|'),
};
var reg=G?(G.__agPrismDockI18n=G.__agPrismDockI18n||{packs:{}}):{packs:{}};
if(!reg.packs||typeof reg.packs!=='object')reg.packs={};
for(var l in R){var v=R[l],t=reg.packs[l]||(reg.packs[l]={});for(var j=0;j<K.length;j++)t[K[j]]=v[j]||'';}
if(typeof window!=='undefined'&&window!==G)window.__agPrismDockI18n=reg;
if(typeof module==='object'&&module.exports)module.exports=reg;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);

export function humanError(code, id, locale = 'en') {
  const c = String(code || 'dlc_operation_failed'), locked = c === 'dlc_files_locked';
  const words = {
    'zh-CN': [`DLC ${id} 操作失败`, locked ? '文件仍被运行中的进程占用' : `校验或文件系统错误：${c}`, '停止相关运行时后重试，或检查目录权限'],
    'zh-TW': [`DLC ${id} 操作失敗`, locked ? '檔案仍被執行中的程序佔用' : `驗證或檔案系統錯誤：${c}`, '停止相關執行環境後重試，或檢查目錄權限'],
    en: [`DLC ${id} operation failed`, locked ? 'Files are still locked by a running process' : `Validation or filesystem error: ${c}`, 'Stop the related runtime and retry, or check directory permissions'],
    ja: [`DLC ${id} の処理に失敗しました`, locked ? '実行中のプロセスがファイルを使用しています' : `検証またはファイルシステムのエラー：${c}`, '関連するランタイムを停止して再試行するか、権限を確認してください'],
    ko: [`DLC ${id} 작업 실패`, locked ? '실행 중인 프로세스가 파일을 사용 중입니다' : `검증 또는 파일 시스템 오류: ${c}`, '관련 런타임을 중지한 뒤 다시 시도하거나 권한을 확인하세요'],
    es: [`Falló la operación del DLC ${id}`, locked ? 'Un proceso en ejecución mantiene los archivos bloqueados' : `Error de validación o del sistema de archivos: ${c}`, 'Detén el proceso relacionado y vuelve a intentarlo, o revisa los permisos'],
    fr: [`Échec de l’opération du DLC ${id}`, locked ? 'Un processus en cours verrouille encore les fichiers' : `Erreur de validation ou du système de fichiers : ${c}`, 'Arrête le processus concerné puis réessaie, ou vérifie les permissions'],
    de: [`DLC-Vorgang ${id} fehlgeschlagen`, locked ? 'Ein laufender Prozess sperrt die Dateien noch' : `Prüf- oder Dateisystemfehler: ${c}`, 'Beende den zugehörigen Prozess und versuche es erneut oder prüfe die Berechtigungen'],
    tr: [`${id} DLC işlemi başarısız oldu`, locked ? 'Çalışan bir işlem dosyaları hâlâ kilitliyor' : `Doğrulama veya dosya sistemi hatası: ${c}`, 'İlgili çalışma sürecini durdurup yeniden deneyin veya izinleri denetleyin'],
  };
  const [what, why, action] = words[locale] || words.en;
  return { what, why, action, message: `${what}. ${why}. ${action}.` };
}

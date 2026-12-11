import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../context/LanguageContext';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { isMr } = useLanguage();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      {isMr
        ? 'ऑफलाईन मोड — सेव्ह केलेली माहिती वापरली जात आहे.'
        : 'Offline Mode — Cached data is being used.'}
    </div>
  );
}

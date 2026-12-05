import React, { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { APP_VERSION_LABEL } from '../utils/examEngine';

export default function PwaUpdateBanner() {
    const [isUpdating, setIsUpdating] = useState(false);
    const [isExamMode, setIsExamMode] = useState(() =>
        typeof document !== 'undefined' && document.body?.dataset?.examActive === 'true'
    );

    useEffect(() => {
        if (typeof document === 'undefined' || !document.body) return undefined;
        const syncExamState = () => {
            setIsExamMode(document.body.dataset.examActive === 'true');
        };
        syncExamState();
        const observer = new MutationObserver(syncExamState);
        observer.observe(document.body, { attributes: true, attributeFilter: ['data-exam-active'] });
        return () => observer.disconnect();
    }, []);

    const {
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker
    } = useRegisterSW({
        onRegisteredSW(swUrl, registration) {
            if (!registration) return;

            // Cek update segera saat aplikasi / PWA dibuka
            registration.update().catch(() => { });

            // Cek update setiap kali aplikasi PWA dibuka kembali dari background
            const checkOnVisible = () => {
                if (document.visibilityState === 'visible') {
                    registration.update().catch(() => { });
                }
            };
            document.addEventListener('visibilitychange', checkOnVisible);
            window.addEventListener('focus', checkOnVisible);

            // Pemeriksaan berkala setiap 5 menit
            const interval = setInterval(() => {
                if (navigator.onLine) {
                    registration.update().catch(() => { });
                }
            }, 5 * 60 * 1000);

            return () => {
                document.removeEventListener('visibilitychange', checkOnVisible);
                window.removeEventListener('focus', checkOnVisible);
                clearInterval(interval);
            };
        },
        onRegisterError(err) {
            console.warn('PWA SW registration warning:', err);
        }
    });

    useEffect(() => {
        if (!('serviceWorker' in navigator)) return undefined;
        let refreshing = false;
        const onControllerChange = () => {
            if (document.body?.dataset?.examActive === 'true') return;
            if (refreshing) return;
            refreshing = true;
            window.location.reload();
        };
        navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
        return () => {
            navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        };
    }, []);

    const handleApplyUpdate = async () => {
        setIsUpdating(true);
        try {
            await updateServiceWorker(true);
            setTimeout(() => {
                window.location.reload();
            }, 1200);
        } catch (_) {
            window.location.reload();
        }
    };

    if (!needRefresh || isExamMode) return null;

    return (
        <div className="fixed top-4 inset-x-0 z-[99999] flex justify-center px-4 pointer-events-none animate-fade-in">
            <div className="pointer-events-auto w-full max-w-md bg-slate-900 text-white rounded-2xl shadow-2xl border border-indigo-500/40 p-4 flex items-center justify-between gap-3.5">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 flex items-center justify-center shrink-0 shadow-md">
                        <Sparkles size={20} className="text-white" />
                    </div>
                    <div>
                        <h4 className="font-extrabold text-xs sm:text-sm text-white leading-snug">
                            Pembaruan e-Quest ({APP_VERSION_LABEL}) Tersedia!
                        </h4>
                        <p className="text-[11px] text-slate-300 font-medium leading-relaxed mt-0.5">
                            Versi terbaru {APP_VERSION_LABEL} siap dipasang. Klik perbarui agar aplikasi otomatis memuat pembaruan terbaru.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        disabled={isUpdating}
                        onClick={handleApplyUpdate}
                        className="px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                    >
                        <RefreshCw size={13} className={isUpdating ? 'animate-spin' : ''} />
                        <span>{isUpdating ? 'Memuat...' : 'Update'}</span>
                    </button>
                    {!isUpdating && (
                        <button
                            type="button"
                            onClick={() => setNeedRefresh(false)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="Nanti"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

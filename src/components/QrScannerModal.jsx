import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, Upload, RefreshCw, AlertCircle, QrCode } from 'lucide-react';
import { generateStudentQrDataUrl } from '../utils/qrAndExportService';

export const StudentQrImage = ({ student, schoolId = '', className = 'w-20 h-20' }) => {
    const [src, setSrc] = useState('');

    useEffect(() => {
        let mounted = true;
        if (student && (student.nisn || student.nis)) {
            generateStudentQrDataUrl(student, schoolId)
                .then((url) => {
                    if (mounted) setSrc(url);
                })
                .catch(() => { });
        }
        return () => { mounted = false; };
    }, [student?.id, student?.nisn, student?.nis, student?.password, schoolId]);

    if (!src) {
        return (
            <div className={`${className} bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 border border-slate-200`}>
                <QrCode size={20} />
            </div>
        );
    }

    return <img src={src} alt={`QR ${student?.name || 'Peserta'}`} className={`${className} object-contain`} />;
};

export default function QrScannerModal({ isOpen, onClose, onScanSuccess }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const scanTimerRef = useRef(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [facingMode, setFacingMode] = useState('environment');
    const [isStarting, setIsStarting] = useState(false);

    const stopCamera = () => {
        if (scanTimerRef.current) {
            clearInterval(scanTimerRef.current);
            scanTimerRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
    };

    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            return undefined;
        }

        let cancelled = false;

        const startScanner = async () => {
            setErrorMsg('');
            setIsStarting(true);
            stopCamera();

            try {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    throw new Error('Kamera tidak tersedia pada browser ini. Silakan gunakan tombol Pilih Foto/Gambar Kartu QR di bawah.');
                }

                let mediaStream;
                try {
                    mediaStream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: { ideal: facingMode }, width: { ideal: 720 }, height: { ideal: 720 } },
                        audio: false
                    });
                } catch (_) {
                    mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                }

                if (cancelled) {
                    mediaStream.getTracks().forEach((t) => t.stop());
                    return;
                }

                streamRef.current = mediaStream;
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                    await videoRef.current.play().catch(() => { });
                }
                setIsStarting(false);

                const jsQRModule = await import('jsqr');
                const jsQR = jsQRModule.default || jsQRModule;
                const detector = typeof window !== 'undefined' && 'BarcodeDetector' in window
                    ? new window.BarcodeDetector({ formats: ['qr_code'] })
                    : null;

                scanTimerRef.current = setInterval(async () => {
                    const video = videoRef.current;
                    const canvas = canvasRef.current;
                    if (!video || !canvas || video.readyState < 2) return;

                    if (detector) {
                        try {
                            const codes = await detector.detect(video);
                            if (codes && codes.length > 0 && codes[0].rawValue) {
                                stopCamera();
                                onScanSuccess(codes[0].rawValue);
                                return;
                            }
                        } catch (_) {
                            // fallback ke jsQR
                        }
                    }

                    const w = video.videoWidth;
                    const h = video.videoHeight;
                    if (!w || !h) return;
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    ctx.drawImage(video, 0, 0, w, h);
                    const imgData = ctx.getImageData(0, 0, w, h);
                    const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' });
                    if (code && code.data) {
                        stopCamera();
                        onScanSuccess(code.data);
                    }
                }, 180);
            } catch (err) {
                setIsStarting(false);
                setErrorMsg(err?.message || 'Tidak dapat mengakses kamera. Pastikan izin kamera diaktifkan atau unggah gambar kartu QR.');
            }
        };

        startScanner();

        return () => {
            cancelled = true;
            stopCamera();
        };
    }, [isOpen, facingMode]);

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setErrorMsg('');

        try {
            const jsQRModule = await import('jsqr');
            const jsQR = jsQRModule.default || jsQRModule;
            const imgUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const maxDim = 1200;
                let w = img.width;
                let h = img.height;
                if (w > maxDim || h > maxDim) {
                    const ratio = Math.min(maxDim / w, maxDim / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const imageData = ctx.getImageData(0, 0, w, h);
                URL.revokeObjectURL(imgUrl);

                const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
                if (code && code.data) {
                    stopCamera();
                    onScanSuccess(code.data);
                } else {
                    setErrorMsg('QR Code tidak terbaca pada gambar tersebut. Pastikan gambar Kartu Peserta jelas dan tidak terpotong.');
                }
            };
            img.onerror = () => {
                URL.revokeObjectURL(imgUrl);
                setErrorMsg('Gagal memuat berkas gambar.');
            };
            img.src = imgUrl;
        } catch (_) {
            setErrorMsg('Gagal memproses gambar QR Code.');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 border border-slate-100 overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <QrCode size={20} />
                        </div>
                        <div>
                            <h3 className="font-extrabold text-base text-slate-900">Scan QR Kartu Peserta</h3>
                            <p className="text-[11px] text-slate-500 font-medium">Arahkan kamera ke QR Code pada Kartu Peserta</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => { stopCamera(); onClose(); }}
                        className="p-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-square flex items-center justify-center border-2 border-indigo-500/30 shadow-inner">
                    <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Bingkai bidik QR */}
                    <div className="absolute inset-10 border-2 border-indigo-400/80 rounded-2xl pointer-events-none shadow-[0_0_0_9999px_rgba(15,23,42,0.38)]">
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />
                    </div>

                    {isStarting && (
                        <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center text-white gap-2">
                            <Camera size={28} className="animate-pulse text-indigo-400" />
                            <span className="text-xs font-semibold">Mengaktifkan kamera...</span>
                        </div>
                    )}
                </div>

                {errorMsg && (
                    <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                        <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                        type="button"
                        onClick={() => setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'))}
                        className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <RefreshCw size={14} /> Balik Kamera
                    </button>
                    <label className="py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                        <Upload size={14} /> Pilih Gambar QR
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                </div>
            </div>
        </div>
    );
}

import React, { useState, useEffect, useRef } from 'react';
import { X, Download, QrCode, CheckCircle, Camera } from 'lucide-react';
import { Button } from './button';
import { motion, AnimatePresence } from 'framer-motion';
import { qrApi } from '../../services/api';
import toast from 'react-hot-toast';

interface QRModalProps {
  type: 'booking' | 'lending';
  id: number;
  onClose: () => void;
}

const QRModal: React.FC<QRModalProps> = ({ type, id, onClose }) => {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [scannerMode, setScannerMode] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const videoRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    const fetchQR = async () => {
      try {
        const res = type === 'booking'
          ? await qrApi.getBookingQR(id)
          : await qrApi.getLendingQR(id);
        const blob = res.data;
        const url = URL.createObjectURL(blob);
        setQrUrl(url);
      } catch {
        toast.error('Failed to load QR code');
      } finally {
        setLoading(false);
      }
    };
    fetchQR();

    return () => {
      if (qrUrl) URL.revokeObjectURL(qrUrl);
    };
  }, [type, id]);

  const handleDownload = () => {
    if (!qrUrl) return;
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `${type}-${id}-qr.png`;
    a.click();
  };

  const startScanner = async () => {
    setScannerMode(true);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText: string) => {
          scanner.stop().catch(() => {});
          try {
            const data = JSON.parse(decodedText);
            if (data.token) {
              const res = type === 'booking' ? await qrApi.checkin(data.token) : await qrApi.checkout(data.token);
              setScanResult(res.data.message);
              toast.success(res.data.message);
            }
          } catch {
            toast.error('Invalid QR code');
          }
          setScannerMode(false);
        },
        () => {}
      );
    } catch {
      toast.error('Camera access denied or unavailable');
      setScannerMode(false);
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
    setScannerMode(false);
  };

  return (
    <AnimatePresence>
      <div className="modal-overlay" onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="modal-content max-w-md"
          onClick={e => e.stopPropagation()}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-500" />
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <QrCode size={20} className="text-cyan-400" />
              {type === 'booking' ? 'Booking' : 'Lending'} QR Code
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl text-gray-400 dark:text-slate-500">
              <X size={20} />
            </Button>
          </div>

          {scanResult ? (
            <div className="text-center py-8">
              <CheckCircle size={64} className="mx-auto text-emerald-400 mb-4" />
              <p className="text-lg font-bold text-emerald-400">{scanResult}</p>
            </div>
          ) : scannerMode ? (
            <div className="space-y-4">
              <div id="qr-reader" ref={videoRef} className="w-full rounded-2xl overflow-hidden" />
              <Button onClick={stopScanner} variant="ghost" className="w-full h-12 rounded-xl text-red-400 border border-red-400/20">
                Cancel Scan
              </Button>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-12 w-12 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex justify-center p-4 rounded-2xl bg-white">
                {qrUrl && <img src={qrUrl} alt="QR Code" className="w-64 h-64" />}
              </div>
              <div className="flex gap-3">
                <Button onClick={handleDownload} className="flex-1 h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold gap-2">
                  <Download size={16} /> Download
                </Button>
                <Button onClick={startScanner} className="flex-1 h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold gap-2">
                  <Camera size={16} /> Scan to Check-In
                </Button>
              </div>
              {type === 'lending' && (
                <p className="text-xs text-center text-gray-400 dark:text-slate-500">
                  Scan to check out after returning the equipment.
                </p>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default QRModal;

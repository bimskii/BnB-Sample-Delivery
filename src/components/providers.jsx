'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Info, X, AlertTriangle } from 'lucide-react';

const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);

let toastSeq = 0;

export function Providers({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (type, message) => {
      const id = ++toastSeq;
      setToasts((t) => [...t, { id, type, message }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push]
  );

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setConfirmState({ ...opts, resolve })),
    []
  );

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}

        {/* Notifikasi toast */}
        <div className="fixed right-4 top-4 z-[100] flex w-80 flex-col gap-2 no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 shadow-card bg-white animate-[fadeIn_.15s_ease-out] ${
                t.type === 'success'
                  ? 'border-green-200'
                  : t.type === 'error'
                    ? 'border-red-200'
                    : 'border-blue-200'
              }`}
            >
              {t.type === 'success' ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-600" />
              ) : t.type === 'error' ? (
                <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
              ) : (
                <Info size={18} className="mt-0.5 shrink-0 text-blue-600" />
              )}
              <div className="min-w-0 flex-1 text-sm text-gray-700">{t.message}</div>
              <button onClick={() => dismiss(t.id)} className="text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Dialog konfirmasi */}
        {confirmState && (
          <ConfirmModal state={confirmState} onClose={(result) => { confirmState.resolve(result); setConfirmState(null); }} />
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

function ConfirmModal({ state, onClose }) {
  const [loading, setLoading] = useState(false);
  const danger = state.danger;

  // Jika action async, jalankan lalu tutup dengan true
  async function handleConfirm() {
    if (typeof state.action === 'function') {
      setLoading(true);
      try {
        await state.action();
        onClose(true);
      } catch {
        onClose(false);
      } finally {
        setLoading(false);
      }
    } else {
      onClose(true);
    }
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4 no-print">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div className={`rounded-full p-2 ${danger ? 'bg-red-100' : 'bg-primary-100'}`}>
            <AlertTriangle size={20} className={danger ? 'text-red-600' : 'text-primary-600'} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-800">{state.title || 'Konfirmasi'}</h3>
            <div className="mt-1 whitespace-pre-line text-sm text-gray-600">{state.message}</div>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => onClose(false)}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            {state.cancelText || 'Batal'}
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-60 ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-500 hover:bg-primary-600'
            }`}
          >
            {loading ? 'Memproses...' : state.confirmText || 'Ya, Lanjutkan'}
          </button>
        </div>
      </div>
    </div>
  );
}

export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);

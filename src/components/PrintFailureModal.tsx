import React from 'react';
import { Order } from '../types/pos';
import { AlertTriangle, RotateCw, Clock, CheckCircle2 } from 'lucide-react';

interface Props {
  order: Order;
  errorMessage?: string;
  onRetry: () => void;
  onPrintLater: () => void;
}

export const PrintFailureModal: React.FC<Props> = ({
  order,
  errorMessage,
  onRetry,
  onPrintLater,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div className="bg-zinc-900 border border-amber-600/50 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95">
        <div className="p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-bold text-white mb-1">⚠️ Impression impossible</h3>
            <p className="text-sm text-zinc-400">
              {errorMessage || "L'imprimante thermique ne répond pas ou est hors ligne."}
            </p>
          </div>

          <div className="p-3 bg-zinc-950/70 rounded-xl border border-zinc-800 text-left text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold mb-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Votre commande a bien été enregistrée et conservée :</span>
            </div>
            <div className="text-zinc-300 font-mono">
              • N° Commande : <strong className="text-white">{order.orderNumber}</strong>
            </div>
            <div className="text-zinc-300 font-mono">
              • Total : <strong className="text-white">{order.total} DH</strong>
            </div>
            <div className="text-zinc-400 text-[11px] mt-1 pt-1 border-t border-zinc-800">
              Vous pouvez réimprimer ce ticket à tout moment depuis le menu <strong>Commandes</strong>.
            </div>
          </div>
        </div>

        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex gap-3">
          <button
            type="button"
            onClick={onPrintLater}
            className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 transition-colors flex items-center justify-center gap-2"
          >
            <Clock className="w-4 h-4" />
            Imprimer plus tard
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-black bg-amber-400 hover:bg-amber-300 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-amber-400/20"
          >
            <RotateCw className="w-4 h-4" />
            Réessayer
          </button>
        </div>
      </div>
    </div>
  );
};

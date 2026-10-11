import React from 'react';
import { Order, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { X, Printer, CheckCircle } from 'lucide-react';

interface Props {
  order: Order;
  settings: PrinterSettings;
  onClose: () => void;
  onPrintNow: () => void;
  forceLandscape?: boolean;
}

export const ReceiptPreviewModal: React.FC<Props> = ({
  order,
  settings,
  onClose,
  onPrintNow,
  forceLandscape,
}) => {
  const isLandscape = forceLandscape ?? (order.orderType === 'livraison' && settings.landscapeLivraison);
  const rawHtml = isLandscape
    ? ThermalPrinterService.generateBonLivraisonLandscapeHtml(order, settings)
    : ThermalPrinterService.generateTicketCaisseHtml(order, settings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div
        className={`bg-zinc-900 border border-zinc-800 rounded-2xl w-full ${
          isLandscape ? 'max-w-2xl' : 'max-w-md'
        } overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/80">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-white text-base">
                {isLandscape ? 'Bon de Livraison (Paysage)' : 'Aperçu Ticket de Caisse'}
              </h3>
              <p className="text-xs text-zinc-400">
                Format thermique : {isLandscape ? 'Format Largeur Étendue' : settings.paperSize} • {settings.printerName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Slip Simulation Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-zinc-950 flex justify-center items-start">
          <div className="relative shadow-2xl filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]">
            {/* Serrated top edge */}
            <div className="h-2 w-full bg-white relative overflow-hidden" style={{
              backgroundImage: 'radial-gradient(circle, transparent, transparent 50%, #18181b 50%, #18181b 100%)',
              backgroundSize: '8px 8px',
              backgroundPosition: '0 -4px'
            }}></div>

            {/* Receipt body */}
            <div
              className="bg-white text-black p-4 select-text"
              dangerouslySetInnerHTML={{ __html: rawHtml }}
            />

            {/* Serrated bottom edge */}
            <div className="h-2 w-full bg-white relative overflow-hidden" style={{
              backgroundImage: 'radial-gradient(circle, #18181b 50%, transparent 50%)',
              backgroundSize: '8px 8px',
              backgroundPosition: '0 0'
            }}></div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle className="w-4 h-4" />
            <span>Commande enregistrée avec succès #{order.orderNumber}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={onPrintNow}
              className="py-2.5 px-5 rounded-xl text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Printer className="w-4 h-4" />
              Imprimer le Bon
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Delete, Check, X, RotateCcw } from 'lucide-react';

interface Props {
  title: string;
  value: string;
  unit?: string;
  onValueChange: (val: string) => void;
  onValidate: () => void;
  onClose: () => void;
  allowDecimals?: boolean;
  minAmount?: number;
  isArabic?: boolean;
}

export const NumericKeypad: React.FC<Props> = ({
  title,
  value,
  unit,
  onValueChange,
  onValidate,
  onClose,
  allowDecimals = false,
  minAmount,
  isArabic = false,
}) => {
  const handleDigit = (digit: string) => {
    onValueChange(value + digit);
  };

  const handleBackspace = () => {
    onValueChange(value.slice(0, -1));
  };

  const handleClear = () => {
    onValueChange('');
  };

  const numVal = parseFloat(value) || 0;
  const isInvalid = minAmount !== undefined && minAmount > 0 && numVal < minAmount && value.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 select-none animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-700 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-zinc-800 bg-zinc-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white text-base">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Display Screen */}
        <div className="p-5 bg-zinc-950 text-center border-b border-zinc-800/80">
          <div className="h-16 flex items-center justify-center bg-zinc-900 rounded-2xl border border-zinc-700/80 px-4">
            <span className="font-mono text-3xl font-black text-emerald-400 tracking-wider">
              {value || '0'}
            </span>
            {unit && <span className="ml-2 text-sm font-bold text-emerald-500">{unit}</span>}
          </div>

          {isInvalid && (
            <div className="text-rose-400 text-xs font-bold mt-2 animate-pulse">
              {isArabic
                ? `المبلغ أقل من الإجمالي المطلوب (${minAmount} درهم)`
                : `Le montant doit être au moins de ${minAmount} DH`}
            </div>
          )}
        </div>

        {/* Keypad Grid (Touch-first large buttons) */}
        <div className="p-4 bg-zinc-900 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-16 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:bg-emerald-500 active:text-zinc-950 text-white font-mono font-black text-2xl transition-all shadow-md active:scale-95 flex items-center justify-center border border-zinc-700/60"
            >
              {digit}
            </button>
          ))}

          {/* Bottom row: Clear, 0, Backspace */}
          <button
            type="button"
            onClick={handleClear}
            className="h-16 rounded-2xl bg-zinc-850 hover:bg-zinc-800 text-rose-400 font-bold text-xs flex flex-col items-center justify-center transition-all active:scale-95 border border-zinc-800"
            title="Effacer"
          >
            <RotateCcw className="w-4 h-4 mb-1" />
            <span>{isArabic ? 'مسح' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:bg-emerald-500 active:text-zinc-950 text-white font-mono font-black text-2xl transition-all shadow-md active:scale-95 flex items-center justify-center border border-zinc-700/60"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            className="h-16 rounded-2xl bg-zinc-850 hover:bg-zinc-800 text-amber-400 font-bold text-sm flex items-center justify-center transition-all active:scale-95 border border-zinc-800"
            title="Retour arrière"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        {/* Action Button: Valider */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 transition-colors"
          >
            {isArabic ? 'إلغاء' : 'Annuler'}
          </button>

          <button
            type="button"
            disabled={isInvalid}
            onClick={onValidate}
            className="flex-1 py-3 px-4 rounded-xl text-sm font-black text-zinc-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-98"
          >
            <Check className="w-5 h-5 stroke-[3]" />
            <span>{isArabic ? 'تأكيد' : 'Valider'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Product } from '../data/products';
import { CartItemOption } from '../types/pos';
import { X, Check } from 'lucide-react';

interface Props {
  product: Product;
  onClose: () => void;
  onConfirm: (options: CartItemOption, unitPrice: number) => void;
}

export const ProductOptionsModal: React.FC<Props> = ({ product, onClose, onConfirm }) => {
  const [selectedSize, setSelectedSize] = useState<'S' | 'G'>(
    product.sizes && product.sizes.length > 0 ? product.sizes[0].id : 'S'
  );

  const [selectedExtras, setSelectedExtras] = useState<string[]>(
    product.extras
      ? product.extras.filter((e) => e.defaultSelected).map((e) => e.id)
      : []
  );

  // Calculate dynamic unit price
  let currentPrice = product.basePrice;
  if (product.hasSizes && product.sizes) {
    const sizeObj = product.sizes.find((s) => s.id === selectedSize);
    if (sizeObj) currentPrice = sizeObj.price;
  }

  // Add extra prices
  if (product.extras) {
    product.extras.forEach((extra) => {
      if (selectedExtras.includes(extra.id)) {
        currentPrice += extra.price;
      }
    });
  }

  const toggleExtra = (extraId: string) => {
    setSelectedExtras((prev) =>
      prev.includes(extraId) ? prev.filter((id) => id !== extraId) : [...prev, extraId]
    );
  };

  const handleConfirm = () => {
    const chosenExtras = product.extras
      ? product.extras.filter((e) => selectedExtras.includes(e.id))
      : [];

    onConfirm(
      {
        size: product.hasSizes ? selectedSize : undefined,
        extras: chosenExtras,
      },
      currentPrice
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/80">
          <div>
            <h3 className="text-lg font-bold text-white">{product.name}</h3>
            <p className="text-xs text-zinc-400">Personnaliser votre article</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Sizes Selection for Pizza */}
          {product.hasSizes && product.sizes && (
            <div>
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider block mb-2">
                Taille de Pizza
              </label>
              <div className="grid grid-cols-2 gap-3">
                {product.sizes.map((s) => {
                  const isSelected = selectedSize === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSize(s.id)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-sm font-medium transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-950/40 text-emerald-400 shadow-sm shadow-emerald-900/40'
                          : 'border-zinc-800 bg-zinc-800/40 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <span className="font-bold text-base">{s.label}</span>
                      <span className="text-xs mt-1 text-emerald-400 font-bold">{s.price} DH</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Extras / Suppléments like Frites */}
          {product.extras && product.extras.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider block mb-2">
                Suppléments & Options
              </label>
              <div className="space-y-2">
                {product.extras.map((extra) => {
                  const isChecked = selectedExtras.includes(extra.id);
                  return (
                    <button
                      key={extra.id}
                      type="button"
                      onClick={() => toggleExtra(extra.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-sm font-medium transition-colors ${
                        isChecked
                          ? 'border-emerald-500 bg-emerald-950/30 text-white'
                          : 'border-zinc-800 bg-zinc-800/30 text-zinc-300 hover:bg-zinc-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-500 text-black'
                              : 'border-zinc-700 bg-zinc-900'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span>{extra.name}</span>
                      </div>
                      <span className="text-emerald-400 font-semibold">+{extra.price} DH</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Price Summary */}
          <div className="flex items-center justify-between pt-3 border-t border-zinc-800 text-sm">
            <span className="text-zinc-400">Prix unitaire calculé :</span>
            <span className="text-2xl font-black text-emerald-400 font-display">
              {currentPrice} <span className="text-sm font-bold text-emerald-500">DH</span>
            </span>
          </div>
        </div>

        <div className="p-4 bg-zinc-900/90 border-t border-zinc-800 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700 transition-colors text-sm"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-3 px-4 rounded-xl font-bold text-black bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-lg shadow-emerald-500/20 text-sm"
          >
            Ajouter au panier
          </button>
        </div>
      </div>
    </div>
  );
};

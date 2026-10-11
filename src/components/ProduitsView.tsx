import React, { useState } from 'react';
import { CATEGORIES } from '../data/categories';
import { TOTAL_PRODUCTS_COUNT } from '../data/products';
import { storage } from '../services/storage';
import { getProductImage } from '../data/productImages';
import { FolderOpen, Search, CheckCircle2 } from 'lucide-react';

export const ProduitsView: React.FC = () => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const productsList = storage.getMergedProducts();

  const filteredProducts = productsList.filter((p) => {
    if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
    if (searchQuery.trim()) {
      return (
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.categoryId.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Header */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Catalogue Officiel des Produits
              <span className="text-xs font-mono bg-zinc-800 text-teal-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {TOTAL_PRODUCTS_COUNT} produits
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              Liste complète immuable des {CATEGORIES.length} catégories et tarifs certifiés
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Rechercher produit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Category selector pills */}
      <div className="p-3 bg-zinc-950 border-b border-zinc-800/80 overflow-x-auto flex gap-1.5 shrink-0">
        <button
          onClick={() => setSelectedCat('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            selectedCat === 'all'
              ? 'bg-teal-500 text-zinc-950 shadow-md shadow-teal-500/20'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Toutes ({TOTAL_PRODUCTS_COUNT})
        </button>
        {CATEGORIES.map((cat) => {
          const count = productsList.filter((p) => p.categoryId === cat.id).length;
          const isSelected = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-teal-500 text-zinc-950 shadow-md shadow-teal-500/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-75 font-mono font-normal">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Products table / grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 content-start">
        {filteredProducts.map((p) => {
          const image = getProductImage(p.categoryId, p.name);
          const catName = CATEGORIES.find((c) => c.id === p.categoryId)?.name || p.categoryId;

          return (
            <div
              key={p.id}
              className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3 relative overflow-hidden group shadow-xs"
            >
              <img
                src={image}
                alt={p.name}
                className="w-14 h-14 rounded-xl object-cover shrink-0 border border-zinc-800"
                loading="lazy"
              />

              <div className="flex-1 min-w-0">
                <span className="text-[10px] text-teal-400 font-mono uppercase tracking-wider block">
                  {catName}
                </span>
                <h4 className="font-bold text-white text-xs truncate">{p.name}</h4>

                {/* Price display */}
                <div className="mt-1 flex items-baseline gap-1">
                  {p.hasSizes && p.sizes ? (
                    <div className="text-xs text-zinc-300 font-mono flex gap-2">
                      {p.sizes.map((s) => (
                        <span key={s.id} className="text-emerald-400 font-bold">
                          {s.id}: {s.price} DH
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-emerald-400 font-display font-black text-sm">
                      {p.basePrice} <span className="text-[10px]">DH</span>
                    </span>
                  )}
                </div>

                {p.extras && p.extras.length > 0 && (
                  <div className="text-[10px] text-zinc-500 mt-0.5">
                    Options : {p.extras.map((e) => `${e.name} +${e.price}DH`).join(', ')}
                  </div>
                )}
              </div>

              <div className="text-zinc-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-500/40" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

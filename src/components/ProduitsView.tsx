import React, { useMemo, useState } from 'react';
import { storage } from '../services/storage';
import { catalog, resizeImageToDataUrl, CatalogProduct } from '../services/catalogStore';
import { getProductImage } from '../data/productImages';
import type { ProductCustomization } from '../types/pos';
import { FolderOpen, Search, Plus, FolderPlus, Pencil, Trash2, X, ImagePlus, RotateCcw } from 'lucide-react';

interface ProductForm {
  mode: 'add' | 'edit';
  id?: string;
  isCustom: boolean;
  hasSizes: boolean;
}

export const ProduitsView: React.FC = () => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  // product modal
  const [form, setForm] = useState<ProductForm | null>(null);
  const [fName, setFName] = useState('');
  const [fPrice, setFPrice] = useState('');
  const [fCat, setFCat] = useState('');
  const [fImage, setFImage] = useState<string | undefined>(undefined);

  // category modal
  const [catModal, setCatModal] = useState(false);
  const [cName, setCName] = useState('');
  const [cIcon, setCIcon] = useState('🍽️');

  const categories = useMemo(() => catalog.getAllCategories(), [version]);
  const productsList = useMemo(() => catalog.getAllProducts(), [version]);
  const hiddenCount = useMemo(() => catalog.getHiddenIds().length, [version]);

  const filteredProducts = productsList.filter((p) => {
    if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.categoryId.toLowerCase().includes(q);
    }
    return true;
  });

  const selectedCategory = categories.find((c) => c.id === selectedCat);

  // ---------- product actions ----------
  const openAdd = () => {
    setForm({ mode: 'add', isCustom: true, hasSizes: false });
    setFName('');
    setFPrice('');
    setFCat(selectedCat !== 'all' ? selectedCat : categories[0]?.id || '');
    setFImage(undefined);
  };

  const openEdit = (p: CatalogProduct) => {
    setForm({ mode: 'edit', id: p.id, isCustom: !!p.isCustom, hasSizes: !!p.hasSizes });
    setFName(p.name);
    setFPrice(String(p.basePrice ?? ''));
    setFCat(p.categoryId);
    setFImage(p.image);
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFImage(await resizeImageToDataUrl(file));
    } catch {
      alert("Impossible de lire l'image.");
    }
    e.target.value = '';
  };

  const saveProduct = () => {
    if (!form) return;
    const price = parseFloat(fPrice.replace(',', '.'));

    if (form.mode === 'edit' && !form.isCustom) {
      // منتج أصلي: يُعدَّل سعره فقط
      if (isNaN(price) || price < 0) return alert('Prix invalide');
      storage.saveProductCustomization(form.id!, { basePrice: price } as ProductCustomization);
      setForm(null);
      refresh();
      return;
    }

    if (!fName.trim()) return alert('Nom requis');
    if (isNaN(price) || price < 0) return alert('Prix invalide');
    if (!fCat) return alert('Choisissez une catégorie');

    const ok =
      form.mode === 'add'
        ? !!catalog.addProduct({ name: fName, basePrice: price, categoryId: fCat, image: fImage })
        : catalog.updateProduct(form.id!, { name: fName.trim(), basePrice: price, categoryId: fCat, image: fImage });

    if (!ok) return alert("Échec de l'enregistrement (stockage plein ?). Utilisez une image plus petite.");
    setForm(null);
    refresh();
  };

  const deleteProduct = (p: CatalogProduct) => {
    if (!window.confirm(`Supprimer "${p.name}" ?`)) return;
    if (p.isCustom) catalog.deleteProduct(p.id);
    else catalog.hideBaseProduct(p.id);
    refresh();
  };

  // ---------- category actions ----------
  const saveCategory = () => {
    const cat = catalog.addCategory(cName, cIcon);
    if (!cat) return alert('Nom requis');
    setCatModal(false);
    setCName('');
    setCIcon('🍽️');
    setSelectedCat(cat.id);
    refresh();
  };

  const deleteCategory = () => {
    if (!selectedCategory?.custom) return;
    if (!window.confirm(`Supprimer la catégorie "${selectedCategory.name}" et ses produits ?`)) return;
    catalog.deleteCategory(selectedCategory.id);
    setSelectedCat('all');
    refresh();
  };

  const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500';

  const editingBase = form?.mode === 'edit' && !form.isCustom;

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
              Catalogue des Produits
              <span className="text-xs font-mono bg-zinc-800 text-teal-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {productsList.length} produits
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {categories.length} catégories · ajoutez, modifiez ou supprimez vos produits
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-52">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher produit..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
            />
          </div>
          <button
            onClick={() => setCatModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-200 border border-zinc-700 hover:border-teal-500"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Catégorie
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-teal-500 text-zinc-950 hover:bg-teal-400"
          >
            <Plus className="w-3.5 h-3.5" /> Produit
          </button>
        </div>
      </div>

      {/* Category pills */}
      <div className="p-3 bg-zinc-950 border-b border-zinc-800/80 overflow-x-auto flex gap-1.5 shrink-0 items-center">
        <button
          onClick={() => setSelectedCat('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            selectedCat === 'all'
              ? 'bg-teal-500 text-zinc-950 shadow-md shadow-teal-500/20'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Toutes ({productsList.length})
        </button>
        {categories.map((cat) => {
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
              {cat.custom && cat.icon ? <span>{cat.icon}</span> : null}
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-75 font-mono font-normal">({count})</span>
            </button>
          );
        })}
        {selectedCategory?.custom && (
          <button
            onClick={deleteCategory}
            className="ml-1 px-2 py-1.5 rounded-xl text-xs font-bold text-red-400 border border-red-500/30 hover:bg-red-500/10 whitespace-nowrap flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Supprimer catégorie
          </button>
        )}
        {hiddenCount > 0 && (
          <button
            onClick={() => {
              catalog.restoreAllHidden();
              refresh();
            }}
            className="ml-1 px-2 py-1.5 rounded-xl text-xs text-zinc-400 border border-zinc-800 hover:text-white whitespace-nowrap flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restaurer ({hiddenCount})
          </button>
        )}
      </div>

      {/* Products grid */}
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 content-start">
        {filteredProducts.map((p) => {
          const image = p.image || getProductImage(p.categoryId, p.name);
          const catName = categories.find((c) => c.id === p.categoryId)?.name || p.categoryId;

          return (
            <div
              key={p.id}
              className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800/80 flex items-center gap-3 relative overflow-hidden shadow-xs"
            >
              <img
                src={image}
                alt={p.name}
                className="w-14 h-14 rounded-xl object-cover shrink-0 border border-zinc-800"
                loading="lazy"
              />

              <div className="flex-1 min-w-0">
                <span className="text-[10px] text-teal-400 font-mono uppercase tracking-wider block">{catName}</span>
                <h4 className="font-bold text-white text-xs truncate">{p.name}</h4>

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

              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(p)}
                  className="w-7 h-7 rounded-lg bg-zinc-800 text-zinc-300 hover:text-teal-400 flex items-center justify-center"
                  aria-label="Modifier"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteProduct(p)}
                  className="w-7 h-7 rounded-lg bg-zinc-800 text-zinc-300 hover:text-red-400 flex items-center justify-center"
                  aria-label="Supprimer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product modal */}
      {form && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-sm">
                {form.mode === 'add' ? 'Nouveau produit' : 'Modifier le produit'}
              </h3>
              <button onClick={() => setForm(null)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingBase && (
              <p className="text-[11px] text-zinc-500">
                Produit officiel : seul le prix peut être modifié
                {form.hasSizes ? ' (les tailles se règlent dans Paramètres)' : ''}.
              </p>
            )}

            <input
              className={inputCls}
              placeholder="Nom du produit"
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              disabled={editingBase}
            />
            <input
              className={inputCls}
              placeholder="Prix (DH)"
              inputMode="decimal"
              value={fPrice}
              onChange={(e) => setFPrice(e.target.value)}
              disabled={editingBase && form.hasSizes}
            />
            <select
              className={inputCls}
              value={fCat}
              onChange={(e) => setFCat(e.target.value)}
              disabled={editingBase}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {!editingBase && (
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                  {fImage ? (
                    <img src={fImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImagePlus className="w-5 h-5 text-zinc-600" />
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-800 text-zinc-200 hover:text-white cursor-pointer text-center">
                    Choisir une image
                    <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                  </label>
                  {fImage && (
                    <button onClick={() => setFImage(undefined)} className="text-[11px] text-red-400 hover:underline">
                      Retirer l'image
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              onClick={saveProduct}
              className="w-full py-2 rounded-xl text-sm font-bold bg-teal-500 text-zinc-950 hover:bg-teal-400"
            >
              Enregistrer
            </button>
          </div>
        </div>
      )}

      {/* Category modal */}
      {catModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold text-sm">Nouvelle catégorie</h3>
              <button onClick={() => setCatModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              className={inputCls}
              placeholder="Nom de la catégorie"
              value={cName}
              onChange={(e) => setCName(e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="Icône (emoji)"
              value={cIcon}
              onChange={(e) => setCIcon(e.target.value)}
            />
            <button
              onClick={saveCategory}
              className="w-full py-2 rounded-xl text-sm font-bold bg-teal-500 text-zinc-950 hover:bg-teal-400"
            >
              Ajouter
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

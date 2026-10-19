import React, { useMemo, useState } from 'react';
import { credit } from '../services/credit';
import { I18nService } from '../services/i18n';
import { X, Search, UserPlus, Trash2, Phone, Banknote, Users } from 'lucide-react';

interface Props {
  onClose: () => void;
  onChanged?: () => void;
}

const fmt = (n: number) => `${Math.round(n * 100) / 100}`;

export const CreditView: React.FC<Props> = ({ onClose, onChanged }) => {
  const isArabic = I18nService.getLang() === 'ar';

  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [amount, setAmount] = useState('');

  const refresh = () => {
    setVersion((v) => v + 1);
    onChanged?.();
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return credit
      .getSummaries()
      .filter((r) => !q || r.customer.name.toLowerCase().includes(q) || (r.customer.phone || '').includes(q))
      .sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, search]);

  const totalOutstanding = useMemo(() => credit.getTotalOutstanding(), [version]);
  const selected = rows.find((r) => r.customer.id === selectedId) || credit.getSummaries().find((r) => r.customer.id === selectedId);
  const history = useMemo(() => (selectedId ? credit.getHistory(selectedId) : []), [selectedId, version]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
  };

  const handleAddCustomer = () => {
    const c = credit.addCustomer(newName, newPhone);
    if (!c) {
      alert(isArabic ? 'الاسم مطلوب أو الزبون موجود مسبقاً' : 'Nom requis ou client déjà existant');
      return;
    }
    setNewName('');
    setNewPhone('');
    setShowAdd(false);
    setSelectedId(c.id);
    refresh();
  };

  const handlePay = (value: number) => {
    if (!selectedId) return;
    const res = credit.addPayment(selectedId, value);
    if (!res.ok) {
      if (res.error === 'too_much') {
        alert(isArabic ? 'المبلغ أكبر من الدين المتبقي' : 'Le montant dépasse la dette restante');
      } else if (res.error === 'invalid') {
        alert(isArabic ? 'أدخل مبلغاً صحيحاً' : 'Entrez un montant valide');
      } else {
        alert(isArabic ? 'تعذر الحفظ' : "Échec de l'enregistrement");
      }
      return;
    }
    setAmount('');
    refresh();
  };

  const handleDeletePayment = (id: string) => {
    if (!window.confirm(isArabic ? 'حذف هذه الدفعة؟' : 'Supprimer ce paiement ?')) return;
    credit.deletePayment(id);
    refresh();
  };

  const handleDeleteCustomer = () => {
    if (!selected) return;
    if (!window.confirm(isArabic ? `حذف الزبون "${selected.customer.name}"؟` : `Supprimer "${selected.customer.name}" ?`)) return;
    if (!credit.deleteCustomer(selected.customer.id)) {
      alert(isArabic ? 'لا يمكن حذف زبون له سجل' : 'Impossible : ce client a un historique');
      return;
    }
    setSelectedId(null);
    refresh();
  };

  const inputCls =
    'w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500';

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col">
      {/* Header */}
      <div className="p-4 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white">{isArabic ? 'الكريدي (ديون الزبائن)' : 'Crédit clients'}</h2>
            <p className="text-xs text-zinc-400">
              {isArabic ? 'إجمالي ما لك عند الزبائن:' : 'Total à recevoir :'}{' '}
              <span className="text-amber-400 font-mono font-bold">{fmt(totalOutstanding)} DH</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-2 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1.5"
        >
          <X className="w-4 h-4" />
          {isArabic ? 'إغلاق' : 'Fermer'}
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 overflow-hidden">
        {/* LEFT: customers list */}
        <div className="flex flex-col border-e border-zinc-800 overflow-hidden">
          <div className="p-3 flex gap-2 shrink-0">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                className={`${inputCls} pl-8`}
                placeholder={isArabic ? 'بحث بالاسم أو الهاتف' : 'Rechercher nom / téléphone'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="px-3 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center gap-1.5 shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              {isArabic ? 'زبون جديد' : 'Nouveau'}
            </button>
          </div>

          {showAdd && (
            <div className="mx-3 mb-3 p-3 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 shrink-0">
              <input
                className={inputCls}
                placeholder={isArabic ? 'اسم الزبون' : 'Nom du client'}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <input
                className={inputCls}
                placeholder={isArabic ? 'رقم الهاتف (اختياري)' : 'Téléphone (optionnel)'}
                inputMode="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
              <button
                type="button"
                onClick={handleAddCustomer}
                className="w-full py-2 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-zinc-950"
              >
                {isArabic ? 'إضافة' : 'Ajouter'}
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5">
            {rows.map((r) => (
              <button
                key={r.customer.id}
                type="button"
                onClick={() => {
                  setSelectedId(r.customer.id);
                  setAmount('');
                }}
                className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors ${
                  selectedId === r.customer.id
                    ? 'border-amber-500 bg-amber-950/30'
                    : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{r.customer.name}</div>
                  {r.customer.phone && (
                    <div className="text-[11px] text-zinc-400 font-mono flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {r.customer.phone}
                    </div>
                  )}
                </div>
                <div className="text-end shrink-0">
                  <div
                    className={`font-mono font-black text-sm ${r.balance > 0 ? 'text-amber-400' : 'text-emerald-400'}`}
                  >
                    {fmt(r.balance)} DH
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {r.balance > 0 ? (isArabic ? 'عليه' : 'doit') : isArabic ? 'مسدَّد' : 'à jour'}
                  </div>
                </div>
              </button>
            ))}

            {rows.length === 0 && (
              <div className="p-8 text-center text-xs text-zinc-500">
                {isArabic ? 'لا يوجد زبائن بعد. أضف أول زبون.' : 'Aucun client. Ajoutez le premier.'}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: customer detail */}
        <div className="flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-sm text-zinc-500 p-6 text-center">
              {isArabic ? 'اختر زبوناً لعرض دينه وتسجيل دفعة' : 'Choisissez un client pour voir sa dette et encaisser'}
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-zinc-800 space-y-3 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-white truncate">{selected.customer.name}</h3>
                    {selected.customer.phone && (
                      <div className="text-xs text-zinc-400 font-mono">{selected.customer.phone}</div>
                    )}
                  </div>
                  <div className="text-end shrink-0">
                    <div className="text-[10px] text-zinc-400 uppercase">
                      {isArabic ? 'المتبقي عليه' : 'Reste à payer'}
                    </div>
                    <div
                      className={`text-3xl font-black font-display ${
                        selected.balance > 0 ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {fmt(selected.balance)} <span className="text-base">DH</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 text-[11px] text-zinc-400 font-mono">
                  <span>
                    {isArabic ? 'أخذ:' : 'Pris :'} {fmt(selected.totalCredit)} DH
                  </span>
                  <span>
                    {isArabic ? 'دفع:' : 'Payé :'} {fmt(selected.totalPaid)} DH
                  </span>
                </div>

                {selected.balance > 0 && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        className={inputCls}
                        placeholder={isArabic ? 'المبلغ المدفوع (DH)' : 'Montant payé (DH)'}
                        inputMode="decimal"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => handlePay(parseFloat(amount.replace(',', '.')))}
                        className="px-4 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center gap-1.5 shrink-0"
                      >
                        <Banknote className="w-4 h-4" />
                        {isArabic ? 'قبض' : 'Encaisser'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePay(selected.balance)}
                      className="w-full py-2 rounded-xl text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 hover:bg-emerald-900/60"
                    >
                      {isArabic ? `تسديد الدين كاملاً (${fmt(selected.balance)} DH)` : `Tout payer (${fmt(selected.balance)} DH)`}
                    </button>
                  </div>
                )}

                {history.length === 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteCustomer}
                    className="text-[11px] text-rose-400 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    {isArabic ? 'حذف الزبون' : 'Supprimer le client'}
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {history.map((h) => (
                  <div
                    key={`${h.type}-${h.id}`}
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-white">
                        {h.type === 'order'
                          ? `${isArabic ? 'طلب' : 'Commande'} ${h.label}`
                          : isArabic
                          ? 'دفعة'
                          : 'Paiement'}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">{formatDate(h.date)}</div>
                      {h.type === 'order' && h.items && (
                        <div className="mt-1.5 space-y-0.5 border-t border-zinc-800 pt-1.5">
                          {h.items.map((it, i) => (
                            <div key={i} className="text-[11px] text-zinc-300 flex justify-between gap-3">
                              <span className="truncate">
                                {it.quantity} × {it.name}
                              </span>
                              <span className="font-mono text-zinc-400 shrink-0">{fmt(it.total)} DH</span>
                            </div>
                          ))}
                          {!!h.deliveryFee && (
                            <div className="text-[11px] text-zinc-400 flex justify-between gap-3">
                              <span>{isArabic ? 'رسوم التوصيل' : 'Livraison'}</span>
                              <span className="font-mono shrink-0">{fmt(h.deliveryFee)} DH</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono font-black ${h.type === 'order' ? 'text-amber-400' : 'text-emerald-400'}`}
                      >
                        {h.type === 'order' ? '+' : '−'}
                        {fmt(h.amount)} DH
                      </span>
                      {h.type === 'payment' && (
                        <button
                          type="button"
                          onClick={() => handleDeletePayment(h.id)}
                          className="p-1 rounded-lg text-zinc-500 hover:text-rose-400"
                          aria-label="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {history.length === 0 && (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    {isArabic ? 'لا توجد عمليات بعد' : 'Aucune opération'}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

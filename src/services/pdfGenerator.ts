import { jsPDF } from 'jspdf';
import { DailyReport, Order } from '../types/pos';

export function sanitizeFileName(name: string): string {
  // Replace Windows prohibited characters: \ / : * ? " < > | and spaces
  return name.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_');
}

export function generateDailyReportPDF(
  report: DailyReport,
  brandName: string,
  ordersForDay: Order[],
  isArabic = false
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const cleanBrand = brandName.trim() || 'RESTAURANT';
  const [year, month, day] = report.businessDate.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  // Safe file name: Rapport_ILAMSA_FOOD_08-10-2026.pdf
  const fileName = `Rapport_${sanitizeFileName(cleanBrand)}_${day}-${month}-${year}.pdf`;

  // Header Banner Background
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Brand Name in large bold text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(cleanBrand.toUpperCase(), 14, 18);

  // Document Title
  doc.setFontSize(12);
  doc.setTextColor(52, 211, 153); // emerald-400
  doc.text(isArabic ? 'RAPPORT JOURNALIER DES VENTES (POS)' : 'RAPPORT JOURNALIER DES VENTES', 14, 28);

  // Date in header right corner
  doc.setTextColor(203, 213, 225); // slate-300
  doc.setFontSize(11);
  doc.text(`Date : ${formattedDate}`, pageWidth - 14, 20, { align: 'right' });
  doc.text(`Tickets : ${report.ordersCount}`, pageWidth - 14, 28, { align: 'right' });

  // Main KPI Box: Chiffre d'affaires
  let currentY = 52;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(14, currentY, pageWidth - 28, 26, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139); // slate-500
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text("CHIFFRE D'AFFAIRES GLOBAL / TOTAL REVENUE", 20, currentY + 9);

  doc.setTextColor(16, 185, 129); // emerald-600
  doc.setFontSize(20);
  doc.text(`${report.totalGeneral.toLocaleString()} DH`, 20, currentY + 20);

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(11);
  doc.text(`Total commandes realisees : ${report.ordersCount}`, pageWidth - 20, currentY + 16, { align: 'right' });

  // SECTION 1: REPARTITION PAR CANAL DE VENTE (Type de commande)
  currentY += 36;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('1. REPARTITION PAR CANAL DE VENTE', 14, currentY);

  currentY += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, currentY, pageWidth - 14, currentY);

  currentY += 6;
  // Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(14, currentY, pageWidth - 28, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('CANAL', 18, currentY + 5.5);
  doc.text('NBRE COMMANDES', 80, currentY + 5.5);
  doc.text('FRAIS LIVRAISON', 130, currentY + 5.5);
  doc.text('TOTAL VENTES', pageWidth - 18, currentY + 5.5, { align: 'right' });

  // Rows
  const channels = [
    {
      name: 'LIVRAISON (A domicile)',
      count: report.livraison.count,
      fees: `${report.livraison.deliveryFees} DH`,
      total: `${report.livraison.total} DH`,
    },
    {
      name: 'A EMPORTER (Comptoir)',
      count: report.aEmporter.count,
      fees: '-',
      total: `${report.aEmporter.total} DH`,
    },
    {
      name: 'SUR PLACE (En salle / Tables)',
      count: report.surPlace.count,
      fees: '-',
      total: `${report.surPlace.total} DH`,
    },
  ];

  currentY += 8;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);

  channels.forEach((ch, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, pageWidth - 28, 8, 'F');
    }
    doc.text(ch.name, 18, currentY + 5.5);
    doc.text(String(ch.count), 80, currentY + 5.5);
    doc.text(ch.fees, 130, currentY + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.text(ch.total, pageWidth - 18, currentY + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    currentY += 8;
  });

  // SECTION 2: REPARTITION PAR MODE DE PAIEMENT
  currentY += 8;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('2. REPARTITION PAR MODE DE PAIEMENT', 14, currentY);

  currentY += 4;
  doc.line(14, currentY, pageWidth - 14, currentY);

  currentY += 6;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, currentY, pageWidth - 28, 8, 'F');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('MODE DE REGLEMENT', 18, currentY + 5.5);
  doc.text('NBRE TRANSACTIONS', 100, currentY + 5.5);
  doc.text('MONTANT ENCAISSE', pageWidth - 18, currentY + 5.5, { align: 'right' });

  // Count payments
  const espCount = ordersForDay.filter((o) => o.paymentMethod === 'especes').length;
  const carteCount = ordersForDay.filter((o) => o.paymentMethod === 'carte').length;
  const virCount = ordersForDay.filter((o) => o.paymentMethod === 'virement').length;

  const payments = [
    { name: 'ESPECES (Caisse physique)', count: espCount, amount: `${report.paymentBreakdown.especes} DH` },
    { name: 'CARTE BANCAIRE (TPE)', count: carteCount, amount: `${report.paymentBreakdown.carte} DH` },
    { name: 'VIREMENT BANCAIRE', count: virCount, amount: `${report.paymentBreakdown.virement} DH` },
  ];

  currentY += 8;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);

  payments.forEach((p, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, pageWidth - 28, 8, 'F');
    }
    doc.text(p.name, 18, currentY + 5.5);
    doc.text(String(p.count), 100, currentY + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.text(p.amount, pageWidth - 18, currentY + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    currentY += 8;
  });

  // TOTAL JOURNEE SUMMARY BOX
  currentY += 8;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(14, currentY, pageWidth - 28, 14, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL JOURNEE :', 22, currentY + 9);
  doc.setTextColor(52, 211, 153);
  doc.setFontSize(14);
  doc.text(`${report.totalGeneral.toLocaleString()} DH`, pageWidth - 22, currentY + 9.5, { align: 'right' });

  // FOOTER NOTE
  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text(
    `Document genere automatiquement par le systeme de caisse POS - ${cleanBrand} - Certifie conforme.`,
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 10,
    { align: 'center' }
  );

  // Save document
  doc.save(fileName);
}

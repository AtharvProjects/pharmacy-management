import jsPDF from 'jspdf';
import 'jspdf-autotable';

export function generateInvoicePDF(invoice, settings, action = 'save') {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // Header
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.shop_name || 'Shree Samarth Medical', pageWidth / 2, 20, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  if (settings.shop_address) doc.text(settings.shop_address, pageWidth / 2, 26, { align: 'center' });
  
  const infoLine = [settings.shop_phone && `Ph: ${settings.shop_phone}`, settings.shop_gst && `GST: ${settings.shop_gst}`, settings.shop_dl && `DL: ${settings.shop_dl}`].filter(Boolean).join(' | ');
  if (infoLine) doc.text(infoLine, pageWidth / 2, 31, { align: 'center' });

  // Line
  doc.setDrawColor(200);
  doc.line(margin, 34, pageWidth - margin, 34);

  // Invoice details
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', pageWidth / 2, 40, { align: 'center' });

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    let y = 46;
    doc.text(`Invoice #: ${invoice.invoice_number}`, margin, y);
    doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString('en-IN')}`, pageWidth - margin, y, { align: 'right' });
    y += 5;
    if (invoice.customer_name) {
      doc.text(`Customer: ${invoice.customer_name}`, margin, y);
      if (invoice.customer_phone) doc.text(`Phone: ${invoice.customer_phone}`, pageWidth - margin, y, { align: 'right' });
      y += 5;
    }
    if (invoice.doctor_name) {
      doc.text(`Doctor: Dr. ${invoice.doctor_name}${invoice.doctor_hospital ? ` (${invoice.doctor_hospital})` : ''}`, margin, y);
      y += 5;
    }
    y += 2;

    // Items table
    const rows = (invoice.items || []).map((item, i) => [
      i + 1,
      `${item.brand_name}\n${item.company_name || ''}`,
      item.batch_number,
      item.expiry_date,
      item.quantity,
      `Rs. ${item.unit_price.toFixed(2)}`,
      `${item.gst_percent}%`,
      item.discount_percent > 0 ? `${item.discount_percent}%` : '-',
      `Rs. ${item.total.toFixed(2)}`,
    ]);

    doc.autoTable({
      startY: y,
      head: [['#', 'Medicine', 'Batch', 'Expiry', 'Qty', 'Rate', 'GST', 'Disc', 'Total']],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [167, 199, 231], textColor: [30, 58, 95], fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7.5 },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 44 },
        8: { halign: 'right' },
      },
      margin: { left: margin, right: margin },
    });

    y = doc.lastAutoTable.finalY + 8;

    // Totals
    const rightX = pageWidth - margin;
    doc.setFontSize(9);
    doc.text(`Subtotal:`, rightX - 50, y); doc.text(`Rs. ${invoice.subtotal.toFixed(2)}`, rightX, y, { align: 'right' });
    y += 5;
    doc.text(`GST:`, rightX - 50, y); doc.text(`Rs. ${invoice.gst_amount.toFixed(2)}`, rightX, y, { align: 'right' });
    y += 5;
    if (invoice.discount_amount > 0) {
      doc.text(`Discount:`, rightX - 50, y); doc.text(`-Rs. ${invoice.discount_amount.toFixed(2)}`, rightX, y, { align: 'right' });
      y += 5;
    }
    doc.setDrawColor(200);
    doc.line(rightX - 55, y - 1, rightX, y - 1);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Total:`, rightX - 50, y + 4); doc.text(`Rs. ${invoice.total_amount.toFixed(2)}`, rightX, y + 4, { align: 'right' });
    y += 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Payment: ${invoice.payment_mode}`, margin, y);
    if (invoice.credit_amount > 0) {
      doc.text(`Credit Amount: Rs. ${invoice.credit_amount.toFixed(2)}`, margin, y + 4);
    }


  // Footer
  doc.setFontSize(7);
  doc.text('Thank you for choosing Shree Samarth Medical!', pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });

  if (action === 'print') {
    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  } else {
    doc.save(`Invoice_${invoice.invoice_number}.pdf`);
  }

  return doc;
}

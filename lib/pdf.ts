import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { OrderItem, SiteSettings } from '@/lib/types';

function safePdfText(input: unknown, fallback: string = '-'): string {
  const str = String(input ?? '')
    .replace(/৳/g, 'BDT ')
    .replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, '')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return str || fallback;
}

function formatBdt(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return `BDT ${num.toLocaleString('en-US')}`;
}

function drawCenteredShopHeader(
  doc: jsPDF,
  shopName: string,
  subtitle: string,
  supportPhone: string
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;

  // Sleek dark slate top banner with rose accent strip
  doc.setFillColor(10, 18, 34);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(225, 29, 72);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  // Middle Top: Prominent Centered Shop Name
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(safePdfText(shopName, "Sonic's E-Shop").toUpperCase(), centerX, 14.5, {
    align: 'center',
  });

  // Centered Subtitle & Contact Row
  doc.setTextColor(248, 113, 113);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(safePdfText(subtitle), centerX, 22, { align: 'center' });

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `WhatsApp / Helpline: ${safePdfText(supportPhone, '01733185830')}  |  sonic-s-e-shop.vercel.app`,
    centerX,
    28.5,
    { align: 'center' }
  );

  return 43;
}

function drawCenteredFooter(doc: jsPDF, shopName: string, devCredit: string) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Thank you for choosing ${safePdfText(shopName, "Sonic's E-Shop")} | Developed by ${safePdfText(devCredit, 'ASIF IQBAL')}`,
      14,
      pageHeight - 10
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 10, {
      align: 'right',
    });
  }
}

/**
 * Generates and downloads a clean branded PDF invoice for a single order
 * with Shop Name centered at the top middle followed by full order details.
 */
export function downloadOrderInvoicePdf(
  order: OrderItem,
  settings?: Partial<SiteSettings>
): void {
  const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  const shopName = settings?.siteName || "Sonic's E-Shop";
  const supportPhone = settings?.supportPhone || '01733185830';
  const devCredit = settings?.footerDeveloperText || 'ASIF IQBAL';

  let cursorY = drawCenteredShopHeader(
    doc,
    shopName,
    'OFFICIAL ORDER INVOICE & TOP-UP RECEIPT',
    supportPhone
  );

  // Two side-by-side summary cards below the centered shop header
  const colGap = 6;
  const boxWidth = (pageWidth - 28 - colGap) / 2;
  const boxHeight = 32;

  // Left Card: Invoice Summary
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, cursorY, boxWidth, boxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('INVOICE DETAILS', 18, cursorY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Order ID:  ${safePdfText(order.id)}`, 18, cursorY + 13.5);
  doc.text(`Date:      ${safePdfText(order.date)}`, 18, cursorY + 19.5);
  doc.text(`Status:    ${safePdfText(order.status).toUpperCase()}`, 18, cursorY + 25.5);

  // Right Card: Payment Summary
  const rightX = 14 + boxWidth + colGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, cursorY, boxWidth, boxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('PAYMENT SUMMARY', rightX + 4, cursorY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Method:      ${safePdfText(order.paymentMethod)}`, rightX + 4, cursorY + 13.5);
  doc.text(`Last4/TrxID: ${safePdfText(order.senderLastDigits)}`, rightX + 4, cursorY + 19.5);
  doc.text(`Coupon:      ${safePdfText(order.couponCode || 'None')}`, rightX + 4, cursorY + 25.5);

  cursorY += boxHeight + 8;

  // Section 1: Itemized Packages Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Order Packages', 14, cursorY);

  const packageRows = (order.packages || []).map((pkg, idx) => [
    String(idx + 1),
    safePdfText(order.gameName),
    safePdfText(pkg.name),
    formatBdt(pkg.price),
  ]);

  const subtotal = (order.packages || []).reduce((sum, p) => sum + Number(p.price || 0), 0);
  const shippingFee = Number(order.shippingFee || 0);
  const discount = Number(order.discountAmount || 0);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['#', 'Product / Game', 'Package / Variant', 'Price']],
    body: packageRows.length > 0 ? packageRows : [['1', safePdfText(order.gameName), 'Item', formatBdt(order.totalAmount)]],
    foot: [
      ...(discount > 0 ? [['', '', 'Coupon Discount', `- ${formatBdt(discount)}`]] : []),
      ...(shippingFee > 0 ? [['', '', 'Delivery Fee', formatBdt(shippingFee)]] : []),
      ['', '', 'TOTAL PAID', formatBdt(order.totalAmount)],
    ],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      3: { cellWidth: 36, halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 25) + 8;

  // Section 2: Player / Account Delivery Details
  const detailEntries = Object.entries(order.customData || {}).filter(([, val]) => Boolean(val));
  if (detailEntries.length > 0 || order.adminNotes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Account & Delivery Details', 14, cursorY);

    const detailRows = detailEntries.map(([key, value]) => [
      safePdfText(key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())),
      safePdfText(value),
    ]);

    if (order.courierName || order.trackingCode) {
      detailRows.push([
        'Courier Tracking',
        `${safePdfText(order.courierName || 'Courier')}: ${safePdfText(order.trackingCode || '-')}`,
      ]);
    }
    if (order.adminNotes) {
      detailRows.push(['Admin Note', safePdfText(order.adminNotes)]);
    }

    autoTable(doc, {
      startY: cursorY + 3,
      head: [['Field', 'Value']],
      body: detailRows,
      theme: 'striped',
      styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
      headStyles: { fillColor: [225, 29, 72], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 52, fontStyle: 'bold' },
      },
      margin: { left: 14, right: 14 },
    });
  }

  drawCenteredFooter(doc, shopName, devCredit);
  doc.save(`${safePdfText(order.id, 'order')}-invoice.pdf`);
}

/**
 * Generates and downloads a landscape PDF report of orders for Admin
 * with Shop Name centered at the top middle followed by summary & table details.
 */
export function downloadAdminOrdersPdf(
  orders: OrderItem[],
  settings?: Partial<SiteSettings>,
  filterLabel: string = 'All Orders'
): void {
  const doc = new jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;

  const shopName = settings?.siteName || "Sonic's E-Shop";
  const supportPhone = settings?.supportPhone || '01733185830';
  const devCredit = settings?.footerDeveloperText || 'ASIF IQBAL';

  let cursorY = drawCenteredShopHeader(
    doc,
    shopName,
    `ORDERS MANAGEMENT REPORT (${filterLabel.toUpperCase()})`,
    supportPhone
  );

  // Centered summary line below header
  const totalOrders = orders.length;
  const completedCount = orders.filter(
    o => o.status === 'Completed' || o.status === 'Delivered'
  ).length;
  const pendingCount = orders.filter(
    o => o.status === 'Pending' || o.status === 'Processing'
  ).length;
  const totalRevenue = orders
    .filter(o => o.status !== 'Cancelled' && o.status !== 'Failed' && o.status !== 'Refunded')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, cursorY, pageWidth - 28, 12, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Total Orders: ${totalOrders}   |   Completed/Delivered: ${completedCount}   |   Pending/Processing: ${pendingCount}   |   Revenue: ${formatBdt(totalRevenue)}   |   Generated: ${new Date().toLocaleDateString('en-US')}`,
    centerX,
    cursorY + 7.5,
    { align: 'center' }
  );

  cursorY += 16;

  const rows = orders.map(o => [
    safePdfText(o.id),
    safePdfText(o.date),
    `${safePdfText(o.gameName)}\n${safePdfText((o.packages || []).map(p => p.name).join(', '))}`,
    safePdfText(
      Object.entries(o.customData || {})
        .filter(([, v]) => Boolean(v))
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ')
    ),
    `${safePdfText(o.paymentMethod)} (${safePdfText(o.senderLastDigits)})`,
    formatBdt(o.totalAmount),
    safePdfText(o.status),
  ]);

  autoTable(doc, {
    startY: cursorY,
    head: [['Order ID', 'Date', 'Game & Package(s)', 'Customer Account Info', 'Payment', 'Total', 'Status']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59], overflow: 'linebreak' },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 28, fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 48 },
      3: { cellWidth: 74 },
      4: { cellWidth: 34 },
      5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 24, halign: 'center' },
    },
    margin: { left: 14, right: 14, bottom: 20 },
  });

  drawCenteredFooter(doc, shopName, devCredit);
  doc.save(`sonic-orders-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

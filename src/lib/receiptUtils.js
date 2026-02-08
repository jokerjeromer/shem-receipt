import { jsPDF } from "jspdf";

/* =========================
   Helpers
========================= */

export function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `RCT-${year}-${random}`;
}

export function isValidIMEI(imei) {
  return /^\d{15}$/.test(String(imei).trim());
}

/* =========================
   Data
========================= */

export const phoneCatalog = {
  Samsung: ["A14", "A24", "S23"],
  iPhone: ["11", "12", "13", "14 Pro"],
  Tecno: ["Spark 10", "Camon 20"],
  Infinix: ["Hot 30", "Note 12"],
};

/* =========================
   Formatting
========================= */

export function formatReceiptDate(value) {
  if (value == null) return "—";
  if (typeof value === "string") return value;

  if (typeof value?.toDate === "function") {
    return value.toDate().toISOString().slice(0, 10);
  }

  if (value?.seconds != null) {
    return new Date(value.seconds * 1000).toISOString().slice(0, 10);
  }

  return String(value);
}

/* =========================
   PDF Generation
========================= */

export function downloadReceiptPdf(receipt) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  const dateStr = formatReceiptDate(receipt.date);
  const printedAt = new Date().toLocaleString();

  let y = 30;
  const line = 8;
  const left = 20;
  const right = pageWidth - 20;
  const labelWidth = 50;
  const rowHeight = 8;

  /* =========================
     HEADER
  ========================= */

  doc.setFillColor(33, 150, 243);
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setTextColor(255);
  doc.setFontSize(18);
  doc.text("AGENTSHUB", pageWidth / 2, 17, { align: "center" });

  doc.setFontSize(9);
  doc.text("Official Sales Receipt", pageWidth / 2, 24, { align: "center" });

  doc.setTextColor(0);

  /* =========================
     COMPANY INFO
  ========================= */

  y = 36;
  doc.setFontSize(9);
  doc.text("AgentsHub Ltd", left, y);
  doc.text("Tel: 0700 000 000", left, y + 5);
  doc.text("Email: support@agentshub.com", left, y + 10);

  /* =========================
     TABLE HELPERS
  ========================= */

  const drawRow = (label, value, shaded = false) => {
    if (shaded) {
      doc.setFillColor(245, 247, 250);
      doc.rect(left, y - 6, right - left, rowHeight, "F");
    }

    doc.setDrawColor(220);
    doc.rect(left, y - 6, right - left, rowHeight);

    doc.setFontSize(10);
    doc.text(label, left + 2, y);
    doc.text(String(value), left + labelWidth, y);

    y += rowHeight;
  };

  const section = (title) => {
    y += 6;
    doc.setFillColor(230, 230, 230);
    doc.rect(left, y - 6, right - left, rowHeight, "F");
    doc.setDrawColor(200);
    doc.rect(left, y - 6, right - left, rowHeight);

    doc.setFontSize(11);
    doc.text(title, left + 2, y);
    y += rowHeight;
  };

  /* =========================
     RECEIPT INFO
  ========================= */

  section("Receipt Details");
  drawRow("Receipt No:", receipt.receiptNumber || "—", true);
  drawRow("Date:", dateStr);
  drawRow("Printed:", printedAt, true);
  drawRow("Agent:", receipt.agentName || "—");

  /* =========================
     CUSTOMER
  ========================= */

  section("Customer");
  drawRow("Name:", receipt.customer?.name || "—", true);
  drawRow("Phone:", receipt.customer?.phone || "—");
  drawRow("ID Number:", receipt.customer?.idNumber || "—", true);

  /* =========================
     DEVICE
  ========================= */

  section("Device");
  drawRow("Brand:", receipt.device?.brand || "—", true);
  drawRow("Model:", receipt.device?.model || "—");
  drawRow("IMEI:", receipt.device?.imei || "—", true);

  /* =========================
     PAYMENT
  ========================= */

  section("Payment");

  const price =
    receipt.payment?.price != null
      ? Number(receipt.payment.price).toLocaleString()
      : "—";

  drawRow("Price (KES):", price, true);
  drawRow("Amount Paid:", price);
  drawRow("Balance:", "0");

  /* =========================
     TOTAL (HIGHLIGHT)
  ========================= */

  y += 4;
  doc.setFillColor(33, 150, 243);
  doc.rect(left, y - 6, right - left, rowHeight + 2, "F");

  doc.setTextColor(255);
  doc.setFontSize(12);
  doc.text(`TOTAL: KES ${price}`, right - 5, y, { align: "right" });

  doc.setTextColor(0);
  y += rowHeight + 6;

  /* =========================
     SIGNATURES
  ========================= */

  doc.setFontSize(10);
  doc.text("Customer Signature:", left, y);
  doc.line(left, y + 6, left + 60, y + 6);

  doc.text("Agent Signature:", right - 80, y);
  doc.line(right - 80, y + 6, right, y + 6);

  y += 20;

  /* =========================
     TERMS
  ========================= */

  doc.setFontSize(8);
  doc.setTextColor(80);
  doc.text(
    "• Goods once sold are not refundable.\n• This receipt serves as proof of purchase.\n• Please keep it safe for warranty purposes.",
    left,
    y
  );

  /* =========================
     FOOTER
  ========================= */

  doc.setTextColor(120);
  doc.text(
    "Thank you for choosing AgentsHub.",
    pageWidth / 2,
    285,
    { align: "center" }
  );

  doc.save(
    `receipt-${(receipt.receiptNumber || "receipt").replace(/\s/g, "-")}.pdf`
  );
}

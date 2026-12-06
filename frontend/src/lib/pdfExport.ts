import type { jsPDF } from "jspdf";
import { SITE_CONFIG } from "@/lib/siteConfig";
import { stripIsoTimestamp } from "@/lib/utils";

export const loadLogoDataUrl = () =>
  new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = "/petOWKlogo.png";
  });

export const normalizePdfText = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/[\u200B\u200C\u200D]/g, "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\b(?:[A-Za-z]\s){2,}[A-Za-z]\b/g, (match) => match.replace(/\s/g, ""))
    .replace(/\s+/g, " ")
    .trim();

export const drawPdfReportHeader = (
  doc: jsPDF,
  logoData: string | null,
  sourceLabel: string,
  margin = 18,
  startY = 24,
) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logoWidth = 50;
  const logoHeight = 22;
  const timestamp = new Date();
  const reportId = `PWK-${stripIsoTimestamp(timestamp.toISOString()).slice(0, 14)}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
  const timeLabel = timestamp.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  if (logoData) {
    const logoY = startY - 6;
    doc.addImage(logoData, "PNG", margin, logoY, logoWidth, logoHeight);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 90, 90);
    doc.setFontSize(9);
    doc.text(SITE_CONFIG.appDomain, margin, logoY + logoHeight + 6);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 35, 70);
    doc.setFontSize(16);
    doc.text("PetOWK", margin, startY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 90, 90);
    doc.setFontSize(9);
    doc.text(SITE_CONFIG.appDomain, margin, startY + 8);
  }

  const metaX = pageWidth - margin;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 35, 70);
  doc.setFontSize(10);
  doc.text(`Report ID: ${reportId}`, metaX, startY, { align: "right" });
  doc.text(`Generated: ${timeLabel}`, metaX, startY + 6, { align: "right" });
  doc.text(sourceLabel, metaX, startY + 12, { align: "right" });

  const nextY = Math.max(startY + 18, startY + logoHeight + 10);
  doc.setDrawColor(210, 210, 210);
  doc.line(margin, nextY, pageWidth - margin, nextY);
  return nextY + 10;
};

import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { AdditionalRequirement, Category, CompanySettings, Product, ProductImageType } from '../types/footfellas';

const imageCrops: Partial<Record<ProductImageType, { x: number; y: number; width: number; height: number }>> = {
  main: { x: 89, y: 89, width: 789, height: 626 },
  detail1: { x: 908, y: 89, width: 243, height: 190 },
  detail2: { x: 908, y: 308, width: 243, height: 190 },
  detail3: { x: 908, y: 527, width: 243, height: 188 },
};

function mm(value: number) {
  return value;
}

function ptToMm(pt: number) {
  return pt * 0.3527777778;
}

function fileName(product: Product) {
  return `${product.articleNumber} - ${product.articleName} - ${product.colour} - Technical Data Sheet_${product.versionNumber}.pdf`;
}

function splitLines(text: string) {
  return text.split('\n').filter(Boolean);
}

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized.length === 3 ? normalized.split('').map((c) => c + c).join('') : normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function setFill(doc: jsPDF, hex: string) {
  const { r, g, b } = hexToRgb(hex);
  doc.setFillColor(r, g, b);
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

async function toDataUrl(url: string, type?: ProductImageType): Promise<string | null> {
  try {
    if (url.endsWith('.svg') && type && imageCrops[type]) {
      const source = await loadImage('/footfellas/reference-datasheet.png');
      const crop = imageCrops[type];
      const canvas = document.createElement('canvas');
      canvas.width = crop.width;
      canvas.height = crop.height;
      const context = canvas.getContext('2d');
      if (!context) {
        return null;
      }
      context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
      return canvas.toDataURL('image/png', 0.95);
    }

    if (url.startsWith('data:image/')) {
      return rasterizeToJpegDataUrl(url);
    }

    const response = await fetch(url);
    const blob = await response.blob();
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.readAsDataURL(blob);
    });
    return dataUrl ? await rasterizeToJpegDataUrl(dataUrl) : null;
  } catch {
    return null;
  }
}

async function rasterizeToJpegDataUrl(url: string, background = '#f4f2f0') {
  const image = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, image.naturalWidth || image.width || 1);
  canvas.height = Math.max(1, image.naturalHeight || image.height || 1);
  const context = canvas.getContext('2d');

  if (!context) {
    return url;
  }

  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.88);
}

async function toPngDataUrl(url: string) {
  try {
    const image = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, image.width);
    canvas.height = Math.max(1, image.height);
    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.drawImage(image, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

async function downscaleDataUrl(dataUrl: string, scale: number) {
  if (!Number.isFinite(scale) || scale >= 1) {
    return dataUrl;
  }

  try {
    const image = await loadImage(dataUrl);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((image.naturalWidth || image.width || 1) * scale));
    canvas.height = Math.max(1, Math.round((image.naturalHeight || image.height || 1) * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      return dataUrl;
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#f4f2f0';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return dataUrl;
  }
}

function imageFormat(url: string) {
  if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) {
    return 'JPEG';
  }

  return 'PNG';
}

async function getImageSize(url: string) {
  const image = await loadImage(url);
  return {
    width: Math.max(1, image.naturalWidth || image.width || 1),
    height: Math.max(1, image.naturalHeight || image.height || 1),
  };
}

async function addContainedImage(
  doc: jsPDF,
  url: string,
  box: { x: number; y: number; width: number; height: number; padding: number },
) {
  const { width: sourceWidth, height: sourceHeight } = await getImageSize(url);
  const innerWidth = Math.max(1, box.width - box.padding * 2);
  const innerHeight = Math.max(1, box.height - box.padding * 2);
  const scale = Math.min(innerWidth / sourceWidth, innerHeight / sourceHeight);
  const renderWidth = sourceWidth * scale;
  const renderHeight = sourceHeight * scale;
  const x = box.x + box.padding + (innerWidth - renderWidth) / 2;
  const y = box.y + box.padding + (innerHeight - renderHeight) / 2;
  doc.addImage(url, imageFormat(url), x, y, renderWidth, renderHeight);
}

async function addOverlayLabel(
  doc: jsPDF,
  url: string,
  box: { x: number; y: number; maxHeight: number; padding: number },
) {
  const { width: sourceWidth, height: sourceHeight } = await getImageSize(url);
  const scale = Math.min(1, box.maxHeight / Math.max(1, sourceHeight));
  const renderWidth = sourceWidth * scale;
  const renderHeight = sourceHeight * scale;
  doc.addImage(url, imageFormat(url), box.x + box.padding, box.y + box.padding, renderWidth, renderHeight);
}

function drawTextRows(
  doc: jsPDF,
  rows: Array<[string, string]>,
  x: number,
  y: number,
  labelWidth: number,
  rowWidth: number,
  valueGap = 3,
) {
  const fontSize = 7.5;
  const lineHeight = ptToMm(9);
  let cursorY = y;

  rows.forEach(([label, value], index) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const valueLines = doc.splitTextToSize(value || ' ', Math.max(1, rowWidth - labelWidth - 5));
    const rowHeight = Math.max(4.8, valueLines.length * lineHeight + 1.2);

    if (index % 2 === 0) {
      doc.setFillColor(246, 244, 242);
      doc.rect(x, cursorY - 4, rowWidth, rowHeight, 'F');
    }

    doc.text(label ? `${label}:` : '', x + 2, cursorY);
    doc.setFont('helvetica', 'bold');
    doc.text(valueLines, x + labelWidth + valueGap, cursorY, { lineHeightFactor: 1.0 });
    cursorY += rowHeight;
  });

  return cursorY - y;
}

function drawWrappedSpec(
  doc: jsPDF,
  label: string,
  text: string,
  x: number,
  y: number,
  rowWidth = 118,
) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`${label}:`, x, y);
  const lines = splitLines(text).flatMap((line) => doc.splitTextToSize(line, rowWidth));
  const lineHeight = ptToMm(14);
  lines.forEach((line, index) => {
    doc.text(line, x + 14, y + index * lineHeight);
  });
  return Math.max(lineHeight, lines.length * lineHeight);
}

function drawWrappedParagraph(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  width: number,
  fontSize = 8,
  lineHeightMm = 3.5,
) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  const lines = doc.splitTextToSize(text, width) as string[];
  lines.forEach((line: string, index: number) => {
    doc.text(line, x, y + index * lineHeightMm);
  });
  return Math.max(lineHeightMm, lines.length * lineHeightMm);
}

function drawLinesWithFixedStep(doc: jsPDF, lines: string[], x: number, y: number, stepMm: number) {
  lines.forEach((line, index) => {
    if (line) {
      doc.text(line, x, y + index * stepMm);
    }
  });
  return Math.max(stepMm, (lines.length - 1) * stepMm);
}

function measureRequirementRow(doc: jsPDF, description: string) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const lines = doc.splitTextToSize(description, 120) as string[];
  const lineStep = 4.4;
  return Math.max(5, lines.length * lineStep + 1);
}

function drawRequirementRow(doc: jsPDF, requirement: AdditionalRequirement, x: number, y: number) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const lines = doc.splitTextToSize(requirement.description, 120) as string[];
  const lineStep = 4.4;
  const rowHeight = Math.max(5, lines.length * lineStep + 1);
  doc.setFont('helvetica', 'bold');
  doc.text(`${requirement.code}:`, 17, y);
  doc.setFont('helvetica', 'normal');
  lines.forEach((line: string, index: number) => {
    doc.text(line, 25, y + index * lineStep);
  });
  return rowHeight;
}

export function validateProductImages(product: Product) {
  const required: ProductImageType[] = ['main', 'detail1', 'detail2', 'detail3'];
  return required.filter((type) => !product.images.some((image) => image.type === type && image.url));
}

export async function createDatasheetPdf({
  product,
  category,
  settings,
  requirements,
  imageScale = 1,
}: {
  product: Product;
  category?: Category;
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
  imageScale?: number;
}) {
  const doc = await buildDatasheetPdf({ product, category, settings, requirements, imageScale });
  doc.save(fileName(product));
}

export async function createDatasheetPdfBlob({
  product,
  category,
  settings,
  requirements,
  imageScale = 1,
}: {
  product: Product;
  category?: Category;
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
  imageScale?: number;
}) {
  const doc = await buildDatasheetPdf({ product, category, settings, requirements, imageScale });
  return doc.output('blob');
}

async function buildDatasheetPdf({
  product,
  category,
  settings,
  requirements,
  imageScale = 1,
}: {
  product: Product;
  category?: Category;
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
  imageScale?: number;
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const colors = settings.datasheetColors;
  const images = Object.fromEntries(
    await Promise.all(
      product.images.map(async (image) => {
        const dataUrl = await toDataUrl(image.url, image.type);
        return [image.type, dataUrl ? await downscaleDataUrl(dataUrl, imageScale) : null];
      }),
    ),
  );
  const qr = await QRCode.toDataURL(product.productUrl || settings.website, { margin: 1, width: 220 });
  const logoSource = await toPngDataUrl(settings.logoUrl);
  const logo = logoSource ? await downscaleDataUrl(logoSource, imageScale) : null;
  const labelSetting = settings.labels[product.labelKey];
  const label = labelSetting?.url ? labelSetting.url : null;

  doc.setTextColor(10, 11, 9);
  setFill(doc, colors.beige);
  doc.rect(mm(15), mm(0), mm(180), mm(10), 'F');

  setFill(doc, colors.imageBackground);
  doc.rect(15, 15, 133, 106, 'F');
  doc.rect(153, 15, 42, 32, 'F');
  doc.rect(153, 52, 42, 32, 'F');
  doc.rect(153, 89, 42, 32, 'F');

  if (images.main) await addContainedImage(doc, images.main, { x: 15, y: 15, width: 133, height: 106, padding: 10 });
  if (label) await addOverlayLabel(doc, label, { x: 15, y: 15, maxHeight: 5, padding: 3 });
  if (images.detail1) await addContainedImage(doc, images.detail1, { x: 153, y: 15, width: 42, height: 32, padding: 5 });
  if (images.detail2) await addContainedImage(doc, images.detail2, { x: 153, y: 52, width: 42, height: 32, padding: 5 });
  if (images.detail3) await addContainedImage(doc, images.detail3, { x: 153, y: 89, width: 42, height: 32, padding: 5 });

  doc.setFillColor(246, 244, 242);
  doc.rect(15, 126, 180, 15, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(21);
  const titleText = 'TECHNICAL DATA SHEET';
  const titleX = 18;
  const titleY = 136;
  doc.text(titleText, titleX, titleY);
  doc.setFont('helvetica', 'bold');
  const productTitle = `${product.articleName} ${product.protectionCategory}`;
  doc.text(productTitle, titleX + doc.getTextWidth(titleText) + 4.08, titleY);
  doc.text(productTitle, titleX + doc.getTextWidth(titleText) + 4, titleY);

  const leftColumnHeight = drawTextRows(
    doc,
    [
      ['Article name', product.articleName],
      ['Article number', product.articleNumber],
      ['Colour', product.colour],
      ['Size range', product.sizeRange],
      ['Applied standard', product.appliedStandard],
      ['Safety class', product.safetyClass],
      ['Protection category', product.protectionCategory],
      ['', product.protectionCodes],
    ],
    15,
    151,
    25,
    66,
  );

  let specY = 151;
  const rightColumnItems = [
    ['Upper', product.upper],
    ['Lining', product.lining],
    ['Outsole', product.outsole],
    ['Toecap', product.toecap],
    ['Insole', product.insole],
    ['Inlay sole', product.inlaySole],
  ] as const;
  rightColumnItems.forEach(([label, value]) => {
    specY += drawWrappedSpec(doc, label, value, 86, specY);
  });
  const rightColumnHeight = specY - 151;

  const contentBottomY = 151 + Math.max(leftColumnHeight, rightColumnHeight);
  const orangeLineY = contentBottomY + 5;

  setFill(doc, colors.beige);
  doc.rect(153, 146, 42, 51, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('MEER INFO', 174, 153, { align: 'center' });
  doc.text('OF BESTELLEN?', 174, 158, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SCAN ME', 174, 167, { align: 'center' });
  doc.addImage(qr, 'PNG', 163, 171, 22, 22);

  const orange = hexToRgb(colors.orange);
  doc.setDrawColor(orange.r, orange.g, orange.b);
  doc.setLineWidth(0.2);

  const selectedRequirements = product.additionalRequirementIds?.length
    ? requirements.filter((item) => product.additionalRequirementIds.includes(item.id))
    : requirements.filter((item) => item.active);
  const activeRequirements = selectedRequirements.sort((a, b) => a.sortOrder - b.sortOrder);
  const requirementRows = activeRequirements.map((requirement) => ({
    requirement,
    height: measureRequirementRow(doc, requirement.description),
  }));
  const requirementsBlockHeight = requirementRows.reduce((sum, row) => sum + row.height, 0);
  const requirementsTitleY = Math.min(238, 278 - 7 - (8 + requirementsBlockHeight));
  const requirementsStartY = requirementsTitleY + 8;
  let requirementsCursorY = requirementsStartY;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('ADDITIONAL REQUIREMENTS', 17, requirementsTitleY);

  requirementRows.forEach(({ requirement, height }, index) => {
    if (index % 2 === 1) {
      doc.setFillColor(246, 244, 242);
      doc.rect(15, requirementsCursorY - 3.5, 133, height, 'F');
    }
    drawRequirementRow(doc, requirement, 15, requirementsCursorY);
    requirementsCursorY += height;
  });
  const safetyStartY = requirementsCursorY + 4;
  const safetyTextHeight = drawWrappedParagraph(doc, `* ${settings.defaultSafetyClassText}`, 15, safetyStartY, 130, 8, 3.5);
  drawWrappedParagraph(doc, settings.defaultClassIText, 15, safetyStartY + safetyTextHeight + 1.5, 130, 8, 3.5);

  if (logo) {
    doc.addImage(logo, 'PNG', 152, 217, 43, 30);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('FootFellas', 153, 232);
    doc.setFontSize(4);
    doc.text('CASUAL SAFETY FOOTWEAR', 158, 238);
  }
  doc.setFont('helvetica', 'bold');
  doc.text(settings.companyName, 153, 248);
  doc.setFont('helvetica', 'normal');
  const footerStep = ptToMm(14);
  drawLinesWithFixedStep(
    doc,
    [
      settings.address,
      `${settings.postalCode} ${settings.city}`,
      settings.country,
      '',
      `T    ${settings.phone}`,
      `E    ${settings.email}`,
      `W   ${settings.website}`,
    ],
    153,
    252,
    footerStep,
  );

  setFill(doc, colors.beige);
  doc.rect(15, 287, 180, 10, 'F');

  doc.setDrawColor(orange.r, orange.g, orange.b);
  doc.setLineWidth(0.2);
  doc.line(15, orangeLineY, 148, orangeLineY);
  return doc;
}

export function datasheetFileName(product: Product) {
  return fileName(product);
}

export function getCategoryName(categories: Category[], product: Product) {
  return categories.find((category) => category.id === product.categoryId)?.name ?? 'Geen categorie';
}

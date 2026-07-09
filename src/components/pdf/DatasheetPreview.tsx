import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { AdditionalRequirement, Category, CompanySettings, Product, ProductImageType } from '../../types/footfellas';

const imageOrder: ProductImageType[] = ['detail1', 'detail2', 'detail3'];

export function DatasheetPreview({
  product,
  category,
  settings,
  requirements,
}: {
  product: Product;
  category?: Category;
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
}) {
  const [qrCode, setQrCode] = useState('');
  const main = product.images.find((image) => image.type === 'main');
  const label = settings.labels[product.labelKey];
  const activeRequirements = requirements.filter((requirement) => requirement.active).sort((a, b) => a.sortOrder - b.sortOrder);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(product.productUrl || settings.website, { margin: 1, width: 160 }).then((value) => {
      if (!cancelled) {
        setQrCode(value);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [product.productUrl, settings.website]);

  return (
    <div className="mx-auto aspect-[210/297] w-full max-w-[840px] bg-white p-[2.5%] text-[#0a0b09] shadow-soft">
      <div className="mb-[2.5%] ml-[2%] h-[3.4%] w-[90%]" style={{ background: settings.datasheetColors.beige }} />
      <div className="grid h-[35.5%] grid-cols-[1fr_30%] gap-[2.6%]">
        <div className="relative flex items-center justify-center p-[10px]" style={{ backgroundColor: settings.datasheetColors.imageBackground }}>
          {main ? <img src={main.url} alt={main.alt} className="max-h-full max-w-full object-contain" /> : null}
          {label?.url ? <img src={label.url} alt={label.name} className="pointer-events-none absolute left-[10px] top-[10px] max-h-[5mm] w-auto object-contain" /> : null}
        </div>
        <div className="grid gap-[7%]">
          {imageOrder.map((type) => {
            const image = product.images.find((item) => item.type === type);
            return (
              <div key={type} className="flex items-center justify-center p-[5px]" style={{ backgroundColor: settings.datasheetColors.imageBackground }}>
                {image ? <img src={image.url} alt={image.alt} className="max-h-full max-w-full object-contain" /> : null}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-[2.8%] flex items-baseline gap-1 bg-[#f4f2f0] px-[2%] py-[1.4%] text-[21px] leading-none">
        <span className="font-normal tracking-normal">TECHNICAL DATA SHEET</span>
        <strong className="font-black [text-rendering:geometricPrecision]" style={{ fontWeight: 900, WebkitTextStroke: '0.15px currentColor' }}>
          {product.articleName} {product.protectionCategory}
        </strong>
      </div>
      <div className="mt-[2.6%] grid grid-cols-[38%_36%_23%] gap-[2%] text-[7.5pt]">
        <div className="leading-[9pt]">
          {[
            ['Article name', product.articleName],
            ['Article number', product.articleNumber],
            ['Colour', product.colour],
            ['Size range', product.sizeRange],
            ['Applied standard', product.appliedStandard],
            ['Safety class', product.safetyClass],
            ['Protection category', product.protectionCategory],
          ].map(([label, value], index) => (
            <div key={label} className={index % 2 === 0 ? 'grid grid-cols-[44%_1fr] bg-[#f4f2f0] px-2 py-1' : 'grid grid-cols-[44%_1fr] px-2 py-1'}>
              <span className="whitespace-nowrap">{label}:</span>
              <strong className="pl-[3mm]">{value}</strong>
            </div>
          ))}
          <div className="px-[44%] py-1 font-bold whitespace-nowrap">{product.protectionCodes}</div>
        </div>
        <div className="leading-[14pt]">
          <Spec label="Upper" value={product.upper} />
          <Spec label="Lining" value={product.lining} />
          <Spec label="Outsole" value={product.outsole} />
          <Spec label="Toecap" value={product.toecap} />
          <Spec label="Insole" value={product.insole} />
          <Spec label="Inlay sole" value={product.inlaySole} />
        </div>
        <div className="flex flex-col items-center justify-center px-3 py-4 text-center" style={{ background: settings.datasheetColors.beige }}>
          <div>MEER INFO</div>
          <div>OF BESTELLEN?</div>
          <div className="mt-3 text-[clamp(18px,2.4vw,30px)] font-black">SCAN ME</div>
          <div className="mt-3 flex h-20 w-20 items-center justify-center bg-white">
            {qrCode ? <img src={qrCode} alt="QR-code" className="h-full w-full" /> : null}
          </div>
        </div>
      </div>
      <div className="mt-[4%] h-px w-[68%]" style={{ background: settings.datasheetColors.orange }} />
      <div className="mt-[13%] grid grid-cols-[70%_26%] gap-[4%] text-[clamp(9px,1.1vw,14px)]">
        <div>
          <h3 className="mb-2 text-[clamp(13px,1.8vw,22px)] font-black">ADDITIONAL REQUIREMENTS</h3>
          {activeRequirements.map((requirement, index) => (
            <div key={requirement.id} className={index % 2 === 1 ? 'grid grid-cols-[7%_1fr] bg-[#f4f2f0] px-2 py-1' : 'grid grid-cols-[7%_1fr] px-2 py-1'}>
              <strong>{requirement.code}:</strong>
              <span>{requirement.description}</span>
            </div>
          ))}
          <div className="mt-4 leading-[3.5mm]">
            <p>* {settings.defaultSafetyClassText}</p>
            <p className="mt-[1.5mm]">{settings.defaultClassIText}</p>
          </div>
        </div>
        <div className="space-y-2 leading-[1.25]">
          <img src={settings.logoUrl} alt="FootFellas" className="ml-auto w-full max-w-44" />
          <div className="leading-[14pt]">
            <strong className="mb-[2mm] block">{settings.companyName}</strong>
            <p>{settings.address}</p>
            <p>{settings.postalCode} {settings.city}</p>
            <p>{settings.country}</p>
            <p className="h-[14pt]" aria-hidden="true" />
            <p>T&nbsp;&nbsp;&nbsp;{settings.phone}</p>
            <p>E&nbsp;&nbsp;&nbsp;{settings.email}</p>
            <p>W&nbsp;&nbsp;{settings.website}</p>
          </div>
        </div>
      </div>
      <div className="mt-[2%] h-[3.5%]" style={{ background: settings.datasheetColors.beige }} />
      <div className="-ml-2 -mt-16 origin-left -rotate-90 text-[10px]">{product.versionNumber}</div>
      {category ? <div className="sr-only">{category.name}</div> : null}
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[24%_1fr]">
      <span className="whitespace-nowrap">{label}:</span>
      <span className="whitespace-pre-line">{value}</span>
    </div>
  );
}

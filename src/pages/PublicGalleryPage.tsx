import { GalleryBrowser } from '../components/gallery/GalleryBrowser';

export function PublicGalleryPage() {
  return (
    <div className="min-h-screen px-5 py-6 md:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 border-b border-[hsl(var(--border))] pb-5">
          <div className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">FootFellas</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Public Gallery</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Gepubliceerde FootFellas datasheets.</p>
        </div>
        <GalleryBrowser />
      </div>
    </div>
  );
}

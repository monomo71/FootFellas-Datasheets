import { PageShell } from '../components/PageShell';
import { GalleryBrowser } from '../components/gallery/GalleryBrowser';

export function GalleryPage() {
  return (
    <PageShell title="PDF Gallery" description="Publieke gallery met gepubliceerde FootFellas datasheets.">
      <GalleryBrowser />
    </PageShell>
  );
}

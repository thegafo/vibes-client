// src/pages/GalleryPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle,
  IonContent, IonSplitPane, IonProgressBar, IonRouterOutlet
} from '@ionic/react';
import BrandBadge from '../components/BrandBadge';
import GallerySidebar from '../components/GallerySidebar'; // To be created
import { useToast } from '../contexts/ToastContext';
import './GalleryPage.css'; // Create this CSS file

const GalleryPage: React.FC = () => {
  const [selectedGenerationSlug, setSelectedGenerationSlug] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState<number>(0); // Force iframe reload
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(false);
  const { presentToast } = useToast();
  
  // Using a ref for header height might be more complex than needed if CSS can handle it.
  // For simplicity, we'll rely on flexbox/CSS for iframe height unless issues arise.

  const handleGenerationSelect = (slug: string) => {
    if (selectedGenerationSlug === slug) { 
      setIframeKey(prev => prev + 1); // Force reload if same slug is re-selected
    }
    setSelectedGenerationSlug(slug);
    setIsIframeLoading(true);
  };

  const handleIframeLoad = () => {
    setIsIframeLoading(false);
  };

  const handleIframeError = () => {
    setIsIframeLoading(false);
    presentToast({ message: 'Error loading generation content. It might have been deleted or failed to load.', color: 'danger' });
    // Optionally, clear selection:
    // setSelectedGenerationSlug(null); 
  };

  const iframeSrc = selectedGenerationSlug
    ? `https://vibes-site.s3.amazonaws.com/${selectedGenerationSlug}/index.html`
    : '';

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>Gallery</IonTitle>
          <IonButtons slot="end">
            <BrandBadge /> {/* Navigates to / by default */}
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <IonSplitPane contentId="gallery-main-content" when="lg"> {/* Changed "md" to "lg" for desktop > 1024px */}
          <GallerySidebar
            selectedGenerationSlug={selectedGenerationSlug}
            onGenerationSelect={handleGenerationSelect}
            // contentId prop for IonMenu is usually not needed when used with IonSplitPane
          />
          {/* Main content area */}
          <IonRouterOutlet id="gallery-main-content"> {/* This ID must match IonSplitPane's contentId */}
             <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {isIframeLoading && <IonProgressBar type="indeterminate" color="primary" style={{ height: '4px' }}></IonProgressBar>}
                {selectedGenerationSlug ? (
                  <iframe
                      key={iframeKey} // Force re-render if the same slug is selected again
                      src={iframeSrc}
                      title="Selected Generation"
                      style={{ 
                        width: '100%', 
                        height: isIframeLoading ? 'calc(100% - 4px)' : '100%', // Adjust height for progress bar
                        border: 'none',
                        flexGrow: 1 // Ensure iframe takes available space
                      }}
                      onLoad={handleIframeLoad}
                      onError={handleIframeError}
                  />
                ) : (
                  <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--ion-text-color-step-600, #999)' }}>
                      Select a generation to view
                  </div>
                )}
            </div>
          </IonRouterOutlet>
        </IonSplitPane>
      </IonContent>
    </IonPage>
  );
};
export default GalleryPage;

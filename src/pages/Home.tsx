// src/pages/Home.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  IonContent, IonHeader, IonPage, IonToolbar, IonTextarea,
  IonButton, IonNote
} from '@ionic/react';
// useHistory is not directly used for navigation reset here, BrandBadge handles its own navigation or calls resetToForm.

import BrandBadge from '../components/BrandBadge';
import Spinner from '../components/Spinner'; // Custom spinner
import { useToast } from '../contexts/ToastContext'; // Toast context

import { createPage, checkStatus } from '../apiClient';
import { getCurrentUser } from '../auth';

import './Home.css'; // For custom styles

const Home: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showProgressScreen, setShowProgressScreen] = useState(false);
  const [currentSlug, setCurrentSlug] = useState<string | null>(null);
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);
  const [showIframe, setShowIframe] = useState(false);
  const [errorState, setErrorState] = useState(false);
  // isPolling state is implicitly managed by pollingTimeoutRef and pollCountRef

  const { presentToast } = useToast();
  const pollingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollCountRef = useRef(0); // To count polling attempts for backoff

  // Determine initial rows for textarea based on window width
  const getInitialRows = () => window.innerWidth <= 640 ? 4 : 6;
  const [textareaRows, setTextareaRows] = useState(getInitialRows());

  useEffect(() => {
    const handleResize = () => {
      setTextareaRows(getInitialRows());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);


  const handlePromptChange = (e: any) => {
    const newPrompt = e.detail.value || '';
    setPrompt(newPrompt);
  };

  const charCount = prompt.length;

  const handleSubmit = async () => {
    if (!prompt.trim() || charCount > 1000) {
      presentToast({ message: 'Prompt cannot be empty and must be under 1000 characters.', color: 'warning' });
      return;
    }

    setIsLoading(true);
    setErrorState(false);
    setShowIframe(false);
    setIframeSrc(null);
    setCurrentSlug(null);
    setShowProgressScreen(false); 
    pollCountRef.current = 0;
    if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);

    const user = getCurrentUser();
    if (!user || !user.id_token) {
      presentToast({ message: 'Authentication error. Please log in again.', color: 'danger' });
      setIsLoading(false);
      return;
    }

    try {
      const response = await createPage({ prompt }, user.id_token);
      setIsLoading(false); 
      setCurrentSlug(response.slug);
      setShowProgressScreen(true);
      pollStatus(response.slug);
    } catch (error: any) {
      setIsLoading(false);
      presentToast({ message: `Error creating page: ${error.message}`, color: 'danger' });
    }
  };
  
  // Ctrl/Cmd + Enter submission
  const handleKeyDown = (e: React.KeyboardEvent<HTMLIonTextareaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isLoading && prompt.trim() && charCount <= 1000) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const pollStatus = useCallback(async (slug: string) => {
    try {
      const response = await checkStatus(slug);
      pollCountRef.current += 1;

      switch (response.status) {
        case 'done':
          setShowProgressScreen(false);
          setIframeSrc(`https://vibes-site.s3.amazonaws.com/${slug}/index.html`);
          setShowIframe(true);
          setCurrentSlug(slug); 
          pollCountRef.current = 0;
          if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);
          break;
        case 'pending':
          let timeoutDuration = 4000; // 4 seconds
          // After 15 polls (60 seconds), start exponential backoff
          if (pollCountRef.current >= 15) { 
            // Example: double every 5 polls after the initial 15 (i.e. 60s, 80s, 100s...)
            const backoffFactor = Math.floor((pollCountRef.current - 15) / 5);
            timeoutDuration = Math.min(30000, 4000 * Math.pow(2, backoffFactor)); 
          }
          pollingTimeoutRef.current = setTimeout(() => pollStatus(slug), timeoutDuration);
          break;
        case 'failed':
        case 'unknown':
        default:
          setShowProgressScreen(false);
          setErrorState(true);
          presentToast({ message: response.error || 'Generation failed. Please try again.', color: 'danger' });
          pollCountRef.current = 0;
          if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);
          break;
      }
    } catch (error: any) {
      setShowProgressScreen(false);
      setErrorState(true);
      presentToast({ message: `Polling error: ${error.message}`, color: 'danger' });
      pollCountRef.current = 0;
      if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);
    }
  }, [presentToast]);


  const handleCancelGeneration = () => {
    if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);
    setShowProgressScreen(false);
    setCurrentSlug(null); 
    setIsLoading(false); 
    pollCountRef.current = 0;
    presentToast({ message: 'Generation cancelled.', color: 'medium' });
  };

  const handleTryAgain = () => {
    setErrorState(false);
    // Prompt is already available, user can click submit or we can trigger it.
    // For consistency with typical forms, let user click submit again.
  };
  
  useEffect(() => {
    return () => {
      if (pollingTimeoutRef.current) {
        clearTimeout(pollingTimeoutRef.current);
      }
    };
  }, []);

  const resetToForm = () => {
    setShowIframe(false);
    setIframeSrc(null);
    setShowProgressScreen(false);
    setErrorState(false);
    setIsLoading(false);
    setPrompt(''); // Clear prompt on reset
    setCurrentSlug(null);
    if (pollingTimeoutRef.current) clearTimeout(pollingTimeoutRef.current);
    pollCountRef.current = 0;
  };

  const brandBadgeVariant = showIframe ? 'backToNew' : 'brand';

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <BrandBadge 
            variant={brandBadgeVariant} 
            onClick={brandBadgeVariant === 'backToNew' ? resetToForm : undefined} 
          />
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="ion-padding main-page-content">
        {!showIframe && !showProgressScreen && !errorState && (
          <div className="form-container">
            <IonTextarea
              value={prompt}
              onIonChange={handlePromptChange}
              onKeyDown={handleKeyDown}
              rows={textareaRows}
              autoGrow={true}
              maxlength={1000}
              placeholder="Enter your prompt here..."
              className="prompt-textarea"
              disabled={isLoading}
            />
            <IonNote className="char-counter">
              {charCount}/1000
            </IonNote>
            <IonButton
              onClick={handleSubmit}
              expand="block"
              className="submit-button"
              disabled={isLoading || !prompt.trim() || charCount > 1000 || charCount === 0}
            >
              {isLoading && <Spinner />}
              {isLoading ? 'Generating...' : 'SUBMIT'}
            </IonButton>
          </div>
        )}

        {showProgressScreen && (
          <div className="progress-screen">
            <Spinner />
            <p>Cooking your vibes… (~60 s)</p>
            <IonButton fill="clear" onClick={handleCancelGeneration} className="cancel-link">
              Cancel
            </IonButton>
          </div>
        )}

        {errorState && (
          <div className="error-state">
            <p>Generation failed. The prompt is still available for you to try again.</p>
            <IonButton onClick={handleTryAgain} color="primary" style={{marginRight: '10px'}}>Try again</IonButton>
            <IonButton fill="clear" onClick={resetToForm}>Start New</IonButton>
          </div>
        )}

        {showIframe && iframeSrc && (
          <iframe
            src={iframeSrc}
            title="Vibes Generation"
            className="generated-iframe"
          />
        )}
      </IonContent>
    </IonPage>
  );
};

export default Home;

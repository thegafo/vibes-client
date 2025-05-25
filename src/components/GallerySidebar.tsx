// src/components/GallerySidebar.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  IonMenu, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItemGroup, IonItemDivider,
  IonLabel, IonItem, IonInfiniteScroll, IonInfiniteScrollContent, IonButtons, IonButton, IonIcon,
  IonItemSliding, IonItemOptions, IonItemOption
} from '@ionic/react';
import { refreshOutline } from 'ionicons/icons';

import { listGenerations, deleteGeneration, Generation } from '../apiClient'; // Ensure Generation type is exported
import { getCurrentUser } from '../auth';
import StatusPill from './StatusPill';
import ConfirmModal from './ConfirmModal';
import { useToast } from '../contexts/ToastContext';
import './GallerySidebar.css'; // Create this CSS file

interface GallerySidebarProps {
  onGenerationSelect: (slug: string) => void;
  selectedGenerationSlug: string | null;
  contentId?: string; // For IonMenu, typically matches IonSplitPane's contentId
}

interface GroupedGenerations {
  Today: Generation[];
  Yesterday: Generation[];
  Older: Generation[];
}

// Helper function to parse date from generation data
const parseGenerationDate = (generation: Generation): Date | null => {
  let date: Date | null = null;
  const createdAtSlug = generation['createdAt#slug'];
  const directCreatedAt = (generation as any).createdAt; // In case of fallback

  // Attempt to parse from 'createdAt#slug'
  if (createdAtSlug) {
    const parts = createdAtSlug.split('#');
    if (parts.length > 0) {
      const datePart = parts[0];
      // Check if it's a number (timestamp like "1678886400000")
      // A more robust check might involve length or range, e.g. datePart.length === 13 for ms timestamp
      if (!isNaN(Number(datePart)) && Number(datePart) > 1000000000000) { // Basic check for ms timestamp
        date = new Date(Number(datePart));
      } else if (!isNaN(new Date(datePart).getTime())) { // Check if it's a date string
        date = new Date(datePart);
      }
    }
  }

  // Fallback to direct 'createdAt' field if available and date not yet parsed
  if (!date && directCreatedAt) {
    if (!isNaN(Number(directCreatedAt)) && Number(directCreatedAt) > 1000000000000) {
      date = new Date(Number(directCreatedAt));
    } else if (!isNaN(new Date(directCreatedAt).getTime())) {
      date = new Date(directCreatedAt);
    }
  }
  return date;
};

const groupGenerationsByDate = (generations: Generation[]): GroupedGenerations => {
  const groups: GroupedGenerations = { Today: [], Yesterday: [], Older: [] };
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  generations.forEach(gen => {
    const createdAtDate = parseGenerationDate(gen);

    if (!createdAtDate) {
      groups.Older.push(gen); // Fallback if no valid date found
      return;
    }

    if (createdAtDate.toDateString() === today.toDateString()) {
      groups.Today.push(gen);
    } else if (createdAtDate.toDateString() === yesterday.toDateString()) {
      groups.Yesterday.push(gen);
    } else {
      groups.Older.push(gen);
    }
  });
  return groups;
};


const GallerySidebar: React.FC<GallerySidebarProps> = ({
  onGenerationSelect,
  selectedGenerationSlug,
  contentId = "gallery-main-content" // Default or passed from parent
}) => {
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nextToken, setNextToken] = useState<string | undefined | null>(null); // API uses undefined for first page
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [generationToDeleteSlug, setGenerationToDeleteSlug] = useState<string | null>(null);
  const { presentToast } = useToast();
  const ionInfiniteScrollRef = useRef<HTMLIonInfiniteScrollElement>(null);

  const fetchGenerations = useCallback(async (isRefresh = false) => {
    if (!isRefresh && isLoading) return; // Prevent multiple loads if already loading (not for refresh)
    
    if (isRefresh) {
      setIsRefreshing(true);
      setNextToken(null); // Reset pagination for refresh
    } else {
      setIsLoading(true);
    }

    const user = getCurrentUser();
    if (!user || !user.id_token) {
      presentToast({ message: 'Authentication error. Please log in.', color: 'danger' });
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      const result = await listGenerations(user.id_token, 20, isRefresh ? undefined : nextToken || undefined);
      setGenerations(prev => isRefresh ? result.generations : [...prev, ...result.generations]);
      setNextToken(result.nextToken);
      if (ionInfiniteScrollRef.current) {
        ionInfiniteScrollRef.current.complete(); // Signal infinite scroll that new data is loaded
      }
    } catch (error: any) {
      presentToast({ message: `Failed to load generations: ${error.message}`, color: 'danger' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [presentToast, nextToken, isLoading]);

  useEffect(() => {
    fetchGenerations(true); // Initial fetch and refresh
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Ensure this runs only once on mount. `fetchGenerations` has its own guards.

  const handleRefresh = () => {
    setGenerations([]); // Clear existing generations for a cleaner refresh UI
    fetchGenerations(true);
  };

  const handleDeleteRequest = (slug: string) => {
    setGenerationToDeleteSlug(slug);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!generationToDeleteSlug) return;

    const user = getCurrentUser();
    if (!user || !user.id_token) {
      presentToast({ message: 'Authentication error.', color: 'danger' });
      setShowDeleteConfirm(false);
      return;
    }

    try {
      await deleteGeneration(generationToDeleteSlug, user.id_token);
      presentToast({ message: 'Generation deleted successfully.', color: 'success' });
      fetchGenerations(true); // Refresh list
      if (selectedGenerationSlug === generationToDeleteSlug) {
        onGenerationSelect(''); // Clear selection if deleted item was selected
      }
    } catch (error: any) {
      presentToast({ message: `Failed to delete generation: ${error.message}`, color: 'danger' });
    } finally {
      setShowDeleteConfirm(false);
      setGenerationToDeleteSlug(null);
    }
  };

  const groupedGenerations = groupGenerationsByDate(generations);

  const formatTimeFromGeneration = (gen: Generation) => {
    const date = parseGenerationDate(gen);
    if (!date) return "Invalid Date";
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };


  return (
    <IonMenu contentId={contentId} type="overlay" menuId="gallery-sidebar"> {/* Ensure menuId is unique if multiple menus */}
      <IonHeader>
        <IonToolbar>
          <IonTitle>My Vibes</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={handleRefresh} fill="clear" disabled={isRefreshing || isLoading}>
              <IonIcon slot="icon-only" icon={refreshOutline} spin={isRefreshing} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {isLoading && generations.length === 0 && !isRefreshing && <p style={{textAlign: 'center', padding: '10px'}}>Loading...</p>}
        {!isLoading && !isRefreshing && generations.length === 0 && (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--ion-color-step-600)' }}>
                No generations found. <br/> Create some vibes!
            </div>
        )}

        <IonList>
          {Object.entries(groupedGenerations).map(([groupName, groupGenerations]) => (
            groupGenerations.length > 0 && (
              <IonItemGroup key={groupName}>
                <IonItemDivider>
                  <IonLabel>{groupName}</IonLabel>
                </IonItemDivider>
                {groupGenerations.map(gen => (
                  <IonItemSliding key={gen.slug}>
                    <IonItem
                      button
                      onClick={() => onGenerationSelect(gen.slug)}
                      className={gen.slug === selectedGenerationSlug ? 'selected sidebar-item' : 'sidebar-item'}
                      detail={false} // No arrow by default
                    >
                      <div className="sidebar-item-content">
                        <p className="prompt-truncate">{gen.prompt}</p>
                        <div className="item-footer">
                          <span className="time">{formatTimeFromGeneration(gen)}</span>
                          <StatusPill status={gen.status} />
                        </div>
                      </div>
                    </IonItem>
                    <IonItemOptions side="end">
                      <IonItemOption color="danger" onClick={() => handleDeleteRequest(gen.slug)}>
                        Delete
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                ))}
              </IonItemGroup>
            )
          ))}
        </IonList>

        <IonInfiniteScroll
          ref={ionInfiniteScrollRef}
          onIonInfinite={(ev) => {
            if (!isLoading && !isRefreshing) fetchGenerations();
            // ev.target.complete(); // Moved to fetchGenerations success
          }}
          disabled={!nextToken || isLoading || isRefreshing}
        >
          <IonInfiniteScrollContent loadingText="Loading more..." />
        </IonInfiniteScroll>

      </IonContent>
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Confirm Delete"
        message="Are you sure you want to delete this generation? This action cannot be undone."
        confirmButtonText="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </IonMenu>
  );
};

export default GallerySidebar;

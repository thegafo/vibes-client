import React, { createContext, useContext, useState, useCallback } from 'react';
import { IonToast } from '@ionic/react';

interface ToastMessage {
  message: string;
  duration?: number;
  color?: string; // e.g., 'success', 'danger', 'warning'
}

interface ToastContextType {
  presentToast: (options: ToastMessage) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

export const ToastProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [toastOptions, setToastOptions] = useState<ToastMessage & { isOpen: boolean } | null>(null);

  const presentToast = useCallback((options: ToastMessage) => {
    setToastOptions({ ...options, isOpen: true });
  }, []);

  const handleDismiss = () => {
    setToastOptions(prev => prev ? { ...prev, isOpen: false } : null);
  };

  return (
    <ToastContext.Provider value={{ presentToast }}>
      {children}
      {toastOptions && (
        <IonToast
          isOpen={toastOptions.isOpen}
          message={toastOptions.message}
          duration={toastOptions.duration || 5000}
          onDidDismiss={handleDismiss}
          position="bottom" // Requirement: bottom-center. Ionic 'bottom' is usually bottom center.
          color={toastOptions.color}
          buttons={[{ text: 'Close', role: 'cancel' }]} // Manual close
          cssClass="custom-toast" // For Material-style, shadow-lg, z-50
        />
      )}
    </ToastContext.Provider>
  );
};

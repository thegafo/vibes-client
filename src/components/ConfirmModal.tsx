import React from 'react';
import { IonModal, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons } from '@ionic/react';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title = "Confirm",
  message,
  confirmButtonText = "Confirm",
  cancelButtonText = "Cancel",
  onConfirm,
  onCancel,
}) => {
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onCancel} backdropDismiss={false}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {message && <p>{message}</p>}
        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
          <IonButton onClick={onCancel} color="light" style={{ marginRight: '10px' }}>
            {cancelButtonText}
          </IonButton>
          <IonButton onClick={onConfirm} color="danger"> {/* Or primary, depending on context */}
            {confirmButtonText}
          </IonButton>
        </div>
      </IonContent>
    </IonModal>
  );
};
export default ConfirmModal;

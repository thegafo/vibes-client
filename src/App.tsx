import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import Home from './pages/Home';
import GalleryPage from './pages/GalleryPage'; // Import GalleryPage
import PrivateRoute from './components/PrivateRoute'; // Import PrivateRoute
import { ToastProvider } from './contexts/ToastContext'; // Import ToastProvider

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* import '@ionic/react/css/palettes/dark.always.css'; */
/* import '@ionic/react/css/palettes/dark.class.css'; */
// import '@ionic/react/css/palettes/dark.system.css'; // Changed to always dark
import '@ionic/react/css/palettes/dark.always.css';

/* Theme variables */
import './theme/variables.css';
import './theme/custom-toast.css'; // Import custom toast styles

setupIonicReact();

// Placeholder for the login page.
const LoginPagePlaceholder: React.FC = () => {
  return <div style={{ padding: '20px', textAlign: 'center' }}>This is a placeholder login page.</div>;
};

const App: React.FC = () => (
  <ToastProvider>
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route exact path="/login" component={LoginPagePlaceholder} />
          <PrivateRoute exact path="/" component={Home} />
        <PrivateRoute exact path="/gallery" component={GalleryPage} />
          {/* If you want a redirect from /home to / if someone lands there: */}
          <Redirect from="/home" to="/" exact={true} />
        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  </ToastProvider>
);

export default App;

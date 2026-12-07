import { createRoot } from 'react-dom/client';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles/tailwind.css';
import './styles/legacy.css';
import App from './App';

// No <StrictMode>: it would mount twice in development and load the legacy
// runtime twice, which redeclares its global constants.
createRoot(document.getElementById('root')).render(<App />);

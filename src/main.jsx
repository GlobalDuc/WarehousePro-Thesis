import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx';
import './i18n/i18n';
import { CurrencyProvider } from './context/CurrencyContext';

createRoot(document.getElementById('root')).render(
    <ThemeProvider>
        <CurrencyProvider>
            <App />
        </CurrencyProvider>
    </ThemeProvider>
);

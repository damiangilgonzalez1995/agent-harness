import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource/doto/800.css';
import './lib/estilo';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);

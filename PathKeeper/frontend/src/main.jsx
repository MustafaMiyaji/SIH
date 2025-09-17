import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { createTheme, CssBaseline, ThemeProvider } from '@mui/material';
import './index.css';
import Sidebar from './components/Sidebar';
import Overview from './pages/Overview';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import { Box, Fab, Paper } from '@mui/material';

function usePersistentState(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }, [key, val]);
  return [val, setVal];
}

function Shell() {
  const [dark, setDark] = usePersistentState('pk.dark', false);
  const [navOpen, setNavOpen] = usePersistentState('pk.navOpen', true);
  const theme = useMemo(() => createTheme({ palette: { mode: dark ? 'dark' : 'light' } }), [dark]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh' }}>
        <Sidebar open={navOpen} />
        {/* floating hamburger */}
        <Fab size="medium" color="primary" onClick={() => setNavOpen(o => !o)} sx={{ position: 'fixed', top: 20, left: 20, zIndex: (t)=>t.zIndex.appBar + 2 }}>
          {navOpen ? '✕' : '☰'}
        </Fab>
  <Box sx={{ pl: { xs: 2, sm: navOpen ? '300px' : '110px' }, pr: 2, pt: 8, pb: 2, transition: 'padding-left 200ms ease' }}>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/settings" element={<Settings dark={dark} onToggleDark={() => setDark(v => !v)} />} />
            {/* Invoices and Wallet routes removed */}
            <Route path="/notifications" element={<Notifications />} />
          </Routes>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  </StrictMode>
);

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Avatar, Box, Stack, Tooltip, Typography, useTheme, Badge } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';

type SidebarProps = { open: boolean };

const Sidebar: React.FC<SidebarProps> = ({ open }) => {
  const theme = useTheme();
  const location = useLocation();

  const glassBg = theme.palette.mode === 'dark'
    ? 'rgba(24,28,32,0.55)'
    : 'rgba(255,255,255,0.65)';

  const styleFor = (active: boolean): React.CSSProperties => ({
    textDecoration: 'none',
    color: 'inherit',
    display: 'block',
    borderRadius: 8,
    outline: 'none',
  });

  return (
    <Box
      component="aside"
      sx={{
        position: 'fixed',
        top: 16,
        left: 16,
        height: 'calc(100vh - 32px)',
        width: open ? 260 : 74,
        transition: 'width 200ms ease, box-shadow 200ms ease',
        borderRadius: 3,
        overflow: 'hidden',
        color: theme.palette.mode === 'dark' ? 'white' : 'black',
        backdropFilter: 'blur(16px) saturate(120%)',
        WebkitBackdropFilter: 'blur(16px) saturate(120%)',
        backgroundColor: glassBg,
        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
        boxShadow: 6,
        zIndex: (t) => t.zIndex.appBar + 1,
      }}
    >
      <Stack spacing={2} sx={{ p: 1.5, height: '100%' }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: 0.5 }}>
          <Box component="img" src="/pathkeepers-logo.png" onError={(e: any)=>{ e.currentTarget.src='/vite.svg' }} alt="logo" sx={{ width: 36, height: 36 }} />
          {open && <Typography variant="h6" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>PathKeepers</Typography>}
        </Stack>

        <Stack spacing={0.25}>
          <Typography variant="overline" sx={{ opacity: 0.7, pl: open ? 1 : 0.5 }}>{open ? 'MAIN' : ' '}</Typography>

          {/* Overview */}
          <Tooltip title={!open ? 'Overview' : ''} placement="right">
            <Link to="/" style={styleFor(location.pathname === '/') }>
              <Box sx={{ p: 1, borderRadius: 2, bgcolor: (t)=> location.pathname === '/' ? (t.palette.mode==='dark'?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.06)') : 'transparent', '&:hover': { bgcolor: (t)=> t.palette.action.hover, transform: 'translateX(2px)' }, transition: 'all 180ms ease' }}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <DashboardIcon fontSize="small" />
                  {open && <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Overview</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>Students & metrics</Typography>
                  </Box>}
                </Stack>
              </Box>
            </Link>
          </Tooltip>

          {/* Notifications with badge */}
          <Tooltip title={!open ? 'Notifications' : ''} placement="right">
            <Link to="/notifications" style={styleFor(location.pathname === '/notifications') }>
              <Box sx={{ p: 1, borderRadius: 2, bgcolor: (t)=> location.pathname === '/notifications' ? (t.palette.mode==='dark'?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.06)') : 'transparent', '&:hover': { bgcolor: (t)=> t.palette.action.hover, transform: 'translateX(2px)' }, transition: 'all 180ms ease' }}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Badge badgeContent={3} color="error" sx={{ mr: open ? 0 : 0.5 }}>
                    <NotificationsNoneRoundedIcon fontSize="small" />
                  </Badge>
                  {open && <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Notifications</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>Alerts & updates</Typography>
                  </Box>}
                </Stack>
              </Box>
            </Link>
          </Tooltip>

          {/* Settings (restored) */}
          <Tooltip title={!open ? 'Settings' : ''} placement="right">
            <Link to="/settings" style={styleFor(location.pathname === '/settings') }>
              <Box sx={{ p: 1, borderRadius: 2, bgcolor: (t)=> location.pathname === '/settings' ? (t.palette.mode==='dark'?'rgba(255,255,255,0.14)':'rgba(0,0,0,0.10)') : 'transparent', boxShadow: location.pathname === '/settings' ? '0 2px 12px 0 rgba(0,0,0,0.12)' : 'none', '&:hover': { bgcolor: (t)=> t.palette.action.hover, transform: 'translateX(2px)' }, transition: 'all 320ms cubic-bezier(.68,-0.55,.27,1.55)' }}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <SettingsRoundedIcon fontSize="small" />
                  {open && <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>Settings</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>Theme & data tools</Typography>
                  </Box>}
                </Stack>
              </Box>
            </Link>
          </Tooltip>
        </Stack>

        {/* Messages mini-avatars */}
        <Stack spacing={1} sx={{ mt: 'auto' }}>
          {open && <Typography variant="overline" sx={{ opacity: 0.7, pl: 1 }}>MESSAGES</Typography>}
          <Stack direction="row" spacing={open ? 1 : 0.5} sx={{ px: open ? 1 : 0.5 }}>
            {["E", "M", "A"].map((l, i)=> (
              <Avatar key={i} sx={{ width: 28, height: 28, fontSize: 12 }}>{l}</Avatar>
            ))}
          </Stack>

          {/* CTA */}
          <Link to="/" style={styleFor(true)}>
            <Box sx={{ mx: 1, mt: 1, mb: 0.5, borderRadius: 2, bgcolor: (t)=> t.palette.mode==='dark'?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.06)', p: 1, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{open ? 'Add New Task' : '+'}</Typography>
            </Box>
          </Link>
        </Stack>
      </Stack>

      {/* Drop-shadow bloom under rail */}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: -18, height: 32, pointerEvents: 'none', zIndex: -1 }}>
        <Box sx={{ width: '80%', mx: '10%', height: '100%', borderRadius: '50%', boxShadow: '0 8px 32px 0 rgba(0,0,0,0.22)', opacity: 0.7, background: 'transparent' }} />
      </Box>
    </Box>
  );
};

export default Sidebar;

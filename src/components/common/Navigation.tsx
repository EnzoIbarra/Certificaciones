'use client';

import { useState } from 'react';
import { 
  AppBar, 
  Toolbar, 
  Typography, 
  Button, 
  IconButton, 
  Drawer, 
  List, 
  ListItem, 
  ListItemIcon, 
  ListItemText, 
  Box, 
  Divider, 
  Avatar,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  Dashboard as DashboardIcon, 
  Article as ArticleIcon, 
  Description as DescriptionIcon, 
  Person as PersonIcon, 
  Logout as LogoutIcon
} from '@mui/icons-material';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const { data: session } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const isAdmin = session?.user && (session.user as any).role === 'ADMIN';
  
  const toggleDrawer = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleSignOut = () => {
    signOut({ callbackUrl: '/' });
  };

  const navItems = [
    ...(isAdmin ? [
      { text: 'Panel Administrador', icon: <DashboardIcon />, href: '/admin' },
      { text: 'Certificados', icon: <ArticleIcon />, href: '/admin/certificates' },
      { text: 'Formularios', icon: <DescriptionIcon />, href: '/admin/forms' },
    ] : [
      { text: 'Mis Certificados', icon: <ArticleIcon />, href: '/client/certificates' },
      { text: 'Formularios', icon: <DescriptionIcon />, href: '/client/forms' },
    ]),
    { text: 'Mi Perfil', icon: <PersonIcon />, href: '/profile' },
  ];

  const drawer = (
    <Box sx={{ width: 250 }} role="presentation">
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Avatar sx={{ width: 64, height: 64, mb: 1, bgcolor: 'primary.main' }}>
          {session?.user?.name?.charAt(0) || session?.user?.email?.charAt(0) || 'U'}
        </Avatar>
        <Typography variant="subtitle1" noWrap>
          {session?.user?.name || session?.user?.email || 'Usuario'}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {isAdmin ? 'Administrador' : 'Cliente'}
        </Typography>
      </Box>
      <Divider />
      <List>
        {navItems.map((item) => (
          <ListItem 
            button 
            key={item.text} 
            component={Link} 
            href={item.href}
            selected={pathname === item.href}
            sx={{
              '&.Mui-selected': {
                backgroundColor: 'primary.light',
                color: 'white',
                '& .MuiListItemIcon-root': {
                  color: 'white',
                },
              },
            }}
          >
            <ListItemIcon sx={{ color: pathname === item.href ? 'white' : 'inherit' }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.text} />
          </ListItem>
        ))}
        <ListItem button onClick={handleSignOut}>
          <ListItemIcon>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Cerrar Sesión" />
        </ListItem>
      </List>
    </Box>
  );

  return (
    <>
      <AppBar position="static" elevation={1} color="default" sx={{ backgroundColor: 'white' }}>
        <Toolbar>
          {session && (
            <IconButton
              edge="start"
              color="inherit"
              aria-label="menu"
              onClick={toggleDrawer}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          
          <Typography 
            variant="h6" 
            component={Link} 
            href="/"
            sx={{ 
              flexGrow: 1, 
              textDecoration: 'none', 
              color: 'primary.main',
              fontWeight: 'bold'
            }}
          >
            {isMobile ? 'Certificación' : 'Sistema de Certificación Digital'}
          </Typography>
          
          {!session ? (
            <Box>
              <Button 
                color="primary" 
                component={Link} 
                href="/login"
                sx={{ mr: 1 }}
              >
                Iniciar Sesión
              </Button>
              <Button 
                variant="contained" 
                color="primary" 
                component={Link} 
                href="/register"
              >
                Registrarse
              </Button>
            </Box>
          ) : (
            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <Button color="inherit" onClick={handleSignOut}>
                Cerrar Sesión
              </Button>
            </Box>
          )}
        </Toolbar>
      </AppBar>
      
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={toggleDrawer}
      >
        {drawer}
      </Drawer>
    </>
  );
}

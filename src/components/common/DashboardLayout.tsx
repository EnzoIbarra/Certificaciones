"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Button,
} from "@mui/material";
import { Person as PersonIcon } from "@mui/icons-material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/Dashboard";
import DescriptionIcon from "@mui/icons-material/Description";
import PeopleIcon from "@mui/icons-material/People";
import LogoutIcon from "@mui/icons-material/Logout";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import RequestPageIcon from "@mui/icons-material/RequestPage";
import { useTheme } from "@mui/material/styles";

const drawerWidth = 240;

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
}

export default function DashboardLayout({
  children,
  title,
}: DashboardLayoutProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN";

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleSignOut = async () => {
    await signOut({ redirect: false });
    router.push("/login");
  };
  const theme = useTheme();

  const adminMenuItems = [
    { text: "Administrador", icon: <DashboardIcon />, href: "/admin" },
    { text: "Panel de Control", icon: <DashboardIcon />, href: "/dashboard" },
    {
      text: "Solicitudes",
      icon: <RequestPageIcon />,
      href: "/admin/certification-requests",
    },
    {
      text: "Certificados",
      icon: <DescriptionIcon />,
      href: "/admin/certificates",
    },
    {
      text: "Formularios",
      icon: <FormatListBulletedIcon />,
      href: "/admin/forms",
    },
    { text: "Usuarios", icon: <PeopleIcon />, href: "/admin/users" },
    { text: "Mi Perfil", icon: <PersonIcon />, href: "/profile" },
  ];

  const clientMenuItems = [
    { text: "Dashboard", icon: <DashboardIcon />, href: "/client" },
    {
      text: "Mis Certificados",
      icon: <DescriptionIcon />,
      href: "/client/certificates",
    },
    { text: "Mi Perfil", icon: <PersonIcon />, href: "/profile" },
    {
      text: "Actualizar certificado",
      icon: <FormatListBulletedIcon />,
      href: "/client/forms",
    },
  ];

  const menuItems = isAdmin ? adminMenuItems : clientMenuItems;

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6" noWrap component="div">
          Certificación App
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {menuItems.map((item) => {
          const selected = pathname === item.href;

          return (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                component={Link}
                href={item.href}
                sx={{
                  backgroundColor: selected
                    ? theme.palette.primary.main
                    : "transparent",
                  color: selected ? theme.palette.common.white : "inherit",
                  borderTopRightRadius: selected ? 14 : 0, 
                  borderBottomRightRadius: selected ? 14 : 0, 
                  "&:hover": {
                    backgroundColor: selected
                      ? theme.palette.primary.dark
                      : theme.palette.action.hover,
                  },
                  "& .MuiListItemIcon-root": {
                    color: selected ? theme.palette.common.white : "inherit",
                  },
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider />
      <List>
        <ListItem disablePadding>
          <ListItemButton onClick={handleSignOut}>
            <ListItemIcon>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Cerrar sesión" />
          </ListItemButton>
        </ListItem>
      </List>
    </div>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          borderBottomLeftRadius: 16,
          borderBottomRightRadius: 16,
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1, display: "flex", alignItems: "center" }}>
            <Typography
              variant="h6"
              noWrap
              component="div"
              sx={{ display: { xs: "none", md: "block" }, mr: 2 }}
            >
              {title}
            </Typography>

            <Typography
              variant="body1"
              sx={{ display: { xs: "none", md: "block" } }}
            >
              {session?.user?.name || session?.user?.email}
            </Typography>
          </Box>

          <Button color="inherit" onClick={handleSignOut}>
            Salir
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="menu lateral"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>

        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
        }}
      >
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}

import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, LayoutDashboard, LogOut, MapPin, Settings, Sprout, User } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ks/Logo";
import { ThemeToggle } from "@/components/ks/ThemeToggle";
import { LocationSearch } from "@/components/ks/LocationSearch";
import { AboutDataModal } from "@/components/ks/AboutDataModal";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";
import { setActiveLocation } from "@/lib/locationStore";

export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: () => {
    if (!authService.getCurrentUser()) throw redirect({ to: "/login" });
  },
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/locations", label: "My Locations", icon: MapPin },
  { to: "/crop-advisor", label: "Crop Advisor", icon: Sprout },
  { to: "/alerts", label: "Alerts", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/profile", label: "Profile", icon: User },
] as const;

function AppLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = (user?.name ?? "U").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4"><Logo to="/dashboard" /></SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((n) => (
                  <SidebarMenuItem key={n.to}>
                    <SidebarMenuButton asChild isActive={pathname === n.to} size="lg" className="text-base">
                      <Link to={n.to}><n.icon className="size-5" aria-hidden />{n.label}</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-3"><AboutDataModal /></SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/90 px-3 py-2 backdrop-blur sm:px-4">
          <SidebarTrigger className="size-11 shrink-0" aria-label="Toggle menu" />
          <LocationSearch
            className="max-w-md"
            onSelect={(r) => setActiveLocation({ id: r.id, name: r.name, latitude: r.latitude, longitude: r.longitude, ...(r.admin1 ? { admin1: r.admin1 } : {}), ...(r.country ? { country: r.country } : {}) })}
          />
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11 rounded-full" aria-label="User menu">
                  <Avatar className="size-9"><AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback></Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate">{user?.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="h-10"><Link to="/profile"><User className="size-4" />Profile</Link></DropdownMenuItem>
                <DropdownMenuItem asChild className="h-10"><Link to="/settings"><Settings className="size-4" />Settings</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="h-10" onSelect={() => { logout(); navigate({ to: "/login" }); }}>
                  <LogOut className="size-4" />Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
      </SidebarInset>
    </SidebarProvider>
  );
}

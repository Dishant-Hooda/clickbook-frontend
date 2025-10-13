import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import {
  Camera,
  User as UserIcon,
  LogOut,
  Settings,
  Menu,
  ShoppingCart,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

// underline hover animation styles
const baseLinkClasses =
  "relative text-muted-foreground transition-colors px-1 py-0.5 " +
  "after:content-[''] after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:bg-emerald-600 " +
  "after:transition-all after:duration-300";
const hoverClasses = "after:w-0 hover:after:w-full";
const activeClasses = "after:w-full font-medium text-emerald-700";

const Navbar = () => {
  const [user, setUser] = useState<User | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const NavLinks = ({ onLinkClick = () => {} }) => (
    <>
      {[
        { path: "/orders", label: "Orders" },
        { path: "/blogs", label: "Blog" },
        { path: "/faq", label: "FAQs" },
        { path: "/support", label: "Support" },
      ].map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end
          onClick={onLinkClick}
          className={({ isActive }) =>
            `${baseLinkClasses} ${
              isActive ? activeClasses : hoverClasses
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </>
  );

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <NavLink to="/" className="flex items-center space-x-2">
            <img
              src="/src/assets/logo.png"
              alt="ClickBook Logo"
              className="h-10 w-auto"
            />
          </NavLink>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <NavLinks />
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {user && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/cart")}
                className="hidden md:flex items-center gap-2"
              >
                <ShoppingCart className="h-4 w-4" />
                Cart
              </Button>
            )}

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 rounded-full"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src="" alt={user.email || ""} />
                      <AvatarFallback className="bg-gradient-to-r from-primary to-accent text-white">
                        <UserIcon className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  {/* <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <UserIcon className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem> */}
                  <DropdownMenuItem onClick={() => navigate("/my-albums")}>
                    <Camera className="mr-2 h-4 w-4" />
                    My Albums
                  </DropdownMenuItem>
                  {/* <DropdownMenuItem onClick={() => navigate("/cart")}>
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    My Cart
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem> */}
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center space-x-2">
                <Button variant="ghost" onClick={() => navigate("/auth")}>
                  Sign In
                </Button>
                <Button variant="gradient" onClick={() => navigate("/auth")}>
                  Get Started
                </Button>
              </div>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <div className="flex flex-col space-y-4 mt-8">
                  <NavLinks onLinkClick={() => setMobileMenuOpen(false)} />

                  {user && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        navigate("/cart");
                        setMobileMenuOpen(false);
                      }}
                      className="justify-start"
                    >
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      Cart
                    </Button>
                  )}

                  {!user && (
                    <div className="flex flex-col space-y-2 pt-4 border-t">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          navigate("/auth");
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start"
                      >
                        Sign In
                      </Button>
                      <Button
                        variant="gradient"
                        onClick={() => {
                          navigate("/auth");
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start"
                      >
                        Get Started
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

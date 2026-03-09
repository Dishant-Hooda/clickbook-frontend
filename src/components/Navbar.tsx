import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  User as UserIcon,
  LogOut,
  ShoppingCart,
  Menu,
  Truck,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { logout } from "@/lib/api"; // ✅ your backend logout helper

// underline hover animation styles
const baseLinkClasses =
  "relative text-muted-foreground transition-colors px-1 py-0.5 " +
  "after:content-[''] after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:bg-emerald-600 " +
  "after:transition-all after:duration-300";
const hoverClasses = "after:w-0 hover:after:w-full";
const activeClasses = "after:w-full font-medium text-emerald-700";

const Navbar = () => {
  const [user, setUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // 🟢 Check localStorage user
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) setUser(JSON.parse(storedUser));
  }, []);

  const handleLogout = () => {
    logout();
    setUser(null);
    navigate("/auth");
  };

  const NavLinks = ({ onLinkClick = () => {} }) => (
    <>
      {[
        { path: "/blogs", label: "Blog" },
        { path: "/faq", label: "FAQs" },
      ].map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end
          onClick={onLinkClick}
          className={({ isActive }) =>
            `${baseLinkClasses} ${isActive ? activeClasses : hoverClasses}`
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
        <div className="flex h-20 items-center justify-between">
          {/* Logo */}
          <NavLink to="/" className="flex items-center space-x-2">
            <img
              src="/logo-winter.svg"
              loading="lazy"
              alt="ClickBook Logo"
              crossOrigin="anonymous"
              className="h-14 md:h-20 w-auto"
            />
          </NavLink>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <NavLinks />
          </div>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {/* ✅ Cart always visible */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/cart")}
              className="hidden md:flex items-center gap-2"
            >
              <ShoppingCart className="h-4 w-4" />
              Cart
            </Button>

            {/* 🟢 Logged-in Dropdown */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 rounded-full"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-emerald-600 text-white">
                        <UserIcon className="h-5 w-5" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuItem
                    onClick={() => navigate("/profile")}
                    className="cursor-pointer"
                  >
                    <UserIcon className="mr-2 h-4 w-4 text-emerald-600" />
                    My Profile
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => navigate("/track-order")}
                    className="cursor-pointer"
                  >
                    <Truck className="mr-2 h-4 w-4 text-emerald-600" />
                    Track Order
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => navigate("/cart")}
                    className="cursor-pointer"
                  >
                    <ShoppingCart className="mr-2 h-4 w-4 text-emerald-600" />
                    My Cart
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              // 🟢 Sign In / Get Started (only when not logged in)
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

                  {/* ✅ Cart always visible on mobile too */}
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

                  {!user ? (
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
                  ) : (
                    <div className="flex flex-col space-y-2 pt-4 border-t">
                      <Button
                        variant="ghost"
                        onClick={() => {
                          navigate("/profile");
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start"
                      >
                        <UserIcon className="mr-2 h-4 w-4 text-emerald-600" />
                        My Profile
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() => {
                          navigate("/track-order");
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start"
                      >
                        <Truck className="mr-2 h-4 w-4 text-emerald-600" />
                        Track Order
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() => {
                          handleLogout();
                          setMobileMenuOpen(false);
                        }}
                        className="justify-start text-red-600"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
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

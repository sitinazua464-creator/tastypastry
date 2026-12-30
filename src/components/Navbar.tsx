import React from 'react';
import { ShoppingBag } from 'lucide-react';

export type ActivePage =
  | 'home'
  | 'menu'
  | 'bundles'
  | 'tracking'
  | 'account'
  | 'checkout'
  | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  cartCount: number;
  isAdmin: boolean;
  onNavigate: (page: ActivePage) => void;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  cartCount,
  isAdmin,
  onNavigate,
  onOpenCart,
}) => {
  const navItems: Array<{ id: ActivePage; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Menu' },
    { id: 'bundles', label: 'Bundling' },
    { id: 'tracking', label: 'Lacak' },
    { id: isAdmin ? 'admin' : 'account', label: isAdmin ? 'Admin' : 'Akun' },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FAF6F2]/92 backdrop-blur-md border-b border-[#E4D5C7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => onNavigate('home')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#4A3525] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9C6644] rounded-md"
        >
          TASTY PASTRY
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (item.id === 'account' && activePage === 'checkout');
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer pb-0.5 border-b ${
                  isActive
                    ? 'text-[#4A3525] border-[#9C6644]'
                    : 'text-[#785D47] border-transparent hover:text-[#4A3525] hover:border-[#DDB892]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          onClick={onOpenCart}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4A3525] text-[#FFFDFB] text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 hover:bg-[#9C6644] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9C6644]"
        >
          <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
          <span>Keranjang</span>
          {cartCount > 0 && (
            <span className="font-mono text-xs tabular-nums text-[#EDE0D4]">
              ({cartCount})
            </span>
          )}
        </button>
      </div>

      {/* Compact mobile single-line nav */}
      <div className="md:hidden border-t border-[#E4D5C7]/80 px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
                isActive
                  ? 'bg-[#EDE0D4] text-[#4A3525]'
                  : 'text-[#785D47] hover:text-[#4A3525]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};

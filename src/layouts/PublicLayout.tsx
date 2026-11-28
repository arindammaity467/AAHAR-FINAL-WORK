import type { ReactNode } from 'react';
import { Navbar } from '../components/layout/Navbar.tsx';
import { Footer } from '../components/layout/Footer.tsx';
import { CartDrawer } from '../components/order/CartDrawer.tsx';
import { CartToast } from '../components/order/CartToast.tsx';
import { DishQuickViewModal } from '../components/menu/DishQuickViewModal.tsx';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-forest-dark text-ink">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <DishQuickViewModal />
      <CartToast />
    </div>
  );
}

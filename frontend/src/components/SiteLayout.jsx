import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import AddressModal from './AddressModal';

export default function SiteLayout() {
  return (
    <div className="site">
      <Header />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
      <AddressModal />
    </div>
  );
}

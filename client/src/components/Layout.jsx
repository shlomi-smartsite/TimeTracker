import Sidebar from '../components/Sidebar';
import './Layout.css';

function Layout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-layout">
        {children}
      </div>
    </div>
  );
}

export default Layout;

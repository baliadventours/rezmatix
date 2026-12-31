import { Plane, Instagram, Facebook, Twitter } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../lib/SettingsContext';
import CustomFooterEmbed from './CustomFooterEmbed';

export default function Footer() {
  const { settings, builderSettings } = useSettings();
  
  const footerBlock = builderSettings?.blocks?.find(b => b.id === 'footer');
  if (footerBlock && footerBlock.active === false) {
    return null;
  }

  const embedCode = (
    (footerBlock?.embedEnabled !== false && footerBlock?.embedCode) ||
    (builderSettings?.footerEmbedEnabled !== false && builderSettings?.footerEmbedCode) ||
    (settings?.footerEmbedEnabled !== false && settings?.footerEmbedCode)
  )?.trim() || null;

  const getFooterLinks = () => {
    const block = builderSettings?.blocks?.find(b => b.id === 'footer');
    if (block?.menuId) {
      const menu = builderSettings.menus?.find(m => m.id === block.menuId);
      if (menu && menu.links && menu.links.length > 0) {
        return menu.links;
      }
    }
    return null;
  };

  const getFooterColumnMenus = () => {
    if (!builderSettings?.menus || builderSettings.menus.length === 0) return null;
    const f1 = builderSettings.menus.find(m => m.location === 'footer-1');
    const f2 = builderSettings.menus.find(m => m.location === 'footer-2');
    const f3 = builderSettings.menus.find(m => m.location === 'footer-3');
    if (f1 || f2 || f3) {
      return [f1, f2, f3].filter(Boolean);
    }
    return null;
  };

  const footerLinks = getFooterLinks();
  const columnMenus = getFooterColumnMenus();

  const themeMode = settings?.themeMode || 'default';
  // Custom or fallback directly to Airbnb style for cohesive visual alignment with traveler views
  const styleId = themeMode === 'custom' ? (settings?.sectionStyles?.footer || 'airbnb-classic') : 'airbnb-classic';

  const renderLinkColumns = () => {
    if (columnMenus && columnMenus.length > 0) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-slate-200/80">
          {columnMenus.map((menu, colIdx) => (
            <div key={menu?.id || colIdx}>
              <h3 className="font-semibold text-xs text-slate-900 mb-4 uppercase tracking-wider">
                {menu?.name || `Column ${colIdx + 1}`}
              </h3>
              <ul className="space-y-3 text-sm text-slate-600">
                {menu?.links.map((link, idx) => (
                  <li key={idx}>
                    <Link to={link.url} className="hover:text-slate-950 transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }

    if (footerLinks) {
      const cols: typeof footerLinks[] = [[], [], []];
      footerLinks.forEach((link, idx) => {
        cols[idx % 3].push(link);
      });
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-slate-200/80">
          {cols.map((col, colIdx) => {
            if (col.length === 0) return null;
            const titles = ["Explore", "Support", "Company"];
            return (
              <div key={colIdx}>
                <h3 className="font-semibold text-xs text-slate-900 mb-4 uppercase tracking-wider">
                  {titles[colIdx]}
                </h3>
                <ul className="space-y-3 text-sm text-slate-600">
                  {col.map((link, idx) => (
                    <li key={idx}>
                      <Link to={link.url} className="hover:text-slate-950 transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      );
    }

    return (
       <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-slate-200/80">
          <div>
             <h3 className="font-semibold text-xs text-slate-900 mb-4 uppercase tracking-wider">Destinations</h3>
             <ul className="space-y-3 text-sm text-slate-600">
                <li><Link to="/tours" className="hover:text-slate-950 transition-colors">All Tours &amp; Journeys</Link></li>
                <li><Link to="/destinations" className="hover:text-slate-950 transition-colors">Explore Regions &amp; Villages</Link></li>
             </ul>
          </div>
          <div>
             <h3 className="font-semibold text-xs text-slate-900 mb-4 uppercase tracking-wider">Customer Support</h3>
             <ul className="space-y-3 text-sm text-slate-600">
                <li><Link to="/contact" className="hover:text-slate-950 transition-colors">Help &amp; Contact Center</Link></li>
                <li><Link to="/track-booking" className="hover:text-slate-950 transition-colors">Track My Booking</Link></li>
                <li><Link to="/ai-hub" className="hover:text-slate-950 transition-colors">Travel Advisory &amp; FAQ</Link></li>
             </ul>
          </div>
          <div>
             <h3 className="font-semibold text-xs text-slate-900 mb-4 uppercase tracking-wider">Company</h3>
             <ul className="space-y-3 text-sm text-slate-600">
                <li><Link to="/about" className="hover:text-slate-950 transition-colors">Our Story &amp; Philosophy</Link></li>
                <li><Link to="/blog" className="hover:text-slate-950 transition-colors">Travel Blog &amp; Journals</Link></li>
                <li><Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link></li>
             </ul>
          </div>
       </div>
    );
  };

  const renderContent = () => {
    switch (styleId) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
      default:
        return (
          <footer className="bg-slate-50/70 pt-12 md:pt-16 pb-20 text-slate-900 border-t border-slate-200/80 font-sans">
            <div className="container mx-auto px-4 lg:px-8">
               {renderLinkColumns()}

               {embedCode && (
                 <div className="pt-8 pb-2 flex justify-center items-center border-b border-slate-200/60">
                   <CustomFooterEmbed html={embedCode} />
                 </div>
               )}

               <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-6 text-xs text-slate-500">
                  <div className="flex flex-wrap justify-center md:justify-start gap-2.5 items-center">
                     <span className="font-medium text-slate-800">© {new Date().getFullYear()} {settings?.siteName || 'Tripbone'}.</span>
                     <span className="hidden md:inline text-slate-300">·</span>
                     <Link to="/about" className="hover:text-slate-900 transition-colors">About</Link>
                     <span className="text-slate-300">·</span>
                     <Link to="/terms" className="hover:text-slate-900 transition-colors">Terms</Link>
                     <span className="text-slate-300">·</span>
                     <Link to="/privacy" className="hover:text-slate-900 transition-colors">Privacy Policy</Link>
                     <span className="text-slate-300">·</span>
                     <Link to="/contact" className="hover:text-slate-900 transition-colors">Contact</Link>
                     <span className="text-slate-300">·</span>
                     <Link to="/tours" className="hover:text-slate-900 transition-colors">Tours</Link>
                     <span className="text-slate-300">·</span>
                     <a href="https://www.tripbone.com" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors">
                        Powered by Tripbone.com
                     </a>
                  </div>
                  <div className="flex items-center gap-5">
                     <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <Plane className="h-3.5 w-3.5 text-slate-500" /> English (UK)
                     </span>
                     <div className="flex gap-4">
                        {settings?.facebookUrl && (
                          <a href={settings.facebookUrl} className="text-slate-400 hover:text-slate-900 transition-colors" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                            <Facebook className="h-4 w-4" />
                          </a>
                        )}
                        {settings?.instagramUrl && (
                          <a href={settings.instagramUrl} className="text-slate-400 hover:text-slate-900 transition-colors" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                            <Instagram className="h-4 w-4" />
                          </a>
                        )}
                        {settings?.twitterUrl && (
                          <a href={settings.twitterUrl} className="text-slate-400 hover:text-slate-900 transition-colors" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                            <Twitter className="h-4 w-4" />
                          </a>
                        )}
                     </div>
                  </div>
               </div>
            </div>
          </footer>
        );
    }
  };

  return renderContent();
}

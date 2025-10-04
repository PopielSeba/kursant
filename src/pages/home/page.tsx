
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <img 
                src="https://static.readdy.ai/image/8e1f58223eba6cbfbdeb56df7358285c/1a8aec8817dbc752596429731fd402a4.jfif" 
                alt="ProJazdy"
                className="h-8 sm:h-12 w-auto"
              />
            </div>
            
            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-4 lg:space-x-8">
              <Link to="/" className="text-gray-900 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Strona Główna
              </Link>
              <Link to="/kalendarz-instruktora" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Instruktora
              </Link>
              <Link to="/kalendarz-plac" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Placu
              </Link>
              <Link to="/kursanci" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Panel Kursanta
              </Link>
              <Link to="/panel-instruktora" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Panel Instruktora
              </Link>
              <Link to="/admin" className="bg-blue-600 text-white px-3 lg:px-4 py-2 rounded-md text-xs lg:text-sm font-medium hover:bg-blue-700 cursor-pointer whitespace-nowrap">
                Panel Admina
              </Link>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-gray-700 hover:text-blue-600 focus:outline-none focus:text-blue-600 p-2"
              >
                <i className={`ri-${mobileMenuOpen ? 'close' : 'menu'}-line text-2xl`}></i>
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden">
              <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
                <Link 
                  to="/" 
                  className="text-gray-900 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Strona Główna
                </Link>
                <Link 
                  to="/kalendarz-instruktora" 
                  className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Kalendarz Instruktora
                </Link>
                <Link 
                  to="/kalendarz-plac" 
                  className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Kalendarz Placu
                </Link>
                <Link 
                  to="/kursanci" 
                  className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Panel Kursanta
                </Link>
                <Link 
                  to="/panel-instruktora" 
                  className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Panel Instruktora
                </Link>
                <Link 
                  to="/admin" 
                  className="bg-blue-600 text-white block px-3 py-2 rounded-md text-base font-medium hover:bg-blue-700 cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Panel Admina
                </Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <div 
        className="relative h-screen flex items-center justify-center"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('https://static.readdy.ai/image/8e1f58223eba6cbfbdeb56df7358285c/008ac4ea4ebc76a2f710470649d5ff6d.jfif')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="text-center text-white max-w-4xl mx-auto px-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
            DZIENNIK ZAJĘĆ PROJAZDY
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl mb-8">
            wybierz swojego instruktora oraz termin jazd
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/kursanci" className="bg-blue-600 text-white px-6 lg:px-8 py-3 rounded-lg text-base lg:text-lg font-semibold hover:bg-blue-700 transition duration-300 cursor-pointer whitespace-nowrap">
              Panel Kursanta
            </Link>
            <Link to="/panel-instruktora" className="bg-orange-600 text-white px-6 lg:px-8 py-3 rounded-lg text-base lg:text-lg font-semibold hover:bg-orange-700 transition duration-300 cursor-pointer whitespace-nowrap">
              Panel Instruktora
            </Link>
            <Link to="/kalendarz-instruktora" className="bg-green-600 text-white px-6 lg:px-8 py-3 rounded-lg text-base lg:text-lg font-semibold hover:bg-green-700 transition duration-300 cursor-pointer whitespace-nowrap">
              Zarezerwuj Lekcję
            </Link>
            <Link to="/kalendarz-plac" className="bg-purple-600 text-white px-6 lg:px-8 py-3 rounded-lg text-base lg:text-lg font-semibold hover:bg-purple-700 transition duration-300 cursor-pointer whitespace-nowrap">
              Rezerwuj Plac
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">
                <img 
                  src="https://static.readdy.ai/image/8e1f58223eba6cbfbdeb56df7358285c/1a8aec8817dbc752596429731fd402a4.jfif" 
                  alt="ProJazdy"
                  className="h-8 w-auto"
                />
              </h3>
              <p className="text-gray-400">
                Profesjonalna nauka jazdy z pasją i zaangażowaniem od 2008 roku.
              </p>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Szybkie linki</h4>
              <ul className="space-y-2">
                <li><Link to="/" className="text-gray-400 hover:text-white cursor-pointer">Strona główna</Link></li>
                <li><Link to="/kursanci" className="text-gray-400 hover:text-white cursor-pointer">Panel kursanta</Link></li>
                <li><Link to="/kalendarz-instruktora" className="text-gray-400 hover:text-white cursor-pointer">Kalendarz instruktora</Link></li>
                <li><Link to="/kalendarz-plac" className="text-gray-400 hover:text-white cursor-pointer">Kalendarz placu</Link></li>
                <li><Link to="/panel-instruktora" className="text-gray-400 hover:text-white cursor-pointer">Panel instruktora</Link></li>
                <li><Link to="/admin" className="text-gray-400 hover:text-white cursor-pointer">Panel admina</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Kategorie</h4>
              <ul className="space-y-2">
                <li><span className="text-gray-400">Kategoria B</span></li>
                <li><span className="text-gray-400">Dokształcanie</span></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">Kontakt</h4>
              <div className="space-y-2">
                <p className="text-gray-400">ul. Oławska 219, 55-220 Jelcz-Laskowice</p>
                <p className="text-gray-400">tel. 500-600-525</p>
                <p className="text-gray-400">kontakt@projazdy.pl</p>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center">
            <p className="text-gray-400">&copy; 2024 AutoSzkoła ProDrive. Wszelkie prawa zastrzeżone.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

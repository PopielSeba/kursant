import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

interface Instructor {
  id: number;
  name: string;
  active: boolean;
}

interface Lesson {
  id: number;
  lesson_date: string;
  lesson_time: string;
  duration: number;
  status: string;
  instructor_notes: string;
  student_notes: string;
  instructor: { name: string };
}

export default function Kursanci() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedInstructor, setSelectedInstructor] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadInstructors();
    checkAuthStatus();
  }, []);

  useEffect(() => {
    if (currentStudent) {
      loadStudentLessons();
    }
  }, [currentStudent]);

  const checkAuthStatus = () => {
    const studentData = localStorage.getItem('currentStudent');
    if (studentData) {
      setCurrentStudent(JSON.parse(studentData));
      setIsLoggedIn(true);
    }
  };

  const loadInstructors = async () => {
    try {
      const { data, error } = await supabase
        .from('instructors')
        .select('*')
        .eq('active', true);
      
      if (error) {
        console.error('Błąd Supabase:', error);
        setMessage(`Błąd podczas ładowania instruktorów: ${error.message}`);
        return;
      }
      setInstructors(data || []);
    } catch (error) {
      console.error('Błąd podczas ładowania instruktorów:', error);
      setMessage('Błąd połączenia z bazą danych. Sprawdź konfigurację Supabase.');
    }
  };

  const loadStudentLessons = async () => {
    if (!currentStudent) return;
    
    try {
      const { data, error } = await supabase
        .from('driving_lessons')
        .select(`
          *,
          instructor:instructors(name)
        `)
        .eq('student_id', currentStudent.id)
        .order('lesson_date', { ascending: false });
      
      if (error) {
        console.error('Błąd Supabase:', error);
        setMessage(`Błąd podczas ładowania lekcji: ${error.message}`);
        return;
      }
      setLessons(data || []);
    } catch (error) {
      console.error('Błąd podczas ładowania lekcji:', error);
      setMessage('Błąd połączenia z bazą danych. Sprawdź konfigurację Supabase.');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target as HTMLFormElement);
    const email = formData.get('email') as string;
    
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('email', email)
        .single();
      
      if (error || !data) {
        setMessage('Nie znaleziono konta. Zarejestruj się najpierw.');
        return;
      }
      
      setCurrentStudent(data);
      setIsLoggedIn(true);
      localStorage.setItem('currentStudent', JSON.stringify(data));
      setShowLoginForm(false);
      setMessage('Zalogowano pomyślnie!');
    } catch (error) {
      setMessage('Błąd podczas logowania');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target as HTMLFormElement);
    const studentData = {
      first_name: formData.get('firstName') as string,
      last_name: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string
    };
    
    try {
      const { data, error } = await supabase
        .from('students')
        .insert([studentData])
        .select()
        .single();
      
      if (error) {
        if (error.code === '23505') {
          setMessage('Konto z tym emailem już istnieje. Zaloguj się.');
        } else {
          setMessage('Błąd podczas rejestracji');
        }
        return;
      }
      
      setCurrentStudent(data);
      setIsLoggedIn(true);
      localStorage.setItem('currentStudent', JSON.stringify(data));
      setShowRegisterForm(false);
      setMessage('Konto utworzone pomyślnie!');
    } catch (error) {
      setMessage('Błąd podczas rejestracji');
    } finally {
      setLoading(false);
    }
  };

  const handleBookLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent || !selectedInstructor) return;
    
    setLoading(true);
    
    const formData = new FormData(e.target as HTMLFormElement);
    const lessonData = {
      student_id: currentStudent.id,
      instructor_id: selectedInstructor,
      lesson_date: selectedDate.toISOString().split('T')[0],
      lesson_time: selectedTime,
      duration: parseInt(formData.get('duration') as string),
      student_notes: formData.get('notes') as string || ''
    };
    
    try {
      const { error } = await supabase
        .from('driving_lessons')
        .insert([lessonData]);
      
      if (error) throw error;
      
      setMessage('Lekcja zarezerwowana pomyślnie!');
      setShowBookingModal(false);
      loadStudentLessons();
    } catch (error) {
      setMessage('Błąd podczas rezerwacji lekcji');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentStudent(null);
    setIsLoggedIn(false);
    localStorage.removeItem('currentStudent');
    setLessons([]);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pl-PL');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return 'Ukończona';
      case 'cancelled': return 'Anulowana';
      default: return 'Zaplanowana';
    }
  };

  const getInstructorImageUrl = (instructor: Instructor) => {
    const isWoman = instructor.name.toLowerCase().includes('anna') || 
                   instructor.name.toLowerCase().includes('katarzyna') ||
                   instructor.name.toLowerCase().includes('maria') ||
                   instructor.name.toLowerCase().includes('magdalena');
    
    const gender = isWoman ? 'woman' : 'man';
    const query = `Professional driving instructor ${gender} wearing business casual clothing, friendly smile, standing confidently, clean studio background, professional headshot photography, high quality realistic portrait`;
    
    return `https://readdy.ai/api/search-image?query=${encodeURIComponent(query)}&width=${instructor.id > 1000 ? 40 : 60}&height=${instructor.id > 1000 ? 40 : 60}&seq=instructor-${instructor.id}&orientation=squarish`;
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Navigation */}
        <nav className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <Link to="/">
                  <img 
                    src="https://static.readdy.ai/image/8e1f58223eba6cbfbdeb56df7358285c/1a8aec8817dbc752596429731fd402a4.jfif" 
                    alt="ProJazdy"
                    className="h-8 sm:h-12 w-auto cursor-pointer"
                  />
                </Link>
              </div>
              
              {/* Desktop Menu */}
              <div className="hidden md:flex items-center space-x-4 lg:space-x-8">
                <Link to="/" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                  Strona Główna
                </Link>
                <Link to="/kalendarz-instruktora" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                  Kalendarz Instruktora
                </Link>
                <Link to="/kalendarz-plac" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                  Kalendarz Placu
                </Link>
                <Link to="/kursanci" className="text-gray-900 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                  Panel Kursanta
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
                    className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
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
                    className="text-gray-900 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Panel Kursanta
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

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Panel Kursanta</h1>
            <p className="text-xl text-gray-600">Zaloguj się lub utwórz konto, aby zarządzać swoimi lekcjami jazdy</p>
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-lg ${message.includes('pomyślnie') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Login Section */}
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Logowanie</h2>
              <p className="text-gray-600 mb-6">Masz już konto? Zaloguj się używając swojego adresu email.</p>
              
              {!showLoginForm ? (
                <button
                  onClick={() => setShowLoginForm(true)}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                >
                  Zaloguj się
                </button>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Adres email
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="twoj@email.pl"
                    />
                  </div>
                  
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowLoginForm(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap"
                    >
                      Anuluj
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {loading ? 'Logowanie...' : 'Zaloguj'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Register Section */}
            <div className="bg-white rounded-lg shadow-md p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Rejestracja</h2>
              <p className="text-gray-600 mb-6">Nowy kursant? Utwórz swoje konto, aby zacząć naukę jazdy.</p>
              
              {!showRegisterForm ? (
                <button
                  onClick={() => setShowRegisterForm(true)}
                  className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 cursor-pointer whitespace-nowrap"
                >
                  Utwórz konto
                </button>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Imię
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Jan"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nazwisko
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Kowalski"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Adres email
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="twoj@email.pl"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Telefon
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="+48 123 456 789"
                    />
                  </div>
                  
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowRegisterForm(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap"
                    >
                      Anuluj
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {loading ? 'Tworzenie...' : 'Utwórz konto'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Features Section */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-calendar-check-line text-3xl text-blue-600"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Rezerwuj lekcje</h3>
              <p className="text-gray-600">Wybierz instruktora i zarezerwuj dogodny termin lekcji jazdy</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-bar-chart-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Śledź postępy</h3>
              <p className="text-gray-600">Zobacz swoje statystyki i notatki instruktora z każdej lekcji</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-user-star-line text-3xl text-purple-600"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Wybierz instruktora</h3>
              <p className="text-gray-600">Sprawdź profil i dostępność każdego z naszych instruktorów</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/">
                <img 
                  src="https://static.readdy.ai/image/8e1f58223eba6cbfbdeb56df7358285c/1a8aec8817dbc752596429731fd402a4.jfif" 
                  alt="ProJazdy"
                  className="h-8 sm:h-12 w-auto cursor-pointer"
                />
              </Link>
            </div>
            
            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-4 lg:space-x-8">
              <Link to="/" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Strona Główna
              </Link>
              <Link to="/kalendarz-instruktora" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Instruktora
              </Link>
              <Link to="/kalendarz-plac" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Placu
              </Link>
              <Link to="/kursanci" className="text-gray-900 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Panel Kursanta
              </Link>
              <Link to="/admin" className="bg-blue-600 text-white px-3 lg:px-4 py-2 rounded-md text-xs lg:text-sm font-medium hover:bg-blue-700 cursor-pointer whitespace-nowrap">
                Panel Admina
              </Link>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-3 lg:px-4 py-2 rounded-md text-xs lg:text-sm font-medium hover:bg-red-700 cursor-pointer whitespace-nowrap"
              >
                Wyloguj
              </button>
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
                  className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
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
                  className="text-gray-900 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Panel Kursanta
                </Link>
                <Link 
                  to="/admin" 
                  className="bg-blue-600 text-white block px-3 py-2 rounded-md text-base font-medium hover:bg-blue-700 cursor-pointer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Panel Admina
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="bg-red-600 text-white block w-full text-left px-3 py-2 rounded-md text-base font-medium hover:bg-red-700 cursor-pointer"
                >
                  Wyloguj
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Witaj, {currentStudent?.first_name} {currentStudent?.last_name}!
              </h1>
              <p className="text-gray-600">Zarządzaj swoimi lekcjami jazdy i śledź postępy</p>
            </div>
            <button
              onClick={() => setShowBookingModal(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 flex items-center cursor-pointer whitespace-nowrap"
            >
              <i className="ri-add-line w-5 h-5 flex items-center justify-center mr-2"></i>
              Zarezerwuj lekcję
            </button>
          </div>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${message.includes('pomyślnie') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Statistics Cards */}
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <i className="ri-calendar-check-line text-2xl text-blue-600"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Wszystkie lekcje</p>
                  <p className="text-2xl font-bold text-gray-900">{lessons.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <i className="ri-check-double-line text-2xl text-green-600"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Ukończone</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {lessons.filter(l => l.status === 'completed').length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <i className="ri-time-line text-2xl text-orange-600"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Zaplanowane</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {lessons.filter(l => l.status === 'scheduled').length}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <i className="ri-timer-line text-2xl text-purple-600"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Godziny jazdy</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {lessons.filter(l => l.status === 'completed').reduce((sum, l) => sum + (l.duration / 60), 0).toFixed(1)}h
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Lessons History */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Historia lekcji</h2>
              </div>
              <div className="p-6">
                {lessons.length === 0 ? (
                  <div className="text-center py-8">
                    <i className="ri-calendar-line text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-500">Nie masz jeszcze żadnych lekcji</p>
                    <p className="text-gray-400">Zarezerwuj swoją pierwszą lekcję!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {lessons.map((lesson) => (
                      <div key={lesson.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <div className="flex items-center mb-1">
                              <h3 className="font-semibold text-gray-900 mr-3">
                                {formatDate(lesson.lesson_date)} o {lesson.lesson_time}
                              </h3>
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(lesson.status)}`}>
                                {getStatusText(lesson.status)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600">
                              Instruktor: {lesson.instructor.name} • {lesson.duration} min
                            </p>
                          </div>
                        </div>
                        
                        {lesson.instructor_notes && (
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <h4 className="text-sm font-medium text-blue-900 mb-1">Notatki instruktora:</h4>
                            <p className="text-sm text-blue-800">{lesson.instructor_notes}</p>
                          </div>
                        )}
                        
                        {lesson.student_notes && (
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                            <h4 className="text-sm font-medium text-gray-900 mb-1">Twoje notatki:</h4>
                            <p className="text-sm text-gray-700">{lesson.student_notes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Instructors */}
          <div>
            <div className="bg-white rounded-lg shadow-md">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Nasi instruktorzy</h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {instructors.map((instructor) => (
                    <div key={instructor.id} className="flex items-center p-3 border border-gray-200 rounded-lg">
                      <img 
                        src={getInstructorImageUrl(instructor)}
                        alt={instructor.name}
                        className="w-12 h-12 rounded-full object-cover mr-3"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `data:image/svg+xml;base64,${btoa(`<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="24" fill="#E5E7EB"/><path d="M24 10C26.21 10 28 11.79 28 14C28 16.21 26.21 18 24 18C21.79 18 20 16.21 20 14C20 11.79 21.79 10 24 10ZM20 30C16.33 30 13.14 28.41 11.18 25.96C11.22 23.49 16.11 22.1 20 22.1C23.88 22.1 28.77 23.49 28.82 25.96C26.86 28.41 23.67 30 20 30Z" fill="#9CA3AF"/></svg>`)}`;
                        }}
                      />
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{instructor.name}</h3>
                        <div className="flex items-center text-sm text-gray-600">
                          <i className="ri-time-line w-3 h-3 flex items-center justify-center mr-1"></i>
                          {instructor.experience_years} lat doświadczenia
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Zarezerwuj lekcję jazdy</h3>
              <button 
                onClick={() => setShowBookingModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <form onSubmit={handleBookLesson} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Wybierz instruktora
                </label>
                <div className="space-y-2">
                  {instructors.map((instructor) => (
                    <label key={instructor.id} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="radio"
                        name="instructor"
                        value={instructor.id}
                        onChange={() => setSelectedInstructor(instructor.id)}
                        className="mr-3"
                        required
                      />
                      <img 
                        src={getInstructorImageUrl(instructor)}
                        alt={instructor.name}
                        className="w-10 h-10 rounded-full object-cover mr-3"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `data:image/svg+xml;base64,${btoa(`<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="20" fill="#E5E7EB"/><path d="M20 8C22.21 8 24 9.79 24 12C24 14.21 22.21 16 20 16C17.79 16 16 14.21 16 12C16 9.79 17.79 8 20 8ZM20 30C16.33 30 13.14 28.41 11.18 25.96C11.22 23.49 16.11 22.1 20 22.1C23.88 22.1 28.77 23.49 28.82 25.96C26.86 28.41 23.67 30 20 30Z" fill="#9CA3AF"/></svg>`)}`;
                        }}
                      />
                      <div>
                        <div className="font-medium text-gray-900">{instructor.name}</div>
                        <div className="text-sm text-gray-600">{instructor.experience_years} lat doświadczenia</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data lekcji
                </label>
                <input
                  type="date"
                  value={selectedDate.toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(new Date(e.target.value))}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Godzina
                </label>
                <input
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Czas trwania
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input type="radio" name="duration" value="60" className="mr-2" defaultChecked />
                    <span className="text-sm">60 minut</span>
                  </label>
                  <label className="flex items-center">
                    <input type="radio" name="duration" value="90" className="mr-2" />
                    <span className="text-sm">90 minut</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Twoje notatki (opcjonalne)
                </label>
                <textarea
                  name="notes"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Dodaj swoje uwagi do lekcji..."
                  maxLength={500}
                ></textarea>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {loading ? 'Rezerwowanie...' : 'Zarezerwuj'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

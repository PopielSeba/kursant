import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

interface PlacSlot {
  id: number;
  date: string;
  time_start: string;
  time_end: string;
  available: boolean;
  reserved: boolean;
  reserved_by_instructor_id: number | null;
  reason: string | null;
  reserved_instructor?: { name: string };
}

export default function KalendarzPlac() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<PlacSlot | null>(null);
  const [placSlots, setPlacSlots] = useState<PlacSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadPlacSchedule();
  }, []);

  const loadPlacSchedule = async () => {
    try {
      const { data, error } = await supabase
        .from('plac_schedule')
        .select(`
          *,
          reserved_instructor:instructors(name)
        `)
        .gte('date', new Date().toISOString().split('T')[0])
        .order('date', { ascending: true })
        .order('time_start', { ascending: true });
      
      if (error) {
        console.error('Błąd podczas ładowania harmonogramu placu:', error);
        return;
      }
      setPlacSlots(data || []);
    } catch (error) {
      console.error('Błąd połączenia z bazą danych:', error);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('pl-PL', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getAvailableSlotsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return placSlots.filter(slot => 
      slot.date === dateStr && 
      slot.available && 
      !slot.reserved
    );
  };

  const getUnavailableSlotsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return placSlots.filter(slot => 
      slot.date === dateStr && 
      (!slot.available || slot.reserved)
    );
  };

  const handleReservation = (slot: PlacSlot) => {
    setSelectedSlot(slot);
    setShowBookingForm(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    
    setLoading(true);
    
    const formData = new FormData(e.target as HTMLFormElement);
    const bookingData = {
      first_name: formData.get('firstName') as string,
      last_name: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string
    };
    
    try {
      // Znajdź lub utwórz kursanta
      let { data: student, error: studentError } = await supabase
        .from('students')
        .select('*')
        .eq('email', bookingData.email)
        .single();
      
      if (studentError && studentError.code === 'PGRST116') {
        // Kursant nie istnieje, utwórz nowego
        const { data: newStudent, error: createError } = await supabase
          .from('students')
          .insert([bookingData])
          .select()
          .single();
        
        if (createError) {
          setMessage('Błąd podczas tworzenia konta kursanta');
          return;
        }
        student = newStudent;
      }
      
      if (!student) {
        setMessage('Błąd podczas znajdowania kursanta');
        return;
      }
      
      // Zarezerwuj slot placu
      const { error: reservationError } = await supabase
        .from('plac_schedule')
        .update({ 
          reserved: true,
          reserved_by_instructor_id: null // Można dodać logikę przypisania instruktora
        })
        .eq('id', selectedSlot.id);
      
      if (reservationError) {
        setMessage('Błąd podczas rezerwacji placu');
        return;
      }
      
      // Utwórz lekcję jazdy na placu
      const lessonData = {
        student_id: student.id,
        instructor_id: null, // Można dodać wybór instruktora
        lesson_date: selectedSlot.date,
        lesson_time: selectedSlot.time_start,
        duration: parseInt(formData.get('duration') as string),
        status: 'scheduled',
        student_notes: formData.get('notes') as string || '',
        lesson_type: 'plac' // Dodatkowe pole do rozróżnienia typu lekcji
      };
      
      const { error: lessonError } = await supabase
        .from('driving_lessons')
        .insert([lessonData]);
      
      if (lessonError) {
        // Cofnij rezerwację jeśli nie udało się utworzyć lekcji
        await supabase
          .from('plac_schedule')
          .update({ reserved: false })
          .eq('id', selectedSlot.id);
        
        setMessage('Błąd podczas tworzenia lekcji');
        return;
      }
      
      setMessage('Plac zarezerwowany pomyślnie!');
      setShowBookingForm(false);
      setSelectedSlot(null);
      
      // Odśwież harmonogram
      loadPlacSchedule();
      
    } catch (error) {
      console.error('Błąd podczas rezerwacji:', error);
      setMessage('Wystąpił błąd podczas rezerwacji');
    } finally {
      setLoading(false);
    }
  };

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
              <Link to="/kalendarz-plac" className="text-gray-900 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Placu
              </Link>
              <Link to="/kursanci" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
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
                  className="text-gray-900 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Kalendarz Placu Manewrowego</h1>
          <p className="text-gray-600">Zarezerwuj plac manewrowy na lekcje praktyczne</p>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${message.includes('pomyślnie') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Wybierz datę</h2>
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setMonth(newDate.getMonth() - 1);
                      setSelectedDate(newDate);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"
                  >
                    <i className="ri-arrow-left-line text-gray-600"></i>
                  </button>
                  <span className="text-lg font-medium text-gray-900">
                    {selectedDate.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}
                  </span>
                  <button 
                    onClick={() => {
                      const newDate = new Date(selectedDate);
                      newDate.setMonth(newDate.getMonth() + 1);
                      setSelectedDate(newDate);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"
                  >
                    <i className="ri-arrow-right-line text-gray-600"></i>
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 mb-6">
                {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'].map((day) => (
                  <div key={day} className="text-center py-2 text-sm font-medium text-gray-500">
                    {day}
                  </div>
                ))}
                
                {/* Calendar days */}
                {Array.from({ length: 35 }, (_, i) => {
                  const day = i - 5;
                  const isCurrentMonth = day > 0 && day <= 31;
                  const isSelected = day === selectedDate.getDate();
                  const today = new Date();
                  const dayDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day);
                  const isAvailable = isCurrentMonth && dayDate >= today;
                  
                  return (
                    <button
                      key={i}
                      onClick={() => isCurrentMonth && isAvailable && setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day))}
                      className={`
                        p-2 text-sm rounded-lg cursor-pointer
                        ${!isCurrentMonth ? 'text-gray-300' : ''}
                        ${isSelected ? 'bg-green-600 text-white' : ''}
                        ${isCurrentMonth && !isSelected && isAvailable ? 'hover:bg-green-100 text-gray-900' : ''}
                        ${!isAvailable && isCurrentMonth ? 'text-gray-400 cursor-not-allowed' : ''}
                      `}
                      disabled={!isCurrentMonth || !isAvailable}
                    >
                      {isCurrentMonth ? day : ''}
                    </button>
                  );
                })}
              </div>

              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Dostępność placu na {formatDate(selectedDate)}
                </h3>
                
                {/* Available Slots */}
                <div className="mb-6">
                  <h4 className="font-medium text-green-700 mb-3 flex items-center">
                    <i className="ri-check-circle-line mr-2"></i>
                    Dostępne terminy
                  </h4>
                  {getAvailableSlotsForDate(selectedDate).length === 0 ? (
                    <div className="text-center py-4 text-gray-500">
                      <i className="ri-calendar-line text-3xl text-gray-300 mb-2"></i>
                      <p>Brak dostępnych terminów na ten dzień</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {getAvailableSlotsForDate(selectedDate).map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => handleReservation(slot)}
                          className="p-3 rounded-lg text-center transition duration-200 bg-green-50 border border-green-200 text-green-700 hover:bg-green-100 cursor-pointer"
                        >
                          <div className="text-sm font-medium">{slot.time_start}</div>
                          <div className="text-xs mt-1">Dostępny</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unavailable Slots */}
                <div>
                  <h4 className="font-medium text-red-700 mb-3 flex items-center">
                    <i className="ri-close-circle-line mr-2"></i>
                    Niedostępne terminy
                  </h4>
                  {getUnavailableSlotsForDate(selectedDate).length === 0 ? (
                    <div className="text-sm text-gray-500">Wszystkie terminy są dostępne</div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {getUnavailableSlotsForDate(selectedDate).map((slot) => (
                        <div
                          key={slot.id}
                          className="p-3 rounded-lg text-center bg-red-50 border border-red-200 text-red-700"
                        >
                          <div className="text-sm font-medium">{slot.time_start}</div>
                          <div className="text-xs mt-1">
                            {slot.reserved ? 'Zarezerwowane' : slot.reason || 'Niedostępne'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Info Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Informacje o placu</h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-start">
                  <i className="ri-map-pin-line text-green-600 mr-2 mt-1"></i>
                  <div>
                    <div className="font-medium text-gray-900">Lokalizacja</div>
                    <div>ul. Oławska 219, 55-220 Jelcz-Laskowice</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <i className="ri-time-line text-green-600 mr-2 mt-1"></i>
                  <div>
                    <div className="font-medium text-gray-900">Godziny otwarcia</div>
                    <div>Codziennie: 7:00 - 21:00</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <i className="ri-car-line text-green-600 mr-2 mt-1"></i>
                  <div>
                    <div className="font-medium text-gray-900">Wyposażenie</div>
                    <div>Profesjonalny plac manewrowy z pełnym oznaczeniem</div>
                  </div>
                </div>
                <div className="flex items-start">
                  <i className="ri-timer-line text-green-600 mr-2 mt-1"></i>
                  <div>
                    <div className="font-medium text-gray-900">Minimalne wynajmy</div>
                    <div>15 minut (wielokrotność 15 min)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Modal */}
          {showBookingForm && selectedSlot && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Rezerwacja placu</h3>
                  <button 
                    onClick={() => {
                      setShowBookingForm(false);
                      setSelectedSlot(null);
                    }}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <i className="ri-close-line text-xl"></i>
                  </button>
                </div>
                
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm text-gray-600">Wybrana data i godzina:</div>
                  <div className="font-semibold text-gray-900">
                    {new Date(selectedSlot.date).toLocaleDateString('pl-PL')} o {selectedSlot.time_start}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Czas trwania: {selectedSlot.time_start} - {selectedSlot.time_end}
                  </div>
                </div>

                <form onSubmit={handleBookingSubmit} className="space-y-4">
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

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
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
                      Czas trwania
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center">
                        <input type="radio" name="duration" value="60" className="mr-2" defaultChecked />
                        <span className="text-sm">1 godzina</span>
                      </label>
                      <label className="flex items-center">
                        <input type="radio" name="duration" value="90" className="mr-2" />
                        <span className="text-sm">1.5 godziny</span>
                      </label>
                      <label className="flex items-center">
                        <input type="radio" name="duration" value="120" className="mr-2" />
                        <span className="text-sm">2 godziny</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Uwagi (opcjonalne)
                    </label>
                    <textarea
                      name="notes"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      rows={3}
                      placeholder="Dodatkowe informacje..."
                      maxLength={500}
                    ></textarea>
                  </div>

                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowBookingForm(false);
                        setSelectedSlot(null);
                      }}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 cursor-pointer whitespace-nowrap"
                    >
                      Anuluj
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {loading ? 'Rezerwowanie...' : 'Zarezerwuj'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

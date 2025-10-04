import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

interface Instructor {
  id: number;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  photo_url: string | null;
}

interface TimeSlot {
  id: number;
  instructor_id: number;
  date: string;
  time_start: string;
  time_end: string;
  available: boolean;
  instructor: Instructor;
}

export default function KalendarzInstruktora() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedInstructor, setSelectedInstructor] = useState('');
  const [searchMode, setSearchMode] = useState<'by-date' | 'by-instructor'>('by-date');
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [showInstructorDropdown, setShowInstructorDropdown] = useState(false);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadInstructors();
    loadTimeSlots();
  }, []);

  const loadInstructors = async () => {
    try {
      const { data, error } = await supabase
        .from('instructors')
        .select('*')
        .eq('active', true)
        .order('name', { ascending: true });
      
      if (error) {
        console.error('Błąd podczas ładowania instruktorów:', error);
        return;
      }
      setInstructors(data || []);
    } catch (error) {
      console.error('Błąd połączenia z bazą danych:', error);
    }
  };

  const loadTimeSlots = async () => {
    try {
      const { data, error } = await supabase
        .from('instructor_schedule')
        .select(`
          *,
          instructor:instructors(*)
        `)
        .eq('available', true)
        .gte('date', new Date().toISOString().split('T')[0])
        .order('date', { ascending: true })
        .order('time_start', { ascending: true });
      
      if (error) {
        console.error('Błąd podczas ładowania harmonogramu:', error);
        return;
      }
      setTimeSlots(data || []);
    } catch (error) {
      console.error('Błąd połączenia z bazą danych:', error);
    }
  };

  const handleBooking = (time: string, instructor: string) => {
    setSelectedTime(time);
    setSelectedInstructor(instructor);
    setShowBookingForm(true);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('pl-PL', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Funkcja do wyszukiwania wolnych instruktorów dla danej daty i godziny
  const getAvailableInstructorsForTime = (time: string) => {
    const selectedDateStr = selectedDate.toISOString().split('T')[0];
    return timeSlots.filter(slot => 
      slot.date === selectedDateStr && 
      slot.time_start === time && 
      slot.available &&
      slot.instructor?.active
    );
  };

  // Funkcja do wyszukiwania dostępnych terminów dla konkretnego instruktora
  const getAvailableTimesForInstructor = (instructorName: string) => {
    return timeSlots.filter(slot => 
      slot.instructor?.name === instructorName && 
      slot.available &&
      slot.instructor?.active
    );
  };

  // Funkcja do grupowania terminów po godzinach (dla trybu wyszukiwania po dacie)
  const getGroupedSlotsByTime = () => {
    const selectedDateStr = selectedDate.toISOString().split('T')[0];
    const daySlots = timeSlots.filter(slot => 
      slot.date === selectedDateStr && 
      slot.available &&
      slot.instructor?.active
    );
    
    const grouped: { [key: string]: TimeSlot[] } = {};
    daySlots.forEach(slot => {
      if (!grouped[slot.time_start]) {
        grouped[slot.time_start] = [];
      }
      grouped[slot.time_start].push(slot);
    });
    return grouped;
  };

  const getInstructorImageUrl = (instructor: Instructor) => {
    if (instructor.photo_url) {
      return instructor.photo_url;
    }
    
    const isWoman = instructor.name.toLowerCase().includes('anna') || 
                   instructor.name.toLowerCase().includes('katarzyna') ||
                   instructor.name.toLowerCase().includes('maria') ||
                   instructor.name.toLowerCase().includes('magdalena');
    
    const gender = isWoman ? 'woman' : 'man';
    const query = `Professional driving instructor ${gender} wearing business casual clothing, friendly smile, standing confidently, clean studio background, professional headshot photography, high quality realistic portrait`;
    
    return `https://readdy.ai/api/search-image?query=$%7BencodeURIComponent%28query%29%7D&width=60&height=60&seq=instructor-${instructor.id}&orientation=squarish`;
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.target as HTMLFormElement);
    const bookingData = {
      first_name: formData.get('firstName') as string,
      last_name: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string
    };
    
    try {
      // Sprawdź czy wybrany termin rzeczywiście istnieje i jest dostępny
      const selectedInstructorData = instructors.find(i => i.name === selectedInstructor);
      if (!selectedInstructorData) {
        setMessage('Błąd: nie znaleziono instruktora');
        return;
      }

      const selectedDateStr = selectedDate.toISOString().split('T')[0];
      
      // KLUCZOWA ZMIANA: Sprawdź dostępność w harmonogramie z dokładną weryfikacją
      const { data: scheduleCheck, error: scheduleError } = await supabase
        .from('instructor_schedule')
        .select('*')
        .eq('instructor_id', selectedInstructorData.id)
        .eq('date', selectedDateStr)
        .eq('time_start', selectedTime)
        .eq('available', true);

      if (scheduleError) {
        console.error('Błąd sprawdzania harmonogramu:', scheduleError);
        setMessage('Błąd podczas sprawdzania dostępności terminu');
        return;
      }

      if (!scheduleCheck || scheduleCheck.length === 0) {
        setMessage('Wybrany termin nie jest dostępny w harmonogramie instruktora. Administrator musi najpierw dodać ten termin.');
        return;
      }

      // Sprawdź czy już nie ma rezerwacji na ten termin
      const { data: existingLesson, error: lessonCheckError } = await supabase
        .from('driving_lessons')
        .select('*')
        .eq('instructor_id', selectedInstructorData.id)
        .eq('lesson_date', selectedDateStr)
        .eq('lesson_time', selectedTime)
        .neq('status', 'cancelled');

      if (lessonCheckError) {
        console.error('Błąd sprawdzania istniejących lekcji:', lessonCheckError);
        setMessage('Błąd podczas sprawdzania dostępności terminu');
        return;
      }

      if (existingLesson && existingLesson.length > 0) {
        setMessage('Ten termin jest już zarezerwowany przez innego kursanta');
        return;
      }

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
      
      // Utwórz lekcję
      const lessonData = {
        student_id: student.id,
        instructor_id: selectedInstructorData.id,
        lesson_date: selectedDate.toISOString().split('T')[0],
        lesson_time: selectedTime,
        duration: parseInt(formData.get('duration') as string),
        status: 'scheduled',
        student_notes: formData.get('notes') as string || ''
      };
      
      const { data: newLesson, error: lessonError } = await supabase
        .from('driving_lessons')
        .insert([lessonData])
        .select()
        .single();
      
      if (lessonError) {
        console.error('Błąd tworzenia lekcji:', lessonError);
        setMessage('Błąd podczas tworzenia lekcji');
        return;
      }

      // Oznacz termin jako zajęty w harmonogramie
      const { error: updateError } = await supabase
        .from('instructor_schedule')
        .update({ available: false })
        .eq('id', scheduleCheck[0].id);

      if (updateError) {
        console.error('Błąd podczas aktualizacji harmonogramu:', updateError);
        // Nie przerywamy procesu, lekcja została utworzona
      }

      // Dodaj wydarzenie do Google Calendar (jeśli instruktor ma połączony kalendarz) - USUNIETO
      // Kalendarz działa teraz na bazie Supabase bez Google Calendar
      
      setMessage('Lekcja zarezerwowana pomyślnie!');
      setShowBookingForm(false);
      
      // Odśwież harmonogram
      loadTimeSlots();
      
    } catch (error) {
      console.error('Błąd během rezerwacji:', error);
      setMessage('Wystąpił błąd podczas rezerwacji');
    } finally {
      setLoading(false);
    }
  };

  // Funkcje nawigacji kalendarza
  const goToPreviousMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setSelectedDate(newDate);
  };

  const goToNextMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setSelectedDate(newDate);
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
              <Link to="/kalendarz-instruktora" className="text-gray-900 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
                Kalendarz Instruktora
              </Link>
              <Link to="/kalendarz-plac" className="text-gray-700 hover:text-blue-600 px-2 lg:px-3 py-2 rounded-md text-xs lg:text-sm font-medium cursor-pointer whitespace-nowrap">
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
                  className="text-gray-900 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Kalendarz Instruktora</h1>
          <p className="text-gray-600">Zarezerwuj lekcję jazdy z doświadczonym instruktorem</p>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${message.includes('pomyślnie') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message}
          </div>
        )}

        {/* Search Mode Toggle */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Sposób wyszukiwania</h3>
            <div className="flex space-x-4">
              <button
                onClick={() => setSearchMode('by-date')}
                className={`px-4 py-2 rounded-lg font-medium transition duration-200 whitespace-nowrap cursor-pointer ${
                  searchMode === 'by-date'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Wyszukaj po dacie
              </button>
              <button
                onClick={() => setSearchMode('by-instructor')}
                className={`px-4 py-2 rounded-lg font-medium transition duration-200 whitespace-nowrap cursor-pointer ${
                  searchMode === 'by-instructor'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Wyszukaj po instruktorze
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar and Search Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  {searchMode === 'by-date' ? 'Wybierz datę' : 'Wybierz instruktora'}
                </h2>
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={goToPreviousMonth}
                    className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"
                  >
                    <i className="ri-arrow-left-line text-gray-600"></i>
                  </button>
                  <span className="text-lg font-medium text-gray-900">
                    {selectedDate.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}
                  </span>
                  <button 
                    onClick={goToNextMonth}
                    className="p-2 hover:bg-gray-100 rounded-full cursor-pointer"
                  >
                    <i className="ri-arrow-right-line text-gray-600"></i>
                  </button>
                </div>
              </div>

              {searchMode === 'by-instructor' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Wybierz instruktora
                  </label>
                  <div className="relative">
                    <button 
                      onClick={() => setShowInstructorDropdown(!showInstructorDropdown)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-left flex justify-between items-center cursor-pointer"
                    >
                      <span>{selectedInstructor || 'Wybierz instruktora'}</span>
                      <i className="ri-arrow-down-s-line"></i>
                    </button>
                    
                    {showInstructorDropdown && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                        {instructors.map((instructor) => (
                          <button
                            key={instructor.id}
                            onClick={() => {
                              setSelectedInstructor(instructor.name);
                              setShowInstructorDropdown(false);
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-gray-100 cursor-pointer"
                          >
                            <div className="flex justify-between items-center">
                              <span>{instructor.name}</span>
                              <div className="text-sm text-gray-500">
                                {instructor.experience_years} lat doświadczenia
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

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
                        ${isSelected ? 'bg-blue-600 text-white' : ''}
                        ${isCurrentMonth && !isSelected && isAvailable ? 'hover:bg-blue-100 text-gray-900' : ''}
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
                  {searchMode === 'by-date' 
                    ? `Dostępni instruktorzy na ${formatDate(selectedDate)}`
                    : selectedInstructor 
                      ? `Dostępne terminy - ${selectedInstructor}`
                      : 'Wybierz instruktora powyżej'
                  }
                </h3>
                
                {searchMode === 'by-date' ? (
                  // Widok po dacie - pokazuje godziny z dostępnymi instruktorami
                  <div className="space-y-3">
                    {Object.keys(getGroupedSlotsByTime()).length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <i className="ri-calendar-line text-4xl text-gray-300 mb-4"></i>
                        <p>Brak dostępnych terminów na ten dzień</p>
                        <p className="text-sm">Wybierz inną datę lub sprawdź harmonogram instruktorów</p>
                      </div>
                    ) : (
                      Object.entries(getGroupedSlotsByTime()).map(([time, slots]) => (
                        <div key={time} className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold text-gray-900">{time}</h4>
                            <span className="text-sm text-gray-600">
                              {slots.length} {slots.length === 1 ? 'instruktor dostępny' : 'instruktorów dostępnych'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {slots.map((slot, index) => (
                              <button
                                key={index}
                                onClick={() => handleBooking(slot.time_start, slot.instructor.name)}
                                className="p-3 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition duration-200 text-left cursor-pointer"
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-medium text-gray-900">{slot.instructor.name}</div>
                                    <div className="text-sm text-gray-600">
                                      {slot.instructor.experience_years} lat doświadczenia
                                    </div>
                                  </div>
                                  <div className="text-sm text-green-600 font-medium">
                                    Dostępny
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  // Widok po instruktorze - pokazuje dostępne godziny dla wybranego instruktora
                  selectedInstructor ? (
                    getAvailableTimesForInstructor(selectedInstructor).length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <i className="ri-calendar-line text-4xl text-gray-300 mb-4"></i>
                        <p>Brak dostępnych terminów dla tego instruktora</p>
                        <p className="text-sm">Skontaktuj się z administratorem, aby dodać harmonogram</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {getAvailableTimesForInstructor(selectedInstructor).map((slot, index) => (
                          <button
                            key={index}
                            onClick={() => handleBooking(slot.time_start, slot.instructor.name)}
                            className="p-3 rounded-lg text-center transition duration-200 bg-green-50 border border-green-200 text-green-700 hover:bg-green-100 cursor-pointer whitespace-nowrap"
                          >
                            <div className="text-sm font-medium">{slot.time_start}</div>
                            <div className="text-xs mt-1">{new Date(slot.date).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })}</div>
                          </button>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      Wybierz instruktora z listy powyżej
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Instructor Info Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Nasi Instruktorzy</h3>
              {instructors.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  <i className="ri-user-line text-3xl text-gray-300 mb-2"></i>
                  <p>Brak dostępnych instruktorów</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {instructors.map((instructor) => (
                    <div 
                      key={instructor.id} 
                      className="flex items-center p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition duration-200 cursor-pointer"
                      onClick={() => {
                        setSearchMode('by-instructor');
                        setSelectedInstructor(instructor.name);
                      }}
                    >
                      <img 
                        src={getInstructorImageUrl(instructor)}
                        alt={instructor.name}
                        className="w-12 h-12 rounded-full object-cover mr-3"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `data:image/svg+xml;base64,${btoa(`<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="24" fill="#E5E7EB"/><path d="M24 10C26.21 10 28 11.79 28 14C28 16.21 26.21 18 24 18C21.79 18 20 16.21 20 14C20 11.79 21.79 10 24 10ZM24 34C20.33 34 17.14 32.41 15.18 29.96C15.22 27.49 20.11 26.1 24 26.1C27.88 26.1 32.77 27.49 32.82 29.96C30.86 32.41 27.67 34 24 34Z" fill="#9CA3AF"/></svg>`)}`;
                        }}
                      />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{instructor.name}</h4>
                        <div className="flex items-center text-sm text-gray-600">
                          <i className="ri-time-line w-3 h-3 flex items-center justify-center mr-1"></i>
                          {instructor.experience_years} lat doświadczenia
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Informacje o lekcjach</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Profesjonalne pojazdy z podwójnym sterowaniem</li>
                <li>• Doświadczeni instruktorzy z wieloletnim stażem</li>
                <li>• Elastyczne godziny dostosowane do Twoich potrzeb</li>
                <li>• Kompleksowa nauka jazdy od podstaw</li>
                <li>• Przygotowanie do egzaminu praktycznego</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Rezerwacja lekcji</h3>
              <button 
                onClick={() => setShowBookingForm(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Wybrana data i godzina:</div>
              <div className="font-semibold text-gray-900">
                {formatDate(selectedDate)} o {selectedTime}
              </div>
              <div className="text-sm text-gray-600 mt-1">Instruktor: {selectedInstructor}</div>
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="twoj@email.pl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Czas trwania
                </label>
                <div className="flex space-x-3">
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
                  Uwagi (opcjonalne)
                </label>
                <textarea
                  name="notes"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Dodatkowe informacje..."
                  maxLength={500}
                ></textarea>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBookingForm(false)}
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

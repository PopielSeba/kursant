
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface Instructor {
  id: number;
  name: string;
  email: string;
  phone: string;
  experience_years: number;
  active: boolean;
  google_calendar_connected: boolean;
  photo_url?: string;
}

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  created_at: string;
}

interface DrivingLesson {
  id: number;
  lesson_date: string;
  lesson_time: string;
  duration: number;
  status: string;
  student_notes?: string;
  instructor_notes?: string;
  student: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
}

export default function InstructorPanel() {
  const [activeTab, setActiveTab] = useState('schedule');
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [lessons, setLessons] = useState<DrivingLesson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Załaduj instruktorów
      const { data: instructorsData, error: instructorsError } = await supabase
        .from('instructors')
        .select('*')
        .eq('active', true)
        .order('name');
      
      if (instructorsError) {
        console.error('Błąd podczas ładowania instruktorów:', instructorsError);
      }

      // Załaduj kursantów
      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .order('first_name');
      
      if (studentsError) {
        console.error('Błąd podczas ładowania kursantów:', studentsError);
      }

      setInstructors(instructorsData || []);
      setStudents(studentsData || []);
      
      // Ustaw pierwszego instruktora jako wybranego
      if (instructorsData && instructorsData.length > 0) {
        setSelectedInstructor(instructorsData[0]);
        await loadInstructorLessons(instructorsData[0].id);
      }
    } catch (error) {
      console.error('Błąd podczas ładowania danych:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInstructorLessons = async (instructorId: number) => {
    try {
      const { data: lessonsData, error } = await supabase
        .from('driving_lessons')
        .select(`
          *,
          student:students(first_name, last_name, email, phone)
        `)
        .eq('instructor_id', instructorId)
        .gte('lesson_date', new Date().toISOString().split('T')[0])
        .order('lesson_date', { ascending: true })
        .order('lesson_time', { ascending: true });

      if (error) {
        console.error('Błąd podczas ładowania lekcji:', error);
      } else {
        setLessons(lessonsData || []);
      }
    } catch (error) {
      console.error('Błąd podczas ładowania lekcji instruktora:', error);
    }
  };

  const handleInstructorChange = async (instructor: Instructor) => {
    setSelectedInstructor(instructor);
    await loadInstructorLessons(instructor.id);
  };

  const getInstructorImageUrl = (instructor: Instructor): string => {
    if (instructor.photo_url) return instructor.photo_url;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(instructor.name)}&background=random`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Ukończona';
      case 'cancelled':
        return 'Anulowana';
      case 'scheduled':
        return 'Zaplanowana';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Ładowanie panelu instruktora...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Panel Instruktora</h1>
              <p className="text-gray-600 mt-1">Zarządzanie harmonogramem i kursantami</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => window.location.href = '/'}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                Powrót do strony głównej
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Instructor Selection */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Wybierz Instruktora</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {instructors.map((instructor) => (
              <div
                key={instructor.id}
                onClick={() => handleInstructorChange(instructor)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedInstructor?.id === instructor.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={getInstructorImageUrl(instructor)}
                    alt={instructor.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="font-medium text-gray-900">{instructor.name}</h3>
                    <p className="text-sm text-gray-600">{instructor.experience_years} lat doświadczenia</p>
                    <div className="flex items-center mt-1">
                      <div className={`w-2 h-2 rounded-full mr-2 ${
                        instructor.google_calendar_connected ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <span className="text-xs text-gray-500">
                        {instructor.google_calendar_connected ? 'Kalendarz połączony' : 'Kalendarz niepołączony'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedInstructor && (
          <div className="bg-white rounded-lg shadow-sm">
            {/* Navigation Tabs */}
            <div className="border-b border-gray-200">
              <nav className="flex space-x-8 px-6">
                <button
                  onClick={() => setActiveTab('schedule')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap cursor-pointer ${
                    activeTab === 'schedule'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="ri-calendar-line mr-2"></i>
                  Godziny Pracy
                </button>
                <button
                  onClick={() => setActiveTab('students')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap cursor-pointer ${
                    activeTab === 'students'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="ri-user-line mr-2"></i>
                  Kursanci ({lessons.length})
                </button>
              </nav>
            </div>

            {/* Content */}
            <div className="p-6">
              {activeTab === 'schedule' && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      Godziny Pracy - {selectedInstructor.name}
                    </h2>
                    <p className="text-gray-600">
                      Zarządzaj harmonogramem pracy przez kalendarz Google
                    </p>
                  </div>

                  {/* Calendar Embed */}
                  <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
                    <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                      <h3 className="text-lg font-semibold text-gray-900">
                        <i className="ri-calendar-event-line mr-2"></i>
                        Kalendarz Rezerwacji
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Twój kalendarz Google z dostępnymi terminami
                      </p>
                    </div>
                    <div className="p-6">
                      <div className="w-full" style={{ height: '600px' }}>
                        <iframe
                          src="https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ1IFDgkJrMt76wtucpv5Zdz57e5dWddiQfRLDPsIAKehqYUq0_lltgXw8hu8UJYk_fSYFFc5D3M"
                          style={{ border: 0, width: '100%', height: '100%' }}
                          frameBorder="0"
                          scrolling="no"
                          title="Kalendarz Google - Rezerwacje"
                        ></iframe>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <a
                      href="https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ1IFDgkJrMt76wtucpv5Zdz57e5dWddiQfRLDPsIAKehqYUq0_lltgXw8hu8UJYk_fSYFFc5D3M"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer text-center"
                    >
                      <i className="ri-settings-3-line text-2xl mb-2 block"></i>
                      <div className="font-medium">Zarządzaj harmonogramem</div>
                      <div className="text-sm opacity-90">Ustaw dostępne godziny</div>
                    </a>
                    <a
                      href="https://calendar.google.com/calendar/u/0/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-green-600 text-white p-4 rounded-lg hover:bg-green-700 transition-colors cursor-pointer text-center"
                    >
                      <i className="ri-calendar-view-line text-2xl mb-2 block"></i>
                      <div className="font-medium">Pełny kalendarz</div>
                      <div className="text-sm opacity-90">Zobacz wszystkie wydarzenia</div>
                    </a>
                    <a
                      href="https://calendar.google.com/calendar/u/0/settings"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-purple-600 text-white p-4 rounded-lg hover:bg-purple-700 transition-colors cursor-pointer text-center"
                    >
                      <i className="ri-notification-3-line text-2xl mb-2 block"></i>
                      <div className="font-medium">Ustawienia powiadomień</div>
                      <div className="text-sm opacity-90">Konfiguruj przypomnienia</div>
                    </a>
                  </div>

                  {/* Instructions */}
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start">
                      <i className="ri-lightbulb-line text-yellow-600 text-xl mr-3 mt-1"></i>
                      <div>
                        <h4 className="font-semibold text-yellow-800 mb-2">Jak to działa?</h4>
                        <ul className="text-sm text-yellow-700 space-y-1">
                          <li>• Klienci widzą Twój kalendarz i mogą rezerwować dostępne terminy</li>
                          <li>• Automatycznie otrzymujesz powiadomienia o nowych rezerwacjach</li>
                          <li>• Możesz zarządzać harmonogramem bezpośrednio w Google Calendar</li>
                          <li>• System automatycznie wysyła przypomnienia do klientów</li>
                          <li>• Wszystkie zmiany są natychmiast widoczne dla klientów</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'students' && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      Kursanci - {selectedInstructor.name}
                    </h2>
                    <p className="text-gray-600">
                      Zarządzaj kursantami i ich postępami w nauce jazdy
                    </p>
                  </div>

                  {/* Coming Soon Notice */}
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-6 mb-6">
                    <div className="flex items-center">
                      <i className="ri-tools-line text-2xl text-yellow-600 mr-3"></i>
                      <div>
                        <h3 className="text-lg font-semibold text-yellow-800">Sekcja w budowie</h3>
                        <p className="text-yellow-700 mt-1">
                          Tutaj będzie prowadzony grafik kursu kursanta. Funkcjonalność zostanie wkrótce dodana.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Current Students List */}
                  <div className="bg-white rounded-lg border">
                    <div className="px-6 py-4 border-b border-gray-200">
                      <h3 className="text-lg font-medium text-gray-900">
                        Aktualni kursanci ({lessons.length} aktywnych lekcji)
                      </h3>
                    </div>
                    
                    {lessons.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <i className="ri-user-line text-4xl text-gray-300 mb-4"></i>
                        <p>Brak przypisanych kursantów</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200">
                        {lessons.map((lesson) => (
                          <div key={lesson.id} className="p-6 hover:bg-gray-50">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-blue-600 font-medium">
                                    {lesson.student.first_name.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                                <div>
                                  <h4 className="text-lg font-medium text-gray-900">
                                    {lesson.student.first_name} {lesson.student.last_name}
                                  </h4>
                                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                                    <span>
                                      <i className="ri-mail-line mr-1"></i>
                                      {lesson.student.email}
                                    </span>
                                    <span>
                                      <i className="ri-phone-line mr-1"></i>
                                      {lesson.student.phone}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-medium text-gray-900">
                                  {new Date(lesson.lesson_date).toLocaleDateString('pl-PL')} o {lesson.lesson_time}
                                </div>
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${getStatusColor(lesson.status)}`}>
                                  {getStatusText(lesson.status)}
                                </span>
                              </div>
                            </div>
                            
                            {lesson.student_notes && (
                              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                <div className="text-sm font-medium text-blue-900 mb-1">Notatki kursanta:</div>
                                <div className="text-sm text-blue-800">{lesson.student_notes}</div>
                              </div>
                            )}
                            
                            {lesson.instructor_notes && (
                              <div className="mt-2 p-3 bg-green-50 rounded-lg">
                                <div className="text-sm font-medium text-green-900 mb-1">Notatki instruktora:</div>
                                <div className="text-sm text-green-800">{lesson.instructor_notes}</div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

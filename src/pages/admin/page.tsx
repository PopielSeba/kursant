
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
  student_name: string;
  instructor_name: string;
  lesson_date: string;
  lesson_time: string;
  status: string;
}

/* Helper function for instructor avatar */
function getInstructorImageUrl(instructor: Instructor): string {
  if (instructor.photo_url) return instructor.photo_url;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(instructor.name)}&background=random`;
}

export default function AdminPanel() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [lessons, setLessons] = useState<DrivingLesson[]>([]);
  const [activeTab, setActiveTab] = useState('instructors');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load instructors
      const { data: instructorsData, error: instructorsError } = await supabase
        .from('instructors')
        .select('*')
        .order('name');
      
      if (instructorsError) {
        console.error('Błąd podczas ładowania instruktorów:', instructorsError);
      }
      
      // Load students - poprawione zapytanie
      const { data: studentsData, error: studentsError } = await supabase
        .from('students')
        .select('*')
        .order('first_name');
      
      if (studentsError) {
        console.error('Błąd podczas ładowania kursantów:', studentsError);
      }
      
      // Load lessons with instructor and student names
      const { data: lessonsData, error: lessonsError } = await supabase
        .from('driving_lessons')
        .select(`
          id,
          lesson_date,
          lesson_time,
          status,
          student_name,
          instructor_name
        `)
        .order('lesson_date', { ascending: false });

      if (lessonsError) {
        console.error('Błąd podczas ładowania lekcji:', lessonsError);
      }

      setInstructors(instructorsData || []);
      setStudents(studentsData || []);
      setLessons(lessonsData || []);
    } catch (error) {
      console.error('Błąd podczas ładowania danych:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleInstructorStatus = async (id: number, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('instructors')
        .update({ active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      
      setInstructors(prev => 
        prev.map(instructor => 
          instructor.id === id 
            ? { ...instructor, active: !currentStatus }
            : instructor
        )
      );
    } catch (error) {
      console.error('Błąd podczas aktualizacji statusu instruktora:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Ładowanie danych...</p>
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
              <h1 className="text-3xl font-bold text-gray-900">Panel Administracyjny</h1>
              <p className="text-gray-600 mt-1">Zarządzanie systemem szkoły jazdy</p>
            </div>
            <button
              onClick={() => window.location.href = '/'}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Powrót do strony głównej
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('instructors')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap cursor-pointer ${
                  activeTab === 'instructors'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Instruktorzy ({instructors.length})
              </button>
              <button
                onClick={() => setActiveTab('students')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap cursor-pointer ${
                  activeTab === 'students'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Kursanci ({students.length})
              </button>
              <button
                onClick={() => setActiveTab('lessons')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap cursor-pointer ${
                  activeTab === 'lessons'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Lekcje ({lessons.length})
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="p-6">
            {activeTab === 'instructors' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Zarządzanie Instruktorami</h2>
                </div>
                
                {instructors.length === 0 ? (
                  <div className="text-center py-12">
                    <i className="ri-user-line text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-500">Brak instruktorów w systemie</p>
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {instructors.map((instructor) => (
                      <div key={instructor.id} className="bg-gray-50 rounded-lg p-6 border">
                        <div className="flex items-center space-x-4 mb-4">
                          <img
                            src={getInstructorImageUrl(instructor)}
                            alt={instructor.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                          <div>
                            <h3 className="font-semibold text-gray-900">{instructor.name}</h3>
                            <p className="text-sm text-gray-600">{instructor.experience_years} lat doświadczenia</p>
                          </div>
                        </div>
                        
                        <div className="space-y-2 mb-4">
                          <div className="flex items-center text-sm">
                            <i className="ri-mail-line w-4 h-4 text-gray-400 mr-2"></i>
                            <span className="text-gray-600">{instructor.email}</span>
                          </div>
                          <div className="flex items-center text-sm">
                            <i className="ri-phone-line w-4 h-4 text-gray-400 mr-2"></i>
                            <span className="text-gray-600">{instructor.phone}</span>
                          </div>
                          <div className="flex items-center text-sm">
                            <i className="ri-calendar-line w-4 h-4 text-gray-400 mr-2"></i>
                            <span className={`${instructor.google_calendar_connected ? 'text-green-600' : 'text-red-600'}`}>
                              {instructor.google_calendar_connected ? 'Kalendarz połączony' : 'Kalendarz niepołączony'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            instructor.active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {instructor.active ? 'Aktywny' : 'Nieaktywny'}
                          </span>
                          
                          <button
                            onClick={() => toggleInstructorStatus(instructor.id, instructor.active)}
                            className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                              instructor.active
                                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            {instructor.active ? 'Dezaktywuj' : 'Aktywuj'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'students' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Lista Kursantów</h2>
                </div>
                
                {students.length === 0 ? (
                  <div className="text-center py-12">
                    <i className="ri-user-line text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-500">Brak kursantów w systemie</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Kursant
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Email
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Telefon
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Data rejestracji
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {students.map((student) => (
                            <tr key={student.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                    <span className="text-blue-600 font-medium text-sm">
                                      {student.first_name.charAt(0).toUpperCase()}
                                    </span>
                                  </div>
                                  <div className="ml-4">
                                    <div className="text-sm font-medium text-gray-900">
                                      {student.first_name} {student.last_name}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {student.email}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {student.phone}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {new Date(student.created_at).toLocaleDateString('pl-PL')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'lessons' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Zaplanowane Lekcje</h2>
                </div>
                
                {lessons.length === 0 ? (
                  <div className="text-center py-12">
                    <i className="ri-calendar-line text-4xl text-gray-300 mb-4"></i>
                    <p className="text-gray-500">Brak zaplanowanych lekcji</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg border overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Data i godzina
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Kursant
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Instruktor
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {lessons.map((lesson) => (
                            <tr key={lesson.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-medium text-gray-900">
                                  {new Date(lesson.lesson_date).toLocaleDateString('pl-PL')}
                                </div>
                                <div className="text-sm text-gray-600">{lesson.lesson_time}</div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {lesson.student_name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {lesson.instructor_name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  lesson.status === 'confirmed' 
                                    ? 'bg-green-100 text-green-800'
                                    : lesson.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {lesson.status === 'confirmed' ? 'Potwierdzona' : 
                                   lesson.status === 'pending' ? 'Oczekująca' : 'Anulowana'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

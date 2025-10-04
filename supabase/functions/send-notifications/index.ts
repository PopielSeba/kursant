import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { action, instructorId } = await req.json()

    if (action === 'get_notifications') {
      // Pobierz powiadomienia dla instruktora
      const { data: notifications, error } = await supabaseClient
        .from('notifications')
        .select(`
          *,
          lesson:driving_lessons(
            student:students(first_name, last_name)
          )
        `)
        .eq('instructor_id', instructorId)
        .order('sent_at', { ascending: false })
        .limit(20)

      if (error) {
        console.error('Error fetching notifications:', error)
        return new Response(
          JSON.stringify({ error: 'Failed to fetch notifications' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({ notifications: notifications || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'get_lessons') {
      // Pobierz lekcje dla instruktora
      const { data: lessons, error } = await supabaseClient
        .from('driving_lessons')
        .select(`
          *,
          student:students(first_name, last_name),
          instructor:instructors(name)
        `)
        .eq('instructor_id', instructorId)
        .gte('lesson_date', new Date().toISOString().split('T')[0])
        .order('lesson_date', { ascending: true })
        .order('lesson_time', { ascending: true })
        .limit(20)

      if (error) {
        console.error('Error fetching lessons:', error)
        return new Response(
          JSON.stringify({ error: 'Failed to fetch lessons' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({ lessons: lessons || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (action === 'schedule_reminders') {
      // Znajdź nadchodzące lekcje (w następnych 20 minutach)
      const now = new Date()
      const in20Minutes = new Date(now.getTime() + 20 * 60 * 1000)
      
      const currentDate = now.toISOString().split('T')[0]
      const currentTime = now.toTimeString().slice(0, 5)
      const futureTime = in20Minutes.toTimeString().slice(0, 5)

      const { data: upcomingLessons, error: lessonsError } = await supabaseClient
        .from('driving_lessons')
        .select(`
          *,
          student:students(*),
          instructor:instructors(*)
        `)
        .eq('lesson_date', currentDate)
        .eq('status', 'scheduled')
        .gte('lesson_time', currentTime)
        .lte('lesson_time', futureTime)

      if (lessonsError) {
        console.error('Error fetching upcoming lessons:', lessonsError)
        return new Response(
          JSON.stringify({ error: 'Failed to fetch upcoming lessons' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      let processedCount = 0

      for (const lesson of upcomingLessons || []) {
        const lessonDateTime = new Date(`${lesson.lesson_date}T${lesson.lesson_time}:00`)
        const timeDiff = lessonDateTime.getTime() - now.getTime()
        const minutesUntilLesson = Math.floor(timeDiff / (1000 * 60))

        // Sprawdź czy wysłać przypomnienie 15-minutowe lub 5-minutowe
        let notificationType = null
        if (minutesUntilLesson <= 16 && minutesUntilLesson >= 14) {
          notificationType = 'reminder_15min'
        } else if (minutesUntilLesson <= 6 && minutesUntilLesson >= 4) {
          notificationType = 'reminder_5min'
        }

        if (notificationType) {
          // Sprawdź czy już nie wysłano tego typu powiadomienia
          const { data: existingNotification } = await supabaseClient
            .from('notifications')
            .select('id')
            .eq('lesson_id', lesson.id)
            .eq('type', notificationType)
            .single()

          if (!existingNotification) {
            // Wyślij email do kursanta
            const studentEmailContent = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                  <h1 style="color: white; margin: 0;">ProJazdy</h1>
                  <p style="color: white; margin: 5px 0 0 0;">Przypomnienie o lekcji jazdy</p>
                </div>
                
                <div style="padding: 30px; background: #f8f9fa;">
                  <h2 style="color: #333;">Cześć ${lesson.student.first_name}!</h2>
                  <p style="font-size: 16px; color: #555;">
                    ${notificationType === 'reminder_15min' 
                      ? 'Przypominamy, że za 15 minut rozpoczyna się Twoja lekcja jazdy.' 
                      : 'To już ostatnie przypomnienie - za 5 minut rozpoczyna się Twoja lekcja jazdy!'}
                  </p>
                  
                  <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
                    <h3 style="margin: 0 0 15px 0; color: #333;">Szczegóły lekcji:</h3>
                    <p style="margin: 5px 0;"><strong>Data:</strong> ${new Date(lesson.lesson_date).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p style="margin: 5px 0;"><strong>Godzina:</strong> ${lesson.lesson_time}</p>
                    <p style="margin: 5px 0;"><strong>Czas trwania:</strong> ${lesson.duration} minut</p>
                    <p style="margin: 5px 0;"><strong>Instruktor:</strong> ${lesson.instructor.name}</p>
                    <p style="margin: 5px 0;"><strong>Telefon instruktora:</strong> ${lesson.instructor.phone}</p>
                  </div>
                  
                  <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 0; color: #1565c0;">
                      <strong>💡 Wskazówka:</strong> Pamiętaj o zabraniu dokumentów i przyjdź kilka minut wcześniej.
                    </p>
                  </div>
                </div>
                
                <div style="padding: 20px; text-align: center; background: #333; color: white;">
                  <p style="margin: 0;">Powodzenia na lekcji! 🚗</p>
                  <p style="margin: 5px 0 0 0; font-size: 12px; opacity: 0.8;">ProJazdy - Twoja droga do prawa jazdy</p>
                </div>
              </div>
            `

            // Wyślij email do instruktora
            const instructorEmailContent = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                  <h1 style="color: white; margin: 0;">ProJazdy</h1>
                  <p style="color: white; margin: 5px 0 0 0;">Przypomnienie o nadchodzącej lekcji</p>
                </div>
                
                <div style="padding: 30px; background: #f8f9fa;">
                  <h2 style="color: #333;">Cześć ${lesson.instructor.name}!</h2>
                  <p style="font-size: 16px; color: #555;">
                    ${notificationType === 'reminder_15min' 
                      ? 'Za 15 minut rozpoczyna się Twoja lekcja jazdy.' 
                      : 'To już ostatnie przypomnienie - za 5 minut rozpoczyna się Twoja lekcja jazdy!'}
                  </p>
                  
                  <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
                    <h3 style="margin: 0 0 15px 0; color: #333;">Szczegóły lekcji:</h3>
                    <p style="margin: 5px 0;"><strong>Kursant:</strong> ${lesson.student.first_name} ${lesson.student.last_name}</p>
                    <p style="margin: 5px 0;"><strong>Telefon kursanta:</strong> ${lesson.student.phone}</p>
                    <p style="margin: 5px 0;"><strong>Email kursanta:</strong> ${lesson.student.email}</p>
                    <p style="margin: 5px 0;"><strong>Data:</strong> ${new Date(lesson.lesson_date).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p style="margin: 5px 0;"><strong>Godzina:</strong> ${lesson.lesson_time}</p>
                    <p style="margin: 5px 0;"><strong>Czas trwania:</strong> ${lesson.duration} minut</p>
                  </div>
                  
                  ${lesson.student_notes ? `
                  <div style="background: #fff3e0; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <p style="margin: 0; color: #f57c00;">
                      <strong>📝 Notatki kursanta:</strong> ${lesson.student_notes}
                    </p>
                  </div>
                  ` : ''}
                </div>
                
                <div style="padding: 20px; text-align: center; background: #333; color: white;">
                  <p style="margin: 0;">Udanej lekcji! 🚗</p>
                  <p style="margin: 5px 0 0 0; font-size: 12px; opacity: 0.8;">ProJazdy - System zarządzania lekcjami</p>
                </div>
              </div>
            `

            // Zapisz powiadomienie w bazie
            const { error: notificationError } = await supabaseClient
              .from('notifications')
              .insert([{
                lesson_id: lesson.id,
                instructor_id: lesson.instructor_id,
                type: notificationType,
                status: 'sent',
                recipient_student: lesson.student.email,
                recipient_instructor: lesson.instructor.email,
                sent_at: new Date().toISOString()
              }])

            if (!notificationError) {
              processedCount++
              
              // Tutaj można dodać rzeczywiste wysyłanie emaili
              // Na razie tylko symulujemy wysłanie
              console.log(`Wysłano przypomnienie ${notificationType} dla lekcji ${lesson.id}`)
              console.log(`Do kursanta: ${lesson.student.email}`)
              console.log(`Do instruktora: ${lesson.instructor.email}`)
            }
          }
        }
      }

      return new Response(
        JSON.stringify({ 
          message: `Sprawdzono ${upcomingLessons?.length || 0} nadchodzących lekcji, wysłano ${processedCount} przypomnień`,
          processedLessons: upcomingLessons?.length || 0,
          sentNotifications: processedCount
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
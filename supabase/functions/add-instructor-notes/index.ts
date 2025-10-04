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

    const { lessonId, instructorNotes } = await req.json()

    if (!lessonId || !instructorNotes) {
      return new Response(
        JSON.stringify({ error: 'lessonId and instructorNotes are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    // Update lesson with instructor notes
    const { data, error } = await supabaseClient
      .from('driving_lessons')
      .update({ 
        instructor_notes: instructorNotes,
        updated_at: new Date().toISOString()
      })
      .eq('id', lessonId)
      .select()

    if (error) {
      console.error('Error updating lesson:', error)
      return new Response(
        JSON.stringify({ error: 'Failed to update lesson notes' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    return new Response(
      JSON.stringify({ 
        message: 'Instructor notes added successfully',
        lesson: data[0]
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )

  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
})
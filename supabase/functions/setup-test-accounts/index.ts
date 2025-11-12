import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Create admin account
    const adminResponse = await supabase.auth.admin.createUser({
      email: 'admin@campusevents.local',
      password: 'admin',
      email_confirm: true,
    });

    if (adminResponse.data.user) {
      await supabase.from('profiles').insert({
        id: adminResponse.data.user.id,
        email: 'admin@campusevents.local',
        full_name: 'Admin User',
        is_admin: true,
      }).select().maybeSingle();
    }

    // Create regular user account
    const userResponse = await supabase.auth.admin.createUser({
      email: 'user@campusevents.local',
      password: 'password123',
      email_confirm: true,
    });

    if (userResponse.data.user) {
      await supabase.from('profiles').insert({
        id: userResponse.data.user.id,
        email: 'user@campusevents.local',
        full_name: 'Regular User',
        is_admin: false,
      }).select().maybeSingle();
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Test accounts created successfully',
        accounts: [
          { email: 'admin@campusevents.local', password: 'admin', role: 'admin' },
          { email: 'user@campusevents.local', password: 'password123', role: 'user' }
        ]
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  }
});

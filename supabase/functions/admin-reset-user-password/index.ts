import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      'Content-Type': 'application/json',
    },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: cors });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const authorization = req.headers.get('Authorization');

    if (!authorization) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json(
        { error: 'Supabase server configuration is missing.' },
        500
      );
    }

    // Verify logged-in admin
    const userClient = createClient(
      supabaseUrl,
      anonKey,
      {
        global: {
          headers: {
            Authorization: authorization,
          },
        },
      }
    );

    const {
      data: { user: adminUser },
    } = await userClient.auth.getUser();

    if (!adminUser) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // Server-side admin client
    const admin = createClient(
      supabaseUrl,
      serviceKey
    );

    // Verify Super Admin role
    const { data: profile, error: profileError } =
      await admin
        .from('profiles')
        .select('role')
        .eq('id', adminUser.id)
        .single();

    if (
      profileError ||
      profile?.role !== 'super_admin'
    ) {
      return json(
        { error: 'Super Admin only' },
        403
      );
    }

    const {
      user_id,
      password,
    } = await req.json();

    if (!user_id) {
      return json(
        { error: 'user_id is required.' },
        400
      );
    }

    if (
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return json(
        {
          error:
            'Password must contain at least 8 characters.',
        },
        400
      );
    }

    // Prevent changing another Super Admin password
    const { data: targetProfile } =
      await admin
        .from('profiles')
        .select('role')
        .eq('id', user_id)
        .maybeSingle();

    if (targetProfile?.role === 'super_admin') {
      return json(
        {
          error:
            'Super Admin passwords cannot be changed from customer management.',
        },
        403
      );
    }

    // Securely update password
    const {
      error: updateError,
    } = await admin.auth.admin.updateUserById(
      user_id,
      { password }
    );

    if (updateError) {
      return json(
        { error: updateError.message },
        400
      );
    }

    // Log activity
    await admin
      .from('admin_activity_logs')
      .insert({
        admin_id: adminUser.id,
        target_user_id: user_id,
        action: 'customer_password_reset',
        details: {
          message:
            'Customer password was reset by Super Admin.',
        },
      });

    return json({
      success: true,
      message:
        'Customer password updated successfully.',
    });

  } catch (e) {
    return json(
      {
        error:
          e instanceof Error
            ? e.message
            : 'Unexpected error.',
      },
      500
    );
  }
});

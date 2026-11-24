import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return json({ error: 'Supabase server configuration is missing.' }, 500);
    }

    const body = await req.json();

    const {
      shop_name,
      owner_name,
      phone,
      email,
      city,
      shop_address,
      logo_data_url,
      password,
      subscription_plan,
      billing_cycle,
    } = body;

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPlan = String(subscription_plan || 'starter').trim().toLowerCase();
    const normalizedCycle = String(billing_cycle || 'monthly').trim().toLowerCase();
    const cleanOwnerName = String(owner_name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanShopName = String(shop_name || '').trim() || `${cleanOwnerName}'s Tailoring Atelier`;
    const cleanCity = String(city || 'Islamabad').trim();
    const cleanAddress = String(shop_address || '').trim() || null;

    if (!cleanOwnerName || !cleanPhone || !normalizedEmail || typeof password !== 'string' || password.length < 8) {
      return json(
        { error: 'Owner name, phone number, valid email, and an 8+ character password are required.' },
        400,
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);

    let logoUrl: string | null = null;
    if (typeof logo_data_url === 'string' && logo_data_url.startsWith('data:image/')) {
      try {
        const match = logo_data_url.match(/^data:([^;,]+);base64,(.+)$/);
        if (match) {
          const mime = match[1];
          const binary = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
          const source = new File([binary], 'signup-logo', { type: mime });
          const applicationFolder = crypto.randomUUID();
          const path = `applications/${applicationFolder}/logo.webp`;

          const { error: uploadError } = await admin.storage
            .from('business-assets')
            .upload(path, source, {
              contentType: 'image/webp',
              cacheControl: '31536000',
              upsert: true,
            });

          if (!uploadError) {
            logoUrl = admin.storage.from('business-assets').getPublicUrl(path).data.publicUrl;
          }
        }
      } catch (uploadErr) {
        console.warn('Logo upload skipped:', uploadErr);
      }
    } else if (typeof logo_data_url === 'string' && logo_data_url.startsWith('http')) {
      logoUrl = logo_data_url;
    }

    // 1. Create or update confirmed Supabase Auth user
    let userId: string | null = null;

    // First try creating user
    const { data: createData, error: createError } = await admin.auth.admin.createUser({
      email: normalizedEmail,
      password: password,
      email_confirm: true,
      user_metadata: {
        display_name: cleanOwnerName,
        phone: cleanPhone,
      },
    });

    if (createData?.user?.id) {
      userId = createData.user.id;
    } else if (createError && createError.message?.toLowerCase().includes('already registered')) {
      // Find existing user and update password + confirm email
      const { data: listData } = await admin.auth.admin.listUsers();
      const existingUser = listData?.users?.find((u) => u.email?.toLowerCase().trim() === normalizedEmail);
      if (existingUser?.id) {
        userId = existingUser.id;
        await admin.auth.admin.updateUserById(userId, {
          password: password,
          email_confirm: true,
          user_metadata: {
            display_name: cleanOwnerName,
            phone: cleanPhone,
          },
        });
      } else {
        return json({ error: createError.message }, 400);
      }
    } else {
      return json({ error: createError?.message || 'Failed to create user authentication record.' }, 400);
    }

    if (!userId) {
      return json({ error: 'User ID could not be resolved.' }, 500);
    }

    // 2. Upsert profile in 'profiles' table
    const { error: profileError } = await admin.from('profiles').upsert({
      id: userId,
      role: 'business_owner',
      account_status: 'active',
      display_name: cleanOwnerName,
      phone: cleanPhone || null,
    });

    if (profileError) {
      console.warn('Profile upsert notice:', profileError.message);
    }

    // 3. Upsert business in 'businesses' table
    const { data: businessData, error: businessError } = await admin
      .from('businesses')
      .upsert(
        {
          owner_id: userId,
          account_status: 'active',
          shop_name: cleanShopName,
          owner_name: cleanOwnerName,
          phone: cleanPhone || null,
          email: normalizedEmail,
          city: cleanCity,
          shop_address: cleanAddress,
          business_logo_url: logoUrl,
          profile_picture_url: logoUrl,
          public_profile: true,
        },
        { onConflict: 'owner_id' },
      )
      .select('id')
      .single();

    if (businessError) {
      console.error('Business creation error:', businessError);
      return json({ error: businessError.message }, 500);
    }

    const businessId = businessData?.id;

    // 4. Provision subscription in 'subscriptions' table
    try {
      const { data: existingSub } = await admin
        .from('subscriptions')
        .select('id')
        .eq('business_id', businessId)
        .maybeSingle();

      if (existingSub) {
        await admin
          .from('subscriptions')
          .update({ plan_id: normalizedPlan })
          .eq('id', existingSub.id);
      } else {
        await admin
          .from('subscriptions')
          .insert({
            business_id: businessId,
            plan_id: normalizedPlan,
          });
      }
    } catch (subErr) {
      console.warn('Subscriptions table provision notice:', subErr);
    }

    // 5. Record application as approved
    try {
      await admin.from('business_applications').upsert(
        {
          shop_name: cleanShopName,
          owner_name: cleanOwnerName,
          phone: cleanPhone,
          email: normalizedEmail,
          city: cleanCity,
          shop_address: cleanAddress,
          logo_data_url: logoUrl,
          subscription_plan: normalizedPlan,
          billing_cycle: normalizedCycle,
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          admin_notes: 'Instant self-service registration auto-approved.',
        },
        { onConflict: 'email' },
      );
    } catch (appErr) {
      console.warn('Application record notice:', appErr);
    }

    return json({
      success: true,
      user_id: userId,
      business_id: businessId,
      subscription: {
        plan_id: normalizedPlan,
        billing_cycle: normalizedCycle,
      },
    });
  } catch (e) {
    return json(
      { error: e instanceof Error ? e.message : 'Unable to complete registration.' },
      500,
    );
  }
});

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

  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return json({ error: 'Unauthorized' }, 401);

    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) return json({ error: 'Server configuration missing.' }, 500);

    const admin = createClient(url, key);
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    const { data: { user: actor }, error: actorError } = await admin.auth.getUser(token);
    if (actorError || !actor) return json({ error: 'Invalid session.' }, 401);

    const { data: actorProfile } = await admin.from('profiles').select('role,account_status').eq('id', actor.id).single();
    if (actorProfile?.account_status !== 'active') return json({ error: 'Account is not active.' }, 403);

    const body = await req.json();
    const action = body.action;

    // Staff actions allowed for business_owner and super_admin
    const staffActions = ['create_staff', 'fetch_staff', 'update_staff', 'delete_staff'];
    if (actorProfile?.role === 'business_owner' && !staffActions.includes(action)) {
      return json({ error: 'Unauthorized action.' }, 403);
    }

    if (action === 'fetch_staff') {
      const { data: ownedBiz } = await admin.from('businesses').select('id').eq('owner_id', actor.id).maybeSingle();
      const businessId = String(body.business_id || ownedBiz?.id || '');
      if (!businessId || (actorProfile.role !== 'super_admin' && businessId !== ownedBiz?.id)) {
        return json({ error: 'Invalid business.' }, 403);
      }

      const { data: staffRows, error: sErr } = await admin
        .from('staff_members')
        .select('*')
        .eq('business_id', businessId)
        .order('active', { ascending: false })
        .order('name', { ascending: true });

      if (sErr) return json({ error: sErr.message }, 400);
      return json({ success: true, staff: staffRows || [] });
    }

    if (action === 'create_staff') {
      if (!['business_owner', 'super_admin'].includes(actorProfile?.role || '')) {
        return json({ error: 'Business Owner only' }, 403);
      }

      if (!body.name || !body.email || typeof body.password !== 'string' || body.password.length < 8) {
        return json({ error: 'Staff name, login email and an 8+ character password are required.' }, 400);
      }

      const { data: ownedBiz, error: ownedBizError } = await admin.from('businesses').select('id,account_status').eq('owner_id', actor.id).maybeSingle();
      if (ownedBizError) return json({ error: ownedBizError.message }, 400);

      const businessId = String(body.business_id || ownedBiz?.id || '');
      if (!businessId || (actorProfile.role !== 'super_admin' && businessId !== ownedBiz?.id)) {
        return json({ error: 'Invalid business.' }, 403);
      }

      const email = String(body.email).trim().toLowerCase();

      // Ensure business subscription exists with staff management enabled
      try {
        const { data: sub } = await admin.from('subscriptions').select('id,plan_id').eq('business_id', businessId).maybeSingle();
        if (!sub) {
          await admin.from('subscriptions').insert({ business_id: businessId, plan_id: 'business' });
        } else if (sub.plan_id !== 'business') {
          await admin.from('subscriptions').update({ plan_id: 'business' }).eq('id', sub.id);
        }
      } catch (subErr) {
        console.warn('Subscription auto-elevation notice:', subErr);
      }

      let userId: string;
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: String(body.password),
        email_confirm: true,
        user_metadata: { display_name: body.name, phone: body.phone || '', role: 'staff' },
      });

      if (created?.user?.id) {
        userId = created.user.id;
      } else if (createErr?.message?.toLowerCase().includes('already registered')) {
        const { data: listData } = await admin.auth.admin.listUsers();
        const existing = listData?.users?.find((u) => u.email?.toLowerCase().trim() === email);
        if (existing?.id) {
          userId = existing.id;
          await admin.auth.admin.updateUserById(userId, {
            password: String(body.password),
            email_confirm: true,
            user_metadata: { display_name: body.name, phone: body.phone || '', role: 'staff' },
          });
        } else {
          return json({ error: createErr.message }, 400);
        }
      } else {
        return json({ error: createErr?.message || 'Unable to create staff authentication account.' }, 400);
      }

      try {
        await admin.from('profiles').upsert({
          id: userId,
          role: 'staff',
          account_status: 'active',
          display_name: String(body.name).trim(),
          phone: body.phone || null,
        });

        let notes = body.notes ? String(body.notes) : '';
        if (body.pin && !notes.includes('PIN:')) {
          notes = notes ? `${notes} | PIN:${body.pin}` : `PIN:${body.pin}`;
        }

        const { data: staffRow, error: sErr } = await admin
          .from('staff_members')
          .insert({
            business_id: businessId,
            auth_user_id: userId,
            login_email: email,
            name: String(body.name).trim(),
            phone: String(body.phone || '').trim() || null,
            role: body.role || 'Tailor',
            skills: Array.isArray(body.skills) ? body.skills : [],
            joining_date: body.joining_date || new Date().toISOString().slice(0, 10),
            pay_type: body.pay_type || 'Monthly Salary',
            pay_rate: Number(body.pay_rate || 0),
            active: body.active !== false,
            notes: notes || null,
          })
          .select('*')
          .single();

        if (sErr || !staffRow) throw sErr || new Error('Staff profile could not be created.');

        return json({ success: true, user_id: userId, staff: staffRow });
      } catch (e) {
        return json({ error: e instanceof Error ? e.message : 'Unable to create staff profile.' }, 400);
      }
    }

    if (action === 'update_staff') {
      const { data: ownedBiz } = await admin.from('businesses').select('id').eq('owner_id', actor.id).maybeSingle();
      const businessId = String(body.business_id || ownedBiz?.id || '');
      if (!businessId || (actorProfile.role !== 'super_admin' && businessId !== ownedBiz?.id)) {
        return json({ error: 'Invalid business.' }, 403);
      }

      const staffId = body.staff_id;
      if (!staffId) return json({ error: 'staff_id is required.' }, 400);

      const payload: Record<string, any> = {};
      if (body.name !== undefined) payload.name = String(body.name).trim();
      if (body.phone !== undefined) payload.phone = body.phone ? String(body.phone).trim() : null;
      if (body.role !== undefined) payload.role = body.role;
      if (body.skills !== undefined) payload.skills = Array.isArray(body.skills) ? body.skills : [];
      if (body.joining_date !== undefined) payload.joining_date = body.joining_date;
      if (body.pay_type !== undefined) payload.pay_type = body.pay_type;
      if (body.pay_rate !== undefined) payload.pay_rate = Number(body.pay_rate || 0);
      if (body.active !== undefined) payload.active = Boolean(body.active);
      
      let notes = body.notes !== undefined ? (body.notes ? String(body.notes) : '') : undefined;
      if (body.pin) {
        notes = notes || '';
        if (notes.includes('PIN:')) {
          notes = notes.replace(/PIN:\d+/i, `PIN:${body.pin}`);
        } else {
          notes = notes ? `${notes} | PIN:${body.pin}` : `PIN:${body.pin}`;
        }
      }
      if (notes !== undefined) {
        payload.notes = notes || null;
      }

      const { data: updatedStaff, error: uErr } = await admin
        .from('staff_members')
        .update(payload)
        .eq('id', staffId)
        .eq('business_id', businessId)
        .select('*')
        .single();

      if (uErr) return json({ error: uErr.message }, 400);
      return json({ success: true, staff: updatedStaff });
    }

    if (action === 'delete_staff') {
      const { data: ownedBiz } = await admin.from('businesses').select('id').eq('owner_id', actor.id).maybeSingle();
      const businessId = String(body.business_id || ownedBiz?.id || '');
      if (!businessId || (actorProfile.role !== 'super_admin' && businessId !== ownedBiz?.id)) {
        return json({ error: 'Invalid business.' }, 403);
      }

      const staffId = body.staff_id;
      if (!staffId) return json({ error: 'staff_id is required.' }, 400);

      const { error: dErr } = await admin
        .from('staff_members')
        .delete()
        .eq('id', staffId)
        .eq('business_id', businessId);

      if (dErr) return json({ error: dErr.message }, 400);
      return json({ success: true });
    }

    // Super Admin actions
    const { data: permRow } = await admin.from('admin_permissions').select('permissions').eq('admin_id', actor.id).maybeSingle();
    const can = (key: string) => actorProfile?.role === 'super_admin' || Boolean(permRow?.permissions?.[key]);
    const log = async (a: string, target: string | null, details: any = {}) => {
      await admin.from('admin_activity_logs').insert({ admin_id: actor.id, target_user_id: target, action: a, details });
    };

    if (action === 'status') {
      const { data: targetProfile } = await admin.from('profiles').select('role').eq('id', body.user_id).maybeSingle();
      if (targetProfile?.role === 'staff' ? !can('manage_users') : !can('manage_tailors')) return json({ error: 'Missing permission.' }, 403);
      const allowed = ['active', 'suspended', 'blocked'];
      if (!allowed.includes(body.status) || !body.user_id) return json({ error: 'Invalid status request.' }, 400);
      const { error: pErr } = await admin.from('profiles').update({ account_status: body.status }).eq('id', body.user_id);
      if (pErr) return json({ error: pErr.message }, 400);
      const { error: bErr } = await admin.from('businesses').update({ account_status: body.status }).eq('owner_id', body.user_id);
      if (bErr) return json({ error: bErr.message }, 400);
      await log(`account_${body.status}`, body.user_id, { status: body.status });
      return json({ success: true });
    }

    if (action === 'password') {
      const { data: targetProfile } = await admin.from('profiles').select('role').eq('id', body.user_id).maybeSingle();
      if (targetProfile?.role === 'staff' ? !can('manage_users') : !can('manage_tailors')) return json({ error: 'Missing permission.' }, 403);
      if (!body.user_id || typeof body.password !== 'string' || body.password.length < 8) return json({ error: 'A user id and 8+ character password are required.' }, 400);
      const { error } = await admin.auth.admin.updateUserById(body.user_id, { password: body.password });
      if (error) return json({ error: error.message }, 400);
      await admin.from('profiles').update({ force_password_change: Boolean(body.force_password_change) }).eq('id', body.user_id);
      await log('password_changed_by_admin', body.user_id, { force_password_change: Boolean(body.force_password_change) });
      return json({ success: true });
    }

    if (action === 'delete') {
      if (!can('manage_tailors')) return json({ error: 'Missing Manage Tailors permission.' }, 403);
      if (!body.user_id) return json({ error: 'user_id is required.' }, 400);
      const { data: targetBiz } = await admin.from('businesses').select('shop_name,owner_name,email').eq('owner_id', body.user_id).maybeSingle();
      await log('account_deleted', null, { user_id: body.user_id, shop_name: targetBiz?.shop_name, owner_name: targetBiz?.owner_name, email: targetBiz?.email });
      const { error } = await admin.auth.admin.deleteUser(body.user_id);
      if (error) return json({ error: error.message }, 400);
      return json({ success: true });
    }

    if (action === 'create_tailor') {
      if (!can('manage_tailors')) return json({ error: 'Missing Manage Tailors permission.' }, 403);
      const required = ['owner_name', 'shop_name', 'phone', 'email', 'city', 'password'];
      if (required.some((k) => !String(body[k] || '').trim())) return json({ error: 'Owner, shop, phone, email, city and password are required.' }, 400);
      if (String(body.password).length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400);
      const email = String(body.email).trim().toLowerCase();
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: String(body.password),
        email_confirm: true,
        user_metadata: { owner_name: body.owner_name, display_name: body.owner_name, phone: body.phone },
      });
      if (createErr || !created.user) return json({ error: createErr?.message || 'Unable to create authentication account.' }, 400);
      const userId = created.user.id;
      try {
        await admin.from('profiles').update({ role: 'business_owner', account_status: body.account_status || 'active', display_name: body.owner_name, phone: body.phone }).eq('id', userId);
        const { data: biz, error: bErr } = await admin.from('businesses').insert({
          owner_id: userId,
          account_status: body.account_status || 'active',
          shop_name: String(body.shop_name).trim(),
          owner_name: String(body.owner_name).trim(),
          phone: String(body.phone).trim(),
          email,
          city: String(body.city).trim(),
          shop_address: body.address || null,
          fee_plan: body.fee_plan || 'Standard',
          public_profile: false,
        }).select('id').single();
        if (bErr || !biz) throw bErr || new Error('Business profile could not be created.');

        return json({ success: true, user_id: userId, business_id: biz.id });
      } catch (e) {
        await admin.auth.admin.deleteUser(userId);
        return json({ error: e instanceof Error ? e.message : 'Unable to create business profile.' }, 400);
      }
    }

    return json({ error: 'Unsupported action.' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error.' }, 500);
  }
});

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const escapeHtml = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const payload = await req.json();
    const businessId = String(payload.businessId || '').trim();
    if (!businessId) throw new Error('Business ID is required for customer email notifications.');

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
    );
    const { data: entitlement, error: entitlementError } = await adminClient
      .rpc('darzzy_subscription_entitlement', { p_business_id: businessId });
    if (entitlementError) throw entitlementError;
    const entitlementRow = Array.isArray(entitlement) ? entitlement[0] : entitlement;
    if (String(entitlementRow?.plan_id || '').toLowerCase() !== 'business') {
      return new Response(JSON.stringify({ ok: false, blocked: true, reason: 'Customer order email is available only on the Business plan.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const email = String(payload.customer?.email || '').trim();
    if (!email) {
      return new Response(JSON.stringify({ ok: false, skipped: true, reason: 'Customer has no email address.' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('BREVO_API_KEY');
    const from = Deno.env.get('BREVO_FROM_EMAIL');
    if (!apiKey || !from) {
      throw new Error('Email service is not configured. Add BREVO_API_KEY and BREVO_FROM_EMAIL to Supabase Edge Function secrets.');
    }

    const notificationType = String(payload.notificationType || 'confirmation');
    const isStatusUpdate = notificationType === 'status_update';
    const shop = payload.shop || {};
    const order = payload.order || {};
    const customer = payload.customer || {};

    if (isStatusUpdate && String(order.status || '').toLowerCase() !== 'ready') {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: 'Status emails are only sent when the order is Ready for pickup.' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isReady = isStatusUpdate && String(order.status || '').toLowerCase() === 'ready';
    const orderNo = order.orderNumber ? `DZ-${String(order.orderNumber).padStart(3, '0')}` : 'DZ-—';
    const balance = Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0));

    const html = `<!doctype html><html><body style="margin:0;background:#f5f7f6;font-family:Arial,sans-serif;color:#172033">
      <div style="max-width:680px;margin:30px auto;background:#fff;border:1px solid #dfe7e2;border-radius:18px;overflow:hidden">
        <div style="padding:24px;background:#075B3A;color:#fff">
          <div style="font-size:12px;letter-spacing:1.5px;font-weight:700;text-transform:uppercase">${isReady ? '🎉 Order Ready for Pickup' : (isStatusUpdate ? 'Order Status Update' : 'Order Confirmation')}</div>
          <h1 style="margin:7px 0 4px;font-size:26px">${escapeHtml(shop.shopName || 'Tailor Shop')}</h1>
          <div style="font-size:13px;opacity:.9">${escapeHtml(shop.address || '')}${shop.city ? ` · ${escapeHtml(shop.city)}` : ''}</div>
          <div style="font-size:13px;margin-top:4px">Mobile: ${escapeHtml(shop.mobile || shop.phone || '')}</div>
        </div>
        <div style="padding:24px">
          <p style="margin-top:0">Dear <strong>${escapeHtml(customer.name || 'Customer')}</strong>, ${isReady ? 'good news! Your order is stitched and ready for pickup.' : (isStatusUpdate ? 'the status of your order has been updated.' : 'your order has been successfully recorded.')}</p>
          <div style="background:#f1f8f4;border:1px solid #b7dfc7;border-radius:14px;padding:18px;margin:18px 0">
            <div style="font-size:11px;color:#64748b;font-weight:700;text-transform:uppercase">Order / Token No.</div>
            <div style="font-size:28px;font-weight:800;color:#075B3A;margin:3px 0 14px">${escapeHtml(orderNo)}</div>
            <table style="width:100%;border-collapse:collapse;font-size:14px">
              <tr><td style="padding:7px 0;color:#64748b">Customer</td><td style="padding:7px 0;font-weight:700;text-align:right">${escapeHtml(customer.name)}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Garment</td><td style="padding:7px 0;font-weight:700;text-align:right">${escapeHtml(order.garment)}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Fabric</td><td style="padding:7px 0;font-weight:700;text-align:right">${escapeHtml(order.fabric || 'Customer Fabric')}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Delivery Due</td><td style="padding:7px 0;font-weight:700;text-align:right">${escapeHtml(order.dueDate)}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Status</td><td style="padding:7px 0;font-weight:700;text-align:right">${escapeHtml(order.status || 'Pending')}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Total Bill</td><td style="padding:7px 0;font-weight:700;text-align:right">Rs. ${Number(order.totalAmount || 0).toLocaleString()}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Advance Paid</td><td style="padding:7px 0;font-weight:700;text-align:right">Rs. ${Number(order.paidAmount || 0).toLocaleString()}</td></tr>
              <tr><td style="padding:7px 0;color:#64748b">Balance</td><td style="padding:7px 0;font-weight:700;text-align:right">Rs. ${balance.toLocaleString()}</td></tr>
            </table>
          </div>
          <p style="font-size:13px;color:#64748b">Please keep your order number <strong>${escapeHtml(orderNo)}</strong> for future reference and order tracking.</p>
          <div style="border-top:1px solid #e2e8f0;padding-top:16px;margin-top:22px;font-size:12px;color:#64748b">
            <strong style="color:#172033">${escapeHtml(shop.shopName || 'Tailor Shop')}</strong><br/>
            ${escapeHtml(shop.address || '')}${shop.city ? `, ${escapeHtml(shop.city)}` : ''}<br/>
            Mobile: ${escapeHtml(shop.mobile || shop.phone || '')}
          </div>
        </div>
      </div>
    </body></html>`;

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          email: from,
          name: shop.shopName || 'DARZZY',
        },
        to: [{ email }],
        subject: isReady
          ? `🎉 Order Ready for Pickup (${orderNo}) from ${shop.shopName || 'Tailor Shop'}`
          : `${orderNo} — ${isStatusUpdate ? `Order Status: ${order.status || 'Updated'}` : 'Order Confirmation'} from ${shop.shopName || 'Tailor Shop'}`,
        htmlContent: html,
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data?.message || data?.code || 'Brevo could not send the email.');

    return new Response(JSON.stringify({ ok: true, id: data?.id || null }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('send-order-notification error:', error);
    return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : 'Email sending failed.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});


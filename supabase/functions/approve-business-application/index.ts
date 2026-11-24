import { withSupabase } from 'npm:@supabase/server@^1'

async function deriveKey(secret: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(secret)
  )

  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  )
}

async function decryptPassword(
  ciphertextB64: string,
  ivB64: string,
  secret: string
) {
  const fromB64 = (value: string) =>
    Uint8Array.from(atob(value), (c) => c.charCodeAt(0))

  const key = await deriveKey(secret)

  const plain = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: fromB64(ivB64),
    },
    key,
    fromB64(ciphertextB64)
  )

  return new TextDecoder().decode(plain)
}

export default {
  fetch: withSupabase(
    { auth: 'user' },
    async (req, ctx) => {
      try {
        const admin = ctx.supabaseAdmin
        const adminUser = ctx.userClaims

        if (!adminUser?.id) {
          return Response.json(
            { error: 'Unauthorized: user identity not found.' },
            { status: 401 }
          )
        }

        // --------------------------------------------------
        // 1. Confirm Super Admin
        // --------------------------------------------------
        const { data: adminProfile, error: profileError } =
          await admin
            .from('profiles')
            .select('role, account_status')
            .eq('id', adminUser.id)
            .single()

        if (profileError || !adminProfile) {
          return Response.json(
            { error: 'Super Admin profile not found.' },
            { status: 403 }
          )
        }

        if (adminProfile.role !== 'super_admin') {
          return Response.json(
            { error: 'Super Admin only.' },
            { status: 403 }
          )
        }

        if (adminProfile.account_status !== 'active') {
          return Response.json(
            { error: 'Super Admin account is not active.' },
            { status: 403 }
          )
        }

        // --------------------------------------------------
        // 2. Read request
        // --------------------------------------------------
        const body = await req.json()

        const applicationId = body?.application_id
        const fallbackPassword = body?.password

        if (!applicationId) {
          return Response.json(
            { error: 'application_id is required.' },
            { status: 400 }
          )
        }

        // --------------------------------------------------
        // 3. Get application
        // --------------------------------------------------
        const { data: app, error: appError } =
          await admin
            .from('business_applications')
            .select('*')
            .eq('id', applicationId)
            .single()

        if (appError || !app) {
          return Response.json(
            {
              error:
                appError?.message ||
                'Application not found.',
            },
            { status: 404 }
          )
        }

        if (app.status !== 'pending') {
          return Response.json(
            {
              error:
                `Application is already ${app.status}.`,
            },
            { status: 409 }
          )
        }

        if (!app.email) {
          return Response.json(
            { error: 'Application has no email address.' },
            { status: 400 }
          )
        }

        // --------------------------------------------------
        // 4. Get password
        // --------------------------------------------------
        let password: string

        const secretKeysRaw =
          Deno.env.get('SUPABASE_SECRET_KEYS')

        let serviceKey =
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

        if (!serviceKey && secretKeysRaw) {
          try {
            const secretKeys = JSON.parse(secretKeysRaw)
            serviceKey = secretKeys.default
          } catch {
            // handled below
          }
        }

        if (
          app.password_ciphertext &&
          app.password_iv
        ) {
          if (!serviceKey) {
            return Response.json(
              {
                error:
                  'Server secret key is not configured.',
              },
              { status: 500 }
            )
          }

          password = await decryptPassword(
            app.password_ciphertext,
            app.password_iv,
            serviceKey
          )
        } else if (
          typeof fallbackPassword === 'string' &&
          fallbackPassword.length >= 8
        ) {
          password = fallbackPassword
        } else {
          return Response.json(
            {
              error:
                'This older request has no stored password. Provide an 8+ character password.',
            },
            { status: 400 }
          )
        }

        // --------------------------------------------------
        // 5. Create Auth account
        // --------------------------------------------------
        const {
          data: created,
          error: createError,
        } =
          await admin.auth.admin.createUser({
            email: app.email,
            password,
            email_confirm: true,
            user_metadata: {
              display_name: app.owner_name,
              phone: app.phone,
            },
          })

        if (createError || !created?.user) {
          return Response.json(
            {
              error:
                createError?.message ||
                'Unable to create login account.',
            },
            { status: 400 }
          )
        }

        const userId = created.user.id

        // --------------------------------------------------
        // 6. Update profile
        // --------------------------------------------------
        const { error: newProfileError } =
          await admin
            .from('profiles')
            .update({
              role: 'business_owner',
              account_status: 'active',
              display_name: app.owner_name,
              phone: app.phone,
            })
            .eq('id', userId)

        if (newProfileError) {
          await admin.auth.admin.deleteUser(userId)

          return Response.json(
            { error: newProfileError.message },
            { status: 400 }
          )
        }

        // --------------------------------------------------
        // 7. Create business
        // --------------------------------------------------
        const {
          data: business,
          error: businessError,
        } =
          await admin
            .from('businesses')
            .insert({
              owner_id: userId,
              account_status: 'active',
              shop_name: app.shop_name || '',
              owner_name: app.owner_name,
              profile_picture_url:
                app.logo_data_url || null,
              business_logo_url:
                app.logo_data_url || null,
              phone: app.phone,
              email: app.email,
              shop_address:
                app.shop_address || null,
              city: app.city || null,
              public_profile: false,
            })
            .select('id')
            .single()

        if (businessError || !business) {
          await admin.auth.admin.deleteUser(userId)

          return Response.json(
            {
              error:
                businessError?.message ||
                'Unable to create business record.',
            },
            { status: 400 }
          )
        }

        // --------------------------------------------------
        // 8. Approve application
        // --------------------------------------------------
        await admin
          .from('business_applications')
          .update({
            status: 'approved',
            reviewed_by: adminUser.id,
            reviewed_at: new Date().toISOString(),
            admin_notes:
              'Approved and login account created.',
          })
          .eq('id', applicationId)

        // --------------------------------------------------
        // 9. Activity log
        // --------------------------------------------------
        await admin
          .from('admin_activity_logs')
          .insert({
            admin_id: adminUser.id,
            target_user_id: userId,
            action:
              'application_approved_account_created',
            details: {
              application_id: applicationId,
              business_id: business.id,
              email: app.email,
            },
          })

        // --------------------------------------------------
        // 10. Remove temporary encrypted password
        // --------------------------------------------------
        await admin
          .from('business_applications')
          .update({
            password_ciphertext: null,
            password_iv: null,
          })
          .eq('id', applicationId)

        return Response.json({
          success: true,
          user_id: userId,
          business_id: business.id,
        })
      } catch (error) {
        console.error(
          'Approval function error:',
          error
        )

        return Response.json(
          {
            error:
              error instanceof Error
                ? error.message
                : 'Unexpected error.',
          },
          { status: 500 }
        )
      }
    }
  ),
}

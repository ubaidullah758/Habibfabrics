-- DARZZY: check public signup requests
select id, shop_name, owner_name, phone, email, city, status, created_at, reviewed_at
from public.business_applications
order by created_at desc;

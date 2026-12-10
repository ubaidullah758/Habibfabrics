import { TailoringOrder, WorkshopProfile, Customer, CustomerMeasurementRecord, OrderStatus } from '../types';
import { getCleanDigits } from './pakistanPhone';

export function formatWhatsAppPhone(phone: string): string {
  const digits = getCleanDigits(phone);
  if (!digits) return '';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return '92' + digits.slice(1);
  if (digits.length === 10) return '92' + digits;
  return digits;
}

export function openWhatsAppLink(phone: string, text: string) {
  const formattedPhone = formatWhatsAppPhone(phone);
  const encoded = encodeURIComponent(text);
  // Using api.whatsapp.com directly prevents WhatsApp Web's 302 redirect from corrupting UTF-8 characters
  const url = formattedPhone
    ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encoded}`
    : `https://api.whatsapp.com/send?text=${encoded}`;
  window.open(url, '_blank');
}

export function getTrackOrderUrl(
  trackingNum?: string | number,
  shop?: Partial<WorkshopProfile>,
  orderId?: string
): string {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const rawOrder = trackingNum ? String(trackingNum).replace(/^(HF|DZ)-/i, '').trim() : '';
  const params: string[] = ['tab=track-order'];
  if (rawOrder) params.push(`order=${encodeURIComponent(rawOrder)}`);
  if (orderId && String(orderId).trim() !== rawOrder) {
    params.push(`oid=${encodeURIComponent(String(orderId).trim())}`);
  }
  if (shop?.businessId) {
    params.push(`shop=${encodeURIComponent(String(shop.businessId))}`);
  }

  return `${baseUrl}/?${params.join('&')}`;
}

/**
 * Returns a tailored WhatsApp message based on the specific order status.
 * Uses 100% web-safe, standard formatting to prevent question-mark diamond symbols.
 */
export function generateStatusWhatsAppMessage(
  order: Partial<TailoringOrder>,
  customerName?: string,
  shop?: Partial<WorkshopProfile>
): string {
  const shopName = shop?.shopName || 'HABIB FABRICS & TAILORING SHOP';
  const orderNo = order.orderNumber 
    ? `HF-${String(order.orderNumber).padStart(3, '0')}` 
    : (order.id ? `HF-${(order.id.replace(/\D/g, '').slice(-3) || '001').padStart(3, '0')}` : 'HF-001');
  const remaining = Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0));
  const status = order.status || 'Pending';
  const name = customerName || order.customerName || 'Valued Customer';

  let statusHeadline = '';
  let statusDetail = '';

  switch (status) {
    case 'Cutting':
      statusHeadline = '✂️ *ORDER STATUS: CUTTING (کٹنگ)*';
      statusDetail = 'Aapke order ki cutting ka amal shuru ho chuka hai.';
      break;
    case 'In Progress':
      statusHeadline = '🧵 *ORDER STATUS: IN PROGRESS (سلائی جاری ہے)*';
      statusDetail = 'Aapka jora silai ke marhale mein hai aur scheduled time par tayar kiya ja raha hai.';
      break;
    case 'Ready':
      statusHeadline = '✨ *KHUSHKHABRI: ORDER READY (تیار ہے)*';
      statusDetail = 'Aapka order mukammal tayar ho chuka hai. Baraye meharbani shop tashreef la kar receive farma lein.';
      break;
    case 'Completed':
      statusHeadline = '✅ *ORDER DELIVERED (ڈیلیور ہو گیا)*';
      statusDetail = 'Aapka order deliver ho chuka hai. Hamari service ka intikhab karne ka dili shukriya!';
      break;
    case 'Pending':
    default:
      statusHeadline = '📋 *ORDER BOOKING CONFIRMATION (آرڈر بکنگ)*';
      statusDetail = 'Aapka order kamyabi se book kar liya gaya hai.';
      break;
  }

  const trackingNum = order.orderNumber ? String(order.orderNumber) : '';

  return `*Assalam-o-Alaikum ${name}!* 👋\n\n` +
    `${statusHeadline}\n` +
    `${statusDetail}\n\n` +
    `📋 *ORDER DETAILS:*\n` +
    `• *Order No:* ${orderNo}\n` +
    `• *Garment:* ${order.garment || 'Custom Stitching'}\n` +
    `• *Status:* *${status}*\n` +
    `• *Delivery Date:* ${order.dueDate || 'As scheduled'}\n\n` +
    `💳 *PAYMENT DETAILS:*\n` +
    `• Total Amount: *Rs. ${Number(order.totalAmount || 0).toLocaleString()}*\n` +
    `• Advance Paid: *Rs. ${Number(order.paidAmount || 0).toLocaleString()}*\n` +
    `• Balance Due: *Rs. ${remaining.toLocaleString()}*\n\n` +
    `🔍 *Track Order Online:*\n` +
    `${getTrackOrderUrl(trackingNum || orderNo, shop)}\n\n` +
    `Shukriya!\n` +
    `*${shopName}*\n` +
    `${shop?.mobile || shop?.phone ? `📞 Contact: ${shop.mobile || shop.phone}\n` : ''}` +
    `${shop?.address ? `📍 Address: ${shop.address}${shop.city ? `, ${shop.city}` : ''}` : ''}`;
}

/**
 * Generates full tailored slip receipt message for WhatsApp.
 * Uses 100% web-safe formatting to ensure clean display on all devices.
 */
export function generateSlipWhatsAppMessage(
  order: Partial<TailoringOrder> | null,
  customer: Partial<Customer> | null,
  shop?: Partial<WorkshopProfile>,
  _measurement?: CustomerMeasurementRecord | null
): string {
  const shopName = shop?.shopName || 'HABIB FABRICS & TAILORING SHOP';
  const orderNo = order?.orderNumber 
    ? `HF-${String(order.orderNumber).padStart(3, '0')}` 
    : (order?.id ? `HF-${(order.id.replace(/\D/g, '').slice(-3) || '001').padStart(3, '0')}` : 'HF-001');
  const total = Number(order?.totalAmount || 0);
  const paid = Number(order?.paidAmount || 0);
  const balance = Math.max(0, total - paid);
  const name = customer?.name || order?.customerName || 'Valued Customer';
  const trackingNum = order?.orderNumber ? String(order.orderNumber) : (order?.id ? String(order.id) : '');

  return `*Assalam-o-Alaikum ${name}!* 👋\n\n` +
    `*${shopName}* ki taraf se aapki digital order slip:\n\n` +
    `📋 *ORDER DETAILS:*\n` +
    `• *Order No:* ${orderNo}\n` +
    `• *Garment:* ${order?.garment || 'Custom Stitching'}\n` +
    `• *Fabric:* ${order?.fabric || 'Customer Fabric'}\n` +
    `• *Booking Date:* ${order?.date || 'Today'}\n` +
    `• *Delivery Date:* ${order?.dueDate || 'As promised'}\n` +
    `• *Status:* *${order?.status || 'Pending'}*\n\n` +
    `💳 *PAYMENT DETAILS:*\n` +
    `• Total Amount: *Rs. ${total.toLocaleString()}*\n` +
    `• Advance Paid: *Rs. ${paid.toLocaleString()}*\n` +
    `• Balance Due: *Rs. ${balance.toLocaleString()}*\n\n` +
    `🔍 *Track Order Online:*\n` +
    `${getTrackOrderUrl(trackingNum || orderNo, shop, order?.id)}\n\n` +
    `Shukriya!\n` +
    `*${shopName}*\n` +
    `${shop?.mobile || shop?.phone ? `📞 Contact: ${shop.mobile || shop.phone}\n` : ''}` +
    `${shop?.address ? `📍 Address: ${shop.address}${shop.city ? `, ${shop.city}` : ''}` : ''}`;
}

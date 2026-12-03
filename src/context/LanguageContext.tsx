import React, { createContext, useContext, useState, useEffect } from 'react';
import { savePrintLanguage } from '../utils/printSettings';

export type Language = 'en' | 'ur' | 'roman' | 'bilingual';

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
  tr: (en: string, ur: string, roman?: string) => string;
  isUrdu: boolean;
  isRoman: boolean;
  isRTL: boolean;
}

export const translations: Record<string, { en: string; ur: string; roman: string }> = {
  // Navigation & Main Tabs
  'nav.dashboard': { en: 'Dashboard', ur: 'ڈیش بورڈ', roman: 'Dashboard' },
  'nav.customers': { en: 'Customers', ur: 'کسٹمرز رجسٹر', roman: 'Customer Register' },
  'nav.orders': { en: 'Orders', ur: 'سلائی آرڈرز', roman: 'Silai Orders' },
  'nav.trackOrder': { en: 'Track Order', ur: 'آرڈر ٹریکنگ', roman: 'Order Tracking' },
  'nav.measurements': { en: 'Measurements', ur: 'ناپ و پیمائش', roman: 'Naap o Paimaish' },
  'nav.payments': { en: 'Payments', ur: 'ادائیگیاں و کھاتہ', roman: 'Khata o Payments' },
  'nav.reports': { en: 'Reports', ur: 'رپورٹس و حساب', roman: 'Reports o Hisaab' },
  'nav.inventory': { en: 'Inventory & POS', ur: 'انوینٹری اور کاؤنٹر سیل', roman: 'Inventory o Counter Sale' },
  'nav.findTailors': { en: 'Find Tailors', ur: 'درزی اور کاریگر تلاش', roman: 'Tailor Talash Karein' },
  'nav.settings': { en: 'Settings', ur: 'سیٹنگز و ترتیبات', roman: 'Settings o Tartibaat' },
  'nav.superAdmin': { en: 'Super Admin', ur: 'سپر ایڈمن پینل', roman: 'Super Admin Panel' },

  // Top Header & Global Search
  'header.searchPlaceholder': { en: 'Search customer name or 03XX mobile number... (Ctrl + K)', ur: 'کسٹمر کا نام یا 03XX موبائل نمبر تلاش کریں... (Ctrl + K)', roman: 'Customer ka naam ya 03XX mobile number talash karein... (Ctrl + K)' },
  'header.quickOrder': { en: '+ Quick Order', ur: '+ فوری آرڈر', roman: '+ Fauri Order' },
  'header.addCustomer': { en: '+ Add Customer', ur: '+ نیا کسٹمر', roman: '+ Naya Customer' },
  'header.notifications': { en: 'Notifications', ur: 'اطلاعات و نوٹیفیکیشنز', roman: 'Notifications' },
  'header.noNotifications': { en: 'No new notifications', ur: 'کوئی نئی اطلاع نہیں ہے', roman: 'Koi nayi notification nahi hai' },
  'header.markAllRead': { en: 'Mark all as read', ur: 'سب پڑھا ہوا نشان لگائیں', roman: 'Sab parha hua mark karein' },
  'header.viewProfile': { en: 'Workshop Profile', ur: 'دکان / ورکشاپ پروفائل', roman: 'Workshop Profile' },
  'header.changePassword': { en: 'Change Password', ur: 'پاس ورڈ تبدیل کریں', roman: 'Password Tabdeel Karein' },
  'header.logout': { en: 'Sign Out / Logout', ur: 'لاگ آؤٹ کریں', roman: 'Log Out Karein' },
  'header.offlineMode': { en: 'Offline Mode Active', ur: 'آف لائن موڈ ایکٹو ہے', roman: 'Offline Mode Active Hai' },
  'header.onlineMode': { en: 'Cloud Connected', ur: 'کلاؤڈ سے منسلک ہے', roman: 'Cloud Connected' },
  'header.language': { en: 'Language', ur: 'زبان', roman: 'Zuban' },
  'pwa.install': { en: 'Install App', ur: 'ایپ انسٹال کریں', roman: 'App Install Karein' },
  'pwa.bannerText': { en: 'Install DARZZY App on your Mobile & Computer for 1-click faster work and offline access.', ur: 'بغیر انٹرنیٹ اور تیز رفتار کام کے لیے DARZZY ایپ اپنے موبائل یا کمپیوٹر پر انسٹال کریں۔', roman: 'Baghair internet aur taiz tareen kaam k liye DARZZY app apne mobile ya computer par install karein.' },

  // Dashboard Controls, Branch & Period Selectors
  'dash.branch': { en: 'Branch', ur: 'برانچ', roman: 'Branch' },
  'dash.allBranches': { en: 'All Branches', ur: 'تمام برانچز', roman: 'Tamam Branches' },
  'dash.period': { en: 'Period', ur: 'مدت', roman: 'Muddath' },
  'dash.today': { en: 'Today', ur: 'آج', roman: 'Aaj' },
  'dash.week': { en: 'This Week', ur: 'اس ہفتے', roman: 'Is Hafte' },
  'dash.month': { en: 'This Month', ur: 'اس مہینے', roman: 'Is Mahine' },
  'dash.allTime': { en: 'All Time', ur: 'مکمل ریکارڈ', roman: 'Mukammal Record' },
  'dash.welcome': { en: 'Welcome', ur: 'خوش آمدید', roman: 'Khush Amdeed' },
  'dash.subtitle': { en: 'Manage your tailoring business simply and efficiently.', ur: 'اپنے سلائی کے کاروبار کو آسانی اور مہارت سے سنبھالیں۔', roman: 'Apne silai karobar ko asaani aur maharat se sanbhalein.' },
  'dash.activeOrders': { en: 'Total Orders', ur: 'کل آرڈرز', roman: 'Kul Orders' },
  'dash.pendingFitting': { en: 'Pending Orders', ur: 'پینڈنگ آرڈرز', roman: 'Pending Orders' },
  'dash.pendingOrders': { en: 'Pending Orders', ur: 'پینڈنگ آرڈرز', roman: 'Pending Orders' },
  'dash.readyDeliver': { en: 'Ready for Delivery', ur: 'تیار سوٹ (ڈیلیوری کے لیے)', roman: 'Tayyar Suit (Delivery k liye)' },
  'dash.totalRevenue': { en: 'Total Revenue', ur: 'کل آمدنی', roman: 'Kul Aamdani' },
  'dash.totalIncome': { en: 'Total Income', ur: 'کل آمدنی', roman: 'Kul Aamdani' },
  'dash.totalCustomers': { en: 'Total Customers', ur: 'کل کسٹمرز', roman: 'Kul Customers' },
  'dash.repeatPatrons': { en: 'Repeat Customers', ur: 'دوبارہ آنے والے کسٹمرز', roman: 'Dobara Aanay Walay Customers' },
  'dash.ordersOverview': { en: 'Orders Overview', ur: 'آرڈرز کا جائزہ و گراف', roman: 'Orders Ka Jaiza' },
  'dash.orderStatus': { en: 'Orders Status', ur: 'آرڈرز کی صورتحال', roman: 'Orders Ki Soorat-e-Haal' },
  'dash.quickActions': { en: 'Quick Actions', ur: 'فوری اقدامات', roman: 'Fauri Iqdamaat' },
  'dash.recentCustomers': { en: 'Recent Customers', ur: 'حالیہ کسٹمرز', roman: 'Haliya Customers' },
  'dash.recentOrders': { en: 'Recent Orders', ur: 'حالیہ آرڈرز', roman: 'Haliya Orders' },
  'dash.viewAll': { en: 'View All', ur: 'سب دیکھیں', roman: 'Sab Dekhein' },
  'dash.noOrders': { en: 'No orders recorded yet.', ur: 'ابھی تک کوئی آرڈر درج نہیں ہوا۔', roman: 'Abhi tak koi order darj nahi hua.' },
  'dash.last7Days': { en: 'Last 7 Days', ur: 'گزشتہ 7 دن', roman: 'Pichlay 7 Din' },
  'dash.last30Days': { en: 'Last 30 Days', ur: 'گزشتہ 30 دن', roman: 'Pichlay 30 Din' },
  'dash.completed': { en: 'Completed', ur: 'مکمل شدہ', roman: 'Mukammal' },
  'dash.pending': { en: 'Pending', ur: 'زیر التواء', roman: 'Pending' },
  'dash.inProgress': { en: 'In Progress', ur: 'سلائی جاری', roman: 'Silai Jari' },
  'dash.urgent': { en: 'Urgent', ur: 'ارجنٹ', roman: 'Urgent' },
  'dash.recordPayment': { en: 'Record Payment', ur: 'ادائیگی درج کریں', roman: 'Payment Darj Karein' },
  'dash.measurements': { en: 'Measurements', ur: 'ناپ کا ریکارڈ', roman: 'Naap Ka Record' },
  'dash.trackOrder': { en: 'Track Order', ur: 'آرڈر ٹریک کریں', roman: 'Order Track Karein' },
  'dash.viewReports': { en: 'View Reports', ur: 'رپورٹس دیکھیں', roman: 'Reports Dekhein' },
  'dash.newOrder': { en: 'New Order', ur: 'نیا آرڈر بنائیں', roman: 'Naya Order Banayein' },
  'dash.addCustomer': { en: 'Add Customer', ur: 'نیا کسٹمر شامل کریں', roman: 'Naya Customer Shamil Karein' },

  // Payments & Billing View
  'payments.title': { en: 'Payments & Billing', ur: 'ادائیگیاں اور کھاتہ', roman: 'Payments aur Khata' },
  'payments.subtitle': { en: 'Track customer advance deposits, invoice balances, and cash-in-hand.', ur: 'کسٹمرز کے ایڈوانس، بقایا جات، رسیدیں اور نقد رقم کا مکمل کھاتہ۔', roman: 'Customers k advance, baqaya jaat, raseedein aur naqad raqam ka mukammal hisaab.' },
  'payments.recordNew': { en: 'Record New Payment', ur: 'نئی ادائیگی درج کریں', roman: '+ Nayi Payment Darj Karein' },
  'payments.totalCollected': { en: 'Total Collected', ur: 'کل وصول شدہ رقم', roman: 'Kul Wasooli' },
  'payments.avgTransaction': { en: 'Average Transaction', ur: 'اوسط ادائیگی', roman: 'Ausat Payment' },
  'payments.verifiedReceipts': { en: 'Verified Receipts', ur: 'تصدیق شدہ رسیدیں', roman: 'Tasdeeq Shuda Raseedein' },
  'payments.searchPlaceholder': { en: 'Search payments by receipt #, customer, mobile, or order ref...', ur: 'رسید نمبر، کسٹمر، موبائل نمبر یا آرڈر ریفرنس سے تلاش کریں...', roman: 'Receipt #, customer, mobile ya order ref se talash karein...' },
  'payments.transactionsLogged': { en: 'transactions logged', ur: 'ادائیگیاں درج ہوئیں', roman: 'payments darj huin' },
  'payments.perRecordedDeposit': { en: 'Per recorded deposit', ur: 'فی کسٹمر اوسط ڈپازٹ', roman: 'Fi customer ausat deposit' },
  'payments.digitalAudit': { en: '100% digital audit trail', ur: '100٪ ڈیجیٹل کلاؤڈ تصدیق', roman: '100% digital cloud tasdeeq' },
  'payments.all': { en: 'All', ur: 'تمام', roman: 'Tamam' },
  'payments.cash': { en: 'Cash', ur: 'نقد (کیش)', roman: 'Cash (Naqad)' },
  'payments.easyPaisa': { en: 'EasyPaisa', ur: 'ایزی پیسہ', roman: 'EasyPaisa' },
  'payments.jazzCash': { en: 'JazzCash', ur: 'جاز کیش', roman: 'JazzCash' },
  'payments.bank': { en: 'Bank Transfer', ur: 'بینک ٹرانسفر', roman: 'Bank Transfer' },
  'payments.receiptNo': { en: '# Receipt', ur: 'رسید نمبر', roman: 'Receipt #' },
  'payments.orderRef': { en: 'Order Ref', ur: 'آرڈر نمبر', roman: 'Order Ref' },
  'payments.customer': { en: 'Customer', ur: 'کسٹمر', roman: 'Customer' },
  'payments.dateTime': { en: 'Date & Time', ur: 'تاریخ و وقت', roman: 'Tareekh o Waqt' },
  'payments.method': { en: 'Method', ur: 'طریقہ ادائیگی', roman: 'Tariqa' },
  'payments.amountPaid': { en: 'Amount Paid', ur: 'ادا شدہ رقم', roman: 'Ada Shuda Raqam' },
  'payments.remarks': { en: 'Remarks', ur: 'تفصیل / نوٹ', roman: 'Tafseel / Note' },
  'payments.action': { en: 'Action', ur: 'عمل', roman: 'Action' },
  'payments.noPayments': { en: 'No payments found matching your filter.', ur: 'کوئی ادائیگی ریکارڈ نہیں ملی۔', roman: 'Koi payment record nahi mila.' },

  // Customer Management View
  'cust.title': { en: 'Customer Khata & Register', ur: 'کسٹمرز کھاتہ و رجسٹر', roman: 'Customer Khata o Register' },
  'cust.subtitle': { en: 'All customer size profiles, mobile search, and measurement histories.', ur: 'کسٹمرز کے ناپ کا ریکارڈ، 03XX موبائل کھاتہ اور آرڈرز کی تاریخ۔', roman: 'Customers k naap ka record, 03XX mobile khata aur orders ki tareekh.' },
  'cust.add': { en: 'Add Customer', ur: 'نیا کسٹمر شامل کریں', roman: '+ Naya Customer Shamil Karein' },
  'cust.smartRegister': { en: 'Smart Register Import', ur: 'رجسٹر سے امپورٹ', roman: 'Register Se Import Karein' },
  'cust.searchPlaceholder': { en: 'Search by name or 03XX mobile number...', ur: 'کسٹمر کا نام یا 03XX موبائل نمبر لکھیں...', roman: 'Customer ka naam ya 03XX mobile number likhein...' },
  'cust.total': { en: 'Total Clients', ur: 'کل کسٹمرز', roman: 'Kul Customers' },
  'cust.sortRecent': { en: 'Recent Visits', ur: 'حالیہ آمد', roman: 'Haliya Aamad' },
  'cust.sortOrders': { en: 'Most Orders', ur: 'زیادہ آرڈرز', roman: 'Zyada Orders' },
  'cust.sortName': { en: 'Name (A-Z)', ur: 'نام (الف تا ے)', roman: 'Naam (A-Z)' },
  'cust.orderHistory': { en: 'Order History', ur: 'آرڈرز کی ہسٹری', roman: 'Orders Ki History' },
  'cust.measurements': { en: 'Measurements', ur: 'ناپ کا ریکارڈ', roman: 'Naap Ka Record' },
  'cust.newOrder': { en: 'New Order', ur: 'نیا آرڈر', roman: 'Naya Order' },
  'cust.editProfile': { en: 'Edit Profile', ur: 'پروفائل میں ترمیم', roman: 'Profile Edit Karein' },
  'cust.delete': { en: 'Delete', ur: 'حذف کریں', roman: 'Delete Karein' },

  // Orders Management View
  'orders.title': { en: 'Tailoring Orders', ur: 'سلائی کے آرڈرز', roman: 'Silai K Orders' },
  'orders.subtitle': { en: 'Manage customer stitching orders, track work progress, and record delivery dates.', ur: 'کسٹمرز کے سوٹ، کٹنگ، سلائی اور ڈیلیوری کی تاریخیں سنبھالیں۔', roman: 'Customers k suit, cutting, silai aur delivery ki tareekhein sanbhalein.' },
  'orders.create': { en: 'Create New Order', ur: 'نیا آرڈر بنائیں', roman: '+ Naya Order Banayein' },
  'orders.searchPlaceholder': { en: 'Search orders by order #, customer name, mobile...', ur: 'آرڈر نمبر، کسٹمر کا نام یا موبائل نمبر تلاش کریں...', roman: 'Order #, customer naam ya mobile number talash karein...' },
  'orders.filterAll': { en: 'All Orders', ur: 'تمام آرڈرز', roman: 'Tamam Orders' },
  'orders.filterPending': { en: 'Pending', ur: 'زیر تکمیل', roman: 'Pending Orders' },
  'orders.filterCompleted': { en: 'Completed', ur: 'مکمل شدہ', roman: 'Mukammal Orders' },
  'orders.filterUrgent': { en: 'Urgent', ur: 'ارجنٹ', roman: 'Urgent Orders' },
  'orders.orderNumber': { en: 'Order #', ur: 'آرڈر نمبر', roman: 'Order #' },
  'orders.customer': { en: 'Customer', ur: 'کسٹمر', roman: 'Customer' },
  'orders.item': { en: 'Garment / Item', ur: 'لباس / سوٹ', roman: 'Suit / Garment' },
  'orders.deliveryDate': { en: 'Delivery Date', ur: 'ڈیلیوری کی تاریخ', roman: 'Delivery Date' },
  'orders.advance': { en: 'Advance', ur: 'ایڈوانس', roman: 'Advance' },
  'orders.balance': { en: 'Balance', ur: 'بقایا رقم', roman: 'Baqaya' },
  'orders.total': { en: 'Total', ur: 'کل رقم', roman: 'Kul Raqam' },
  'orders.newOrder': { en: 'New Order', ur: 'نیا آرڈر', roman: 'Naya Order' },
  'orders.all': { en: 'All', ur: 'تمام', roman: 'Tamam' },
  'orders.pending': { en: 'Pending', ur: 'زیر التواء', roman: 'Pending' },
  'orders.cutting': { en: 'Cutting', ur: 'کٹنگ', roman: 'Cutting' },
  'orders.inProgress': { en: 'In Progress', ur: 'سلائی جاری', roman: 'Silai Jari' },
  'orders.ready': { en: 'Ready', ur: 'تیار ہے', roman: 'Tayyar' },
  'orders.completed': { en: 'Completed', ur: 'مکمل / ڈیلیور', roman: 'Mukammal' },
  'orders.due': { en: 'Due', ur: 'واپسی تاریخ', roman: 'Wapsi' },
  'orders.totalBill': { en: 'Total Bill', ur: 'کل بل', roman: 'Kul Bill' },
  'orders.paidInFull': { en: 'Paid in Full', ur: 'مکمل ادا شدہ', roman: 'Mukammal Ada' },
  'orders.paid': { en: 'Paid', ur: 'ادا شدہ', roman: 'Ada' },
  'orders.whatsapp': { en: 'WhatsApp', ur: 'واٹس ایپ', roman: 'WhatsApp' },
  'orders.payBtn': { en: '+ Pay', ur: '+ ادائیگی', roman: '+ Pay' },
  'orders.noOrdersMatch': { en: 'No orders found matching your search.', ur: 'کوئی آرڈر نہیں ملا۔', roman: 'Koi order nahi mila.' },

  // Customer Profile & Form Modal
  'cust.backToDir': { en: 'Back to Directory', ur: 'کسٹمرز کی فہرست پر واپس', roman: 'Wapas' },
  'cust.lastVisit': { en: 'Last visit', ur: 'آخری آمد', roman: 'Aakhri Aamad' },
  'cust.profile': { en: 'Profile', ur: 'پروفائل', roman: 'Profile' },
  'cust.notes': { en: 'Notes', ur: 'نوٹس', roman: 'Notes' },
  'cust.orders': { en: 'Orders', ur: 'آرڈرز', roman: 'Orders' },
  'cust.payments': { en: 'Payments', ur: 'ادائیگیاں', roman: 'Payments' },
  'cust.history': { en: 'History', ur: 'ہسٹری', roman: 'History' },
  'cust.quickOrder': { en: 'Quick Order', ur: 'نیا آرڈر', roman: 'Naya Order' },
  'cust.registerNew': { en: 'Register New Customer', ur: 'نیا کسٹمر رجسٹر کریں', roman: 'Naya Customer Register Karein' },
  'cust.editCustomer': { en: 'Edit Customer Details', ur: 'کسٹمر کی تفصیلات تبدیل کریں', roman: 'Customer Ki Tafseel Badlein' },
  'cust.mobileNumber': { en: 'Mobile Number', ur: 'موبائل نمبر', roman: 'Mobile Number' },
  'cust.fullName': { en: 'Customer Full Name', ur: 'کسٹمر کا پورا نام', roman: 'Customer Ka Poora Naam' },
  'cust.genderTitle': { en: 'Gender / Title', ur: 'جنس / کیٹیگری', roman: 'Category' },
  'cust.male': { en: 'Gentleman / Male', ur: 'جنٹس / مردانہ', roman: 'Gents' },
  'cust.female': { en: 'Lady / Female', ur: 'لیڈیز / زنانہ', roman: 'Ladies' },
  'cust.other': { en: 'Other', ur: 'دیگر', roman: 'Deegar' },
  'cust.emailOpt': { en: 'Email Address (Optional)', ur: 'ای میل (اختیاری)', roman: 'Email (Ikhtiyari)' },
  'cust.cityArea': { en: 'City / Area', ur: 'شہر / علاقہ', roman: 'Shehar / Ilaqa' },
  'cust.addressOpt': { en: 'Address / Location (Optional)', ur: 'پتہ / لوکیشن (اختیاری)', roman: 'Pata (Ikhtiyari)' },
  'cust.initialNote': { en: 'Initial Customer Note (Optional)', ur: 'ابتدائی نوٹ (اختیاری)', roman: 'Note (Ikhtiyari)' },
  'cust.registerBtn': { en: 'Register Customer', ur: 'کسٹمر محفوظ کریں', roman: 'Customer Save Karein' },
  'cust.noMatchTitle': { en: 'No matching customers found', ur: 'کوئی کسٹمر نہیں ملا', roman: 'Koi customer nahi mila' },

  // Measurements View & Habib Fabrics Specs
  'measure.title': { en: 'Measurement Book & Specs', ur: 'ناپ کا ڈیجیٹل رجسٹر', roman: 'Naap Ka Digital Register' },
  'measure.subtitle': { en: 'Digital body measurements & tailoring size specifications.', ur: 'قمیض شلوار، کرتا، واسکٹ اور سوٹ کی مکمل ناپ اور سلائی تفصیلات۔', roman: 'Shalwar Kameez, Kurta, Waistcoat aur suit k naap.' },
  'measure.selectCustomer': { en: 'Select customer to view or edit measurements', ur: 'ناپ دیکھنے یا نیا ناپ درج کرنے کے لیے کسٹمر منتخب کریں', roman: 'Naap dekhne ya naya naap darj karne k liye customer muntakhib karein' },
  'measure.saveMeasurement': { en: 'Save Measurements', ur: 'ناپ محفوظ کریں', roman: 'Naap Mehfooz Karein' },
  'measure.updateMeasurement': { en: 'Update Measurements', ur: 'ناپ اپڈیٹ کریں', roman: 'Naap Update Karein' },
  'measure.printSlip': { en: 'Print Slip', ur: 'سلپ پرنٹ کریں', roman: 'Slip Print Karein' },
  'measure.unit': { en: 'Unit', ur: 'پیمائش یونٹ', roman: 'Unit' },
  'measure.notSet': { en: 'Not Set', ur: 'درج نہیں', roman: 'Darj Nahi' },
  'measure.history': { en: 'Measurement History', ur: 'پرانے ناپ کا ریکارڈ', roman: 'Purane Naap' },
  'measure.restore': { en: 'Restore', ur: 'بحال کریں', roman: 'Bahal Karein' },

  // Reports View
  'reports.title': { en: 'Business Reports & Analytics', ur: 'کاروباری و مالیاتی رپورٹس', roman: 'Karobari o Maliyati Reports' },
  'reports.subtitle': { en: 'View your workshop performance by month, year, or all time.', ur: 'مہینے، سال یا مکمل ریکارڈ کے مطابق ورکشاپ کی کارکردگی دیکھیں۔', roman: 'Mahine, saal ya mukammal record k mutabiq workshop ki karkardagi dekhein.' },
  'reports.totalIncome': { en: 'Total Stitching Income', ur: 'سلائی کی کل آمدنی', roman: 'Silai Ki Kul Aamdani' },
  'reports.totalExpenses': { en: 'Total Expenses', ur: 'ورکشاپ کے کل اخراجات', roman: 'Workshop K Kul Ikhrajat' },
  'reports.netProfit': { en: 'Net Profit', ur: 'خالص منافع', roman: 'Khalis Munafa' },
  'reports.addExpense': { en: 'Add Expense', ur: 'نیا خرچہ درج کریں', roman: '+ Naya Kharcha Darj Karein' },
  'reports.revenueReceived': { en: 'Revenue Received', ur: 'وصول شدہ آمدنی', roman: 'Wasool Shuda Aamdani' },
  'reports.ordersValue': { en: 'Booked Orders Value', ur: 'بک شدہ آرڈرز کی مالیت', roman: 'Booked Orders Ki Maliyat' },
  'reports.pendingBalances': { en: 'Pending Customer Balances', ur: 'کسٹمرز کے بقایا جات', roman: 'Customers K Baqaya Jaat' },
  'reports.ordersBreakdown': { en: 'Orders (Active / Done)', ur: 'آرڈرز (جاری / مکمل)', roman: 'Orders (Jari / Mukammal)' },
  'reports.month': { en: 'Month', ur: 'مہینہ', roman: 'Mahina' },
  'reports.ordersCount': { en: 'Orders Count', ur: 'آرڈرز کی تعداد', roman: 'Orders Ki Tadaad' },
  'reports.collectedRevenue': { en: 'Collected Revenue', ur: 'وصول شدہ رقم', roman: 'Wasool Shuda Raqam' },

  // Inventory View
  'inventory.title': { en: 'Inventory & POS', ur: 'انوینٹری اور کاؤنٹر سیل (POS)', roman: 'Inventory o Counter Sale' },
  'inventory.subtitle': { en: 'Retail fabric, ready-made clothing, and daily sales counter.', ur: 'کپڑا، سلے سلائے سوٹ، دھاگہ بکرم اور کاؤنٹر سیل۔', roman: 'Kapra, ready-made suits, dhaga bukram aur counter sale.' },
  'inventory.addItem': { en: 'Add Item to Catalog', ur: 'نیا آئٹم شامل کریں', roman: '+ Naya Item Shamil Karein' },
  'inventory.posSale': { en: 'Open POS Sale Counter', ur: 'کاؤنٹر سیل (POS) کھولیں', roman: 'Counter Sale (POS) Kholein' },

  // Track Order View
  'track.title': { en: 'Customer Order Tracking Portal', ur: 'آن لائن آرڈر ٹریکنگ پورٹل', roman: 'Online Order Tracking Portal' },
  'track.subtitle': { en: 'Track live stitching progress, cutting status, and ready-for-pickup dates.', ur: 'اپنے آرڈر کی کٹنگ، سلائی اور تیاری کی لائیو صورتحال دیکھیں۔', roman: 'Apne order ki cutting, silai aur tayari ki live soorat-e-haal dekhein.' },
  'track.enterOrderNumber': { en: 'Enter Order # or Mobile Number', ur: 'آرڈر نمبر یا موبائل نمبر درج کریں', roman: 'Order # ya mobile number darj karein' },
  'track.checkStatus': { en: 'Check Status', ur: 'سٹیٹس معلوم کریں', roman: 'Status Maloom Karein' },

  // Common Actions & Form Buttons
  'action.save': { en: 'Save', ur: 'محفوظ کریں', roman: 'Mehfooz Karein' },
  'action.saveChanges': { en: 'Save Changes', ur: 'تبدیلیاں محفوظ کریں', roman: 'Tabdeeliyan Mehfooz Karein' },
  'action.cancel': { en: 'Cancel', ur: 'منسوخ کریں', roman: 'Cancel Karein' },
  'action.delete': { en: 'Delete', ur: 'حذف کریں', roman: 'Delete Karein' },
  'action.edit': { en: 'Edit', ur: 'ترمیم کریں', roman: 'Edit Karein' },
  'action.print': { en: 'Print Slip', ur: 'رسید پرنٹ کریں', roman: 'Slip Print Karein' },
  'action.download': { en: 'Download', ur: 'ڈاؤن لوڈ کریں', roman: 'Download Karein' },
  'action.upload': { en: 'Upload', ur: 'اپلوڈ کریں', roman: 'Upload Karein' },
  'action.search': { en: 'Search', ur: 'تلاش کریں', roman: 'Talash Karein' },
  'action.filter': { en: 'Filter', ur: 'فلٹر', roman: 'Filter' },
  'action.close': { en: 'Close', ur: 'بند کریں', roman: 'Band Karein' },
  'action.confirm': { en: 'Confirm', ur: 'تصدیق کریں', roman: 'Tasdeeq Karein' },
  'action.addNew': { en: '+ Add New', ur: '+ نیا شامل کریں', roman: '+ Naya Shamil Karein' },
  'action.back': { en: 'Back', ur: 'واپس', roman: 'Wapas' },

  // Settings & Plan
  'settings.title': { en: 'Settings', ur: 'سیٹنگز و ترتیبات', roman: 'Settings o Tartibaat' },
  'settings.businessProfile': { en: 'Business Profile', ur: 'دکان و بزنس پروفائل', roman: 'Dukan o Business Profile' },
  'settings.branches': { en: 'Branches & Outlets', ur: 'دکان کی برانچز', roman: 'Branches o Outlets' },
  'settings.subscriptionPlan': { en: 'Subscription & Plan', ur: 'سبسکرپشن اور پلان', roman: 'Subscription o Plan' },
  'settings.accountSettings': { en: 'Account Settings', ur: 'اکاؤنٹ سیٹنگز', roman: 'Account Settings' },
  'settings.tailoringPref': { en: 'Tailoring Preferences', ur: 'سلائی کی ترجیحات', roman: 'Silai Ki Tarjeehat' },
  'settings.printTemplates': { en: 'Print Slip Templates', ur: 'رسید کے ٹیمپلیٹس', roman: 'Slip Templates' },
  'settings.backupData': { en: 'Data & Cloud Backup', ur: 'ڈیٹا اور کلاؤڈ بیک اپ', roman: 'Data o Cloud Backup' },
  'settings.notifications': { en: 'Notifications', ur: 'اطلاعات و الرٹس', roman: 'Notifications o Alerts' },
  'settings.digitalShop': { en: 'Digital Shop', ur: 'ڈیجیٹل شاپ پروفائل', roman: 'Digital Shop Profile' },
  'settings.staffTeam': { en: 'Staff & Team', ur: 'کاریگر اور اسٹاف', roman: 'Karigar o Staff' },
  'settings.languageDisplay': { en: 'Language & Display', ur: 'زبان اور ڈسپلے', roman: 'Zuban o Display' },
  'settings.interfaceLanguage': { en: 'Interface Language', ur: 'سسٹم کی زبان', roman: 'System Ki Zuban' },
  'settings.currency': { en: 'Currency', ur: 'کرنسی', roman: 'Currency' },
  'settings.backupGuide': { en: 'Automatic Real-Time Cloud Backup is Active.', ur: 'ریئل ٹائم کلاؤڈ آٹو بیک اپ 100٪ ایکٹو ہے۔', roman: 'Real-Time Cloud Auto Backup 100% Active Hai.' }
};

const getActiveAccountLangKey = (): string => {
  try {
    const raw = localStorage.getItem('darzzy_active_session_v4');
    if (raw) {
      const s = JSON.parse(raw);
      const bId = s.businessId || s.currentBusinessId;
      if (bId) return `habib_fabrics_lang_${bId}`;
    }
  } catch {}
  return 'habib_fabrics_lang_guest';
};

const getStoredLanguageForCurrentAccount = (): Language => {
  try {
    const key = getActiveAccountLangKey();
    const saved = localStorage.getItem(key) as Language | null;
    if (saved === 'ur' || saved === 'en' || saved === 'roman') return saved;
    if (saved === 'bilingual') return 'roman';
  } catch {}
  return 'en';
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key: string, fallback?: string) => fallback || key,
  tr: (en: string) => en,
  isUrdu: false,
  isRoman: false,
  isRTL: false,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => getStoredLanguageForCurrentAccount());

  const isUrdu = language === 'ur';
  const isRoman = language === 'roman' || language === 'bilingual';
  const isRTL = language === 'ur';

  const setLanguage = (newLang: Language) => {
    const cleanLang = newLang === 'bilingual' ? 'roman' : newLang;
    setLanguageState(cleanLang);
    try {
      const key = getActiveAccountLangKey();
      localStorage.setItem(key, cleanLang);
      savePrintLanguage(cleanLang === 'ur' ? 'urdu' : 'english');
    } catch {}
  };

  // Sync language when account switches or active session changes
  useEffect(() => {
    const syncCurrentAccountLanguage = () => {
      const currentLang = getStoredLanguageForCurrentAccount();
      setLanguageState(currentLang);
    };

    syncCurrentAccountLanguage();
    window.addEventListener('storage', syncCurrentAccountLanguage);
    window.addEventListener('darzzy_session_changed', syncCurrentAccountLanguage);

    return () => {
      window.removeEventListener('storage', syncCurrentAccountLanguage);
      window.removeEventListener('darzzy_session_changed', syncCurrentAccountLanguage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'ur' ? 'ur' : 'en';
    if (language === 'ur') {
      document.body.classList.add('lang-urdu');
      document.body.classList.remove('lang-roman');
    } else if (language === 'roman' || language === 'bilingual') {
      document.body.classList.remove('lang-urdu');
      document.body.classList.add('lang-roman');
    } else {
      document.body.classList.remove('lang-urdu');
      document.body.classList.remove('lang-roman');
    }
  }, [language]);

  const t = (key: string, fallback?: string): string => {
    const entry = translations[key];
    if (!entry) return fallback || key;
    if (language === 'ur') return entry.ur;
    if (language === 'roman' || language === 'bilingual') return entry.roman;
    return entry.en;
  };

  const tr = (en: string, ur: string, roman?: string): string => {
    if (language === 'ur') return ur;
    if (language === 'roman' || language === 'bilingual') return roman || en;
    return en;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, tr, isUrdu, isRoman, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

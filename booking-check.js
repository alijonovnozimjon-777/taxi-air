// =====================================================================
// BOOKING-CHECK.JS — zayavka formalari uchun umumiy tekshiruvlar
// =====================================================================
// index.html (mehmon formasi) va member.html (kabinet formasi) ishlatadi.
// Funksiyalar xato kalitini qaytaradi ('badDate', 'pastDate', ...) yoki
// hammasi joyida bo'lsa null. Matnlar BOOKING_CHECK_TEXT ichida, 5 tilda.
// =====================================================================

const BOOKING_PAST_GRACE_MIN = 60; // samolyoti hozirgina qo'ngan mijoz uchun: shuncha daqiqa oldingi vaqt ham qabul qilinadi
const BOOKING_MAX_DAYS_AHEAD = 365; // bundan uzoq sana deyarli har doim yozishdagi xato

const BOOKING_CHECK_TEXT = {
  uz: {
    badDate: "Bunday sana yo'q. Kun/oy/yil ko'rinishida yozing, masalan 25/03/2027.",
    badTime: "Vaqt noto'g'ri. Soat:daqiqa ko'rinishida yozing, masalan 14:30.",
    pastDate: "Bu sana va vaqt o'tib ketgan (Toshkent vaqti bilan).",
    farDate: "Sana juda uzoq. Bir yil ichidagi sanani kiriting.",
    badPhone: "Telefon raqami noto'g'ri. Masalan: +998 90 123 45 67."
  },
  en: {
    badDate: "This date does not exist. Use day/month/year, for example 25/03/2027.",
    badTime: "The time is not valid. Use hours:minutes, for example 14:30.",
    pastDate: "This date and time have already passed (Tashkent time).",
    farDate: "This date is too far ahead. Please choose a date within one year.",
    badPhone: "The phone number is not valid. Include the country code, for example +998 90 123 45 67."
  },
  tr: {
    badDate: "Böyle bir tarih yok. Gün/ay/yıl olarak yazın, örneğin 25/03/2027.",
    badTime: "Saat geçersiz. Saat:dakika olarak yazın, örneğin 14:30.",
    pastDate: "Bu tarih ve saat geçmişte kaldı (Taşkent saati).",
    farDate: "Bu tarih çok ileride. Lütfen bir yıl içindeki bir tarihi girin.",
    badPhone: "Telefon numarası geçersiz. Ülke koduyla yazın, örneğin +998 90 123 45 67."
  },
  ru: {
    badDate: "Такой даты нет. Введите день/месяц/год, например 25/03/2027.",
    badTime: "Неверное время. Введите часы:минуты, например 14:30.",
    pastDate: "Эти дата и время уже прошли (по ташкентскому времени).",
    farDate: "Слишком далёкая дата. Укажите дату в пределах года.",
    badPhone: "Неверный номер телефона. Укажите его с кодом страны, например +998 90 123 45 67."
  },
  ar: {
    badDate: "هذا التاريخ غير موجود. اكتبه بصيغة يوم/شهر/سنة، مثل 25/03/2027.",
    badTime: "الوقت غير صحيح. اكتبه بصيغة ساعة:دقيقة، مثل 14:30.",
    pastDate: "هذا التاريخ والوقت قد مضيا (بتوقيت طشقند).",
    farDate: "التاريخ بعيد جدًا. يرجى اختيار تاريخ خلال سنة.",
    badPhone: "رقم الهاتف غير صحيح. اكتبه مع رمز الدولة، مثل +998 90 123 45 67."
  }
};

// Safar vaqti doim Toshkent vaqti (UTC+5) deb olinadi, mijozning qurilmasi qaysi mintaqada bo'lmasin.
function checkBookingDateTime(dateStr, timeStr, now = Date.now()) {
  const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateStr);
  if (!d) return 'badDate';
  const day = Number(d[1]), month = Number(d[2]), year = Number(d[3]);
  // 31/02 kabi sanani Date o'zi keyingi oyga surib yuboradi — shundan bilib olamiz.
  const real = new Date(Date.UTC(year, month - 1, day));
  if (real.getUTCFullYear() !== year || real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return 'badDate';

  const t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr);
  if (!t) return 'badTime';

  const pickup = Date.UTC(year, month - 1, day, Number(t[1]) - 5, Number(t[2]));
  if (pickup < now - BOOKING_PAST_GRACE_MIN * 60000) return 'pastDate';
  if (pickup > now + BOOKING_MAX_DAYS_AHEAD * 86400000) return 'farDate';
  return null;
}

// Chet ellik mijozlar ham bor, shuning uchun har qanday davlat raqami o'tadi (8–15 raqam).
function checkBookingPhone(phone) {
  const value = phone.trim().replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x0660);
  if (!/^(\+|00)?[\d\s().-]+$/.test(value)) return 'badPhone';
  const international = /^(\+|00)/.test(value);
  const digits = value.replace(/\D/g, '').replace(/^00/, '');
  if (digits.length > 15) return 'badPhone';
  if (international) {
    if (digits.startsWith('998')) return digits.length === 12 ? null : 'badPhone';
    return digits.length >= 8 ? null : 'badPhone';
  }
  // "+"siz: 9 ta raqam — kodsiz o'zbek raqami (90 123 45 67); 998 bilan boshlansa 12 ta bo'lishi kerak.
  if (digits.length === 9) return null;
  if (digits.startsWith('998')) return digits.length === 12 ? null : 'badPhone';
  return digits.length >= 10 ? null : 'badPhone';
}

// Formani tekshiradi: xato bo'lsa o'sha maydon yonida va statusEl'da ko'rsatadi, false qaytaradi.
function validateBookingForm({ dateEl, timeEl, phoneEl, statusEl, statusClass, lang }) {
  const dateError = checkBookingDateTime(dateEl.value, timeEl.value);
  const phoneError = dateError ? null : checkBookingPhone(phoneEl.value);
  const error = dateError || phoneError;
  if (!error) return true;

  const text = (BOOKING_CHECK_TEXT[lang] || BOOKING_CHECK_TEXT.uz)[error];
  const field = phoneError ? phoneEl : (error === 'badTime' ? timeEl : dateEl);
  statusEl.textContent = '⚠️ ' + text;
  statusEl.className = statusClass + ' error';

  // Brauzer maydonni o'zi ekranga olib keladi va xabarni yonida chiqaradi.
  // Mijoz istalgan maydonni tuzatsa, belgi olinadi — aks holda forma qayta yuborilmaydi.
  field.setCustomValidity(text);
  field.reportValidity();
  field.form.addEventListener('input', () => field.setCustomValidity(''), { once: true });
  return false;
}

// Zayavkani operatorlar ishlaydigan app'ga (app.taxiairport.uz) ham yuboradi. U yerda operator tekshiradi.
// Asosiy nusxa Firestore'da qoladi: app javob bermasa mijozga xato ko'rsatilmaydi, faqat yana ikki marta urinib ko'radi.
// Yo'nalish tilga bog'liq matn bo'lgani uchun ro'yxatdagi o'rni bilan yuboriladi. Bir xil zayavkani app takrorlamaydi.
const APP_ORDER_URL = 'https://app.taxiairport.uz/api/site';
function sendToApp(payload, { directionEl, signEl }) {
  const body = JSON.stringify({ ...payload, dir: directionEl.selectedIndex === 1 ? 'to' : 'from', sign: signEl.selectedIndex === 1 });
  const attempt = (left) => fetch(APP_ORDER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true })
    .then((r) => { if (r.status >= 500) throw new Error('HTTP ' + r.status); })
    .catch(() => { if (left > 0) setTimeout(() => attempt(left - 1), 5000); });
  attempt(2);
}

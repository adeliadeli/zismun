/* =====================================================================
   ZIS MUN — ДАННЫЕ САЙТА
   Здесь живут даты, ссылки, цены, комитеты и контакты.
   Меняйте значения в кавычках — больше ничего трогать не нужно.
   Тексты (названия, описания, переводы) лежат в js/i18n.js.
   Не храните здесь пароли и личные данные: репозиторий открытый.
   ===================================================================== */

window.ZISMUN_DATA = {

  /* ---------- ВРЕМЯ ----------
     Все даты считаются по времени Астаны (UTC+5).
     Если часовой пояс изменится — поменяйте utcOffset. */
  utcOffset: "+05:00",
  deadlineTime: "23:59:59",   // дедлайны заканчиваются в 23:59 (UTC+5)

  /* ---------- КОНФЕРЕНЦИЯ ---------- */
  event: {
    startsAt: "2027-02-06T09:00:00+05:00",  // от этой даты идёт главный отсчёт
    endsAt:   "2027-02-07T23:59:59+05:00",  // после неё сайт пишет «конференция завершилась»
    startDate: "2027-02-06",                // для подписи дат на сайте
    endDate:   "2027-02-07"
  },

  /* ---------- РЕГИСТРАЦИЯ ----------
     url      — ссылка на Google Форму. Пусто ("") = «Скоро откроется».
     deadline — последний день регистрации (ГГГГ-ММ-ДД), до 23:59.
                Пусто ("") = дедлайн ещё не объявлен, отсчёта нет.     */
  registration: [
    {
      id: "volunteers",
      url: "https://docs.google.com/forms/d/e/1FAIpQLScBol6-7iEZboRMOmv0Xhv1Q1cUIPuXqFvBAdRXzdwYaZa0Cw/viewform?usp=header",
      deadline: "2026-12-20"
    },
    {
      id: "delegatesOffline",
      url: "https://docs.google.com/forms/d/e/1FAIpQLSeCerYQcep4HpEs58ogI50fcAFQ2T_G6ZnCUUMshpsAh_ULZg/viewform?usp=dialog",
      deadline: "2027-01-29"
    },
    {
      id: "delegatesOnline",
      url: "https://docs.google.com/forms/d/e/1FAIpQLSf0qQtXhweCk9VmJfKAC0vMwqSQ1Cuxg3FTrY6CyJQS6wzFTw/viewform?usp=dialog",
      deadline: "2027-01-29"
    },
    {
      id: "presidium",
      url: "https://docs.google.com/forms/d/e/1FAIpQLSfqGlGXOu9OPHr8O3rhr09jvPDzd2Souw0ZW3gnyzy47D4aVw/viewform?usp=sharing",
      deadline: "2026-12-31"
    }
  ],

  /* ---------- ВЗНОС ДЕЛЕГАТА (в тенге, KZT) ---------- */
  fees: {
    currency: "KZT",
    offline: {
      regular: 5500,
      student: 3300,                 // цена для учеников Zerdeli School
      studentDiscountPercent: 40,
      studentUntil: "2026-12-31"     // скидка действует до 23:59 этого дня
    },
    online: {
      regular: 500
    }
  },

  /* ---------- КОМИТЕТЫ ----------
     type       — "offline", "online" или "secret"
     agendaLang — язык повестки: "en", "kz" или "ru"
     topic      — повестка В ОРИГИНАЛЕ. Она одинакова на всех языках сайта, не переводится.
     Порядок в списке = порядок на сайте. Названия органов ООН — в i18n.js. */
  committees: [
    { id: "unga",    type: "offline", acronym: "UNGA",     agendaLang: "en",
      topic: "Addressing the Humanitarian and Human Rights Crisis in Afghanistan." },
    { id: "unhrc",   type: "offline", acronym: "UNHRC",    agendaLang: "en",
      topic: "The Human Cost of Fast Fashion: Addressing labor exploitation, unsafe working conditions, and workers rights." },
    { id: "unwomen", type: "offline", acronym: "UN Women", agendaLang: "kz",
      topic: "Әлемдік еңбек нарығындағы ана болуға байланысты мансаптық кедергілерді еңсеру және жұмыс орнындағы теңдікті нығайту." },
    { id: "crisis",  type: "offline", acronym: "CRISIS",   agendaLang: "ru",
      topic: "Чернобыльский кризис 1986 года." },
    { id: "secret",  type: "secret" },
    { id: "ecosoc",  type: "online",  acronym: "ECOSOC",   agendaLang: "en",
      topic: "Addressing the Economic Consequences of International Sanctions on Civilian Populations." },
    { id: "unoosa",  type: "online",  acronym: "UNOOSA",   agendaLang: "kz",
      topic: "Ғарышты Зерттеудегі Халықаралық ынтымақтастықты дамыту және ғарыштық технологиялардың қолжетімділігін қамтамасыз ету." }
  ],

  /* Страницы повесток (committee.html) пока не готовы.
     Когда они появятся, поставьте true — на карточках появятся ссылки. */
  committeePagesReady: false,

  /* ---------- КОНТАКТЫ ----------
     Пустое поле = пункт не показывается на сайте.
     Если все поля пустые — раздел покажет «Скоро появятся».
     Пример: instagram: "https://instagram.com/имя"
             telegram:  "https://t.me/имя"
             email:     "name@example.com"
             phone:     "+77001234567"                                  */
  contacts: {
    instagram: "https://www.instagram.com/zismun.astana",
    telegram: "",
    whatsapp: "",
    email: "",
    phone: "+7 705 312 3020",
    website: "",
    /* Имя и должность владельца телефона (показываются рядом с номером). Пусто = только номер. */
    phoneName: {
      ru: "Мурсалимова Аяжан",
      kz: "Мурсалимова Аяжан",
      en: "Mursalimova Ayazhan"
    }
  }
};

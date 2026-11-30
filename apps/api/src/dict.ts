export const dict = {
  creating_sub: {
    en: 'Creating subscription...',
    ru: 'Создаём подписку...',
  },
  deleting_sub: {
    en: 'Deleting subscription...',
    ru: 'Удаляем подписку...',
  },
  created_sub: {
    en: 'Your subscription has been successfully created',
    ru: 'Подписка была успешно создана',
  },
  deleted_sub: {
    en: 'Your subscription has been successfully deleted',
    ru: 'Подписка была успешно удалена',
  },
  delete_sub_error: {
    en: (url: string) =>
      `Error occurred while deleting. Please send direct message to ${url}`,
    ru: (url: string) => `Ошибка удаления. Напишите в личные сообщения ${url}`,
  },
  costs: {
    en: 'costs',
    ru: 'стоит',
  },
  payment_intro: {
    en: (price: number, currency: string) =>
      `3 days free, then 1 month costs ${price} ${currency}`,
    ru: (price: number, currency: string) =>
      `3 дня бесплатно, после 1 месяц стоит \n${price} ${currency}`,
  },

  free_period: {
    en: '3 days free',
    ru: '3 дня бесплатно',
  },
  payment_through: {
    en: 'Payment through',
    ru: 'Оплата через',
  },
  then: {
    en: 'then',
    ru: 'потом',
  },
  intro: {
    ru: `Для работы с подпиской нужен один из xray\\-клиентов:
⚫️ **happ** — предпочтительнее всего
[Play Market](https://play.google.com/store/apps/details?id=com.happproxy) 
[App Store](https://apps.apple.com/ru/app/happ-proxy-utility-plus/id6746188973) 
[Windows](https://github.com/Happ-proxy/happ-desktop/releases/latest/download/setup-Happ.x64.exe)
[macOS](https://apps.apple.com/ru/app/happ-proxy-utility-plus/id6746188973)
[Сайт](https://www.happ.su/main/)				 
⚫️ **v2RayTun** 
[Play Market](https://play.google.com/store/apps/details?id=com.v2raytun.android&hl=en) 
[App Store](https://apps.apple.com/us/app/v2raytun/id6476628951)
[Windows](https://storage.v2raytun.com/v2RayTun_Setup.exe)
[macOS](https://apps.apple.com/en/app/v2raytun/id6476628951)
[Сайт](https://v2raytun.com/)		
⚫️  или любой другой клиент, поддерживающий subscription\\-ссылки
Алгоритм подключения примерно одинаков во всех приложениях:
1\\. Нажмите на subscription\\-ссылку, она автоматически скопируется в буфер обмена\\. 
2\\. Откройте выбранный клиент и:
 a\\) в **happ** нажмите "Из буфера"
 b\\) в **v2RayTun** нажмите "\\+" → "Импорт из буфера обмена"
3\\. Выберите любой сервер из появившегося списка с заголовком Tesseract VPN\\.
4\\. Нажмите на кнопку для включения VPN\\.
`,
    en: `To use the subscription, you need an Xray client:
⚫️ **happ** — preferred
[Play Market](https://play.google.com/store/apps/details?id=com.happproxy) 
[App Store](https://apps.apple.com/ru/app/happ-proxy-utility-plus/id6746188973) 
[Windows](https://github.com/Happ-proxy/happ-desktop/releases/latest/download/setup-Happ.x64.exe)
[macOS](https://apps.apple.com/ru/app/happ-proxy-utility-plus/id6746188973)
[Official Site](https://www.happ.su/main/)		
⚫️ **v2RayTun** 
[Play Market](https://play.google.com/store/apps/details?id=com.v2raytun.android&hl=en) 
[App Store](https://apps.apple.com/us/app/v2raytun/id6476628951)
[Windows](https://storage.v2raytun.com/v2RayTun_Setup.exe)
[macOS](https://apps.apple.com/en/app/v2raytun/id6476628951)
[Official Site](https://v2raytun.com/)		
⚫️ or any other client that supports subscription links
The setup process is similar in all apps:
1\\. Tap the subscription link — it will be copied to the clipboard automatically\\. 
2\\. Open your Xray client and: 
 a\\) in **happ**, tap "From clipboard"
 b\\) in **v2RayTun**, tap "\\+" → "Import from clipboard"
3\\. Select any server from the list with the Tesseract header\\.
4\\. Turn the VPN on\\.         
        `,
  },
  start: {
    ru: (
      refId: string,
    ) => `/me — для просмотра информации, которая хранится о вас
Ваша реферальная ссылка: https://t.me/tesseract_users_bot?start=${refId}`,
    en: (refId: string) => `/me — to view the information stored about you
Your referral link: https://t.me/tesseract_users_bot?start=${refId}`,
  },
  ref_link: {
    ru: (refId: string) =>
      `Ваша реферальная ссылка: https://t.me/tesseract_users_bot?start=${refId}`,
    en: (refId: string) =>
      `Your referral link: https://t.me/tesseract_users_bot?start=${refId}`,
  },
  no_sub: {
    ru: 'У вас пока нет ключей',
    en: "You don't have subscriptions yet.",
  },
  create_sub: {
    ru: 'Создать ключ',
    en: 'Create subscription',
  },
  delete_sub: {
    ru: 'Удалить ключ',
    en: 'Delete subscription',
  },
  your_link: {
    ru: 'Ваша ссылка. Кликните, чтобы скопировать в буфер обмена',
    en: 'Your link. Tap/click the link to copy it to your clipboard',
  },
  no_payments: {
    ru: (url: string) =>
      `Не обнаружено платежей. Напишите в личные сообщения ${url}`,
    en: (url: string) =>
      `No payments found. Please send a direct message to ${url}`,
  },
  welcome: {
    ru: 'Добро пожаловать в бот тессеракт клуба.',
    en: 'Welcome to the tesseract club bot!',
  },
  hello: {
    ru: 'Здравствуйте',
    en: 'Hello',
  },
  registration: {
    ru: (url: string) => `Нажмите для регистрации в системе`,
    en: (url: string) => `Click on the button to sign up`,
  },
  payments_history: {
    ru: '💸 История платежей',
    en: '💸 Payments history',
  },
  last_payment: {
    ru: '💸 Последний платёж',
    en: '💸 Last payment',
  },
  sign_up: {
    ru: 'Зарегистрироваться',
    en: 'Sign Up',
  },
  keys: {
    ru: '🔑 Ключи',
    en: '🔑 Keys',
  },
  subscription: {
    ru: '🔄 Ключ подписка',
    en: '🔄 Subscription link',
  },
  refLink: {
    ru: '🔗 Реферальная ссылка',
    en: '🔗 Referral link',
  },
  guide: {
    ru: '📖 Гайд',
    en: '📖 Guide',
  },
  prices: {
    ru: '💵 Цены',
    en: '💵 Prices',
  },
  pay: {
    ru: '💳 Оплатить',
    en: '💳 Pay',
  },
  main_menu: {
    ru: 'Главное меню',
    en: 'Main menu',
  },
  createSubError: {
    ru: 'Ошибка во время создания subscription ссылки',
    en: 'Error while creating the subscription link',
  },
  price: {
    ru: 'Стоимость',
    en: 'Price',
  },
  payments_not_found: {
    ru: 'Не найдено платежей для данного пользователя',
    en: 'Payments not found for user',
  },
  referral_payments_not_found: {
    ru: 'Не найдено реферальных платежей для данного пользователя',
    en: 'Referral payments not found for user',
  },
  no_keys: {
    ru: 'Не найдено существующих ключей',
    en: 'No keys found for user',
  },
  get_file: {
    ru: 'Загрузить ключ',
    en: 'Download key',
  },
  payment_yookassa: {
    ru: 'Нажмите на кнопку ниже, чтобы оплатить',
    en: 'Click the button below to pay',
  },
  payment_request: {
    ru: 'Ваша заявка на платёж учтена. Ожидайте подтверждения от администратора.',
    en: 'Your payment request has been accepted. Please wait for confirmation from the administrator.',
  },
  paid: {
    ru: 'Оплачено',
    en: 'Paid',
  },
  click_to_confirm_payment: {
    ru: 'После оплаты нажмите на кнопку "Оплачено"',
    en: 'After payment, click the "Paid" button',
  },
  enter_username: {
    ru: 'Введите username для нового пользователя',
    en: 'Enter username for the new user',
  },
  confirm_payment: {
    ru: 'Подтвердить платёж',
    en: 'Confirm payment',
  },
  wait_for_admin: {
    ru: 'Ожидайте подтверждения администратора',
    en: 'Wait for the administrator to approve your sign up request',
  },
  request_approved: {
    en: 'Your sign up request has been approved by the administrator',
    ru: 'Вы были зарегистрированы в системе',
  },
  payment_processed: {
    en: (amount: number) =>
      `Your payment has been successfully processed. Payment amount: ${amount}`,
    ru: (amount: number) =>
      `Ваш платёж был успешно обработан. Сумма платежа: ${amount}`,
  },
  referral_payment_processed: {
    en: "You've successfully earned a bonus month for referring a user",
    ru: 'Вы успешно получили бонусный месяц за реферального пользователя',
  },
  installation_guide: {
    ru: (link: string) => `Ваша подписка и инструкция по ссылке ${link}`,
    en: (link: string) => `Your subscription and guide here ${link}`,
  },
  expiresAfter: {
    ru: (days: number, isTrial: boolean) =>
      `До окончания ${isTrial ? 'пробного периода' : 'подписки'} осталось дней: ${days}`,
    en: (days: number, isTrial: boolean) =>
      `You have ${days} ${days === 1 ? 'day' : 'days'} until your ${isTrial ? 'trial' : 'subscription'} expires`,
  },
  expired: {
    ru: (
      isTrial: boolean,
    ) => `Уважаемый пользователь! Время ${isTrial ? 'пробного периода' : 'подписки'} истекло. Необходимо продлить подписку здесь @tesseract_users_bot. 
Для подробной информации по ценам нажмите "Цены". 
Если вы не видите меню отправьте боту сообщение /start
При возникновении проблем напишите в ЛС канала тессеракт клуб, либо @whirliswaiting`,
    en: () => `Dear user! Your subscription has expired. Please renew your subscription via @tesseract_users_bot. 
For pricing information, please tap "Prices".		
If you do not see the menu, send  /start to the bot.
If you experience any issues, please send a direct message to the тессеракт клуб channel or contact @whirliswaiting`,
  },
  select_plan: {
    ru: 'Выберите план',
    en: 'Select plan',
  },
  months: {
    ru: 'месяцев',
    en: 'months',
  },
};

export const getPeopleCountMessage = (minCount: number, lang: string) => {
  if (minCount === 1) {
    return lang === 'en' ? '1 person' : '1 человек';
  }
  return lang === 'en'
    ? `${minCount} people`
    : minCount > 1 && minCount < 5
      ? `${minCount} человека`
      : `${minCount} человек`;
};

export const getMonthsCountMessage = (count: number, lang: string) => {
  if (count === 1) {
    return lang === 'en' ? '1 month' : '1 месяц';
  }
  return lang === 'en' ? `${count} months` : `${count} месяцев`;
};

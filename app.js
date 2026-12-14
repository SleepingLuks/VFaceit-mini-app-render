// Глобальная функция: доступна из внешних скриптов и обработчиков Mini App.
var loadMatches = null;

(() => {
      const tg = window.Telegram?.WebApp;
      const apiBase = (window.FACEIT_API_BASE || "").replace(/\/$/, "");
      const $ = (id) => document.getElementById(id);
      // Доступность сайта нужна обработчикам инициализации; объявляем до любых вызовов bootstrap.
      let siteEnabled = true;
      // Состояние matchmaking объявлено централизованно до обработчиков, которые читают его при запуске.
      let matchQueueSnapshot = null;
      let matchOfferSnapshot = null;
      let matchActiveSnapshot = null;
      let matchSearchInFlight = false;
      let matchSearchStartedAt = 0;
      let matchQueueAttemptInFlight = false;
      let siteVetoRequestInFlight = false;
      let siteVetoRenderKey = "";
      let selectedLobbySlot = null;
      let lastPartySyncAt = 0;
      let selectedMatchMode = "1v1";
      // Язык интерфейса: ручной выбор сохраняется, автоматический берётся из Telegram.
      const languageSelect = $("vortex-language");
      const languageStorageKey = "vortex-language";
      const languageOriginals = new WeakMap();
      const languageNames = {ru:"Русский",uk:"Українська",en:"English"};
      const languageText = {
        uk: {
          "Сообщество":"Спільнота","Жалобы":"Скарги","Правила":"Правила","Ещё":"Ще",
          "НАСТРОЙКИ":"НАЛАШТУВАННЯ","Управление профилем":"Керування профілем","Игровой ник, BS ID и аватар":"Ігровий нік, BS ID та аватар",
          "ЯЗЫК ИНТЕРФЕЙСА":"МОВА ІНТЕРФЕЙСУ","Выбери язык VORTEX FACEIT":"Обери мову VORTEX FACEIT","Автоматически":"Автоматично",
          "ПРАВИЛА СОРЕВНОВАНИЙ":"ПРАВИЛА ЗМАГАНЬ","РЕГЛАМЕНТ РЕЙТИНГОВЫХ МАТЧЕЙ BLOCK STRIKE":"РЕГЛАМЕНТ РЕЙТИНГОВИХ МАТЧІВ BLOCK STRIKE",
          "Правила обязательны для всех участников рейтинговых режимов: 1×1, 4×4, 5×5, РЕЗНЯ 1×1 и РЕЗНЯ 2×2. Они защищают честность матчей, рейтинга и сезонных результатов.":"Правила обов’язкові для всіх учасників рейтингових режимів: 1×1, 4×4, 5×5, РІЗАНИНА 1×1 та РІЗАНИНА 2×2. Вони захищають чесність матчів, рейтингу та сезонних результатів.",
          "01 / ДОПУСК И ПОИСК":"01 / ДОПУСК І ПОШУК","Участие в очереди":"Участь у черзі",
          "02 / ЧЕСТНАЯ ИГРА":"02 / ЧЕСНА ГРА","Запрещённое преимущество":"Заборонена перевага",
          "03 / РЕЗУЛЬТАТЫ И СТАТИСТИКА":"03 / РЕЗУЛЬТАТИ ТА СТАТИСТИКА","Подтверждение матча":"Підтвердження матчу",
          "04 / ELO И СЕЗОНЫ":"04 / ELO ТА СЕЗОНИ","Рейтинговая честность":"Чесність рейтингу",
          "05 / ДИСЦИПЛИНАРНЫЕ НАРУШЕНИЯ":"05 / ДИСЦИПЛІНАРНІ ПОРУШЕННЯ","Шкала наказаний":"Шкала покарань",
          "06 / ОРИЕНТИРОВОЧНЫЕ САНКЦИИ":"06 / ОРІЄНТОВНІ САНКЦІЇ","Нарушение → возможное наказание":"Порушення → можливе покарання",
          "07 / ПРОВЕРКА И АПЕЛЛЯЦИЯ":"07 / ПЕРЕВІРКА ТА АПЕЛЯЦІЯ","Права игрока и порядок рассмотрения":"Права гравця та порядок розгляду",
        },
        en: {
          "Сообщество":"Community","Жалобы":"Reports","Правила":"Rules","Ещё":"More",
          "НАСТРОЙКИ":"SETTINGS","Управление профилем":"Manage profile","Игровой ник, BS ID и аватар":"Game nickname, BS ID and avatar",
          "ЯЗЫК ИНТЕРФЕЙСА":"INTERFACE LANGUAGE","Выбери язык VORTEX FACEIT":"Choose your VORTEX FACEIT language","Автоматически":"Automatic",
          "ПРАВИЛА СОРЕВНОВАНИЙ":"COMPETITIVE RULES","РЕГЛАМЕНТ РЕЙТИНГОВЫХ МАТЧЕЙ BLOCK STRIKE":"BLOCK STRIKE RANKED MATCH RULES",
          "Правила обязательны для всех участников рейтинговых режимов: 1×1, 4×4, 5×5, РЕЗНЯ 1×1 и РЕЗНЯ 2×2. Они защищают честность матчей, рейтинга и сезонных результатов.":"These rules apply to all ranked modes: 1v1, 4v4, 5v5, Melee 1v1 and Melee 2v2. They protect fair matches, ratings and seasonal results.",
          "01 / ДОПУСК И ПОИСК":"01 / ACCESS & QUEUE","Участие в очереди":"Queue participation",
          "02 / ЧЕСТНАЯ ИГРА":"02 / FAIR PLAY","Запрещённое преимущество":"Unfair advantages",
          "03 / РЕЗУЛЬТАТЫ И СТАТИСТИКА":"03 / RESULTS & STATS","Подтверждение матча":"Match confirmation",
          "04 / ELO И СЕЗОНЫ":"04 / ELO & SEASONS","Рейтинговая честность":"Rating integrity",
          "05 / ДИСЦИПЛИНАРНЫЕ НАРУШЕНИЯ":"05 / DISCIPLINARY VIOLATIONS","Шкала наказаний":"Penalty scale",
          "06 / ОРИЕНТИРОВОЧНЫЕ САНКЦИИ":"06 / GUIDELINE SANCTIONS","Нарушение → возможное наказание":"Violation → possible penalty",
          "07 / ПРОВЕРКА И АПЕЛЛЯЦИЯ":"07 / REVIEW & APPEALS","Права игрока и порядок рассмотрения":"Player rights and review process",
        }
      };
      // Расширенный словарь основных экранов и динамических состояний.
      Object.assign(languageText.uk, {
        "ТЕХНИЧЕСКИЕ РАБОТЫ":"ТЕХНІЧНІ РОБОТИ","VORTEX FACEIT временно недоступен.":"VORTEX FACEIT тимчасово недоступний.","Попробуйте зайти немного позже.":"Спробуйте зайти трохи пізніше.",
        "Создание профиля":"Створення профілю","ИГРОВОЙ НИК":"ІГРОВИЙ НІК","СОЗДАТЬ ПРОФИЛЬ":"СТВОРИТИ ПРОФІЛЬ","Загрузка профиля":"Завантаження профілю","Подключаем Telegram…":"Підключаємо Telegram…",
        "Матчей":"Матчів","Побед":"Перемог","Поражений":"Поразок","Процент побед":"Відсоток перемог","МОИ РЕЙТИНГИ":"МОЇ РЕЙТИНГИ","Загрузка рейтингов…":"Завантаження рейтингів…",
        "ТВОЙ ИГРОВОЙ DNA":"ТВОЯ ІГРОВА DNA","ТВОЙ АРХЕТИП":"ТВІЙ АРХЕТИП","ОПРЕДЕЛЯЕМ…":"ВИЗНАЧАЄМО…","Анализ игровой истории":"Аналіз ігрової історії","ПОБЕДЫ":"ПЕРЕМОГИ","МАТЧИ":"МАТЧІ","РЕЙТИНГ":"РЕЙТИНГ","ТИТУЛЫ И ДОСТИЖЕНИЯ":"ТИТУЛИ ТА ДОСЯГНЕННЯ","ДОСЬЕ ИГРОКА":"ДОСЬЄ ГРАВЦЯ","Игрок":"Гравець","Статистика игрока появится после первых матчей.":"Статистика гравця з’явиться після перших матчів.","ИГРОВОЙ ПУТЬ":"ІГРОВИЙ ШЛЯХ",
        "ПОИСК МАТЧА":"ПОШУК МАТЧУ","ВЫБЕРИ РЕЖИМ":"ОБЕРИ РЕЖИМ","В ОЧЕРЕДИ · —":"У ЧЕРЗІ · —","РЕЗНЯ · 1×1":"РІЗАНИНА · 1×1","РЕЗНЯ · 2×2":"РІЗАНИНА · 2×2","VORTEX MATCHMAKING · ПОИСК АКТИВЕН":"VORTEX MATCHMAKING · ПОШУК АКТИВНИЙ","НАЙДЕНО ИГРОКОВ":"ЗНАЙДЕНО ГРАВЦІВ","НАЧАТЬ ПОИСК":"ПОЧАТИ ПОШУК","Загрузка…":"Завантаження…","ТВОЯ КОМАНДА":"ТВОЯ КОМАНДА","СИНХРОНИЗАЦИЯ…":"СИНХРОНІЗАЦІЯ…","ПОКИНУТЬ ЛОББИ":"ЗАЛИШИТИ ЛОБІ","ЧАТ ЛОББИ":"ЧАТ ЛОБІ","ОЖИДАНИЕ СОСТАВА":"ОЧІКУВАННЯ СКЛАДУ","Сообщений пока нет. Начни общение.":"Повідомлень поки немає. Почни спілкування.","ОТПРАВИТЬ":"НАДІСЛАТИ","ИГРОВАЯ КОМНАТА СОЗДАНА · ЧАТ ЗАКРЫТ":"ІГРОВУ КІМНАТУ СТВОРЕНО · ЧАТ ЗАКРИТО",
        "ПРИГЛАШЕНИЯ":"ЗАПРОШЕННЯ","Новых приглашений пока нет.":"Нових запрошень поки немає.","ПОСЛЕДНИЕ МАТЧИ":"ОСТАННІ МАТЧІ","ВСЯ ИСТОРИЯ →":"УСЯ ІСТОРІЯ →","Загрузка истории…":"Завантаження історії…","← НАЗАД":"← НАЗАД","ИСТОРИЯ МАТЧЕЙ":"ІСТОРІЯ МАТЧІВ","ОТЧЁТ ПО МАТЧУ":"ЗВІТ ПРО МАТЧ","ОЖИДАНИЕ":"ОЧІКУВАННЯ","ОТПРАВИТЬ СКРИНШОТ":"НАДІСЛАТИ ЗНІМОК ЕКРАНА",
        "ИГРОКИ":"ГРАВЦІ","ДРУЗЬЯ":"ДРУЗІ","ЗАГРУЗКА…":"ЗАВАНТАЖЕННЯ…","Загружаем друзей…":"Завантажуємо друзів…","КЛАНЫ":"КЛАНИ","Загружаем кланы…":"Завантажуємо клани…","ПОИСК ИГРОКА":"ПОШУК ГРАВЦЯ","НИК / BLOCK STRIKE ID":"НІК / BLOCK STRIKE ID","ПРОФИЛЬ ИГРОКА":"ПРОФІЛЬ ГРАВЦЯ","ЗАКРЫТЬ ✕":"ЗАКРИТИ ✕","Загрузка профиля…":"Завантаження профілю…","ЛИДЕРБОРД":"ТАБЛИЦЯ ЛІДЕРІВ","Резня 1×1":"Різанина 1×1","Резня 2×2":"Різанина 2×2","ИТОГИ СЕЗОНА":"ПІДСУМКИ СЕЗОНУ","Чемпионы, ELO, убийства и победы":"Чемпіони, ELO, вбивства та перемоги","ОТКРЫТЬ":"ВІДКРИТИ","Загрузка итогов…":"Завантаження підсумків…","← Игроки":"← Гравці",
        "ЖАЛОБЫ И ПОМОЩЬ":"СКАРГИ ТА ДОПОМОГА","СООБЩИТЬ О БАГЕ":"ПОВІДОМИТИ ПРО ПОМИЛКУ","ЖАЛОБА НА ИГРОКА":"СКАРГА НА ГРАВЦЯ","ИГРОК, НА КОТОРОГО ЖАЛУЕШЬСЯ":"ГРАВЕЦЬ, НА ЯКОГО СКАРЖИШСЯ","НАЙТИ":"ЗНАЙТИ","ТЕМА":"ТЕМА","ПОДРОБНОСТИ":"ПОДРОБИЦІ","ОТПРАВИТЬ ОБРАЩЕНИЕ":"НАДІСЛАТИ ЗВЕРНЕННЯ","МОИ ОБРАЩЕНИЯ":"МОЇ ЗВЕРНЕННЯ","ОБНОВИТЬ":"ОНОВИТИ","Загрузка обращений…":"Завантаження звернень…",
        "УПРАВЛЕНИЕ АДМИНАМИ":"КЕРУВАННЯ АДМІНІСТРАТОРАМИ","ДОБАВИТЬ":"ДОДАТИ","Загрузка списка…":"Завантаження списку…","ВЫДАЧА ELO":"ВИДАЧА ELO","БАНЫ И МУТЫ":"БАНИ ТА МУТИ","ЖАЛОБЫ И ОБРАЩЕНИЯ":"СКАРГИ ТА ЗВЕРНЕННЯ","ОТЧЁТЫ МАТЧЕЙ":"ЗВІТИ МАТЧІВ","ИСТОРИЯ ДЕЙСТВИЙ":"ІСТОРІЯ ДІЙ","Найди игрока для изменения рейтинга.":"Знайди гравця, щоб змінити рейтинг.","ПОДТВЕРДИТЬ ИЗМЕНЕНИЕ":"ПІДТВЕРДИТИ ЗМІНУ",
        "УПРАВЛЕНИЕ НАКАЗАНИЯМИ":"КЕРУВАННЯ ПОКАРАННЯМИ","Найди игрока для выдачи наказания.":"Знайди гравця, щоб застосувати покарання.","ТИП НАКАЗАНИЯ":"ТИП ПОКАРАННЯ","БАН · запрет доступа к сайту":"БАН · заборона доступу до сайту","МУТ · запрет чата и поиска":"МУТ · заборона чату та пошуку","СРОК":"ТРИВАЛІСТЬ","Навсегда":"Назавжди","1 час":"1 година","6 часов":"6 годин","24 часа":"24 години","7 дней":"7 днів","30 дней":"30 днів","90 дней":"90 днів","ПРИЧИНА":"ПРИЧИНА","ВЫДАТЬ НАКАЗАНИЕ":"ЗАСТОСУВАТИ ПОКАРАННЯ","НАКАЗАНИЯ ИГРОКОВ":"ПОКАРАННЯ ГРАВЦІВ","АКТИВНЫЕ":"АКТИВНІ","Активные наказания появятся здесь.":"Тут з’являться активні покарання.",
        "ВСЕ":"УСІ","НОВЫЕ":"НОВІ","В РАБОТЕ":"У РОБОТІ","ЗАКРЫТЫЕ":"ЗАКРИТІ","ОБНОВИТЬ ОБРАЩЕНИЯ":"ОНОВИТИ ЗВЕРНЕННЯ","Обращения появятся здесь.":"Тут з’являться звернення.","ОЖИДАЮТ РЕЗУЛЬТАТА":"ОЧІКУЮТЬ РЕЗУЛЬТАТУ","ВСЕ МАТЧИ":"УСІ МАТЧІ","ОБНОВИТЬ ОТЧЁТЫ":"ОНОВИТИ ЗВІТИ","Нажми «Обновить отчёты».":"Натисни «Оновити звіти».","ОБНОВИТЬ ЖУРНАЛ":"ОНОВИТИ ЖУРНАЛ","Записи административных действий.":"Записи адміністративних дій.",
        "РЕЖИМ АДМИНИСТРАТОРА":"РЕЖИМ АДМІНІСТРАТОРА","Переключить интерфейс в красную тему VORTEX ADMIN":"Перемкнути інтерфейс на червону тему VORTEX ADMIN","ПОДТВЕРЖДЕНИЕ ДЕЙСТВИЯ":"ПІДТВЕРДЖЕННЯ ДІЇ","Введи код ниже, чтобы подтвердить изменение доступа.":"Введи код нижче, щоб підтвердити зміну доступу.","ОТМЕНА":"СКАСУВАТИ","ПОДТВЕРДИТЬ":"ПІДТВЕРДИТИ","ИГРОВОЙ ПРОФИЛЬ":"ІГРОВИЙ ПРОФІЛЬ","НИК BLOCK STRIKE":"НІК BLOCK STRIKE","ИЗМЕНИТЬ":"ЗМІНИТИ","АВАТАР":"АВАТАР","Выбрать файл":"Вибрати файл","СОХРАНИТЬ АВАТАР":"ЗБЕРЕГТИ АВАТАР","УДАЛИТЬ АВАТАР":"ВИДАЛИТИ АВАТАР","Профиль":"Профіль","Матчи":"Матчі","Жалобы":"Скарги","Правила":"Правила","Ещё":"Ще"
      });
      Object.assign(languageText.en, {
        "ТЕХНИЧЕСКИЕ РАБОТЫ":"MAINTENANCE","VORTEX FACEIT временно недоступен.":"VORTEX FACEIT is temporarily unavailable.","Попробуйте зайти немного позже.":"Please try again later.",
        "Создание профиля":"Create profile","ИГРОВОЙ НИК":"IN-GAME NICKNAME","СОЗДАТЬ ПРОФИЛЬ":"CREATE PROFILE","Загрузка профиля":"Loading profile","Подключаем Telegram…":"Connecting to Telegram…",
        "Матчей":"Matches","Побед":"Wins","Поражений":"Losses","Процент побед":"Win rate","МОИ РЕЙТИНГИ":"MY RATINGS","Загрузка рейтингов…":"Loading ratings…","ТВОЙ ИГРОВОЙ DNA":"YOUR GAME DNA","ТВОЙ АРХЕТИП":"YOUR ARCHETYPE","ОПРЕДЕЛЯЕМ…":"ANALYZING…","Анализ игровой истории":"Analyzing match history","ПОБЕДЫ":"WINS","МАТЧИ":"MATCHES","РЕЙТИНГ":"RATING","ТИТУЛЫ И ДОСТИЖЕНИЯ":"TITLES & ACHIEVEMENTS","ДОСЬЕ ИГРОКА":"PLAYER DOSSIER","Игрок":"Player","Статистика игрока появится после первых матчей.":"Player statistics will appear after the first matches.","ИГРОВОЙ ПУТЬ":"PLAYER JOURNEY",
        "ПОИСК МАТЧА":"MATCHMAKING","ВЫБЕРИ РЕЖИМ":"SELECT A MODE","В ОЧЕРЕДИ · —":"IN QUEUE · —","РЕЗНЯ · 1×1":"MELEE · 1×1","РЕЗНЯ · 2×2":"MELEE · 2×2","VORTEX MATCHMAKING · ПОИСК АКТИВЕН":"VORTEX MATCHMAKING · SEARCH ACTIVE","НАЙДЕНО ИГРОКОВ":"PLAYERS FOUND","НАЧАТЬ ПОИСК":"START SEARCH","Загрузка…":"Loading…","ТВОЯ КОМАНДА":"YOUR TEAM","СИНХРОНИЗАЦИЯ…":"SYNCHRONIZING…","ПОКИНУТЬ ЛОББИ":"LEAVE LOBBY","ЧАТ ЛОББИ":"LOBBY CHAT","ОЖИДАНИЕ СОСТАВА":"WAITING FOR PLAYERS","Сообщений пока нет. Начни общение.":"No messages yet. Start chatting.","ОТПРАВИТЬ":"SEND","ПРИГЛАШЕНИЯ":"INVITATIONS","Новых приглашений пока нет.":"No new invitations.","ПОСЛЕДНИЕ МАТЧИ":"RECENT MATCHES","ВСЯ ИСТОРИЯ →":"FULL HISTORY →","Загрузка истории…":"Loading history…","ИСТОРИЯ МАТЧЕЙ":"MATCH HISTORY","ОТЧЁТ ПО МАТЧУ":"MATCH REPORT","ОЖИДАНИЕ":"PENDING","ОТПРАВИТЬ СКРИНШОТ":"UPLOAD SCREENSHOT",
        "ИГРОКИ":"PLAYERS","ДРУЗЬЯ":"FRIENDS","ЗАГРУЗКА…":"LOADING…","Загружаем друзей…":"Loading friends…","КЛАНЫ":"CLANS","Загружаем кланы…":"Loading clans…","ПОИСК ИГРОКА":"FIND PLAYER","НИК / BLOCK STRIKE ID":"NICKNAME / BLOCK STRIKE ID","ПРОФИЛЬ ИГРОКА":"PLAYER PROFILE","ЗАКРЫТЬ ✕":"CLOSE ✕","Загрузка профиля…":"Loading profile…","ЛИДЕРБОРД":"LEADERBOARD","Резня 1×1":"Melee 1×1","Резня 2×2":"Melee 2×2","ИТОГИ СЕЗОНА":"SEASON RESULTS","Чемпионы, ELO, убийства и победы":"Champions, ELO, kills and wins","ОТКРЫТЬ":"OPEN","Загрузка итогов…":"Loading season results…",
        "ЖАЛОБЫ И ПОМОЩЬ":"REPORTS & SUPPORT","СООБЩИТЬ О БАГЕ":"REPORT A BUG","ЖАЛОБА НА ИГРОКА":"REPORT A PLAYER","ИГРОК, НА КОТОРОГО ЖАЛУЕШЬСЯ":"PLAYER YOU ARE REPORTING","НАЙТИ":"FIND","ТЕМА":"SUBJECT","ПОДРОБНОСТИ":"DETAILS","ОТПРАВИТЬ ОБРАЩЕНИЕ":"SUBMIT REPORT","МОИ ОБРАЩЕНИЯ":"MY REPORTS","ОБНОВИТЬ":"REFRESH","Загрузка обращений…":"Loading reports…",
        "УПРАВЛЕНИЕ АДМИНАМИ":"ADMIN MANAGEMENT","ДОБАВИТЬ":"ADD","Загрузка списка…":"Loading list…","ВЫДАЧА ELO":"AWARD ELO","БАНЫ И МУТЫ":"BANS & MUTES","ЖАЛОБЫ И ОБРАЩЕНИЯ":"REPORTS & REQUESTS","ОТЧЁТЫ МАТЧЕЙ":"MATCH REPORTS","ИСТОРИЯ ДЕЙСТВИЙ":"ACTION HISTORY","Найди игрока для изменения рейтинга.":"Find a player to change their rating.","ПОДТВЕРДИТЬ ИЗМЕНЕНИЕ":"CONFIRM CHANGE",
        "УПРАВЛЕНИЕ НАКАЗАНИЯМИ":"SANCTION MANAGEMENT","Найди игрока для выдачи наказания.":"Find a player to issue a sanction.","ТИП НАКАЗАНИЯ":"SANCTION TYPE","БАН · запрет доступа к сайту":"BAN · blocks site access","МУТ · запрет чата и поиска":"MUTE · blocks chat and matchmaking","СРОК":"DURATION","Навсегда":"Permanent","1 час":"1 hour","6 часов":"6 hours","24 часа":"24 hours","7 дней":"7 days","30 дней":"30 days","90 дней":"90 days","ПРИЧИНА":"REASON","ВЫДАТЬ НАКАЗАНИЕ":"ISSUE SANCTION","НАКАЗАНИЯ ИГРОКОВ":"PLAYER SANCTIONS","АКТИВНЫЕ":"ACTIVE","Активные наказания появятся здесь.":"Active sanctions will appear here.",
        "ВСЕ":"ALL","НОВЫЕ":"NEW","В РАБОТЕ":"IN PROGRESS","ЗАКРЫТЫЕ":"CLOSED","ОБНОВИТЬ ОБРАЩЕНИЯ":"REFRESH REPORTS","Обращения появятся здесь.":"Reports will appear here.","ОЖИДАЮТ РЕЗУЛЬТАТА":"AWAITING RESULTS","ВСЕ МАТЧИ":"ALL MATCHES","ОБНОВИТЬ ОТЧЁТЫ":"REFRESH MATCH REPORTS","Нажми «Обновить отчёты».":"Click “Refresh match reports”.","ОБНОВИТЬ ЖУРНАЛ":"REFRESH LOG","Записи административных действий.":"Administrative action records.",
        "РЕЖИМ АДМИНИСТРАТОРА":"ADMIN MODE","Переключить интерфейс в красную тему VORTEX ADMIN":"Switch the interface to the VORTEX ADMIN red theme","ПОДТВЕРЖДЕНИЕ ДЕЙСТВИЯ":"ACTION CONFIRMATION","Введи код ниже, чтобы подтвердить изменение доступа.":"Enter the code below to confirm the access change.","ОТМЕНА":"CANCEL","ПОДТВЕРДИТЬ":"CONFIRM","ИГРОВОЙ ПРОФИЛЬ":"PLAYER PROFILE","НИК BLOCK STRIKE":"BLOCK STRIKE NICKNAME","ИЗМЕНИТЬ":"EDIT","АВАТАР":"AVATAR","Выбрать файл":"Choose file","СОХРАНИТЬ АВАТАР":"SAVE AVATAR","УДАЛИТЬ АВАТАР":"DELETE AVATAR","Профиль":"Profile","Матчи":"Matches","Жалобы":"Reports","Правила":"Rules","Ещё":"More"
      });
      Object.assign(languageText.uk, {
        "СОХРАНИТЬ":"ЗБЕРЕГТИ","ОТМЕНИТЬ":"СКАСУВАТИ","ОТКРЫТЬ":"ВІДКРИТИ","ОБНОВИТЬ":"ОНОВИТИ","ЗАКРЫТЬ":"ЗАКРИТИ","НАЗАД":"НАЗАД","ПРОФИЛЬ":"ПРОФІЛЬ","ДЕЙСТВИЯ С ИГРОКОМ":"ДІЇ З ГРАВЦЕМ",
        "ОТМЕНИТЬ ПОИСК":"СКАСУВАТИ ПОШУК","КОПИРОВАТЬ":"КОПІЮВАТИ","КОПИРОВАНО":"СКОПІЙОВАНО","КОД КОМНАТЫ":"КОД КІМНАТИ","ПАРОЛЬ КОМНАТЫ":"ПАРОЛЬ КІМНАТИ","ПОИСК АКТИВЕН":"ПОШУК АКТИВНИЙ","СИНХРОНИЗАЦИЯ · 3 СЕК":"СИНХРОНІЗАЦІЯ · 3 СЕК",
        "НАЧАЛЬНЫЙ РЕЙТИНГ":"ПОЧАТКОВИЙ РЕЙТИНГ","ПОРАЖЕНИЯ":"ПОРАЗКИ","УБИЙСТВА":"ВБИВСТВА","СМЕРТИ":"СМЕРТІ","СЕЗОННЫЙ РЕЙТИНГ":"СЕЗОННИЙ РЕЙТИНГ","ТВОЯ СТАТИСТИКА":"ТВОЯ СТАТИСТИКА","ВСЕ РЕЖИМЫ":"УСІ РЕЖИМИ",
        "РЕЗУЛЬТАТ МАТЧА":"РЕЗУЛЬТАТ МАТЧУ","ПОДТВЕРДИТЬ РЕЗУЛЬТАТ":"ПІДТВЕРДИТИ РЕЗУЛЬТАТ","ВВЕСТИ K/D И СЧЁТ":"ВВЕСТИ K/D І РАХУНОК","ПРОВЕРИТЬ И ПОДТВЕРДИТЬ РЕЗУЛЬТАТ":"ПЕРЕВІРИТИ Й ПІДТВЕРДИТИ РЕЗУЛЬТАТ","КАРТА":"МАПА","СЧЁТ":"РАХУНОК","РЕЗУЛЬТАТ НЕ УКАЗАН":"РЕЗУЛЬТАТ НЕ ВКАЗАНО","МАТЧ ЗАВЕРШЁН":"МАТЧ ЗАВЕРШЕНО","ПОБЕДА":"ПЕРЕМОГА","ПОРАЖЕНИЕ":"ПОРАЗКА",
        "УРОВЕНЬ":"РІВЕНЬ","ОПЫТ":"ДОСВІД","РАНГ":"РАНГ","ТОП ИГРОКОВ":"ТОП ГРАВЦІВ","СЕЗОННЫЕ НАГРАДЫ":"СЕЗОННІ НАГОРОДИ","ЛУЧШИЕ ИГРОКИ":"НАЙКРАЩІ ГРАВЦІ","УБИЙСТВА ЗА СЕЗОН":"ВБИВСТВА ЗА СЕЗОН",
        "ИГРОВОЙ НИК":"ІГРОВИЙ НІК","ВЫБРАТЬ ФАЙЛ":"ВИБРАТИ ФАЙЛ","УДАЛИТЬ ИЗ ДРУЗЕЙ":"ВИДАЛИТИ З ДРУЗІВ","ОТПРАВИТЬ СООБЩЕНИЕ":"НАДІСЛАТИ ПОВІДОМЛЕННЯ","НАПИСАТЬ":"НАПИСАТИ","СООБЩЕНИЕ":"ПОВІДОМЛЕННЯ","ЧАТ":"ЧАТ","ЗАЯВКИ":"ЗАПИТИ","ПРИГЛАСИТЬ":"ЗАПРОСИТИ","ПРИНЯТЬ":"ПРИЙНЯТИ","ОТКЛОНИТЬ":"ВІДХИЛИТИ",
        "МОЙ КЛАН":"МІЙ КЛАН","УЧАСТНИКИ":"УЧАСНИКИ","СОЗДАТЬ КЛАН":"СТВОРИТИ КЛАН","НАЙТИ КЛАН":"ЗНАЙТИ КЛАН","ТОП КЛАНОВ":"ТОП КЛАНІВ","СОЗДАТЬ ПАТИ":"СТВОРИТИ ГРУПУ","МОЁ ПАТИ":"МОЯ ГРУПА","ПОКИНУТЬ":"ЗАЛИШИТИ",
        "НЕТ ДАННЫХ":"НЕМАЄ ДАНИХ","ПОКА НЕТ ДАННЫХ":"ПОКИ НЕМАЄ ДАНИХ","НЕТ ИГРОКОВ":"НЕМАЄ ГРАВЦІВ","ОШИБКА":"ПОМИЛКА","ПОВТОРИТЬ":"ПОВТОРИТИ","ПОВТОРИТЬ ПОЗЖЕ":"СПРОБУВАТИ ПІЗНІШЕ"
      });
      Object.assign(languageText.en, {
        "СОХРАНИТЬ":"SAVE","ОТМЕНИТЬ":"CANCEL","ОТКРЫТЬ":"OPEN","ОБНОВИТЬ":"REFRESH","ЗАКРЫТЬ":"CLOSE","НАЗАД":"BACK","ПРОФИЛЬ":"PROFILE","ДЕЙСТВИЯ С ИГРОКОМ":"PLAYER ACTIONS",
        "ОТМЕНИТЬ ПОИСК":"CANCEL SEARCH","КОПИРОВАТЬ":"COPY","КОПИРОВАНО":"COPIED","КОД КОМНАТЫ":"ROOM CODE","ПАРОЛЬ КОМНАТЫ":"ROOM PASSWORD","ПОИСК АКТИВЕН":"SEARCH ACTIVE","СИНХРОНИЗАЦИЯ · 3 СЕК":"SYNC · 3 SEC",
        "НАЧАЛЬНЫЙ РЕЙТИНГ":"STARTING RATING","ПОРАЖЕНИЯ":"LOSSES","УБИЙСТВА":"KILLS","СМЕРТИ":"DEATHS","СЕЗОННЫЙ РЕЙТИНГ":"SEASON RATING","ТВОЯ СТАТИСТИКА":"YOUR STATS","ВСЕ РЕЖИМЫ":"ALL MODES",
        "РЕЗУЛЬТАТ МАТЧА":"MATCH RESULT","ПОДТВЕРДИТЬ РЕЗУЛЬТАТ":"CONFIRM RESULT","ВВЕСТИ K/D И СЧЁТ":"ENTER K/D AND SCORE","ПРОВЕРИТЬ И ПОДТВЕРДИТЬ РЕЗУЛЬТАТ":"REVIEW AND CONFIRM RESULT","КАРТА":"MAP","СЧЁТ":"SCORE","РЕЗУЛЬТАТ НЕ УКАЗАН":"RESULT NOT PROVIDED","МАТЧ ЗАВЕРШЁН":"MATCH FINISHED","ПОБЕДА":"VICTORY","ПОРАЖЕНИЕ":"DEFEAT",
        "УРОВЕНЬ":"LEVEL","ОПЫТ":"XP","РАНГ":"RANK","ТОП ИГРОКОВ":"TOP PLAYERS","СЕЗОННЫЕ НАГРАДЫ":"SEASON REWARDS","ЛУЧШИЕ ИГРОКИ":"TOP PLAYERS","УБИЙСТВА ЗА СЕЗОН":"SEASON KILLS",
        "ИГРОВОЙ НИК":"IN-GAME NICKNAME","ВЫБРАТЬ ФАЙЛ":"CHOOSE FILE","УДАЛИТЬ ИЗ ДРУЗЕЙ":"REMOVE FRIEND","ОТПРАВИТЬ СООБЩЕНИЕ":"SEND MESSAGE","НАПИСАТЬ":"MESSAGE","СООБЩЕНИЕ":"MESSAGE","ЧАТ":"CHAT","ЗАЯВКИ":"REQUESTS","ПРИГЛАСИТЬ":"INVITE","ПРИНЯТЬ":"ACCEPT","ОТКЛОНИТЬ":"DECLINE",
        "МОЙ КЛАН":"MY CLAN","УЧАСТНИКИ":"MEMBERS","СОЗДАТЬ КЛАН":"CREATE CLAN","НАЙТИ КЛАН":"FIND CLAN","ТОП КЛАНОВ":"TOP CLANS","СОЗДАТЬ ПАТИ":"CREATE PARTY","МОЁ ПАТИ":"MY PARTY","ПОКИНУТЬ":"LEAVE",
        "НЕТ ДАННЫХ":"NO DATA","ПОКА НЕТ ДАННЫХ":"NO DATA YET","НЕТ ИГРОКОВ":"NO PLAYERS","ОШИБКА":"ERROR","ПОВТОРИТЬ":"RETRY","ПОВТОРИТЬ ПОЗЖЕ":"TRY AGAIN LATER"
      });
      const rulebookTranslations = {
        "Укажи игровой ник и ID из Block Strike. Telegram-аккаунт будет автоматически привязан к твоему профилю VORTEX FACEIT.":["Вкажи ігровий нік та ID з Block Strike. Акаунт Telegram буде автоматично прив’язано до твого профілю VORTEX FACEIT.","Enter your Block Strike nickname and ID. Your Telegram account will be linked to your VORTEX FACEIT profile automatically."],
        "После игры прикрепи TAB-скриншот. Его можно отправить сейчас или позже из истории матча.":["Після гри додай TAB-знімок екрана. Його можна надіслати зараз або пізніше з історії матчу.","After the match, attach a TAB screenshot. You can send it now or later from match history."],
        "Нажми на заголовок, чтобы открыть входящие и исходящие заявки":["Натисни на заголовок, щоб відкрити вхідні та вихідні запити","Tap the heading to view incoming and outgoing requests"],
        "Мой клан и доступные сообщества":["Мій клан і доступні спільноти","My clan and available communities"],
        "Игрок должен использовать только собственный аккаунт и собственный игровой профиль.":["Гравець має використовувати лише власний акаунт і власний ігровий профіль.","Players must use only their own account and game profile."],
        "Запрещено создавать дополнительные аккаунты для обхода ограничений, искусственного подбора соперников или влияния на рейтинг.":["Заборонено створювати додаткові акаунти для обходу обмежень, штучного підбору суперників або впливу на рейтинг.","Creating extra accounts to bypass restrictions, manipulate matchmaking or affect ratings is prohibited."],
        "Нельзя намеренно запускать поиск, если игрок не готов принять и сыграть найденный матч.":["Не можна навмисно запускати пошук, якщо гравець не готовий прийняти та зіграти знайдений матч.","Do not start matchmaking if you are not ready to accept and play the found match."],
        "Запрещено вмешиваться в работу очереди, подбор команд и систему матчмейкинга.":["Заборонено втручатися в роботу черги, підбір команд і систему пошуку матчів.","Interfering with queues, team selection or matchmaking is prohibited."],
        "Запрещены читы, скрипты, модификации и сторонние инструменты, дающие нечестное преимущество.":["Заборонені чити, скрипти, модифікації та сторонні інструменти, що дають нечесну перевагу.","Cheats, scripts, modifications and third-party tools that provide an unfair advantage are prohibited."],
        "Запрещено намеренно использовать ошибки игры или платформы для получения преимущества.":["Заборонено навмисно використовувати помилки гри або платформи для отримання переваги.","Intentionally exploiting game or platform bugs for an advantage is prohibited."],
        "Запрещены договорные матчи, обмен победами и намеренный слив результата.":["Заборонені договірні матчі, обмін перемогами та навмисний програш.","Match-fixing, win trading and intentional throwing are prohibited."],
        "Запрещено подставлять союзников, саботировать команду или намеренно мешать завершению матча.":["Заборонено підставляти союзників, саботувати команду або навмисно заважати завершенню матчу.","Betraying teammates, sabotaging the team or intentionally preventing a match from finishing is prohibited."],
        "Счёт и K/D должны соответствовать фактическому результату игры.":["Рахунок і K/D мають відповідати фактичному результату гри.","The score and K/D must match the actual game result."],
        "Запрещено подделывать скриншоты, статистику, доказательства или подтверждения игроков.":["Заборонено підробляти знімки екрана, статистику, докази або підтвердження гравців.","Falsifying screenshots, statistics, evidence or player confirmations is prohibited."],
        "Если участники указали разные результаты, матч переводится на проверку и не должен считаться подтверждённым до решения.":["Якщо учасники вказали різні результати, матч передається на перевірку й не вважається підтвердженим до ухвалення рішення.","If players submit different results, the match is reviewed and remains unconfirmed until a decision is made."],
        "Администрация вправе запросить дополнительные доказательства и аннулировать подтверждённо недостоверный результат.":["Адміністрація може запросити додаткові докази та анулювати підтверджено недостовірний результат.","Administrators may request additional evidence and void a result proven to be inaccurate."],
        "Каждый режим имеет отдельный рейтинг. Запрещено искусственно повышать или снижать ELO.":["Кожен режим має окремий рейтинг. Заборонено штучно підвищувати або знижувати ELO.","Each mode has a separate rating. Artificially increasing or decreasing ELO is prohibited."],
        "Запрещены бустинг, win-trading, намеренные поражения и использование других игроков для накрутки статистики.":["Заборонені бустинг, обмін перемогами, навмисні поразки та використання інших гравців для накрутки статистики.","Boosting, win trading, intentional losses and using other players to inflate stats are prohibited."],
        "Подтверждённые нечестные матчи могут быть аннулированы, а полученный за них ELO — пересчитан.":["Підтверджені нечесні матчі можуть бути анульовані, а отриманий за них ELO — перерахований.","Confirmed unfair matches may be voided and the ELO earned from them recalculated."],
        "Сезонные результаты фиксируются по правилам соответствующего сезона. Сброс сезона не отменяет дисциплинарные решения.":["Сезонні результати фіксуються за правилами відповідного сезону. Скидання сезону не скасовує дисциплінарні рішення.","Season results follow that season's rules. A season reset does not cancel disciplinary decisions."],
        "Официальное предупреждение за незначительное или первое нарушение.":["Офіційне попередження за незначне або перше порушення.","An official warning for a minor or first violation."],
        "Временный запрет вступать в рейтинговую очередь за повторные срывы поиска или неявки.":["Тимчасова заборона входу до рейтингової черги за повторні зриви пошуку або неявки.","Temporary matchmaking restriction for repeated queue cancellations or no-shows."],
        "Запрет участия в рейтинговых матчах на установленный срок.":["Заборона участі в рейтингових матчах на визначений строк.","Ranked-match suspension for a specified period."],
        "Блокировка доступа к платформе за серьёзные или систематические нарушения.":["Блокування доступу до платформи за серйозні або систематичні порушення.","Platform access ban for serious or repeated violations."],
        "Бессрочная блокировка за подтверждённые читы, повторный обход блокировок или особо тяжёлые нарушения.":["Безстрокове блокування за підтверджені чити, повторний обхід блокувань або особливо тяжкі порушення.","Permanent ban for confirmed cheating, repeated ban evasion or especially severe violations."],
        "Срок и вид санкции определяются по тяжести нарушения, повторности и доказательствам. Наказание не назначается только на основании неподтверждённой жалобы.":["Строк і вид санкції визначаються тяжкістю порушення, повторністю та доказами. Покарання не призначається лише на підставі непідтвердженої скарги.","Sanction type and duration depend on severity, repetition and evidence. An unverified report alone is not grounds for punishment."],
        "Это базовая шкала, а не автоматический приговор. Администрация учитывает контекст, доказательства и историю нарушений.":["Це базова шкала, а не автоматичний вирок. Адміністрація враховує контекст, докази та історію порушень.","This is a guideline, not an automatic sentence. Administrators consider context, evidence and violation history."],
        "Игрок может узнать причину, срок и тип применённого наказания.":["Гравець може дізнатися причину, строк і тип застосованого покарання.","Players may request the reason, duration and type of their sanction."],
        "Жалоба должна содержать матч, описание нарушения и доступные доказательства.":["Скарга має містити матч, опис порушення та наявні докази.","A report should include the match, a description of the violation and available evidence."],
        "Поддельные доказательства и заведомо ложные жалобы сами являются нарушением.":["Підроблені докази та свідомо неправдиві скарги самі є порушенням.","Fake evidence and knowingly false reports are violations themselves."],
        "Игрок вправе подать апелляцию. По возможности её рассматривает администратор, не принимавший первоначальное решение.":["Гравець має право подати апеляцію. За можливості її розглядає адміністратор, який не ухвалював початкового рішення.","Players may appeal. Where possible, the appeal is reviewed by an administrator who did not make the original decision."],
        "Административные изменения наказаний и рейтинга должны фиксироваться в журнале действий.":["Адміністративні зміни покарань і рейтингу мають фіксуватися в журналі дій.","Administrative changes to sanctions and ratings must be recorded in the action log."],
        "Бан закрывает доступ к сайту. Мут запрещает сообщения и поиск матчей.":["Бан закриває доступ до сайту. Мут забороняє повідомлення та пошук матчів.","A ban blocks site access. A mute blocks messages and matchmaking."],
        "Кто отправил, на кого, откуда и когда. Открой обращение, ответь или перейди в личный чат с игроком.":["Хто надіслав, на кого, звідки та коли. Відкрий звернення, дай відповідь або перейди до особистого чату з гравцем.","See who submitted a report, against whom, where and when. Open it, reply or go to the player's private chat."]
      };
      for (const [source, translations] of Object.entries(rulebookTranslations)) {
        languageText.uk[source] = translations[0];
        languageText.en[source] = translations[1];
      }
      Object.assign(languageText.uk, {
        "2–12 символов · латиница, цифры, _ - : . и пробел":"2–12 символів · латиниця, цифри, _ - : . та пробіл","От 3 до 32 цифр":"Від 3 до 32 цифр","Защищённая привязка через подтверждённый Telegram аккаунт.":"Захищене прив’язування через підтверджений акаунт Telegram.","— ДО СЛЕДУЮЩЕГО LVL":"— ДО НАСТУПНОГО LVL","DNA ОБНОВЛЯЕТСЯ ПОСЛЕ КАЖДОГО МАТЧА":"DNA ОНОВЛЮЄТЬСЯ ПІСЛЯ КОЖНОГО МАТЧУ","Загрузка":"Завантаження",
        "Повторный срыв поиска / неявка":"Повторний зрив пошуку / неявка","Намеренный саботаж матча":"Навмисний саботаж матчу","1–14 дней":"1–14 днів","Подделка результата или K/D":"Підробка результату або K/D","Аннулирование + бан":"Анулювання + бан","Бустинг / накрутка ELO":"Бустинг / накрутка ELO","Пересчёт ELO + бан":"Перерахунок ELO + бан","Договорные матчи":"Договірні матчі","14–30 дней":"14–30 днів","Подтверждённые читы":"Підтверджені чити",
        "Управление доступом к Mini App":"Керування доступом до Mini App","Проверка состояния…":"Перевірка стану…","🏆 ВЫДАЧА ELO":"🏆 ВИДАЧА ELO","🛡 БАНЫ И МУТЫ":"🛡 БАНИ ТА МУТИ","✉ ЖАЛОБЫ И ОБРАЩЕНИЯ":"✉ СКАРГИ ТА ЗВЕРНЕННЯ","📋 ОТЧЁТЫ МАТЧЕЙ":"📋 ЗВІТИ МАТЧІВ","🕘 ИСТОРИЯ ДЕЙСТВИЙ":"🕘 ІСТОРІЯ ДІЙ","РЕЗНЯ 1×1":"РІЗАНИНА 1×1","РЕЗНЯ 2×2":"РІЗАНИНА 2×2","← Назад":"← Назад","PNG, JPG или WEBP · до 5 МБ":"PNG, JPG або WEBP · до 5 МБ","Подключение к FACEIT API…":"Підключення до FACEIT API…","ТВОЯ СТОРОНА":"ТВОЯ СТОРОНА","СОПЕРНИК":"СУПЕРНИК","Загрузка лидерборда…":"Завантаження таблиці лідерів…","Загружаем архив…":"Завантажуємо архів…","Ищем игроков…":"Шукаємо гравців…","VORTEX ADMIN · УПРАВЛЕНИЕ ИГРОКОМ":"VORTEX ADMIN · КЕРУВАННЯ ГРАВЦЕМ","РЕЖИМ РЕЙТИНГА":"РЕЖИМ РЕЙТИНГУ","ДУЭЛЬ 1×1":"ДУЕЛЬ 1×1","ДУЭЛЬ 2×2":"ДУЕЛЬ 2×2","КОЛИЧЕСТВО ELO":"КІЛЬКІСТЬ ELO","＋ ВЫДАТЬ ELO":"＋ ВИДАТИ ELO","－ ЗАБРАТЬ ELO":"－ ЗАБРАТИ ELO","СБРОСИТЬ FACEIT":"СКИНУТИ FACEIT","СБРОСИТЬ СТАТИСТИКУ":"СКИНУТИ СТАТИСТИКУ","Загружаем профиль…":"Завантажуємо профіль…"
      });
      Object.assign(languageText.en, {
        "2–12 символов · латиница, цифры, _ - : . и пробел":"2–12 characters · Latin letters, numbers, _ - : . and spaces","От 3 до 32 цифр":"3 to 32 digits","Защищённая привязка через подтверждённый Telegram аккаунт.":"Secure linking through a verified Telegram account.","— ДО СЛЕДУЮЩЕГО LVL":"— TO NEXT LVL","DNA ОБНОВЛЯЕТСЯ ПОСЛЕ КАЖДОГО МАТЧА":"DNA UPDATES AFTER EVERY MATCH","Загрузка":"Loading",
        "Повторный срыв поиска / неявка":"Repeated queue cancellation / no-show","Намеренный саботаж матча":"Intentional match sabotage","1–14 дней":"1–14 days","Подделка результата или K/D":"Falsifying match result or K/D","Аннулирование + бан":"Void result + ban","Бустинг / накрутка ELO":"Boosting / ELO manipulation","Пересчёт ELO + бан":"ELO recalculation + ban","Договорные матчи":"Match fixing","14–30 дней":"14–30 days","Подтверждённые читы":"Confirmed cheating",
        "Управление доступом к Mini App":"Manage Mini App access","Проверка состояния…":"Checking status…","🏆 ВЫДАЧА ELO":"🏆 AWARD ELO","🛡 БАНЫ И МУТЫ":"🛡 BANS & MUTES","✉ ЖАЛОБЫ И ОБРАЩЕНИЯ":"✉ REPORTS & REQUESTS","📋 ОТЧЁТЫ МАТЧЕЙ":"📋 MATCH REPORTS","🕘 ИСТОРИЯ ДЕЙСТВИЙ":"🕘 ACTION HISTORY","РЕЗНЯ 1×1":"MELEE 1×1","РЕЗНЯ 2×2":"MELEE 2×2","← Назад":"← Back","PNG, JPG или WEBP · до 5 МБ":"PNG, JPG or WEBP · up to 5 MB","Подключение к FACEIT API…":"Connecting to FACEIT API…","ТВОЯ СТОРОНА":"YOUR SIDE","СОПЕРНИК":"OPPONENT","Загрузка лидерборда…":"Loading leaderboard…","Загружаем архив…":"Loading archive…","Ищем игроков…":"Searching players…","VORTEX ADMIN · УПРАВЛЕНИЕ ИГРОКОМ":"VORTEX ADMIN · PLAYER MANAGEMENT","РЕЖИМ РЕЙТИНГА":"RATING MODE","ДУЭЛЬ 1×1":"DUEL 1×1","ДУЭЛЬ 2×2":"DUEL 2×2","КОЛИЧЕСТВО ELO":"ELO AMOUNT","＋ ВЫДАТЬ ELO":"＋ AWARD ELO","－ ЗАБРАТЬ ELO":"－ REMOVE ELO","СБРОСИТЬ FACEIT":"RESET FACEIT","СБРОСИТЬ СТАТИСТИКУ":"RESET STATS","Загружаем профиль…":"Loading profile…"
      });
      const detectLanguage = () => {
        const code = String(tg?.initDataUnsafe?.user?.language_code || navigator.language || "ru").toLowerCase().split("-")[0];
        return code === "uk" || code === "ua" ? "uk" : code === "en" ? "en" : "ru";
      };
      let activeLanguage = "ru";
      function translateTextNode(node, dict) {
        if (!languageOriginals.has(node)) languageOriginals.set(node, node.nodeValue);
        const original = languageOriginals.get(node);
        const trimmed = original.trim();
        if (!trimmed) return;
        const translated = dict[trimmed];
        const nextValue = translated ? original.replace(trimmed, translated) : original;
        if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
      }
      function translateElementAttributes(element, dict) {
        if (!element || element.nodeType !== Node.ELEMENT_NODE) return;
        if (!element.__vortexOriginalAttrs) {
          element.__vortexOriginalAttrs = {};
          ["placeholder","title","aria-label"].forEach((name) => {
            if (element.hasAttribute(name)) element.__vortexOriginalAttrs[name] = element.getAttribute(name);
          });
        }
        ["placeholder","title","aria-label"].forEach((name) => {
          const original = element.__vortexOriginalAttrs[name];
          if (original != null) {
            const nextValue = dict[original.trim()] || original;
            if (element.getAttribute(name) !== nextValue) element.setAttribute(name, nextValue);
          }
        });
      }
      function translateSubtree(root) {
        if (!root) return;
        const dict = languageText[activeLanguage] || {};
        if (root.nodeType === Node.TEXT_NODE) {
          translateTextNode(root, dict);
          return;
        }
        if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
        translateElementAttributes(root, dict);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) translateTextNode(node, dict);
        if (root.querySelectorAll) {
          root.querySelectorAll("input,textarea,button,[title],[aria-label]").forEach((element) => translateElementAttributes(element, dict));
        }
      }
      function translatePage(language) {
        activeLanguage = language === "auto" ? detectLanguage() : language;
        document.documentElement.lang = activeLanguage;
        translateSubtree(document.body);
        let savedLanguage = "auto";
        try { savedLanguage = localStorage.getItem(languageStorageKey) || "auto"; } catch (_) {}
        if (languageSelect && languageSelect.value !== savedLanguage) languageSelect.value = savedLanguage;
      }
      if (languageSelect) {
        try { languageSelect.value = localStorage.getItem(languageStorageKey) || "auto"; } catch (_) { languageSelect.value = "auto"; }
        languageSelect.addEventListener("change", () => {
          try { localStorage.setItem(languageStorageKey, languageSelect.value); } catch (_) {}
          translatePage(languageSelect.value);
        });
        translatePage(languageSelect.value);
        // Translate only newly inserted DOM. Walking the entire page after every
        // lobby poll caused repeated full-page scans on mobile WebViews.
        const languageObserver = new MutationObserver((records) => {
          const addedNodes = new Set();
          records.forEach((record) => record.addedNodes.forEach((node) => addedNodes.add(node)));
          addedNodes.forEach((node) => {
            let parent = node.parentNode;
            let nested = false;
            while (parent && parent !== document.body) {
              if (addedNodes.has(parent)) { nested = true; break; }
              parent = parent.parentNode;
            }
            if (!nested) translateSubtree(node);
          });
        });
        languageObserver.observe(document.body, {childList:true,subtree:true});
      }

      let isAdminUser = false;
      const adminModeButton = $("admin-mode-toggle");
      const adminModeStorageKey = "vortex-admin-theme";
      function setAdminTheme(enabled, animate = true) {
        if (!isAdminUser) return;
        const settingsButton = document.querySelector('nav .navitem[data-tab="settings"]');
        document.body.classList.remove("admin-theme-reveal");
        if (animate) {
          document.body.classList.add("admin-theme-colors-transition");
          void document.body.offsetWidth;
          window.setTimeout(() => document.body.classList.remove("admin-theme-colors-transition"), 1250);
        } else {
          document.body.classList.remove("admin-theme-colors-transition");
        }
        document.body.classList.toggle("admin-theme", !!enabled);
        const adminPanel = $("admin-panel");
        if (adminPanel) adminPanel.hidden = !enabled;
        if (enabled && animate && settingsButton) {
          const rect = settingsButton.getBoundingClientRect();
          document.body.style.setProperty("--admin-reveal-x", (rect.left + rect.width / 2) + "px");
          document.body.style.setProperty("--admin-reveal-y", (rect.top + rect.height / 2) + "px");
          void document.body.offsetWidth;
          document.body.classList.add("admin-theme-reveal");
          document.body.addEventListener("animationend", () => document.body.classList.remove("admin-theme-reveal"), {once:true});
        }
        const statusLabel = document.querySelector("#connection-status .status-label");
        if (statusLabel && document.getElementById("connection-status")?.classList.contains("is-online") && document.getElementById("connection-status")?.classList.contains("is-label-online")) {
          statusLabel.textContent = enabled ? "ADMIN" : "ONLINE";
        }
        adminModeButton?.setAttribute("aria-pressed", enabled ? "true" : "false");
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", enabled ? "#17090d" : "#15131f");
        try { localStorage.setItem(adminModeStorageKey, enabled ? "1" : "0"); } catch (_) {}
      }
      adminModeButton?.addEventListener("click", () => {
        if (!isAdminUser) return;
        setAdminTheme(!document.body.classList.contains("admin-theme"));
      });
      const status = $("api-status");
      status.textContent = "ПРОВЕРКА: Telegram=" + (!!tg) +
        " · Авторизация=" + (!!tg?.initData) +
        " · API=" + (!!apiBase);
      const connectionStatus = $("connection-status");
      const refreshPage = () => window.location.reload();
      connectionStatus.addEventListener("click", refreshPage);
      connectionStatus.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          refreshPage();
        }
      });
      let connectionTimers = [];
      function setConnectionState(online) {
        const label = connectionStatus.querySelector(".status-label");
        connectionTimers.forEach(clearTimeout);
        connectionTimers = [];
        connectionStatus.classList.remove("is-connecting", "is-fading", "is-online", "is-label-online");
        if (!online) {
          label.textContent = "OFFLINE";
          return;
        }
        label.textContent = "OFFLINE";
        connectionStatus.classList.add("is-connecting");
        connectionTimers.push(setTimeout(() => {
          connectionStatus.classList.remove("is-connecting");
          connectionStatus.classList.add("is-online");
          connectionTimers.push(setTimeout(() => {
            connectionStatus.classList.add("is-fading");
            connectionTimers.push(setTimeout(() => {
              label.textContent = "";
              connectionStatus.classList.remove("is-fading");
              connectionStatus.classList.add("is-label-online");
              const word = document.body.classList.contains("admin-theme") ? "ADMIN" : "ONLINE";
              let position = 0;
              const typeNext = () => {
                if (position >= word.length) return;
                label.textContent += word[position++];
                connectionTimers.push(setTimeout(typeNext, 115));
              };
              typeNext();
            }, 1100));
          }, 120));
        }, 1640));
      }
      // Каждый новый запуск страницы начинается с явного красного OFFLINE.
      connectionStatus.classList.remove("is-connecting", "is-fading", "is-online", "is-label-online");
      connectionStatus.querySelector(".status-label").textContent = "OFFLINE";
      let bootstrapStarted = false;
      // Инициализируем навигационные переменные до bootstrap(), который использует их.
      let navButtons = [];
      let activeNavIndex = 0;
      // Startup is performed once at the end of this IIFE, after nav and all
      // navigation bindings have been initialized. Do not bootstrap from pageshow.
      if (tg) {
        tg.ready();
        tg.expand();
        const syncViewport = () => {
          const height = Number(tg.viewportHeight) ||
                         Number(tg.viewportStableHeight) ||
                         Number(window.innerHeight);
          if (Number.isFinite(height) && height > 0) {
            document.documentElement.style.setProperty("--tg-viewport-height", height + "px");
            document.body.style.height = height + "px";
          }
        };
        const refreshViewport = () => {
          try { tg.expand(); } catch (_) {}
          syncViewport();
          requestAnimationFrame(syncViewport);
        };

        syncViewport();
        requestAnimationFrame(syncViewport);
        try { tg.onEvent("viewportChanged", syncViewport); } catch (_) {}
        window.addEventListener("pageshow", refreshViewport);
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) refreshViewport();
        });
        try { tg.setHeaderColor("#15131f"); tg.setBackgroundColor("#15131f"); } catch (_) {}
        const previewUser = tg.initDataUnsafe?.user;
        if (previewUser) {
          // Не показываем Telegram-имя как временную замену ника из FACEIT-бота.
          // Имя игрока появится только после успешного ответа /api/me.
          $("player-id").textContent = previewUser.username ? "@" + previewUser.username : "Telegram";
        }
      } else {
        $("player-name").textContent = "Предпросмотр Mini App";
        $("player-id").textContent = "Открой приложение через Telegram";
      }

      const resultText = (result) => ({
        win: "ПОБЕДА", loss: "ПОРАЖЕНИЕ", draw: "НИЧЬЯ",
        cancelled: "ОТМЕНЁН", awaiting_review: "ОЖИДАЕТ ПРОВЕРКИ", unknown: "МАТЧ"
      }[result] || "МАТЧ");

      function showEmpty(element, heading, description) {
        element.replaceChildren();
        const strong = document.createElement("strong");
        strong.textContent = heading;
        element.append(strong, document.createTextNode(description || ""));
        element.className = "empty";
      }

      async function openMatchDetail(item) {
        const previous = document.querySelector(".match-detail-backdrop");
        if (previous) previous.remove();
        const overlay = document.createElement("div");
        overlay.className = "match-detail-backdrop";
        overlay.setAttribute("role","dialog");
        overlay.setAttribute("aria-modal","true");
        overlay.setAttribute("aria-label","Карточка матча #" + item.match_id);
        const panel = document.createElement("section");
        panel.className = "match-detail-card";
        const status = item.result === "win" ? "ПОБЕДА" : item.result === "loss" ? "ПОРАЖЕНИЕ" : resultText(item.result);
        panel.classList.add(item.result === "win" ? "is-win" : item.result === "loss" ? "is-loss" : "is-neutral");
        const head = document.createElement("div"); head.className = "match-detail-head";
        const brand = document.createElement("div");
        brand.innerHTML = '<span class="match-detail-kicker">VORTEX FACEIT · MATCH CENTER</span><strong>MATCH #' + Number(item.match_id) + '</strong>';
        const close = document.createElement("button"); close.type="button"; close.className="match-detail-close"; close.textContent="×"; close.setAttribute("aria-label","Закрыть");
        const closeModal=()=>{overlay.remove();document.removeEventListener("keydown",onKey);};
        const onKey=e=>{if(e.key==="Escape")closeModal();};
        close.addEventListener("click",closeModal);
        head.append(brand,close);
        const resultLine=document.createElement("div");resultLine.className="match-detail-result";
        const resultLabel=document.createElement("span");resultLabel.textContent=status;
        const score=document.createElement("strong");score.textContent=item.score||"—";
        resultLine.append(resultLabel,score);
        const versus=document.createElement("div");versus.className="match-detail-versus";
        const you=document.createElement("div");you.innerHTML='<small>ТВОЯ СТОРОНА</small><strong>YOU</strong>';
        const vs=document.createElement("span");vs.textContent="VS";
        const enemy=document.createElement("div");enemy.innerHTML='<small>СОПЕРНИК</small><strong></strong>';enemy.querySelector("strong").textContent=item.opponent||"Игрок";
        versus.append(you,vs,enemy);
        const stats=document.createElement("div");stats.className="match-detail-stats";
        const addStat=(label,value)=>{const cell=document.createElement("div");cell.className="match-detail-stat";const small=document.createElement("small");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;cell.append(small,strong);stats.append(cell);};
        addStat("РЕЖИМ",String(item.mode||item.game_mode||"1×1").toUpperCase());
        addStat("КАРТА",item.map||"—");
        const eloValue=item.elo_change;
        addStat("ИЗМЕНЕНИЕ ELO",Number.isFinite(eloValue)?((eloValue>0?"+":"")+eloValue):"—");
        addStat("МАТЧ",item.created_at||item.finished_at||"Завершён");
        const performanceHead=document.createElement("div");performanceHead.className="match-detail-section-title";performanceHead.textContent="СТАТИСТИКА ИГРОКОВ";
        const performance=document.createElement("div");performance.className="match-detail-performance";performance.textContent="Загружаем статистику матча…";
        const reportHead=document.createElement("div");reportHead.className="match-detail-section-title";reportHead.textContent="ОТЧЁТ И TAB-СКРИНШОТЫ";
        const reports=document.createElement("div");reports.className="match-detail-reports";reports.textContent="Загружаем отчёты…";
        const actions=document.createElement("div");actions.className="match-detail-actions";
        const reportButton=document.createElement("button");reportButton.type="button";reportButton.textContent="ОТПРАВИТЬ СКРИНШОТ";
        reportButton.addEventListener("click",()=>{closeModal();openMatchReportDialog(item);});
        actions.append(reportButton);
        panel.append(head,resultLine,versus,stats,performanceHead,performance,reportHead,reports,actions);
        overlay.append(panel);
        overlay.addEventListener("click",e=>{if(e.target===overlay)closeModal();});
        document.body.append(overlay);document.addEventListener("keydown",onKey);
        try{
          const detail=await api("/api/v1/history/matches/"+encodeURIComponent(item.match_id));
          if(performance.isConnected){
            performance.replaceChildren();
            const personal=(detail.players||[]).find(player=>player.is_you);
            if(personal){
              const personalGrid=document.createElement("div");personalGrid.className="match-detail-personal";
              const addPersonal=(label,value)=>{const cell=document.createElement("div");cell.className="match-detail-stat";const caption=document.createElement("small");caption.textContent=label;const number=document.createElement("strong");number.textContent=value;cell.append(caption,number);personalGrid.append(cell);};
              addPersonal("УБИЙСТВА",personal.kills===null?"—":String(personal.kills));
              addPersonal("СМЕРТИ",personal.deaths===null?"—":String(personal.deaths));
              addPersonal("K/D",personal.kd===null?"—":Number(personal.kd).toFixed(2));
              addPersonal("НАГРАДА",personal.award||"—");
              performance.append(personalGrid);
            }
            if(detail.mvp){
              const mvp=document.createElement("div");mvp.className="match-detail-mvp";
              mvp.textContent="★ MVP МАТЧА · "+detail.mvp.nickname;
              performance.append(mvp);
            }else if(["4v4","5v5"].includes(String(detail.mode))){
              const mvp=document.createElement("div");mvp.className="match-detail-mvp is-muted";
              mvp.textContent="MVP · НЕТ ПОДТВЕРЖДЁННЫХ ДАННЫХ";
              performance.append(mvp);
            }
            const table=document.createElement("div");table.className="match-detail-player-table";
            const header=document.createElement("div");header.className="match-detail-player-row is-header";
            ["ИГРОК","K","D","K/D","НАГРАДА"].forEach(label=>{const cell=document.createElement("span");cell.textContent=label;header.append(cell);});
            table.append(header);
            (detail.players||[]).forEach(player=>{
              const row=document.createElement("div");row.className="match-detail-player-row"+(player.is_you?" is-you":"");
              const values=[player.nickname,player.kills===null?"—":player.kills,player.deaths===null?"—":player.deaths,player.kd===null?"—":Number(player.kd).toFixed(2),player.is_mvp?"★ MVP":(player.award||"—")];
              values.forEach((value,index)=>{const cell=document.createElement("span");cell.textContent=String(value);if(index===0)cell.title=String(value);row.append(cell);});
              table.append(row);
            });
            performance.append(table);
            if(!(detail.players||[]).some(player=>player.stats_available)){
              const note=document.createElement("small");note.className="match-detail-no-stats";note.textContent="Для этого матча ещё нет подтверждённой статистики K/D. Старые результаты и скриншоты сохранены.";
              performance.append(note);
            }
          }
        }catch(error){if(performance.isConnected)performance.textContent="Подробная статистика временно недоступна.";}
        try{
          const data=await api("/api/v1/matches/"+encodeURIComponent(item.match_id)+"/reports");
          const rows=data.reports||[];reports.replaceChildren();
          if(!rows.length){reports.textContent="Скриншоты к этому матчу пока не прикреплены.";return;}
          rows.forEach(report=>{
            const entry=document.createElement("div");entry.className="match-detail-report";
            const preview=document.createElement("button");preview.type="button";preview.className="match-detail-report-preview";preview.title="Открыть TAB-скриншот";
            const img=document.createElement("img");img.alt="TAB · "+(report.nickname||"Игрок");img.loading="lazy";
            loadProtectedPlayerImage(img,report.image_url,()=>{img.alt="Не удалось загрузить скриншот";});
            preview.append(img);preview.addEventListener("click",()=>openAdminReportLightbox(img.currentSrc||img.src,img.alt));
            const caption=document.createElement("small");caption.textContent=(report.nickname||"Игрок")+" · "+(report.created_at||"");
            entry.append(preview,caption);reports.append(entry);
          });
        }catch(error){reports.textContent="Не удалось загрузить отчёт: "+formatApiError(error);}
      }

      function matchCard(item) {
        const card = document.createElement("article");
        card.className = "rowcard match-history-card";
        card.setAttribute("role","button");
        card.setAttribute("tabindex","0");
        card.setAttribute("aria-label","Открыть карточку матча #"+item.match_id);
        const open=()=>openMatchDetail(item).catch(error=>showApiError(error));
        card.addEventListener("click",open);
        card.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();open();}});
        const left = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = "#" + item.match_id + " · " + resultText(item.result);
        const detail = document.createElement("small");
        const modeName=({"1v1":"1×1 COMPACT","4v4":"4×4 BOMB","5v5":"5×5 BOMB","melee1v1":"РЕЗНЯ 1×1","melee2v2":"РЕЗНЯ 2×2"})[item.mode]||item.mode||"RANKED";
        const playedAt=item.date?new Date(item.date).toLocaleDateString("ru-RU",{day:"2-digit",month:"2-digit",year:"2-digit"}):"Дата неизвестна";
        detail.textContent=modeName+" · "+(item.map||"Карта не указана")+" · "+playedAt+" · "+(item.opponent||"Игрок")+" · "+(item.score||"Счёт —")+(Number(item.coins)>0?" · +"+Number(item.coins)+" COINS":"");
        left.append(title, detail);
        const right = document.createElement("div");
        right.className = "rowvalue " + (item.elo_change > 0 ? "positive" : item.elo_change < 0 ? "negative" : "");
        right.textContent = item.result === "cancelled" ? "—" : item.award || (Number.isFinite(item.elo_change) ? (item.elo_change > 0 ? "+" : "") + item.elo_change + " elo" : "ОТКРЫТЬ");
        const hint=document.createElement("span");hint.className="match-history-chevron";hint.textContent="↗";
        card.append(left,right,hint);
        return card;
      }

      const historyRenderSignatures = new WeakMap();
      function renderHistory(target, history, limit = null) {
        if (!target) return;
        const source = Array.isArray(history) ? history : [];
        const rows = Number.isInteger(limit) ? source.slice(0, limit) : source;
        const signature = JSON.stringify(rows);
        if (historyRenderSignatures.get(target) === signature) return;
        historyRenderSignatures.set(target, signature);
        target.replaceChildren();
        if (!rows.length) {
          showEmpty(target, "Матчей пока нет", "Завершённые матчи появятся здесь.");
          return;
        }
        rows.forEach(item => target.append(matchCard(item)));
      }

      // Единая загрузка активного матча, очереди и истории из read-only API.
      let matchesLoadPromise = null;
      loadMatches = async function loadMatches() {
        if (matchesLoadPromise) return matchesLoadPromise;
        matchesLoadPromise = (async () => {
          const activeTarget = $("matches-active");
          const previewTarget = $("matches-history-preview");
          const historyTarget = $("matches-history");
          try {
            const data = await api("/api/v1/matches");
            const active = data?.active || null;
            const queue = data?.queue || null;
            const history = Array.isArray(data?.history) ? data.history : [];

            matchActiveSnapshot = active;
            matchQueueSnapshot = queue;
            if (queue?.mode && matchModeLabels?.[queue.mode]) selectedMatchMode = queue.mode;
            if (queue) {
              selectedLobbySlot = queue.lobby_slot ?? null;
              const joinedAt = Date.parse(queue.joined_at || "");
              if (Number.isFinite(joinedAt)) matchSearchStartedAt = joinedAt;
            } else if (!matchSearchInFlight) {
              selectedLobbySlot = null;
            }

            renderActive(activeTarget, active, queue);
            renderLobbyCounts(data?.lobbies);
            renderHistory(previewTarget, history, 3);
            renderHistory(historyTarget, history);
            syncMatchModeTiles();
            syncMatchSearchButton();
            updateMatchSearchStatus();
            return data;
          } catch (error) {
            console.warn("[VORTEX] Не удалось загрузить матчи:", error);
            if (activeTarget && !matchActiveSnapshot) activeTarget.hidden = true;
            return null;
          }
        })();
        try {
          return await matchesLoadPromise;
        } finally {
          matchesLoadPromise = null;
        }
      };
      // Экспортируем функцию для обработчиков, которые вызываются вне основного IIFE.
      window.loadMatches = loadMatches;

      let mapVetoTestOverlay=null;
      function closeMapVetoTest(){
        if(mapVetoTestOverlay){mapVetoTestOverlay.remove();mapVetoTestOverlay=null;}
      }
      function showMapVetoTest(mode){
        closeMapVetoTest();
        if(!["4v4","5v5"].includes(mode))return;
        const maps=["Mirage","Train","Inferno","Skyline","Dust 2","Nauts","Tecaza"];
        const sampleTeams=[
          [{name:"OVI-3",elo:1000},{name:"SK1NG",elo:1209},{name:"FROST",elo:950},{name:"BLAZE_G",elo:1350},{name:"VIPER-X",elo:1150}],
          [{name:"NWolf",elo:1100},{name:"Cyber-N",elo:900},{name:"Phantom",elo:1300},{name:"Str1ker",elo:980},{name:"zeroC",elo:1220}]
        ];
        let currentTeam=1,bans=[],finished=false,selectedMap=null;
        const overlay=document.createElement("div");overlay.className="vortex-veto-screen";
        const style=document.createElement("style");
        style.textContent=`
          .vortex-veto-screen{position:fixed;inset:0;z-index:100000;background:#08090f;color:#eeeaf8;overflow:auto;font-family:Inter,system-ui,sans-serif;padding:0 0 24px}
          .vortex-veto-screen *{box-sizing:border-box}
          .vortex-veto-head{min-height:104px;padding:18px 3.8%;display:flex;align-items:center;gap:28px;background:#10121b;border-bottom:1px solid rgba(180,150,255,.16)}
          .vortex-veto-brand{display:flex;align-items:center;gap:13px;min-width:290px}
          .vortex-veto-logo{font-size:64px;line-height:.9;font-weight:1000;font-style:italic;color:#b78aff;text-shadow:0 0 14px #854dff,0 0 28px #6030bd}
          .vortex-veto-brand b{display:block;font-size:29px;letter-spacing:.04em;line-height:1.05}
          .vortex-veto-brand small{display:block;color:#9993ad;font-size:10px;letter-spacing:.1em}
          .vortex-veto-meta{display:flex;align-items:center;gap:14px;color:#c9c1dc;font-size:clamp(12px,1.6vw,19px);margin-left:auto}
          .vortex-veto-meta span+span{border-left:1px solid #4b465b;padding-left:14px}
          .vortex-veto-close{border:1px solid #393348;background:#1b1927;color:#eee;border-radius:10px;padding:9px 12px;font-size:15px}
          .vortex-veto-main{max-width:1600px;margin:0 auto;padding:28px 3.8%}
          .vortex-veto-map-layout{display:grid;grid-template-columns:minmax(220px,1fr) minmax(300px,1.35fr) minmax(220px,1fr);gap:16px;align-items:start}
          .vortex-veto-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(90px,1fr));gap:12px}
          .vortex-veto-center{min-width:0;display:flex;flex-direction:column;gap:14px}
          .vortex-veto-map-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
          .vortex-veto-team{align-self:stretch}
          .vortex-veto-team .vortex-veto-players{display:flex;flex-direction:column;gap:8px}
          .vortex-veto-team .vortex-veto-player{min-height:62px}
          .vortex-veto-map{position:relative;min-width:0;min-height:112px;border:1px solid #30313e;border-radius:17px;background:linear-gradient(145deg,#171a25,#0e1018);overflow:hidden;display:flex;align-items:flex-end;padding:13px;color:#f4efff;transition:.2s}
          .vortex-veto-map:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 30% 15%,rgba(133,89,205,.2),transparent 65%);pointer-events:none}
          .vortex-veto-map span{position:relative;font-size:clamp(11px,1.15vw,15px);font-weight:850;letter-spacing:.05em}
          .vortex-veto-map button{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;color:transparent;font-size:0;cursor:pointer}
          .vortex-veto-map.can-ban{border-color:rgba(174,119,255,.62);box-shadow:inset 0 0 22px rgba(139,83,220,.12)}
          .vortex-veto-map.can-ban:after{content:"БАН";position:absolute;right:9px;top:9px;padding:4px 7px;border-radius:6px;background:rgba(130,77,195,.75);font-size:9px;font-weight:900;pointer-events:none}
          .vortex-veto-map.is-banned{opacity:.32;filter:grayscale(1);border-color:#34313d}
          .vortex-veto-map.is-banned span{text-decoration:line-through}
          .vortex-veto-preview{min-height:244px;border:2px solid transparent;border-radius:20px;background:linear-gradient(#10131d,#10131d) padding-box,linear-gradient(120deg,#a64dce,#6fbcdf) border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;box-shadow:0 0 24px rgba(133,75,199,.12)}
          .vortex-veto-preview-mark{font-size:clamp(42px,6vw,76px);font-weight:1000;font-style:italic;letter-spacing:-.08em;color:#a879ee;text-shadow:0 0 25px rgba(154,102,255,.7)}
          .vortex-veto-preview strong{font-size:clamp(15px,2vw,23px);letter-spacing:.08em;margin-top:9px}
          .vortex-veto-preview small{margin-top:9px;color:#aaa2bd;font-size:11px;letter-spacing:.1em}
          .vortex-veto-teams{display:contents}
          .vortex-veto-team{min-width:0;border:1px solid #30313e;border-radius:19px;background:linear-gradient(145deg,#141722,#10121b);overflow:hidden}
          .vortex-veto-team-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:16px 20px;border-bottom:1px solid #2c2d39}
          .vortex-veto-team-head strong{font-size:clamp(14px,1.7vw,21px);background:linear-gradient(90deg,#c56ce2,#71c4e5);background-clip:text;color:transparent}
          .vortex-veto-team-head small{color:#aaa4b8;white-space:nowrap}
          .vortex-veto-players{display:flex;flex-direction:column;gap:8px;padding:12px}
          .vortex-veto-player{width:100%;min-width:0;min-height:66px;border:1px solid rgba(160,139,200,.13);border-radius:13px;background:rgba(8,10,17,.36);display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:11px;padding:8px 13px;position:relative;text-align:left}
          .vortex-veto-player.is-captain{border-color:rgba(172,129,242,.65);box-shadow:inset 0 0 18px rgba(143,91,213,.1)}
          .vortex-veto-avatar{width:42px;height:42px;border:2px solid #a982e6;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:800;color:#c5a5fa;background:radial-gradient(circle at 35% 25%,#353052,#10121b 72%);box-shadow:0 0 14px rgba(151,104,226,.22);grid-row:1;grid-column:1}
          .vortex-veto-crown{position:absolute;top:3px;left:39px;font-size:13px}
          .vortex-veto-player b{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;font-size:clamp(10px,1vw,14px);grid-row:1;grid-column:2}
          .vortex-veto-player small{margin:0;color:#9c96ad;font-size:clamp(9px,.9vw,11px);white-space:nowrap;grid-row:1;grid-column:3}
          .vortex-veto-foot{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-top:20px;padding:13px 16px;border:1px solid rgba(157,122,214,.25);border-radius:13px;background:#11131d;color:#c9bfdd;font-size:12px}
          .vortex-veto-foot button{border:1px solid rgba(181,144,244,.5);background:#33244d;color:#f5edff;border-radius:9px;padding:9px 13px;font-weight:850}
          @media(max-width:760px){
            .vortex-veto-head{min-height:78px;padding:12px 14px;gap:10px;flex-wrap:wrap}
            .vortex-veto-brand{min-width:0;gap:8px}.vortex-veto-logo{font-size:43px}.vortex-veto-brand b{font-size:20px}.vortex-veto-brand small{font-size:7px}
            .vortex-veto-meta{width:100%;order:3;margin:0;font-size:11px;justify-content:center}
            .vortex-veto-close{margin-left:auto}
            .vortex-veto-main{padding:14px 12px}
            .vortex-veto-map-layout{grid-template-columns:1fr;gap:12px}
            .vortex-veto-center{order:0}
            .vortex-veto-preview{min-height:135px}
            .vortex-veto-map-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
            .vortex-veto-side{grid-template-rows:repeat(2,75px);gap:8px}
            .vortex-veto-team{order:1}
            .vortex-veto-map{min-height:75px;padding:8px;border-radius:11px}
            .vortex-veto-map span{font-size:10px}
            .vortex-veto-teams{display:contents}
            .vortex-veto-team-head{padding:12px}
            .vortex-veto-players{gap:6px;padding:8px}
            .vortex-veto-player{min-height:56px;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;padding:7px 9px}
            .vortex-veto-avatar{width:34px;height:34px;font-size:16px}
            .vortex-veto-player b{font-size:10px}
            .vortex-veto-player small{font-size:8px}
            .vortex-veto-crown{font-size:11px;left:32px;top:2px}
            .vortex-veto-foot{font-size:10px;flex-wrap:wrap}
          }
        `;
        const head=document.createElement("header");head.className="vortex-veto-head";
        const brand=document.createElement("div");brand.className="vortex-veto-brand";
        const logo=document.createElement("div");logo.className="vortex-veto-logo";logo.textContent="V";
        const brandText=document.createElement("div");const brandName=document.createElement("b");brandName.textContent="VORTEX";const brandSub=document.createElement("small");brandSub.textContent="КИБЕРСПОРТИВНАЯ ЭКОСИСТЕМА";brandText.append(brandName,brandSub);brand.append(logo,brandText);
        const meta=document.createElement("div");meta.className="vortex-veto-meta";
        const modeLabel=document.createElement("span");modeLabel.textContent="Соревновательный "+(mode==="5v5"?"5×5":"4×4");
        const statusLabel=document.createElement("span");
        const close=document.createElement("button");close.type="button";close.className="vortex-veto-close";close.textContent="✕";close.addEventListener("click",closeMapVetoTest);
        meta.append(modeLabel,statusLabel);head.append(brand,meta,close);
        const main=document.createElement("main");main.className="vortex-veto-main";
        const mapLayout=document.createElement("div");mapLayout.className="vortex-veto-map-layout";
        const leftTeam=document.createElement("section");leftTeam.className="vortex-veto-team";
        const rightTeam=document.createElement("section");rightTeam.className="vortex-veto-team";
        const teamPanels=[leftTeam,rightTeam];
        sampleTeams.forEach((players,index)=>{
          const panel=teamPanels[index];
          const teamHead=document.createElement("div");teamHead.className="vortex-veto-team-head";
          const teamName=document.createElement("strong");teamName.textContent="Команда ("+(index===0?"VORTEX A":"VORTEX B")+")";
          const count=document.createElement("small");count.textContent="5 игроков";teamHead.append(teamName,count);
          const playerList=document.createElement("div");playerList.className="vortex-veto-players";
          players.forEach((player,playerIndex)=>{
            const slot=document.createElement("div");slot.className="vortex-veto-player"+(playerIndex===0?" is-captain":"");
            const avatar=document.createElement("div");avatar.className="vortex-veto-avatar";avatar.textContent=player.name.slice(0,1).toUpperCase();
            if(playerIndex===0){const crown=document.createElement("span");crown.className="vortex-veto-crown";crown.textContent="♛";slot.append(crown);}
            const name=document.createElement("b");name.textContent=player.name;
            const elo=document.createElement("small");elo.textContent=player.elo.toLocaleString("ru-RU")+" ELO";
            slot.append(avatar,name,elo);playerList.append(slot);
          });
          panel.append(teamHead,playerList);
        });
        const center=document.createElement("div");center.className="vortex-veto-center";
        const mapGrid=document.createElement("div");mapGrid.className="vortex-veto-map-grid";
        const preview=document.createElement("div");preview.className="vortex-veto-preview";
        const mark=document.createElement("div");mark.className="vortex-veto-preview-mark";mark.textContent="V";
        const previewTitle=document.createElement("strong");previewTitle.textContent="MAP VETO";
        const previewHint=document.createElement("small");previewHint.textContent="ВЫБОР КАРТЫ · VORTEX FACEIT";
        preview.append(mark,previewTitle,previewHint);
        const mapNodes=[];
        maps.forEach((name,index)=>{
          const card=document.createElement("div");card.className="vortex-veto-map";
          const label=document.createElement("span");label.textContent=name;card.append(label);
          const action=document.createElement("button");action.type="button";action.setAttribute("aria-label","Забанить "+name);
          action.addEventListener("click",()=>{
            if(finished||bans.some(b=>b.name===name))return;
            bans.push({name,team:currentTeam});
            if(maps.length-bans.length<=1){finished=true;selectedMap=maps.find(item=>!bans.some(b=>b.name===item));}
            else currentTeam=currentTeam===1?2:1;
            render();
          });
          card.append(action);mapNodes.push({card,label,action,name});mapGrid.append(card);
        });
        center.append(mapGrid,preview);
        mapLayout.append(leftTeam,center,rightTeam);
        const teams=document.createElement("div");teams.className="vortex-veto-teams";
        const foot=document.createElement("div");foot.className="vortex-veto-foot";
        const footText=document.createElement("span");
        const history=document.createElement("span");
        const restart=document.createElement("button");restart.type="button";restart.textContent="ПОВТОРИТЬ ТЕСТ";restart.hidden=true;
        restart.addEventListener("click",()=>{currentTeam=1;bans=[];finished=false;selectedMap=null;render();});
        foot.append(footText,history,restart);
        mapLayout.append(leftMaps,preview,rightMaps);main.append(mapLayout,teams,foot);overlay.append(style,head,main);
        overlay.addEventListener("keydown",event=>{if(event.key==="Escape")closeMapVetoTest();});
        document.body.append(overlay);mapVetoTestOverlay=overlay;
        function render(){
          statusLabel.textContent=finished?"Статус: Карта определена":"Статус: Ожидание бана";
          footText.textContent=finished?"ИТОГ · "+selectedMap:"ХОД КОМАНДЫ "+(currentTeam===1?"A":"B")+" · БАН КАРТЫ КОМАНДИРОМ";
          history.textContent=bans.length?"БАНЫ: "+bans.map((ban,i)=>(i+1)+". "+(ban.team===1?"A":"B")+" — "+ban.name).join(" · "):"БАНОВ ПОКА НЕТ";
          restart.hidden=!finished;
          previewTitle.textContent=finished?selectedMap:"MAP VETO";
          previewHint.textContent=finished?"КАРТА ВЫБРАНА":"КОМАНДА "+(currentTeam===1?"A":"B")+" · ВЫБИРАЕТ КОМАНДИР";
          mapNodes.forEach(node=>{
            const banned=bans.some(ban=>ban.name===node.name);
            node.card.classList.toggle("is-banned",banned);
            node.card.classList.toggle("can-ban",!banned&&!finished);
            node.action.disabled=banned||finished;
            node.action.setAttribute("aria-label",banned?"Забанена: "+node.name:"Забанить "+node.name);
          });
          teamPanels.forEach((panel,index)=>panel.style.borderColor=!finished&&currentTeam===index+1?"rgba(181,139,255,.75)":"#30313e");
        }
        render();
      }

      async function renderSiteMapVeto(match,target){
        const old=target.querySelector(".site-map-veto");if(old)old.remove();
        if(!match||!["4v4","5v5"].includes(match.mode))return;
        try{
          const data=await api("/api/v1/matches/"+match.match_id+"/veto");
          if(!target.isConnected)return;
          if(data.status==="waiting")return;
          const panel=document.createElement("section");panel.className="site-map-veto";
          const heading=document.createElement("strong");heading.textContent="MAP VETO · МАТЧ #"+match.match_id;panel.append(heading);
          const state=document.createElement("p");
          if(data.status==="finished")state.textContent="КАРТА ВЫБРАНА · "+(data.selected_map||"готово");
          else state.textContent=data.is_commander?"ТВОЙ ХОД · ВЫБЕРИ КАРТУ ДЛЯ БАНА":"БАНИТ КОМАНДИР КОМАНДЫ "+data.current_team;
          panel.append(state);
          const commanders=document.createElement("small");
          commanders.textContent="КОМАНДИРЫ · КОМАНДА A: #"+data.commanders["1"]+" · КОМАНДА B: #"+data.commanders["2"];
          panel.append(commanders);
          const list=document.createElement("div");list.className="site-map-veto-list";
          (data.maps||[]).forEach(map=>{
            const item=document.createElement("div");item.className="site-map-veto-map"+(map.banned?" is-banned":"");
            const name=document.createElement("span");name.textContent=map.banned?"ЗАБАНЕНА · "+map.name:map.name;item.append(name);
            if(!map.banned&&data.status==="banning"&&data.is_commander){
              const ban=document.createElement("button");ban.type="button";ban.textContent="ЗАБАНИТЬ";
              ban.addEventListener("click",async()=>{ban.disabled=true;try{await api("/api/v1/matches/"+match.match_id+"/veto/ban",{method:"POST",body:{map_index:map.index}});await renderSiteMapVeto(match,target);}catch(error){ban.disabled=false;showApiError(error);}});
              item.append(ban);
            }
            list.append(item);
          });
          panel.append(list);
          const history=document.createElement("small");history.textContent=(data.bans||[]).length?"ПОРЯДОК БАНОВ · "+data.bans.map(b=>"К"+b.team+": "+b.map_name).join(" · "):"ОЖИДАНИЕ ПЕРВОГО БАНА";
          panel.append(history);target.append(panel);
        }catch(error){
          if(!String(error?.message||"").includes("404"))console.warn("Map Veto:",error);
        }
      }

      function buildActiveMatchChat(matchId) {
        const section=document.createElement("section");
        section.className="active-match-chat";
        section.dataset.matchChatId=String(matchId);
        const head=document.createElement("div");head.className="active-match-chat-head";
        const title=document.createElement("strong");title.textContent="MATCH CHAT";
        const state=document.createElement("small");state.textContent="ТОЛЬКО УЧАСТНИКИ МАТЧА";
        head.append(title,state);
        const messages=document.createElement("div");messages.className="active-match-chat-messages";messages.setAttribute("aria-live","polite");
        const form=document.createElement("form");form.className="active-match-chat-compose";
        const input=document.createElement("input");input.type="text";input.maxLength=1000;input.autocomplete="off";input.placeholder="Написать сообщение…";
        const imageButton=document.createElement("button");imageButton.type="button";imageButton.textContent="СКРИН";
        const send=document.createElement("button");send.type="submit";send.textContent="ОТПРАВИТЬ";
        const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.hidden=true;
        const error=document.createElement("div");error.className="active-match-chat-error";error.setAttribute("aria-live","polite");
        form.append(input,imageButton,send,picker);
        section.append(head,messages,form,error);
        imageButton.addEventListener("click",()=>picker.click());
        form.addEventListener("submit",async event=>{
          event.preventDefault();
          const textValue=input.value.trim();
          if(!textValue)return;
          send.disabled=true;error.textContent="";
          try{
            await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/chat",{method:"POST",body:{text:textValue}});
            input.value="";
            await loadActiveMatchChat(matchId,section,true);
          }catch(e){error.textContent=friendlyError(e);}
          finally{send.disabled=false;}
        });
        picker.addEventListener("change",async()=>{
          const file=picker.files?.[0];if(!file)return;
          if(file.size>8*1024*1024){error.textContent="Скриншот должен быть не больше 8 МБ.";picker.value="";return;}
          if(!["image/jpeg","image/png","image/webp"].includes(file.type)){error.textContent="Поддерживаются JPG, PNG и WEBP.";picker.value="";return;}
          imageButton.disabled=true;error.textContent="ОТПРАВЛЯЕМ СКРИНШОТ…";
          try{
            const formData=new FormData();formData.append("file",file,file.name);
            await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/chat/image",{method:"POST",formData});
            error.textContent="";
            await loadActiveMatchChat(matchId,section,true);
          }catch(e){error.textContent=friendlyError(e);}
          finally{imageButton.disabled=false;picker.value="";}
        });
        return section;
      }

      async function loadActiveMatchChat(matchId,panel,force=false) {
        if(!panel?.isConnected)return;
        const list=panel.querySelector(".active-match-chat-messages");
        const error=panel.querySelector(".active-match-chat-error");
        try{
          const data=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/chat");
          if(!panel.isConnected)return;
          const messages=Array.isArray(data.messages)?data.messages:[];
          const signature=JSON.stringify(messages.map(m=>[m.id,m.body,m.image_url,m.created_at]));
          if(!force&&panel.dataset.chatSignature===signature)return;
          panel.dataset.chatSignature=signature;
          const wasNearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<48;
          list.querySelectorAll("img[data-chat-object-url]").forEach(img=>{try{URL.revokeObjectURL(img.dataset.chatObjectUrl);}catch(_){}});
          list.replaceChildren();
          if(!messages.length){
            const empty=document.createElement("div");empty.className="active-match-chat-empty";empty.textContent="Сообщений пока нет. Начни общение.";
            list.append(empty);
          }else{
            const myId=Number(tg?.initDataUnsafe?.user?.id||0);
            messages.forEach(message=>{
              const item=document.createElement("article");
              item.className="active-match-chat-message"+(myId&&Number(message.user_id)===myId?" is-self":"");
              const meta=document.createElement("div");meta.className="active-match-chat-message-head";
              const name=document.createElement("strong");name.textContent=message.nickname||("Игрок #"+message.user_id);
              const time=document.createElement("time");
              const rawTime=String(message.created_at||"").trim();
              const isoTime=/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(rawTime)?rawTime.replace(" ","T")+"Z":rawTime.replace(" ","T").replace(/([+-]\d{2})$/,"$1:00");
              const date=new Date(isoTime);
              time.textContent=Number.isNaN(date.getTime())?"":date.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
              meta.append(name,time);item.append(meta);
              if(message.body){const body=document.createElement("p");body.textContent=message.body;item.append(body);}
              if(message.image_url){
                const image=document.createElement("img");image.alt="Скриншот комнаты Block Strike";image.loading="lazy";image.style.cursor="zoom-in";
                image.addEventListener("click",()=>{if(image.src)window.open(image.src,"_blank","noopener");});
                item.append(image);
                fetch(apiBase+message.image_url,{headers:{"X-Telegram-Init-Data":tg?.initData||""},cache:"no-store"})
                  .then(response=>{if(!response.ok)throw new Error("IMAGE_LOAD_FAILED");return response.blob();})
                  .then(blob=>{if(!image.isConnected)return;const objectUrl=URL.createObjectURL(blob);image.dataset.chatObjectUrl=objectUrl;image.src=objectUrl;})
                  .catch(()=>{if(image.isConnected)image.alt="Не удалось загрузить скриншот";});
              }
              list.append(item);
            });
          }
          if(wasNearBottom||force)list.scrollTop=list.scrollHeight;
          error.textContent="";
        }catch(e){
          if(panel.isConnected)error.textContent=friendlyError(e);
        }
      }

      function refreshActiveMatchChat(){
        if(document.hidden||$("view-matches")?.hidden)return;
        const match=matchActiveSnapshot;
        if(!match?.match_id)return;
        const panel=document.querySelector('.active-match-chat[data-match-chat-id="'+String(match.match_id)+'"]');
        if(panel)loadActiveMatchChat(match.match_id,panel);
      }

      function renderActive(target, match, queue) {
        if (!match) {
          target.hidden = true;
          target.replaceChildren();
          return;
        }
        target.hidden = false;
        target.className = "rowcard active-match-card";
        target.replaceChildren();
        const left = document.createElement("div");
        left.className = "active-match-heading";
        const title = document.createElement("strong");
        const detail = document.createElement("small");
        const right = document.createElement("div");
        right.className = "rowvalue";

        const statusCode=String(match.status||"").toLowerCase();
        const vetoCode=String(match.veto_status||match.map_veto_status||match.veto?.status||"").toLowerCase();
        const matchIsRunning=["active","in_progress","running","started","playing","in_game"].includes(statusCode);
        const mapBanActive=["banning","map_ban","map_veto","map_banning","veto"].includes(statusCode)||["banning","map_ban","map_veto","map_banning","veto"].includes(vetoCode);
        const phaseLabel=matchIsRunning?"МАТЧ ИДЁТ":mapBanActive?"БАН КАРТ":(match.map?"КАРТА ОПРЕДЕЛЕНА":"ОЖИДАНИЕ ИГРОКОВ");
        title.textContent="VORTEX MATCH ROOM · #"+match.match_id;
        detail.textContent=(match.mode_name||match.mode||"RANKED")+" · "+(match.map||"Карта не выбрана")+" · "+(match.opponent||"Состав матча");
        right.textContent=phaseLabel;
        left.append(title,right,detail);target.append(left);
        document.querySelectorAll("button,[role='button'],a").forEach(node=>{
          const label=(node.textContent||"").replace(/\s+/g," ").trim();
          if(!/^МАТЧ 1V1 · ТЕСТ$/i.test(label))return;
          let parent=node,hasFixedLayer=false;
          while(parent&&parent!==document.body){if(getComputedStyle(parent).position==="fixed"){hasFixedLayer=true;break;}parent=parent.parentElement;}
          if(hasFixedLayer)node.hidden=true;
        });
        const home=target.parentElement;if(home&&target!==home.firstElementChild)home.insertBefore(target,home.firstElementChild);
        if(Array.isArray(match.players)&&match.players.length){
          const roster=document.createElement("div");roster.className="vortex-live-room-teams";
          [1,2].forEach(team=>{
            const side=document.createElement("section");side.className="vortex-live-room-side";
            const heading=document.createElement("strong");heading.textContent="КОМАНДА "+(team===1?"A":"B");side.append(heading);
            match.players.filter(p=>Number(p.team||0)===team).forEach(p=>{
              const item=document.createElement("div");item.className="match-acceptance-player active-match-player-card";
              const avatar=p.avatar_url?document.createElement("img"):document.createElement("span");
              if(p.avatar_url){avatar.alt="";avatar.loading="lazy";loadProtectedPlayerImage(avatar,p.avatar_url,()=>avatar.removeAttribute("src"));}
              else avatar.textContent=(p.nickname||"?").trim().slice(0,1).toUpperCase();
              avatar.className="active-match-avatar";
              const info=document.createElement("div");info.className="active-match-player-info";
              const name=document.createElement("strong"),meta=document.createElement("small");
              name.textContent=(p.is_captain||p.captain||p.is_commander||p.role==="captain"?"♛ ":"")+(p.nickname||("Игрок #"+p.user_id))+(p.is_self?" · ВЫ":"");
              meta.textContent="ELO "+Number(p.elo||0)+" · "+(p.is_self?"ТВОЙ ПРОФИЛЬ":"УЧАСТНИК МАТЧА");
              info.append(name,meta);item.append(avatar,info);side.append(item);
            });
            roster.append(side);
          });
          target.append(roster);
        }

        const meta=document.createElement("div");meta.className="active-match-meta";
        const parseUtcTimestamp=value=>{
          if(!value)return NaN;
          let raw=String(value).trim();
          if(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(raw))raw=raw.replace(" ","T")+"Z";
          const parsed=Date.parse(raw);
          return Number.isFinite(parsed)?parsed:NaN;
        };
        const createdAt=parseUtcTimestamp(match.created_at);
        [match.mode_name||match.mode,match.map,Number.isFinite(createdAt)?new Date(createdAt).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):""].filter(Boolean).forEach(value=>{const chip=document.createElement("span");chip.textContent=value;meta.append(chip);});target.append(meta);
        if(matchIsRunning){
          const timer=document.createElement("div");timer.className="active-match-timer";target.append(timer);
          const startedAt=parseUtcTimestamp(match.started_at||match.game_started_at||match.match_started_at);
          if(Number.isFinite(startedAt)){
            let timerId=0;
            const tick=()=>{if(!target.isConnected){clearInterval(timerId);return;}const elapsed=Math.max(0,Math.floor((Date.now()-startedAt)/1000));timer.textContent="МАТЧ ИДЁТ · "+String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");};
            timerId=setInterval(tick,1000);tick();
          }else timer.textContent="МАТЧ ИДЁТ · ВРЕМЯ СТАРТА НЕ ПЕРЕДАНО";
        }

        if (match.room && match.room.password) {
          const room = document.createElement("div");
          room.className = "active-match-room";
          const heading = document.createElement("strong");
          heading.textContent = "КОМНАТА";
          room.append(heading);
          const addCopyRow = (label, value) => {
            const row = document.createElement("div");
            row.className = "active-match-room-row";
            const caption = document.createElement("span");
            caption.textContent = label;
            const data = document.createElement("strong");
            data.textContent = value;
            const copy = document.createElement("button");
            copy.type = "button";
            copy.textContent = "КОПИРОВАТЬ";
            copy.addEventListener("click", async () => {
              try {
                if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
                else if (tg?.Clipboard?.writeText) tg.Clipboard.writeText(value);
                else throw new Error("CLIPBOARD_UNAVAILABLE");
                copy.textContent = "СКОПИРОВАНО";
                setTimeout(() => { copy.textContent = "КОПИРОВАТЬ"; }, 1600);
              } catch (_) {
                copy.textContent = "НЕ УДАЛОСЬ";
                setTimeout(() => { copy.textContent = "КОПИРОВАТЬ"; }, 1600);
              }
            });
            row.append(caption, data, copy);
            room.append(row);
          };
          addCopyRow("ПАРОЛЬ", match.room.password);
          target.append(room);
        }
        const matchChat=buildActiveMatchChat(match.match_id);
        target.append(matchChat);
        loadActiveMatchChat(match.match_id,matchChat,true);
        const actions=document.createElement("div");actions.className="active-match-actions";
        const copyAll=document.createElement("button");copyAll.type="button";copyAll.textContent="КОПИРОВАТЬ ВСЁ";
        copyAll.addEventListener("click",async()=>{
          const text=match.room?.password?"ПАРОЛЬ: "+match.room.password:"";if(!text)return;
          try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else if(tg?.Clipboard?.writeText)tg.Clipboard.writeText(text);else throw new Error("CLIPBOARD_UNAVAILABLE");copyAll.textContent="СКОПИРОВАНО";try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}}
          catch(_){copyAll.textContent="НЕ УДАЛОСЬ";}setTimeout(()=>{if(copyAll.isConnected)copyAll.textContent="КОПИРОВАТЬ ВСЁ";},1500);
        });
        const reportAction=document.createElement("button");reportAction.type="button";reportAction.className="admin-report-open";reportAction.textContent="ОТПРАВИТЬ РЕЗУЛЬТАТ";reportAction.addEventListener("click",()=>openMatchReportDialog(match));
        const leaveMatch=document.createElement("button");leaveMatch.type="button";leaveMatch.textContent="ПОКИНУТЬ МАТЧ · −10 REP";leaveMatch.className="social-btn";leaveMatch.addEventListener("click",async()=>{if(!confirm("Покинуть матч? Репутация уменьшится на 10."))return;leaveMatch.disabled=true;try{await api("/api/v1/competitive/matches/"+match.match_id+"/leave",{method:"POST"});leaveMatch.textContent="ШТРАФ ЗАФИКСИРОВАН";}catch(e){leaveMatch.disabled=false;status.textContent=e.message;}});actions.append(copyAll,reportAction,leaveMatch);target.append(actions);
        renderSiteMapVeto(match,target);
      }

      let vortexCoinBalance = null;
      function updateVortexCoins(balance) {
        const value = Math.max(0, Math.floor(Number(balance) || 0));
        const node = $("vortex-coins-value");
        if (!node) return;
        const previous = vortexCoinBalance;
        const changed = previous !== null && previous !== value;
        vortexCoinBalance = value;
        if (!changed) {
          node.textContent = value.toLocaleString("ru-RU");
          return;
        }
        node.classList.remove("vortex-coins-value-bump");
        void node.offsetWidth;
        node.classList.add("vortex-coins-value-bump");
        const started = performance.now(), duration = 720;
        const animate = now => {
          const progress = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          node.textContent = Math.round(previous + (value - previous) * eased).toLocaleString("ru-RU");
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }

      async function api(path, options = {}) {
        if (!apiBase) throw new Error("API_NOT_CONFIGURED");
        if (!tg?.initData) throw new Error("OPEN_IN_TELEGRAM");
        const method = options.method || "GET";
        const headers = {
          "X-Telegram-Init-Data": tg.initData,
          "Accept": "application/json"
        };
        const isFormData = options.formData instanceof FormData;
        if (options.body !== undefined && !isFormData) headers["Content-Type"] = "application/json";
        const controller = new AbortController();
        const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 15000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        let response;
        try {
          response = await fetch(apiBase + path, {
            method,
            headers,
            body: isFormData ? options.formData : (options.body === undefined ? undefined : JSON.stringify(options.body)),
            cache: "no-store",
            signal: controller.signal
          });
        } catch (fetchError) {
          if (fetchError && fetchError.name === "AbortError") {
            const timeoutError = new Error("API_TIMEOUT");
            timeoutError.path = path;
            timeoutError.method = method;
            timeoutError.timeoutMs = timeoutMs;
            throw timeoutError;
          }
          const networkError = new Error("API_NETWORK_ERROR");
          networkError.path = path;
          networkError.method = method;
          networkError.cause = fetchError;
          throw networkError;
        } finally {
          clearTimeout(timeoutId);
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const detail = data.detail ?? data.error ?? response.statusText ?? "Неизвестная ошибка сервера";
          const message = typeof detail === "string" ? detail : JSON.stringify(detail);
          const error = new Error(message);
          error.status = response.status;
          error.method = method;
          error.path = path;
          error.detail = detail;
          throw error;
        }
        return data;
      }

      // Expose the authenticated API client to standalone feature scripts.
      window.vortexApi = api;

      $("vortex-coins")?.addEventListener("click", async () => {
        const button = $("vortex-coins");
        if (!button || button.disabled) return;
        button.disabled = true;
        try {
          const result = await api("/api/v1/coins/daily", {method:"POST"});
          updateVortexCoins(Number(result.balance || 0));
          const storeBalance = $("store-balance");
          if (storeBalance) storeBalance.textContent = Number(result.balance || 0).toLocaleString("ru-RU");
          loadVortexCoinHistory();
          if (result.claimed) {
            alert("Ежедневный бонус: +" + result.amount + " Vortex Coins. День серии: " + result.streak_days + "/7.");
          } else {
            alert("Ежедневный бонус уже получен сегодня. Заходи завтра!");
          }
        } catch (error) {
          alert(formatApiError(error));
        } finally {
          button.disabled = false;
        }
      });

      function formatApiError(error) {
        if (error.message === "API_NOT_CONFIGURED") return "API_NOT_CONFIGURED · Не указан адрес API.";
        if (error.message === "OPEN_IN_TELEGRAM") return "OPEN_IN_TELEGRAM · Открой Mini App через Telegram.";
        const code = Number(error.status);
        if (!Number.isFinite(code)) return error.message || "Неизвестная ошибка.";
        const method = error.method || "REQUEST";
        const path = error.path || "(путь неизвестен)";
        const detail = error.message && error.message !== "API_ERROR" ? error.message : "Сервер не вернул описание ошибки.";
        const meaning = ({
          400: "Неверный запрос",
          401: "Не пройдена авторизация Telegram",
          403: "Доступ запрещён",
          404: "Маршрут или ресурс не найден",
          405: "Метод запроса не поддерживается",
          422: "Сервер не принял данные запроса",
          429: "Слишком много запросов",
          500: "Внутренняя ошибка сервера",
          502: "Ошибка шлюза или прокси",
          503: "Сервис временно недоступен",
          504: "Шлюз не дождался ответа сервера"
        })[code] || "Ошибка HTTP";
        return "HTTP " + code + " · " + method + " " + path + " · " + meaning + " · " + detail;
      }

      function showApiError(error) {
        status.textContent = formatApiError(error);
        if (error.status === 404 && /profile|me|player/i.test(error.path || "")) {
          $("player-name").textContent = "Нет регистрации";
        }
      }

      let ownModeration = null;
      function showPunishmentNotice(item) {
        if (!item) return;
        document.querySelector(".vortex-punishment-backdrop")?.remove();
        const overlay=document.createElement("div");
        overlay.className="vortex-punishment-backdrop";
        overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
        const card=document.createElement("section");card.className="vortex-punishment-card";
        const icon=document.createElement("div");icon.className="vortex-punishment-icon";icon.textContent="⛨";
        const kicker=document.createElement("div");kicker.className="vortex-punishment-kicker";kicker.textContent="VORTEX FACEIT · MODERATION";
        const title=document.createElement("h2");title.textContent=item.kind==="ban"?"ДОСТУП ОГРАНИЧЕН":"ПОИСК ИГР ОГРАНИЧЕН";
        const description=document.createElement("p");description.textContent=item.kind==="ban"?"Администрация ограничила доступ к VORTEX FACEIT.":"На ваш аккаунт наложено наказание. Пока действует мут, поиск матчей и отправка сообщений недоступны.";
        const meta=document.createElement("div");meta.className="vortex-punishment-meta";
        const reasonLabel=document.createElement("small");reasonLabel.textContent="ПРИЧИНА";
        const reason=document.createElement("strong");reason.textContent=item.reason||"Не указана";
        const untilLabel=document.createElement("small");untilLabel.textContent="СРОК НАКАЗАНИЯ";
        const until=document.createElement("strong");until.textContent=item.expires_at?new Date(item.expires_at).toLocaleString("ru-RU"):"Бессрочно";
        meta.append(reasonLabel,reason,untilLabel,until);
        const close=document.createElement("button");close.type="button";close.className="vortex-punishment-close";close.textContent="ПОНЯТНО";
        close.addEventListener("click",()=>overlay.remove());
        card.append(icon,kicker,title,description,meta,close);overlay.append(card);
        overlay.addEventListener("click",event=>{if(event.target===overlay)overlay.remove();});
        document.body.append(overlay);
      }
      async function loadOwnModerationNotice() {
        try {
          const result=await api("/api/v1/moderation/status");
          ownModeration=result.restricted?result.item:null;
          if(ownModeration)showPunishmentNotice(ownModeration);
        } catch (_) {}
      }


      /* ===== VORTEX visual helpers (display only) ===== */
      const LVL_MIN = [0, 250, 500, 750, 1000, 1201, 1401, 1601, 1801, 2001];
      const LVL_RGB = {1:[154,157,168],2:[105,189,120],3:[82,199,165],4:[78,182,216],5:[86,142,232],6:[119,119,232],7:[152,112,223],8:[189,105,206],9:[225,123,85],10:[240,68,85]};
      const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
      const ringEl = $("ring");
      let arcToken = 0;

      function setAvatar(url, name, onError) {
        const box = $("avatar-inner");
        if (!box) return;
        box.replaceChildren();
        const initial = (String(name || "V").trim()[0] || "V").toUpperCase();
        const fallback = () => { box.replaceChildren(); const s = document.createElement("span"); s.textContent = initial; box.append(s); };
        if (!url) { fallback(); return; }
        const img = new Image();
        img.alt = "";
        img.referrerPolicy = "no-referrer";
        img.onerror = () => {
          fallback();
          if (typeof onError === "function") onError();
        };
        box.append(img);
        const protectedUrl = apiBase && url.startsWith(apiBase + "/") ? url.slice(apiBase.length) : url;
        if (/^(https?:|blob:|data:)/i.test(protectedUrl)) img.src = protectedUrl;
        else loadProtectedPlayerImage(img, protectedUrl, fallback);
      }

      function levelInfo(p) {
        const elo = Math.max(0, Number(p.elo) || 0);
        // The ring always displays the numeric level (1–10), never the raw ELO value.
        let lvl = 1;
        LVL_MIN.forEach((minimum, index) => { if (elo >= minimum) lvl = index + 1; });
        let pct = 100;
        if (lvl < 10) pct = clamp(Math.round((elo - LVL_MIN[lvl - 1]) / (LVL_MIN[lvl] - LVL_MIN[lvl - 1]) * 100), 0, 100);
        return { lvl, pct };
      }

      function paintArc(deg, full) {
        const startGap = 58;
        const endGap = 28;
        ringEl.style.setProperty("--a", deg.toFixed(2) + "deg");
        ringEl.style.setProperty("--s", startGap.toFixed(2) + "deg");
        ringEl.style.setProperty("--e", endGap.toFixed(2) + "deg");
      }

      function animateArc(pct) {
        const startGap = 58;
        const endGap = 28;
        const lineStart = startGap + 15;
        const visibleSpan = 360 - endGap - lineStart;
        const fraction = clamp(pct, 0, 100) / 100;
        const initial = lineStart + endGap;
        const target = initial + visibleSpan * fraction;
        const token = ++arcToken;
        paintArc(initial);
        requestAnimationFrame(() => {
          if (token === arcToken) paintArc(target);
        });
      }

      function revealNumericStats() {
        const ids = ["rating-text", "wins", "winrate", "matches", "losses", "lvl-num", "prog-label", "lvl-label", "lvl-next"];
        ids.forEach((id, index) => {
          const element = $(id);
          if (!element || !element.textContent.trim()) return;
          element.classList.remove("number-reveal");
          element.style.animationDelay = (index * 145) + "ms";
          void element.offsetWidth;
          element.classList.add("number-reveal");
        });
      }

      function animateProfileNumber(id, target, suffix = "") {
        const node = $(id);
        if (!node || !Number.isFinite(Number(target))) {
          if (node) node.textContent = "—";
          return;
        }
        const value = Math.max(0, Number(target));
        const started = performance.now();
        const duration = 1350;
        const render = (now) => {
          const t = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - t, 4);
          const current = Math.round(value * eased);
          node.textContent = current.toLocaleString("ru-RU") + suffix;
          if (id === "winrate") node.dataset.value = current + "%";
          if (t < 1) requestAnimationFrame(render);
        };
        requestAnimationFrame(render);
      }

      const VORTEX_PROFILE_SCENE_ITEMS={
        background_vortex_city:"city",background_vortex_neon:"neon",background_vortex_space:"space",
        background_vortex_fire:"fire",background_vortex_snow:"snow",background_vortex_vortex:"vortex",
        background_vortex_matrix:"matrix",background_vortex_sakura:"sakura",background_vortex_meteor:"meteor",
        background_vortex_forest:"forest",background_vortex_gold:"gold"
      };
      function stopVortexProfileScene(profileCard){
        const mounted=profileCard&&profileCard._vortexProfileScene;
        if(mounted){mounted.stop();profileCard._vortexProfileScene=null;}
        profileCard?.querySelectorAll(":scope > .vortex-profile-scene-host").forEach(node=>node.remove());
      }
      function applyProfileCanvasBackground(profileCard,backgroundId){
        if(!profileCard)return;
        const id=String(backgroundId||"");
        stopVortexProfileScene(profileCard);
        if(!id){
          profileCard.removeAttribute("data-vortex-background-id");
          profileCard.classList.remove("vortex-canvas-profile");
          window.VortexBackgrounds?.destroy(profileCard);
          return;
        }
        profileCard.dataset.vortexBackgroundId=id;
        const scene=VORTEX_PROFILE_SCENE_ITEMS[id];
        if(scene&&window.VortexBG){
          window.VortexBackgrounds?.destroy(profileCard);
          profileCard.classList.add("vortex-canvas-profile");
          const host=document.createElement("div");
          host.className="vortex-profile-scene-host";
          host.style.cssText="position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;border-radius:inherit";
          profileCard.prepend(host);
          profileCard._vortexProfileScene=window.VortexBG.mount(host,scene);
          return;
        }
        profileCard.classList.remove("vortex-canvas-profile");
        window.VortexBackgrounds?.apply(profileCard,id);
      }
      function previewVortexBackground(itemId){
        const source=document.querySelector("#view-profile .profile")||document.querySelector(".player-profile-window .profile")||document.querySelector(".profile");
        const item=vortexStoreItems.find(entry=>entry.item_id===itemId);
        if(!item){$("vortex-store-note").textContent="Не удалось найти предмет фона.";return;}
        document.querySelector(".vortex-background-preview")?.remove();
        const overlay=document.createElement("div");overlay.className="vortex-background-preview";
        const panel=document.createElement("section");panel.className="vortex-background-preview-panel";
        panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","Предпросмотр фона");
        const head=document.createElement("div");head.className="vortex-background-preview-head";
        const heading=document.createElement("strong");heading.textContent="ПРЕДПРОСМОТР ФОНА";
        const headClose=document.createElement("button");headClose.type="button";headClose.setAttribute("aria-label","Закрыть");headClose.textContent="✕";head.append(heading,headClose);
        const cardWrap=document.createElement("div");cardWrap.className="vortex-background-preview-card";
        let clone;
        if(source){
          clone=source.cloneNode(true);
          clone.removeAttribute("id");
          clone.querySelectorAll(".vortex-background-canvas").forEach(node=>node.remove());
          clone.classList.remove("vortex-canvas-profile");
          clone.removeAttribute("data-vortex-rarity");
          clone.removeAttribute("data-vortex-background-id");
        }else{
          clone=document.createElement("div");clone.className="profile vortex-preview-scene";
          const label=document.createElement("div");label.className="vortex-preview-scene-label";
          const title=document.createElement("strong");title.textContent="VORTEX";
          const subtitle=document.createElement("small");subtitle.textContent="ПРЕДПРОСМОТР ФОНА ПРОФИЛЯ";
          label.append(title,subtitle);clone.append(label);
        }
        cardWrap.append(clone);
        const details=document.createElement("div");details.className="vortex-background-preview-details";
        const name=document.createElement("strong");name.textContent=item.name||"Фон профиля";
        const meta=document.createElement("small");meta.textContent=(rarityNames[item.rarity]||"ОБЫЧНЫЙ")+" · "+(Number(item.price)===0?"БЕСПЛАТНО":Number(item.price).toLocaleString("ru-RU")+" ◈");
        const description=document.createElement("p");description.textContent=item.description||"Анимированный фон профиля VORTEX.";
        details.append(name,meta,description);
        const controls=document.createElement("div");controls.className="vortex-background-preview-controls";
        const action=document.createElement("button");action.type="button";action.className="vortex-preview-action";
        const closeButton=document.createElement("button");closeButton.type="button";closeButton.className="vortex-preview-close";closeButton.textContent="ЗАКРЫТЬ";
        const owned=!!Number(item.owned),equipped=!!Number(item.equipped),balance=Number(vortexCoinBalance||0);
        if(owned){action.textContent=equipped?"НАДЕТО":"НАДЕТЬ";action.disabled=equipped;}
        else{action.textContent="КУПИТЬ · "+Number(item.price).toLocaleString("ru-RU")+" ◈";action.disabled=Number(item.price)>balance;}
        controls.append(action,closeButton);
        const note=document.createElement("small");note.className="vortex-background-preview-note";
        note.textContent="Это временный просмотр. Покупка и экипировка не изменяются, пока ты не нажмёшь кнопку действия.";
        panel.append(head,cardWrap,details,controls,note);overlay.append(panel);
        document.body.append(overlay);
        clone.dataset.vortexBackgroundId=itemId;
        requestAnimationFrame(()=>applyProfileCanvasBackground(clone,itemId));
        const close=()=>{stopVortexProfileScene(clone);window.VortexBackgrounds?.destroy(clone);overlay.remove();};
        headClose.addEventListener("click",close);closeButton.addEventListener("click",close);
        action.addEventListener("click",async()=>{
          if(owned){
            action.disabled=true;action.textContent="НАДЕВАЕМ…";
            try{
              await api("/api/v1/coins/equip",{method:"POST",body:{item_id:itemId}});
              close();await loadProfile();await loadVortexStore();
              $("vortex-store-note").textContent="Фон надет и сохранён в профиле.";
            }catch(error){action.disabled=false;action.textContent="НАДЕТЬ";$("vortex-store-note").textContent=formatApiError(error);}
          }else{
            await buyVortexItem(item,action);
            if(Number(item.owned)||$("vortex-store-note").textContent==="Предмет добавлен в коллекцию.")close();
          }
        });
        overlay.addEventListener("click",event=>{if(event.target===overlay)close();});
      }
      function applyVortexProfile(p) {
        p = p || {};
        const setText = (id, value) => { const node = $(id); if (node) node.textContent = String(value); };
        const setStyle = (node, key, value) => { if (node) node.style.setProperty(key, value); };
        const elo = Number(p.elo);
        if (Number.isFinite(elo)) animateProfileNumber("rating-text", elo, " ELO");
        else setText("rating-text", (p.elo ?? "—") + " ELO");
        const wins = Number(p.wins), rate = Number(p.win_rate);
        let matches = Number(p.matches ?? p.total_matches);
        let losses = Number(p.losses);
        if (!Number.isFinite(matches)) {
          if (Number.isFinite(losses) && Number.isFinite(wins)) matches = wins + losses;
          else if (Number.isFinite(wins) && Number.isFinite(rate) && rate > 0) matches = Math.round(wins * 100 / rate);
        }
        if (!Number.isFinite(losses) && Number.isFinite(matches) && Number.isFinite(wins)) losses = Math.max(0, matches - wins);
        const hasMatches = Number.isFinite(matches) && matches > 0;
        const winRateValue = Number.isFinite(rate) ? Math.max(0, Math.min(100, rate)) : 0;
        const winRateNode = $("winrate");
        if (!hasMatches) {
          setText("matches", "—"); setText("wins", "—"); setText("losses", "—");
          setText("winrate", "—");
          if (winRateNode) {
            winRateNode.style.setProperty("--win-rate", "0");
            winRateNode.dataset.value = "—";
          }
          setText("matches-context", "Сыграй первый матч");
          setText("wins-context", "Первая победа впереди");
          setText("losses-context", "Поражений пока нет");
          setText("winrate-context", "Нет сыгранных матчей");
        } else {
          animateProfileNumber("matches", matches);
          animateProfileNumber("wins", wins);
          animateProfileNumber("losses", losses);
          if (winRateNode) {
            winRateNode.style.setProperty("--win-rate", "0");
            winRateNode.dataset.value = "0%";
            requestAnimationFrame(() => requestAnimationFrame(() => winRateNode.style.setProperty("--win-rate", String(winRateValue))));
            animateProfileNumber("winrate", winRateValue, "%");
          }
        }

        const { lvl, pct } = levelInfo(p);
        const rgb = LVL_RGB[lvl];
        const color = "rgb(" + rgb.join(",") + ")";
        setStyle(ringEl, "--lc", color);
        setStyle(ringEl, "--lcr", rgb.join(","));
        setStyle(document.querySelector(".profile"), "--lc", color);
        setStyle(document.querySelector(".elo-pill"), "--elo-level-color", color);
        setStyle($("prog-fill"), "--lc", color);
        setText("lvl-num", lvl);
        setText("lvl-label", "УР. " + lvl);
        setText("lvl-next", lvl >= 10 ? "Максимальный уровень" : "Уровень " + lvl + " → " + (lvl + 1));
        const nextElo = Number(p.next_elo);
        const remainingElo = Number.isFinite(nextElo) ? Math.max(0, nextElo - Number(p.elo || 0)) : 0;
        const progressBar=$("profile-level-progress"),progressHint=$("profile-progress-hint");if(progressBar){progressBar.dataset.remaining=String(remainingElo);progressBar.dataset.nextLevel=String(lvl>=10?lvl:lvl+1);progressBar.setAttribute("aria-label",lvl>=10?"Достигнут максимальный уровень":"Прогресс до уровня "+(lvl+1));}if(progressHint)progressHint.textContent=lvl>=10?"Максимальный уровень":remainingElo+" ELO до уровня "+(lvl+1);const step=$("profile-level-step");if(step)step.textContent="";
        setAvatar(p.avatar_visible === false ? null : (p.avatar || p.avatar_url || tg?.initDataUnsafe?.user?.photo_url), p.nickname);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const fill = $("prog-fill");
          if (fill) fill.style.width = pct + "%";
        }));
        if (ringEl) animateArc(100);
        revealNumericStats();
      }
      const profileProgressBar=$("profile-level-progress");
      if(profileProgressBar){const revealProgressHint=()=>{const hint=$("profile-progress-hint");if(!hint)return;hint.hidden=false;clearTimeout(profileProgressBar._hintTimer);profileProgressBar._hintTimer=setTimeout(()=>{hint.hidden=true;},2600);};profileProgressBar.addEventListener("click",revealProgressHint);profileProgressBar.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();revealProgressHint();}});}
      let vortexArchiveCache = null;
      function vortexArchiveLine(label, value) {
        const row=document.createElement("div");
        row.style.cssText="display:flex;justify-content:space-between;gap:10px;padding:9px 10px;border:1px solid rgba(145,119,205,.2);border-radius:10px;background:rgba(12,10,22,.4);font-size:10px";
        const a=document.createElement("span");a.style.color="#aaa2c0";a.textContent=label;
        const b=document.createElement("strong");b.style.color="#e8ddff";b.textContent=String(value);
        row.append(a,b);return row;
      }
      async function showVortexArchive(kind) {
        const target=$("vortex-archive-content");if(!target)return;
        target.hidden=false;target.replaceChildren();
        const loading=document.createElement("div");loading.className="empty";loading.textContent="ЗАГРУЖАЕМ АРХИВ…";target.append(loading);
        try {
          if(!vortexArchiveCache) vortexArchiveCache=await api("/api/v1/history/me");
          target.replaceChildren();
          if(kind==="history") {
            const c=vortexArchiveCache.career||{};
            const title=document.createElement("strong");title.textContent="СТАТИСТИКА · "+(vortexArchiveCache.player?.nickname||"ИГРОК");title.style.cssText="display:block;margin:4px 0 10px;color:#d8c5ff;font-size:12px";
            target.append(title);

            [["МАТЧИ",c.matches],["ПОБЕДЫ",c.wins],["ПОРАЖЕНИЯ",c.losses],["УБИЙСТВА",c.kills],["СМЕРТИ",c.deaths],["K/D",c.kd],["ПРОЦЕНТ ПОБЕД",String(c.win_rate||0)+"%"],["ЛУЧШЕ УБИЙСТВ ЗА МАТЧ",c.best_kills]].forEach(([a,b])=>target.append(vortexArchiveLine(a,b??0)));
            const modesTitle=document.createElement("strong");modesTitle.textContent="РЕЙТИНГИ ПО РЕЖИМАМ";modesTitle.style.cssText="display:block;margin:14px 0 8px;color:#d8c5ff;font-size:10px";target.append(modesTitle);
            (vortexArchiveCache.modes||[]).forEach(m=>target.append(vortexArchiveLine(m.mode+" · "+m.matches+" МАТЧЕЙ",m.elo+" ELO · "+m.wins+"W / "+m.losses+"L")));
            const mapTitle=document.createElement("strong");mapTitle.textContent="СТАТИСТИКА ПО КАРТАМ";mapTitle.style.cssText="display:block;margin:16px 0 8px;color:#d8c5ff;font-size:10px";target.append(mapTitle);
            (vortexArchiveCache.maps||[]).forEach(m=>{
              const card=document.createElement("div");card.style.cssText="display:grid;gap:6px;padding:10px;margin:6px 0;border:1px solid rgba(145,119,205,.22);border-radius:12px;background:rgba(12,10,22,.45)";
              const name=document.createElement("strong");name.textContent=m.map;name.style.cssText="font-size:11px;color:#e8ddff";card.append(name);
              [["МАТЧИ · ПОБЕДЫ",m.matches+" · "+m.wins],["СРЕДНИЙ K/D",m.kd],["СРЕДНИЙ K/D ЗА МАТЧ",m.avg_match_kd],["ЛУЧШИЙ K/D",m.best_kd],["УБИЙСТВА / СМЕРТИ",m.kills+" / "+m.deaths],["ПОБЕД",m.win_rate+"%"]].forEach(([a,b])=>card.append(vortexArchiveLine(a,b)));target.append(card);
            });
            if(!(vortexArchiveCache.maps||[]).length){const empty=document.createElement("p");empty.textContent="Статистика по картам появится после подтверждённых матчей с указанной картой.";empty.style.color="#aaa2c0";target.append(empty);}
            const eloTitle=document.createElement("strong");eloTitle.textContent="ДВИЖЕНИЕ ELO";eloTitle.style.cssText="display:block;margin:16px 0 8px;color:#d8c5ff;font-size:10px";target.append(eloTitle);
            const eloRows=vortexArchiveCache.elo_history||[],modeSelect=document.createElement("select");modeSelect.style.cssText="width:100%;margin:4px 0 10px;padding:10px;border-radius:10px;background:#171326;color:#e8ddff;border:1px solid rgba(145,119,205,.3)";
            const availableModes=[...new Set(eloRows.map(x=>x.mode))];if(!availableModes.length)(vortexArchiveCache.modes||[]).forEach(x=>availableModes.push(x.mode));
            availableModes.forEach(mode=>{const option=document.createElement("option");option.value=mode;option.textContent=mode;modeSelect.append(option);});target.append(modeSelect);
            const chartWrap=document.createElement("div");chartWrap.style.cssText="padding:8px;border:1px solid rgba(145,119,205,.22);border-radius:12px;background:rgba(12,10,22,.5)";target.append(chartWrap);
            const renderEloChart=()=>{
              chartWrap.replaceChildren();
              const points=eloRows.filter(x=>x.mode===modeSelect.value).slice().sort((a,b)=>new Date(a.date||0)-new Date(b.date||0));
              if(!points.length){
                const empty=document.createElement("div");empty.style.cssText="padding:18px 10px;text-align:center";
                const mark=document.createElement("div");mark.textContent="⌁";mark.style.cssText="font-size:34px;color:#a98bff;text-shadow:0 0 22px rgba(169,139,255,.55)";
                const msg=document.createElement("p");msg.textContent="ТРАЕКТОРИЯ ПОКА НЕ СФОРМИРОВАНА";msg.style.cssText="margin:5px 0;color:#e4d9ff;font-size:10px;font-weight:800;letter-spacing:.12em";
                const sub=document.createElement("small");sub.textContent="Новые матчи и изменения рейтинга создадут твою историю движения ELO.";sub.style.cssText="color:#9189aa;font-size:9px;line-height:1.5";
                empty.append(mark,msg,sub);chartWrap.append(empty);return;
              }
              const values=points.flatMap(p=>[Number(p.old_elo)||0,Number(p.new_elo)||0]);
              const low=Math.min(...values),high=Math.max(...values),range=Math.max(120,high-low),min=low-range*.18,max=high+range*.22;
              const w=680,h=250,left=54,right=22,top=32,bottom=34,innerW=w-left-right,innerH=h-top-bottom;
              const X=i=>left+(i/Math.max(1,points.length))*innerW;
              const Y=v=>top+(1-(v-min)/(max-min))*innerH;
              const coords=[[X(0),Y(points[0].old_elo),points[0].old_elo,null]];
              points.forEach((p,i)=>coords.push([X(i+1),Y(p.new_elo),p.new_elo,p]));
              const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
              svg.setAttribute("viewBox","0 0 "+w+" "+h);svg.setAttribute("width","100%");svg.setAttribute("role","img");svg.setAttribute("aria-label","Уникальная траектория рейтинга VORTEX ELO PULSE");svg.style.cssText="display:block;overflow:visible;max-width:100%;font-family:Inter,sans-serif";
              const defs=document.createElementNS(ns,"defs");
              defs.innerHTML='<linearGradient id="vxp-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7960c9"/><stop offset=".55" stop-color="#b18cff"/><stop offset="1" stop-color="#e3c5ff"/></linearGradient><linearGradient id="vxp-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a985ff" stop-opacity=".28"/><stop offset="1" stop-color="#7a4fc0" stop-opacity="0"/></linearGradient><filter id="vxp-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
              svg.append(defs);
              for(let j=0;j<4;j++){
                const val=min+(max-min)*(j/3),gy=Y(val),line=document.createElementNS(ns,"line");
                line.setAttribute("x1",left);line.setAttribute("x2",w-right);line.setAttribute("y1",gy);line.setAttribute("y2",gy);line.setAttribute("stroke","rgba(185,166,225,.14)");line.setAttribute("stroke-dasharray",j===3?"0":"3 7");svg.append(line);
                const label=document.createElementNS(ns,"text");label.setAttribute("x",left-10);label.setAttribute("y",gy+3);label.setAttribute("text-anchor","end");label.setAttribute("fill","#817997");label.setAttribute("font-size","10");label.textContent=Math.round(val);svg.append(label);
              }
              const pathFor=arr=>{
                if(arr.length<2)return "";
                let d="M "+arr[0][0]+" "+arr[0][1];
                for(let i=1;i<arr.length;i++){const prev=arr[i-1],cur=arr[i],mid=(prev[0]+cur[0])/2;d+=" C "+mid+" "+prev[1]+", "+mid+" "+cur[1]+", "+cur[0]+" "+cur[1];}
                return d;
              };
              const linePath=pathFor(coords),areaPath=linePath+" L "+coords[coords.length-1][0]+" "+(h-bottom)+" L "+coords[0][0]+" "+(h-bottom)+" Z";
              const area=document.createElementNS(ns,"path");area.setAttribute("d",areaPath);area.setAttribute("fill","url(#vxp-area)");svg.append(area);
              const glow=document.createElementNS(ns,"path");glow.setAttribute("d",linePath);glow.setAttribute("fill","none");glow.setAttribute("stroke","#a985ff");glow.setAttribute("stroke-width","9");glow.setAttribute("stroke-linecap","round");glow.setAttribute("opacity",".22");glow.setAttribute("filter","url(#vxp-glow)");svg.append(glow);
              const main=document.createElementNS(ns,"path");main.setAttribute("d",linePath);main.setAttribute("fill","none");main.setAttribute("stroke","url(#vxp-line)");main.setAttribute("stroke-width","3.2");main.setAttribute("stroke-linecap","round");main.setAttribute("stroke-linejoin","round");svg.append(main);
              const detail=document.createElement("div");detail.style.cssText="min-height:54px;margin:8px 2px 2px;padding:10px 11px;border:1px solid rgba(158,132,218,.24);border-radius:10px;background:linear-gradient(110deg,rgba(99,72,150,.2),rgba(16,14,28,.7))";
              const detailTitle=document.createElement("strong");detailTitle.textContent="ВЫБЕРИ ТОЧКУ НА ТРАЕКТОРИИ";detailTitle.style.cssText="display:block;color:#dfd1ff;font-size:9px;letter-spacing:.1em";
              const detailText=document.createElement("small");detailText.textContent="Здесь появятся детали изменения рейтинга";detailText.style.cssText="display:block;margin-top:5px;color:#968eaa;font-size:9px;line-height:1.5";detail.append(detailTitle,detailText);
              points.forEach((p,i)=>{
                const a=coords[i],b=coords[i+1],up=(Number(p.delta)||0)>=0;
                const eventLine=document.createElementNS(ns,"line");eventLine.setAttribute("x1",b[0]);eventLine.setAttribute("x2",b[0]);eventLine.setAttribute("y1",b[1]+(up?8:-8));eventLine.setAttribute("y2",h-bottom);eventLine.setAttribute("stroke",up?"rgba(157,133,238,.25)":"rgba(239,130,155,.28)");eventLine.setAttribute("stroke-dasharray","2 5");svg.append(eventLine);
                const node=document.createElementNS(ns,"circle");node.setAttribute("cx",b[0]);node.setAttribute("cy",b[1]);node.setAttribute("r",i===points.length-1?"6":"4.5");node.setAttribute("fill",up?"#c2a7ff":"#ff9caf");node.setAttribute("stroke","#171326");node.setAttribute("stroke-width","2");node.setAttribute("filter",i===points.length-1?"url(#vxp-glow)":"none");node.style.cursor="pointer";
                const eventName=p.source==="match"?"МАТЧ #"+p.match_id:p.source==="admin_adjustment"?"ИЗМЕНЕНИЕ АДМИНИСТРАТОРОМ":p.source==="admin_reset"?"СБРОС РЕЙТИНГА":"ИЗМЕНЕНИЕ ELO";
                const tip=document.createElementNS(ns,"title");tip.textContent=(p.date||"Дата не указана")+" · "+eventName+" · "+p.old_elo+" → "+p.new_elo+" ("+(up?"+":"")+p.delta+")";node.append(tip);
                node.addEventListener("click",()=>{detailTitle.textContent=eventName+" · "+(up?"РОСТ":"ПАДЕНИЕ");detailTitle.style.color=up?"#c7adff":"#ff9caf";detailText.textContent=(p.date||"Дата не указана")+" · "+p.old_elo+" → "+p.new_elo+" ELO · "+(up?"+":"")+p.delta+" · "+(p.reason||"Изменение рейтинга");});
                svg.append(node);
                if(i===points.length-1){const tag=document.createElementNS(ns,"text");tag.setAttribute("x",b[0]-8);tag.setAttribute("y",b[1]-15);tag.setAttribute("text-anchor","end");tag.setAttribute("fill","#eadfff");tag.setAttribute("font-size","11");tag.setAttribute("font-weight","800");tag.textContent=p.new_elo+" ELO";svg.append(tag);}
              });
              const first=points[0],last=points[points.length-1],peak=Math.max(...values),net=(Number(last.new_elo)||0)-(Number(first.old_elo)||0);
              const head=document.createElement("div");head.style.cssText="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:2px 2px 8px";
              [[ "ТЕКУЩИЙ",last.new_elo+"", "#e9dcff"],["ЛУЧШИЙ",peak+"","#c6a8ff"],["ПРОГРЕСС",(net>0?"+":"")+net,"#"+(net>=0?"a98bff":"ff91a8")]].forEach(([k,v,c])=>{const cell=document.createElement("div");cell.style.cssText="padding:9px 7px;border:1px solid rgba(158,132,218,.2);border-radius:10px;background:linear-gradient(145deg,rgba(103,76,157,.18),rgba(20,17,34,.6));min-width:0";const small=document.createElement("small");small.textContent=k;small.style.cssText="display:block;color:#9189aa;font-size:8px;letter-spacing:.1em";const strong=document.createElement("strong");strong.textContent=v;strong.style.cssText="display:block;margin-top:4px;color:"+c+";font-size:15px;overflow-wrap:anywhere";cell.append(small,strong);head.append(cell);});
              const axis=document.createElement("div");axis.style.cssText="display:flex;justify-content:space-between;gap:8px;margin:0 5px 2px;color:#817997;font-size:8px;letter-spacing:.06em";const firstDate=document.createElement("span"),lastDate=document.createElement("span");firstDate.textContent=first.date||"СТАРТ";lastDate.textContent=last.date||"СЕЙЧАС";axis.append(firstDate,lastDate);
              chartWrap.append(head,svg,axis,detail);
              const legend=document.createElement("div");legend.style.cssText="display:flex;gap:12px;flex-wrap:wrap;margin:9px 5px 2px;color:#9189aa;font-size:8px";legend.innerHTML='<span>● <span style="color:#c2a7ff">РОСТ</span></span><span>● <span style="color:#ff9caf">ПАДЕНИЕ</span></span><span style="margin-left:auto">НАЖМИ НА ТОЧКУ — ОТКРОЙ ДЕТАЛИ</span>';chartWrap.append(legend);
            };
            modeSelect.addEventListener("change",renderEloChart);renderEloChart();
            const historyTitle=document.createElement("strong");historyTitle.textContent="ИСТОРИЯ ИЗМЕНЕНИЙ ELO";historyTitle.style.cssText="display:block;margin:14px 0 8px;color:#d8c5ff;font-size:10px";target.append(historyTitle);
            [...eloRows].reverse().slice(0,30).forEach(event=>{
              const up=event.delta>=0,row=document.createElement("div");row.style.cssText="display:flex;justify-content:space-between;gap:8px;padding:9px 10px;margin:5px 0;border:1px solid rgba(145,119,205,.18);border-radius:10px;background:rgba(12,10,22,.4)";
              const left=document.createElement("div"),label=document.createElement("strong");label.textContent=(up?"↗ ":"↘ ")+event.mode;label.style.cssText="display:block;font-size:10px;color:"+(up?"#9b83ee":"#ef829b");
              const sub=document.createElement("small");sub.textContent=(event.source==="match"?"МАТЧ #"+event.match_id:event.source==="admin_adjustment"?"ИЗМЕНЕНИЕ АДМИНИСТРАТОРОМ":event.source==="admin_reset"?"СБРОС РЕЙТИНГА":"ИЗМЕНЕНИЕ ELO")+" · "+(event.date||"");sub.style.cssText="display:block;margin-top:4px;color:#aaa2c0;font-size:9px";left.append(label,sub);
              const delta=document.createElement("strong");delta.textContent=(up?"+":"")+event.delta;delta.style.cssText="align-self:center;font-size:12px;color:"+(up?"#9b83ee":"#ef829b");row.append(left,delta);target.append(row);
            });
            if(!eloRows.length){const empty=document.createElement("p");empty.textContent="История ELO начнёт записываться с новых матчей и изменений рейтинга.";empty.style.color="#aaa2c0";target.append(empty);}
            const heading=document.createElement("strong");heading.textContent="МОИ МАТЧИ";heading.style.cssText="display:block;margin:14px 0 8px;color:#d8c5ff;font-size:10px";target.append(heading);
            (vortexArchiveCache.matches||[]).forEach(m=>{
              const row=document.createElement("div");row.style.cssText="padding:10px;margin:6px 0;border:1px solid rgba(145,119,205,.2);border-radius:10px;background:rgba(12,10,22,.4)";
              const top=document.createElement("strong");top.style.cssText="display:block;font-size:10px;color:"+(m.result==="win"?"#7de0b3":"#ff9cae");top.textContent="#"+m.match_id+" · "+(m.result==="win"?"ПОБЕДА":"ПОРАЖЕНИЕ")+" · "+(m.score||"—");
              const sub=document.createElement("small");sub.style.cssText="display:block;margin-top:5px;color:#aaa2c0;font-size:9px;line-height:1.55";sub.textContent=(m.mode||"")+" · "+(m.map||"КАРТА НЕ УКАЗАНА")+" · K/D "+m.kills+"/"+m.deaths+" · ELO "+(m.elo_change===null?"—":(m.elo_change>0?"+":"")+m.elo_change);
              const season=document.createElement("small");season.style.cssText="display:block;margin-top:4px;color:#b99cf5;font-size:8px;letter-spacing:.04em";season.textContent=(m.season_name||"СЕЗОН НЕ ОПРЕДЕЛЁН")+" · "+(m.date||"ДАТА НЕ УКАЗАНА");
              row.append(top,sub,season);target.append(row);
            });
            if(!(vortexArchiveCache.matches||[]).length){const empty=document.createElement("p");empty.textContent="Завершённых матчей пока нет.";empty.style.color="#aaa2c0";target.append(empty);}
          } else {
            const seasons=(vortexArchiveCache.seasons||[]).slice().sort((a,b)=>Number(b.id)-Number(a.id));
            const tabs=document.createElement("div");tabs.style.cssText="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:0 0 10px";
            const list=document.createElement("div");target.append(tabs,list);
            const renderSeasonGroup=(group)=>{
              list.replaceChildren();
              const groups={
                current:{title:"ТЕКУЩИЙ СЕЗОН",items:seasons.filter(x=>x.period==="current"||x.is_current)},
                previous:{title:"ПРОШЛЫЙ СЕЗОН",items:seasons.filter(x=>x.period==="previous"||x.is_previous)},
                archive:{title:"АРХИВ ПРЕДЫДУЩИХ СЕЗОНОВ",items:seasons.filter(x=>x.period==="archive"&&!x.is_current&&!x.is_previous)},
                all:{title:"ВСЯ ИСТОРИЯ СЕЗОНОВ",items:seasons}
              };
              const selected=groups[group]||groups.all;
              const heading=document.createElement("strong");heading.textContent=selected.title;heading.style.cssText="display:block;margin:4px 0 9px;color:#d8c5ff;font-size:10px;letter-spacing:.1em";list.append(heading);
              if(!selected.items.length){const empty=document.createElement("p");empty.textContent=group==="current"?"Активный сезон ещё не содержит матчей.":group==="previous"?"Предыдущего завершённого сезона пока нет.":"В этом разделе пока нет сезонов.";empty.style.cssText="color:#aaa2c0;font-size:10px;line-height:1.5";list.append(empty);return;}
              selected.items.forEach(season=>{
                const current=season.period==="current"||season.is_current,previous=season.period==="previous"||season.is_previous;
                const button=document.createElement("button");button.type="button";button.className="social-btn";button.style.cssText="display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;margin:6px 0;padding:11px";
                const name=document.createElement("span");name.style.cssText="text-align:left;min-width:0";name.textContent=season.name+" · "+(current?"ТЕКУЩИЙ СЕЗОН":previous?"ПРОШЛЫЙ СЕЗОН":"АРХИВ");
                const value=document.createElement("strong");value.style.cssText="white-space:nowrap";value.textContent=season.elo.toLocaleString("ru-RU")+" ELO";button.append(name,value);
                button.addEventListener("click",async()=>{
                  try{
                    const [card,seasonInfo]=await Promise.all([
                      api("/api/v1/history/me/seasons/"+season.id),
                      api("/api/v1/seasons/"+season.id)
                    ]);
                    const stats=card.stats;
                    target.querySelectorAll(".vortex-season-detail").forEach(x=>x.remove());
                    const detail=document.createElement("div");detail.className="vortex-season-detail";detail.style.cssText="display:grid;gap:6px;margin-top:10px;padding:12px;border:1px solid rgba(145,119,205,.28);border-radius:12px;background:rgba(12,10,22,.45)";
                    const title=document.createElement("strong");title.textContent=(current?"ТЕКУЩИЙ СЕЗОН":previous?"ПРОШЛЫЙ СЕЗОН":"СЕЗОННЫЙ АРХИВ")+" · "+card.season.name;title.style.cssText="color:#d8c5ff;font-size:10px";detail.append(title);
                    const dates=document.createElement("small");dates.textContent=(card.season.start_at||"Дата начала неизвестна")+" — "+(card.season.end_at||"идёт сейчас");dates.style.cssText="color:#9289aa;font-size:9px";detail.append(dates);
                    if(stats){[["МЕСТО В СЕЗОНЕ",card.place?("#"+card.place):"—"],["ELO",stats.elo],["ПОБЕДЫ",stats.wins],["ПОРАЖЕНИЯ",stats.losses],["МАТЧИ",stats.matches],["УБИЙСТВА",stats.kills],["СМЕРТИ",stats.deaths],["K/D",stats.kd]].forEach(([a,b])=>detail.append(vortexArchiveLine(a,b)));}
                    else {const empty=document.createElement("p");empty.textContent="Сыграй первый матч — здесь появятся твои сезонные итоги.";empty.style.cssText="color:#aaa2c0;font-size:10px";detail.append(empty);}
                    if((card.modes||[]).length){
                      const modeTitle=document.createElement("strong");modeTitle.textContent="ИТОГИ ПО РЕЖИМАМ";modeTitle.style.cssText="margin-top:10px;color:#d8c5ff;font-size:9px;letter-spacing:.1em";detail.append(modeTitle);
                      card.modes.forEach(m=>detail.append(vortexArchiveLine(m.mode+" · УРОВЕНЬ "+m.rank,m.elo+" ELO · "+m.wins+"W / "+m.losses+"L · "+m.matches+" матчей · #"+(m.place||"—"))));
                    }
                    const championModes=seasonInfo.champions||{};
                    const podium=document.createElement("strong");podium.textContent="ПЬЕДЕСТАЛЬ ЧЕМПИОНОВ";podium.style.cssText="margin-top:10px;color:#d8c5ff;font-size:9px;letter-spacing:.1em";detail.append(podium);
                    Object.entries(championModes).forEach(([mode,players])=>{
                      if(!players?.length)return;
                      const line=document.createElement("div");line.style.cssText="padding:7px 8px;border:1px solid rgba(145,119,205,.16);border-radius:8px;color:#cfc4e4;font-size:9px";
                      line.textContent=mode+" · "+players.slice(0,3).map((p,i)=>(i+1)+". "+p.nickname+" ("+p.elo+" ELO)").join("  ·  ");detail.append(line);
                    });
                    if((card.rewards||[]).length){
                      const rewardTitle=document.createElement("strong");rewardTitle.textContent="ТВОИ НАГРАДЫ";rewardTitle.style.cssText="margin-top:10px;color:#d8c5ff;font-size:9px;letter-spacing:.1em";detail.append(rewardTitle);
                      card.rewards.forEach(r=>detail.append(vortexArchiveLine(r.title+" · "+r.mode,"#"+r.place+" · "+r.frame+" · "+r.coins+" монет")));
                    }
                    if((card.elo_history||[]).length){
                      const historyTitle=document.createElement("strong");historyTitle.textContent="ДИНАМИКА ELO ЗА СЕЗОН";historyTitle.style.cssText="margin-top:10px;color:#d8c5ff;font-size:9px";detail.append(historyTitle);
                      card.elo_history.slice(-8).forEach(h=>detail.append(vortexArchiveLine(h.mode+" · "+(h.date||""),(h.delta>0?"+":"")+h.delta+" ELO")));
                    }
                    const share=document.createElement("button");share.type="button";share.className="social-btn";share.textContent="ПОДЕЛИТЬСЯ ИТОГАМИ";
                    share.addEventListener("click",()=>{
                      const summary=card.season.name+" · VORTEX FACEIT\n"+(stats?("ELO "+stats.elo+" · "+stats.matches+" матчей · "+stats.wins+" побед · "+(card.place?"место #"+card.place:"")):"Первый сезонный матч впереди");
                      const url="https://t.me/share/url?url="+encodeURIComponent("https://t.me/VFaceitBot")+"&text="+encodeURIComponent(summary);
                      if(tg?.openTelegramLink)tg.openTelegramLink(url);else window.open(url,"_blank");
                    });
                    detail.append(share);
                    list.append(detail);
                  }catch(error){showApiError(error);}
                });
                list.append(button);
              });
            };
            [["current","ТЕКУЩИЙ"],["previous","ПРОШЛЫЙ"],["archive","АРХИВ"],["all","ВСЕ СЕЗОНЫ"]].forEach(([key,label],index)=>{
              const tab=document.createElement("button");tab.type="button";tab.textContent=label;tab.style.cssText="min-width:0;padding:9px 3px;border:1px solid rgba(145,119,205,.25);border-radius:9px;background:rgba(255,255,255,.035);color:#bcb0d7;font:800 8px Inter,sans-serif";
              tab.addEventListener("click",()=>{tabs.querySelectorAll("button").forEach(x=>{x.style.background=x===tab?"linear-gradient(120deg,#7651b2,#4b3478)":"rgba(255,255,255,.035)";x.style.color=x===tab?"#fff":"#bcb0d7";});renderSeasonGroup(key);});
              tabs.append(tab);if(index===0){tab.style.background="linear-gradient(120deg,#7651b2,#4b3478)";tab.style.color="#fff";}
            });
            renderSeasonGroup("current");
            if(!seasons.length){const empty=document.createElement("p");empty.textContent="Сезонная история появится после первых подтверждённых матчей.";empty.style.color="#aaa2c0";list.append(empty);}
          }
        } catch(error) {target.replaceChildren();const note=document.createElement("p");note.textContent=formatApiError(error);note.style.color="#ff9cae";target.append(note);}
      }
      $("vortex-history-open")?.addEventListener("click",()=>showVortexArchive("history"));
      $("vortex-season-card-open")?.addEventListener("click",()=>showVortexArchive("seasons"));

      const MATCH_RECAP_MODE_LABELS = {
        "1v1":"1×1 COMPACT", "4v4":"4×4 BOMB", "5v5":"5×5 BOMB",
        "melee1v1":"РЕЗНЯ 1×1", "melee2v2":"РЕЗНЯ 2×2"
      };

      function animateRecapNumber(element, from, to, duration = 1250) {
        if (!element) return;
        const start = performance.now();
        const initial = Number(from) || 0;
        const target = Number(to) || 0;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const render = value => { element.textContent = Math.round(value).toLocaleString("ru-RU"); };
        if (reduced) { render(target); return; }
        const tick = now => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 4);
          render(initial + (target - initial) * eased);
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }

      function animateRecapTitle(element, text) {
        if (!element) return;
        element.replaceChildren();
        element.setAttribute("aria-label", text);
        [...text].forEach((char, index) => {
          const glyph = document.createElement("span");
          glyph.textContent = char === " " ? "\u00a0" : char;
          glyph.setAttribute("aria-hidden", "true");
          glyph.style.setProperty("--glyph-delay", (index * 95) + "ms");
          element.append(glyph);
        });
      }

      function closeMatchRecap(modal, matchId) {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.classList.remove("profile-modal-open");
        // Mark this recap as viewed only after this Telegram account closes it.
        // The API stores views per (user_id, match_id), so other participants
        // keep their own unread recap until they view and close theirs.
        if (Number.isFinite(Number(matchId)) && Number(matchId) > 0) {
          api("/api/v1/history/me/recap/" + encodeURIComponent(Number(matchId)) + "/seen", {method:"POST"}).catch(() => {});
        }
      }

      function showMatchRecap(recap) {
        let modal = $("vortex-match-recap");
        if (!modal) {
          modal = document.createElement("div");
          modal.id = "vortex-match-recap";
          modal.className = "vortex-recap-overlay";
          modal.hidden = true;
          modal.innerHTML = `
            <section class="vortex-recap-card" role="dialog" aria-modal="true" aria-labelledby="vortex-recap-title">
              <div class="vortex-recap-top"><span>VORTEX MATCH RECAP</span><span class="vortex-recap-id" id="vortex-recap-id">MATCH #—</span></div>
              <div class="vortex-recap-result">
                <div class="vortex-recap-kicker">ТВОЙ ПОСЛЕДНИЙ МАТЧ</div>
                <div class="vortex-recap-title" id="vortex-recap-title"></div>
                <div class="vortex-recap-subtitle" id="vortex-recap-subtitle"></div>
              </div>
              <div class="vortex-recap-elo">
                <div class="vortex-recap-elo-label">ИЗМЕНЕНИЕ РЕЙТИНГА</div>
                <div class="vortex-recap-elo-values"><span class="vortex-recap-old" id="vortex-recap-old">—</span><span class="vortex-recap-arrow">→</span><strong class="vortex-recap-new" id="vortex-recap-new">—</strong></div>
                <div class="vortex-recap-delta" id="vortex-recap-delta">ELO</div>
              </div>
              <div class="vortex-recap-stats">
                <div class="vortex-recap-stat"><b id="vortex-recap-kills">0</b><small>УБИЙСТВА</small></div>
                <div class="vortex-recap-stat"><b id="vortex-recap-deaths">0</b><small>СМЕРТИ</small></div>
                <div class="vortex-recap-stat"><b id="vortex-recap-kd">0.00</b><small>K/D</small></div>
              </div>
              <div class="vortex-recap-coins">
                <div><small class="vortex-recap-coins-label">VORTEX COINS</small><strong class="vortex-recap-coins-total" id="vortex-recap-coins-total">+0 ◈</strong></div>
                <span class="vortex-recap-coins-breakdown" id="vortex-recap-coins-breakdown">НАГРАДА ЗА МАТЧ</span>
              </div>
              <div class="vortex-recap-meta">
                <div><span>РЕЖИМ</span><strong id="vortex-recap-mode">—</strong></div>
                <div style="text-align:right"><span>КАРТА · СЧЁТ</span><strong id="vortex-recap-map">—</strong></div>
              </div>
              <button class="vortex-recap-close" id="vortex-recap-close" type="button">ПОНЯТНО · В ПРОФИЛЬ</button>
            </section>`;
          document.body.append(modal);
        }

        const matchId = Number(recap.match_id);
        const card = modal.querySelector(".vortex-recap-card");
        const won = recap.result === "win";
        card.classList.toggle("is-win", won);
        card.classList.toggle("is-loss", !won);
        $("vortex-recap-id").textContent = "MATCH #" + matchId;
        animateRecapTitle($("vortex-recap-title"), won ? "ПОБЕДА" : "ПОРАЖЕНИЕ");
        $("vortex-recap-subtitle").textContent =
          (MATCH_RECAP_MODE_LABELS[recap.mode] || recap.mode || "МАТЧ") + "  ·  " + (recap.score || "—");
        $("vortex-recap-mode").textContent = MATCH_RECAP_MODE_LABELS[recap.mode] || recap.mode || "—";
        $("vortex-recap-map").textContent = (recap.map || "Не указана") + " · " + (recap.score || "—");

        const oldElo = recap.elo_before == null ? null : Number(recap.elo_before);
        const newElo = recap.elo_after == null ? null : Number(recap.elo_after);
        $("vortex-recap-old").textContent = oldElo == null ? "—" : oldElo.toLocaleString("ru-RU");
        const newEloNode = $("vortex-recap-new");
        if (oldElo == null || newElo == null) newEloNode.textContent = "—";
        else { newEloNode.textContent = oldElo.toLocaleString("ru-RU"); animateRecapNumber(newEloNode, oldElo, newElo, 5000); }

        const delta = recap.elo_change == null ? null : Number(recap.elo_change);
        const deltaNode = $("vortex-recap-delta");
        deltaNode.classList.toggle("positive", delta != null && delta > 0);
        deltaNode.classList.toggle("negative", delta != null && delta < 0);
        deltaNode.textContent = delta == null ? "ИЗМЕНЕНИЕ ELO НЕ ЗАПИСАНО" :
          (delta > 0 ? "+" : "") + delta.toLocaleString("ru-RU") + " ELO";

        const coinAmount = Math.max(0, Number(recap.coins_earned) || 0);
        $("vortex-recap-coins-total").textContent = (coinAmount > 0 ? "+" : "") + coinAmount.toLocaleString("ru-RU") + " ◈";
        const coinParts = [];
        const coinBreakdown = recap.coin_breakdown || {};
        if (Number(coinBreakdown.base) > 0) coinParts.push("База +" + Number(coinBreakdown.base));
        if (Number(coinBreakdown.streak) > 0) coinParts.push("Серия +" + Number(coinBreakdown.streak));
        if (Number(coinBreakdown.first_win) > 0) coinParts.push("Первая победа дня +" + Number(coinBreakdown.first_win));
        if (Number(coinBreakdown.capped) === 1) coinParts.push("Лимит повторных матчей");
        $("vortex-recap-coins-breakdown").textContent = coinParts.join(" · ") || (coinAmount ? "Награда за подтверждённый матч" : "Без начисления");
        if (recap.coins_balance != null) {
          updateVortexCoins(Number(recap.coins_balance));
          const storeBalance = $("store-balance");
          if (storeBalance) storeBalance.textContent = Number(recap.coins_balance).toLocaleString("ru-RU");
        }

        animateRecapNumber($("vortex-recap-kills"), 0, Number(recap.kills || 0), 5000);
        animateRecapNumber($("vortex-recap-deaths"), 0, Number(recap.deaths || 0), 5000);
        const kdNode = $("vortex-recap-kd");
        kdNode.textContent = "0.00";
        const kd = Number(recap.kd || 0);
        const kdStart = performance.now();
        const kdTick = now => {
          const progress = Math.min(1, (now - kdStart) / 5000);
          const eased = 1 - Math.pow(1 - progress, 4);
          kdNode.textContent = (kd * eased).toFixed(2);
          if (progress < 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(kdTick);
        };
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) kdNode.textContent = kd.toFixed(2);
        else requestAnimationFrame(kdTick);

        modal.hidden = false;
        document.body.classList.add("profile-modal-open");
        $("vortex-recap-close").onclick = () => closeMatchRecap(modal, matchId);
        modal.onclick = event => { if (event.target === modal) closeMatchRecap(modal, matchId); };
      }

      async function loadMatchRecap() {
        const response = await api("/api/v1/history/me/recap");
        if (!response?.available || !response.recap?.match_id) return;
        const matchId = Number(response.recap.match_id);
        const playedAt = Date.parse(String(response.recap.played_at || ""));
        // A recap is a short post-match card. Never resurrect yesterday's
        // unread result on a later Mini App launch.
        if (!Number.isFinite(playedAt) || playedAt > Date.now() + 5 * 60 * 1000 ||
            Date.now() - playedAt > 12 * 60 * 60 * 1000) return;
        // Show the recap first, then mark it as viewed for THIS Telegram
        // account only. The server stores views by (user_id, match_id), so
        // other players from the same match keep their own unread recap.
        showMatchRecap(response.recap);
      }

      async function loadProfileEloTrend(){
        const chart=$("profile-elo-chart"),insights=$("profile-elo-insights");if(!chart||!insights)return;
        try{
          const archive=await api("/api/v1/history/me");
          vortexProfileEloHistory=Array.isArray(archive.elo_history)?archive.elo_history:[];
          if(vortexCurrentRatings.length) renderProfileRatings(vortexCurrentRatings);
          const entries=vortexProfileEloHistory.filter(item=>item.mode==="1v1"&&Number.isFinite(Number(item.new_elo))).slice(-24);
          chart.replaceChildren();const ns="http://www.w3.org/2000/svg";
          if(entries.length<2){const note=document.createElementNS(ns,"text");note.setAttribute("x","160");note.setAttribute("y","62");note.setAttribute("text-anchor","middle");note.setAttribute("fill","#9f96b5");note.setAttribute("font-size","10");note.textContent="Недостаточно матчей для графика";chart.append(note);}
          else{
            const values=entries.map(item=>Number(item.new_elo)),min=Math.min(...values)-25,max=Math.max(...values)+25,range=Math.max(1,max-min);
            const points=values.map((value,index)=>({x:10+index*300/(values.length-1),y:96-(value-min)/range*76}));
            const path=document.createElementNS(ns,"path");path.setAttribute("d",points.map((point,index)=>(index?"L":"M")+point.x.toFixed(1)+" "+point.y.toFixed(1)).join(" "));path.setAttribute("fill","none");path.setAttribute("stroke","#b99cf5");path.setAttribute("stroke-width","2.8");path.setAttribute("stroke-linecap","round");path.setAttribute("stroke-linejoin","round");chart.append(path);
            const last=points[points.length-1],dot=document.createElementNS(ns,"circle");dot.setAttribute("cx",last.x);dot.setAttribute("cy",last.y);dot.setAttribute("r","4");dot.setAttribute("fill","#e8d9ff");chart.append(dot);
            const label=document.createElementNS(ns,"text");label.setAttribute("x","310");label.setAttribute("y",String(Math.max(12,last.y-9)));label.setAttribute("text-anchor","end");label.setAttribute("fill","#e7d8ff");label.setAttribute("font-size","9");label.setAttribute("font-weight","800");label.textContent=String(values[values.length-1])+" ELO";chart.append(label);
          }
          const matches=archive.matches||[];let best=0,streak=0;matches.slice().reverse().forEach(item=>{if(item.result==="win"){streak++;best=Math.max(best,streak);}else streak=0;});const weekAgo=Date.now()-7*86400000;const weekMatches=matches.filter(item=>{const date=Date.parse(String(item.date||""));return Number.isFinite(date)&&date>=weekAgo;}).length;const matchContext=$("matches-context"),winContext=$("wins-context");if(matchContext)matchContext.textContent="За 7 дней: "+weekMatches;if(winContext)winContext.textContent="Лучшая серия: "+best;
          const days=new Map();matches.forEach(item=>{if(item.result==="win"&&item.date){const day=new Date(item.date).toLocaleDateString("ru-RU");days.set(day,(days.get(day)||0)+1);}});
          const bestDay=[...days.entries()].sort((a,b)=>b[1]-a[1])[0];insights.replaceChildren();
          [["ЛУЧШАЯ СЕРИЯ",best+" ПОБЕДЫ"],["ЛУЧШИЙ ДЕНЬ",bestDay?bestDay[0]+" · "+bestDay[1]+" ПОБ.":"—"]].forEach(([caption,value])=>{const box=document.createElement("div"),small=document.createElement("small"),strong=document.createElement("strong");small.textContent=caption;strong.textContent=value;box.append(small,strong);insights.append(box);});
        }catch(error){const note=document.createElementNS("http://www.w3.org/2000/svg","text");note.setAttribute("x","160");note.setAttribute("y","62");note.setAttribute("text-anchor","middle");note.setAttribute("fill","#9f96b5");note.setAttribute("font-size","10");note.textContent="История ELO пока недоступна";chart.replaceChildren(note);}
      }

      async function loadCompetitiveOverview(){
        const target=$("profile-competitive-overview");if(!target)return;
        try{
          const data=await api("/api/v1/competitive/me"),rank=data.rank||{},rep=data.reputation||{},season=data.season;const paletteLevel=levelInfo(Number(rank.elo||0)).lvl,paletteRgb=LVL_RGB[paletteLevel],paletteColor="rgb("+paletteRgb.join(",")+")";
          target.hidden=false;target.replaceChildren();
          const head=document.createElement("div");head.className="competitive-head";
          const heading=document.createElement("strong");heading.textContent="VORTEX RANK";
          const points=document.createElement("span");points.className="competitive-muted";points.textContent=(data.reward_points||0)+" REWARD PTS";
          head.append(heading,points);target.append(head);
          const rankBox=document.createElement("div");rankBox.className="profile-competitive-rank";
          const left=document.createElement("div"),rankName=document.createElement("strong"),rankCaption=document.createElement("small");
          rankName.textContent=String(rank.name||paletteLevel);rankName.style.color=paletteColor;
          rankCaption.textContent="ТЕКУЩИЙ РАНГ · "+Number(rank.elo||0).toLocaleString("ru-RU")+" ELO";
          left.append(rankName,rankCaption);
          const emblem=document.createElement("strong");emblem.textContent="✦";emblem.style.cssText="font-size:30px;color:"+paletteColor;
          rankBox.append(left,emblem);target.append(rankBox);
          const rankProgress=Math.max(0,Math.min(100,Number(rank.progress||0)));const progress=document.createElement("div");progress.className="competitive-progress";
          const fill=document.createElement("i");fill.style.width=Math.max(0,Math.min(100,Number(rank.progress||0)))+"%";progress.append(fill);target.append(progress);
          const prev=localStorage.getItem("vortex_rank_1v1");
          if(prev&&prev!==rank.name){const legacyRanks={Bronze:1,Silver:2,Gold:3,Platinum:4,Diamond:5,Master:6,Grandmaster:7,Champion:8,Vortex:9};const previousRank=Number(prev)||legacyRanks[prev]||0;if(Number(rank.name)>previousRank){rankBox.classList.add("rank-up-animation");const up=document.createElement("small");up.className="competitive-rank-up";up.textContent="✦ РАНГ ПОВЫШЕН";target.append(up);try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}}}
          localStorage.setItem("vortex_rank_1v1",String(rank.name||"1"));
          const repScore=Math.max(0,Math.min(100,Number(rep.score??100)));
          const repPanel=document.createElement("section");repPanel.className="vortex-reputation";
          const repHead=document.createElement("div");repHead.className="vortex-reputation-head";
          const repLabel=document.createElement("strong");repLabel.textContent="РЕПУТАЦИЯ";
          const repValue=document.createElement("b");repValue.textContent=repScore+"/100";repValue.style.color=repScore>=80?"#8cdbac":repScore>=50?"#e5bf62":"#ff8293";
          repHead.append(repLabel,repValue);
          const repTrack=document.createElement("div");repTrack.className="vortex-reputation-track";
          const repFill=document.createElement("i");repFill.style.width=repScore+"%";repTrack.append(repFill);
          const repCaption=document.createElement("div");repCaption.className="vortex-reputation-caption";
          repCaption.textContent=repScore>=80?"Отличная репутация":repScore>=50?"Репутация требует внимания":"Низкая репутация";
          const repStats=document.createElement("div");repStats.className="competitive-stats vortex-reputation-stats";
          [["◷","AFK",rep.afk||0,"AFK: сколько раз система зафиксировала отсутствие активности."],["↗","ЛИВЫ",rep.leaves||0,"Ливы: сколько раз вы покинули уже начатый матч."],["✓","НЕ ПРИНЯТО",rep.no_shows||0,"Не принято: сколько раз вы не приняли найденный матч до окончания таймера."]].forEach(([icon,label,value,tip])=>{const chip=document.createElement("span");chip.title=tip;chip.setAttribute("aria-label",tip);chip.textContent=icon+" "+label+" · "+value;repStats.append(chip);});
          repPanel.append(repHead,repTrack,repCaption,repStats);target.append(repPanel);
          (data.season_rewards||[]).forEach(reward=>{
            const row=document.createElement("div");row.className="competitive-task";
            const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
            name.textContent=reward.season_name+" · TOP "+reward.place;meta.textContent=reward.reward;
            info.append(name,meta);const action=document.createElement("button");action.type="button";
            action.textContent=reward.claimed?"ПОЛУЧЕНО":"ЗАБРАТЬ НАГРАДУ";action.disabled=!!reward.claimed;
            action.addEventListener("click",async()=>{action.disabled=true;try{await api("/api/v1/competitive/seasons/"+reward.season_id+"/claim",{method:"POST"});await loadCompetitiveOverview();}catch(e){action.disabled=false;status.textContent=e.message;}});
            row.append(info,action);target.append(row);
          });
          if(season){
            const seasonHead=document.createElement("div");seasonHead.className="competitive-head";seasonHead.style.marginTop="14px";
            const seasonTitle=document.createElement("strong");seasonTitle.textContent=season.name||"АКТИВНЫЙ СЕЗОН";
            const seasonLabel=document.createElement("span");seasonLabel.className="competitive-muted";seasonLabel.textContent="ЗАДАНИЯ";
            seasonHead.append(seasonTitle,seasonLabel);target.append(seasonHead);
            (season.tasks||[]).forEach(task=>{
              const row=document.createElement("div");row.className="competitive-task";
              const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
              name.textContent=task.title;meta.textContent=task.progress+"/"+task.goal+" · Награда "+task.reward_points+" очков";
              info.append(name,meta);const action=document.createElement("button");action.type="button";
              action.textContent=task.claimed?"ПОЛУЧЕНО":task.completed?"ЗАБРАТЬ":"В ПРОЦЕССЕ";action.disabled=!task.completed||task.claimed;
              action.addEventListener("click",async()=>{action.disabled=true;try{await api("/api/v1/competitive/seasons/"+season.id+"/tasks/"+task.key+"/claim",{method:"POST"});await loadCompetitiveOverview();}catch(e){action.disabled=false;status.textContent=e.message;}});
              row.append(info,action);target.append(row);
            });
          }
        }catch(error){target.hidden=false;target.textContent="Рейтинговые данные временно недоступны.";}
      }

      async function loadClanRating(){
        const target=$("clan-rating-panel");if(!target)return;
        try{
          const data=await api("/api/v1/competitive/clans");target.hidden=false;target.replaceChildren();
          const head=document.createElement("div");head.className="competitive-head";
          const title=document.createElement("strong");title.textContent="КЛАНОВЫЙ РЕЙТИНГ";
          const sub=document.createElement("span");sub.className="competitive-muted";sub.textContent="СРЕДНИЙ ELO СОСТАВА";
          head.append(title,sub);target.append(head);
          if(!data.clans?.length){const empty=document.createElement("p");empty.className="competitive-muted";empty.textContent="Кланы пока не участвуют в рейтинге.";target.append(empty);return;}
          data.clans.slice(0,5).forEach(clan=>{const row=document.createElement("div");row.className="clan-rating-row";
            const place=document.createElement("b");place.textContent="#"+clan.place;
            const name=document.createElement("div"),strong=document.createElement("strong"),small=document.createElement("small");
            strong.textContent="["+clan.tag+"] "+clan.name;small.textContent=clan.members+" игроков · "+clan.wins+" побед";
            name.append(strong,small);const elo=document.createElement("em");elo.textContent=clan.average_elo+" ELO";
            row.append(place,name,elo);target.append(row);
          });
        }catch(error){target.hidden=true;}
      }

      let lastMatchOfferSignalId=null;
      let lastMatchOfferRenderKey=null;
      let lastMatchOfferActionKey=null;
      let matchOfferActionInFlight=false;
      let matchOfferRequestInFlight=false;
      const vortexSoundStorageKey="vortex-match-sound-enabled";
      const vortexSoundVolumeKey="vortex-match-sound-volume";
      const vortexSoundToggle=$("vortex-sound-enabled");
      const vortexSoundStatus=$("vortex-sound-status");
      const vortexSoundTest=$("vortex-sound-test");
      const vortexSoundVolume=$("vortex-sound-volume");
      const vortexSoundVolumeValue=$("vortex-sound-volume-value");
      function soundIsEnabled(){
        try{return localStorage.getItem(vortexSoundStorageKey)!=="0";}catch(_){return true;}
      }
      function getVortexSoundVolume(){
        try{const value=Number(localStorage.getItem(vortexSoundVolumeKey));return Number.isFinite(value)?Math.max(0,Math.min(100,value)):100;}catch(_){return 100;}
      }
      function applyVortexSoundVolume(){
        const value=vortexSoundVolume?Number(vortexSoundVolume.value):getVortexSoundVolume();
        if(vortexSoundVolumeValue)vortexSoundVolumeValue.textContent=value+"%";
        if(window.vortexMatchMasterGain&&window.vortexMatchAudioContext){
          const target=value/100*.92;
          window.vortexMatchMasterGain.gain.setTargetAtTime(target,window.vortexMatchAudioContext.currentTime,.025);
        }
        try{localStorage.setItem(vortexSoundVolumeKey,String(value));}catch(_){}
        return value;
      }
      function updateVortexSoundStatus(message){
        if(vortexSoundStatus)vortexSoundStatus.textContent=message;
      }
      function playVortexMatchTone(){
        const context=window.vortexMatchAudioContext;
        if(!context||context.state!=="running")return false;
        try{
          const master=window.vortexMatchMasterGain;
          if(!master)return false;
          const now=context.currentTime;
          [[880,0,.19],[1174,.22,.19],[1568,.44,.27],[1174,.76,.2],[1568,1.02,.34]].forEach(([frequency,offset,duration],index)=>{
            const oscillator=context.createOscillator(),envelope=context.createGain();
            oscillator.type=index===2?"triangle":"sine";
            oscillator.frequency.setValueAtTime(frequency,now+offset);
            envelope.gain.setValueAtTime(.0001,now+offset);
            envelope.gain.exponentialRampToValueAtTime(.82,now+offset+.018);
            envelope.gain.setValueAtTime(.82,now+offset+duration*.55);
            envelope.gain.exponentialRampToValueAtTime(.0001,now+offset+duration);
            oscillator.connect(envelope);envelope.connect(master);
            oscillator.start(now+offset);oscillator.stop(now+offset+duration+.02);
          });
          return true;
        }catch(_){return false;}
      }
      function prepareMatchAudio(){
        try{
          const AudioContextClass=window.AudioContext||window.webkitAudioContext;
          if(!AudioContextClass){updateVortexSoundStatus("Браузер не поддерживает Web Audio");return Promise.resolve(false);}
          if(!window.vortexMatchAudioContext){
            const context=new AudioContextClass();
            const master=context.createGain();
            master.gain.value=getVortexSoundVolume()/100*.92;
            master.connect(context.destination);
            window.vortexMatchAudioContext=context;
            window.vortexMatchMasterGain=master;
          }
          const context=window.vortexMatchAudioContext;
          applyVortexSoundVolume();
          if(context.state==="running"){updateVortexSoundStatus("Звук готов · громкость "+getVortexSoundVolume()+"%");return Promise.resolve(true);}
          return context.resume().then(()=>{
            const ready=context.state==="running";
            updateVortexSoundStatus(ready?"Звук готов · громкость "+getVortexSoundVolume()+"%":"Браузер пока блокирует звук");
            return ready;
          }).catch(()=>{
            updateVortexSoundStatus("Звук заблокирован браузером — нажми проверку ещё раз");
            return false;
          });
        }catch(_){
          updateVortexSoundStatus("Не удалось включить звук в этом WebView");
          return Promise.resolve(false);
        }
      }
      if(vortexSoundVolume){
        vortexSoundVolume.value=String(getVortexSoundVolume());
        applyVortexSoundVolume();
        vortexSoundVolume.addEventListener("input",()=>{
          const value=applyVortexSoundVolume();
          updateVortexSoundStatus("Громкость уведомлений · "+value+"%");
        });
      }
      if(vortexSoundToggle){
        vortexSoundToggle.checked=soundIsEnabled();
        vortexSoundToggle.addEventListener("change",()=>{
          try{localStorage.setItem(vortexSoundStorageKey,vortexSoundToggle.checked?"1":"0");}catch(_){}
          updateVortexSoundStatus(vortexSoundToggle.checked?"Звук включён · громкость "+getVortexSoundVolume()+"%":"Звуковые уведомления выключены");
        });
      }
      if(vortexSoundTest){
        vortexSoundTest.addEventListener("click",async()=>{
          if(!soundIsEnabled()){
            if(vortexSoundToggle)vortexSoundToggle.checked=true;
            try{localStorage.setItem(vortexSoundStorageKey,"1");}catch(_){}
          }
          const ready=await prepareMatchAudio();
          if(ready&&playVortexMatchTone())updateVortexSoundStatus("Проверочный сигнал · "+getVortexSoundVolume()+"%");
          else updateVortexSoundStatus("Звук не запущен. Нажми ещё раз или проверь громкость устройства");
        });
      }
      function signalMatchFound(){
        try{tg?.HapticFeedback?.notificationOccurred?.("success");tg?.HapticFeedback?.impactOccurred?.("heavy");}catch(_){}
        if(!soundIsEnabled())return;
        if(!playVortexMatchTone())updateVortexSoundStatus("Матч найден, но звук заблокирован — нажми «Проверить звук»");
        else updateVortexSoundStatus("Звук уведомления воспроизведён");
      }
      async function renderSiteMapVeto(offer,panel){
        if(!offer||!panel||!["4v4","5v5"].includes(String(offer.mode)))return;
        if(siteVetoRequestInFlight)return;
        siteVetoRequestInFlight=true;
        try{
          const data=await api("/api/v1/matches/"+Number(offer.match_id)+"/veto");
          let section=panel.querySelector("#vortex-site-veto");
          if(!section){section=document.createElement("section");section.id="vortex-site-veto";section.className="vortex-site-veto";panel.append(section);}
          const key=JSON.stringify({match_id:offer.match_id,status:data.status,current_team:data.current_team,current_commander:data.current_commander,is_commander:data.is_commander,selected_map:data.selected_map,bans:data.bans,maps:data.maps});
          if(key===siteVetoRenderKey)return;
          siteVetoRenderKey=key;section.replaceChildren();
          const heading=document.createElement("div");heading.className="vortex-site-veto-head";
          const title=document.createElement("strong");title.textContent="BAN / PICK · "+(offer.mode==="5v5"?"5×5":"4×4");
          const phase=document.createElement("span");phase.textContent=data.status==="finished"?"КАРТА ВЫБРАНА":data.status==="waiting"?"ПОДГОТОВКА":"БАН КАРТ";
          heading.append(title,phase);section.append(heading);
          const caption=document.createElement("p");caption.className="vortex-site-veto-caption";
          if(data.status==="finished")caption.textContent="Финальная карта: "+(data.selected_map||"не определена");
          else if(data.status==="waiting")caption.textContent="Ожидаем готовности состава и капитанов.";
          else{
            const captain=(offer.players||[]).find(p=>Number(p.user_id)===Number(data.current_commander));
            caption.textContent=data.is_commander?"ТВОЯ ОЧЕРЕДЬ · выбери карту для бана.":"Ход команды "+(data.current_team===1?"A":"B")+" · капитан: "+(captain?.nickname||"назначенный капитан")+".";
          }
          section.append(caption);
          if(Array.isArray(data.bans)&&data.bans.length){
            const history=document.createElement("div");history.className="vortex-site-veto-history";
            data.bans.forEach(item=>{const chip=document.createElement("span");chip.textContent="BAN "+item.ban_order+" · "+item.map_name;history.append(chip);});section.append(history);
          }
          if(data.status==="banning"&&Array.isArray(data.maps)){
            const grid=document.createElement("div");grid.className="vortex-site-veto-grid";
            data.maps.forEach(map=>{
              const card=document.createElement("div");card.className="vortex-site-veto-map"+(map.banned?" is-banned":"");
              const image=document.createElement("div");image.className="vortex-site-veto-map-placeholder";image.setAttribute("aria-hidden","true");
              const name=document.createElement("strong");name.textContent=map.name;card.append(image,name);
              if(map.banned){const banned=document.createElement("small");banned.textContent="ЗАБАНЕНА";card.append(banned);}
              else if(data.is_commander){
                const ban=document.createElement("button");ban.type="button";ban.textContent="BAN";
                ban.addEventListener("click",async()=>{
                  if(siteVetoRequestInFlight)return;siteVetoRequestInFlight=true;ban.disabled=true;
                  try{await api("/api/v1/matches/"+Number(offer.match_id)+"/veto/ban",{method:"POST",body:{map_index:Number(map.index)}});siteVetoRenderKey="";await loadMatchOffer();}
                  catch(error){caption.textContent=formatApiError(error);ban.disabled=false;}
                  finally{siteVetoRequestInFlight=false;}
                });card.append(ban);
              }else{const wait=document.createElement("small");wait.textContent="ОЖИДАНИЕ КАПИТАНА";card.append(wait);}
              grid.append(card);
            });section.append(grid);
          }
        }catch(error){
          let section=panel.querySelector("#vortex-site-veto");
          if(!section){section=document.createElement("section");section.id="vortex-site-veto";section.className="vortex-site-veto";panel.append(section);}
          section.textContent="Ban/Pick загружается: "+formatApiError(error);
        }finally{siteVetoRequestInFlight=false;}
      }

      async function pollMiniAppMatchmaking(){
        if(document.hidden||$("view-matches")?.hidden)return;
        try{
          await loadMatches();
          if(matchQueueSnapshot&&!matchOfferSnapshot&&!matchQueueAttemptInFlight){
            matchQueueAttemptInFlight=true;
            try{
              const result=await api("/api/v1/matches/queue/attempt",{method:"POST",body:{}});
              if(result?.matched){matchQueueSnapshot=null;status.textContent="Матч найден. Открываем лобби VORTEX.";}
              else if(result?.queued){matchQueueSnapshot={...matchQueueSnapshot,players:Number(result.players||matchQueueSnapshot.players||1),required:Number(result.required||matchQueueSnapshot.required||2)};}
              else if(result?.queued===false){matchQueueSnapshot=null;}
            }catch(error){console.warn("[VORTEX] matchmaking poll:",error);}
            finally{matchQueueAttemptInFlight=false;}
          }
          await loadMatchOffer();
        }catch(error){console.warn("[VORTEX] lobby poll:",error);}
      }
      setInterval(pollMiniAppMatchmaking,2500);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)pollMiniAppMatchmaking();});

      async function loadMatchOffer(){
        if(matchOfferActionInFlight||matchOfferRequestInFlight)return;
        const panel=$("match-acceptance-panel");if(!panel)return;
        matchOfferRequestInFlight=true;
        try{
          const data=await api("/api/v1/competitive/matches/offer"),offer=data.offer;
          if(!offer){
            matchOfferSnapshot=null;
            panel.hidden=true;
            panel.replaceChildren();
            lastMatchOfferSignalId=null;
            lastMatchOfferRenderKey=null;
            lastMatchOfferActionKey=null;
            syncMatchSearchButton();
            return;
          }
          matchOfferSnapshot=offer;
          // A found match is presented in the Mini App, not in a Telegram chat.
          if($("view-matches")?.hidden){
            document.querySelector('[data-tab="matches"]')?.click();
          }
          showMatchesPage("lobby");
          if(String(lastMatchOfferSignalId)!==String(offer.match_id)){
            lastMatchOfferSignalId=offer.match_id;
            signalMatchFound();
          }
          const renderKey=JSON.stringify({match_id:offer.match_id,mode:offer.mode,match_status:offer.match_status,room:offer.room||null,my_status:offer.my_status,players:offer.players||[]});
          if(renderKey===lastMatchOfferRenderKey){
            panel.hidden=false;
            if(offer.match_status==="pending") await renderSiteMapVeto(offer,panel);
            syncMatchSearchButton();
            return;
          }
          const actionKey=String(offer.match_id)+":"+String(offer.my_status);
          const reusableActions=actionKey===lastMatchOfferActionKey
            ?panel.querySelector(".match-acceptance-actions"):null;
          lastMatchOfferRenderKey=renderKey;
          panel.hidden=false;
          panel.replaceChildren();
          const searchButton=$("match-search-start");
          if(searchButton){searchButton.disabled=true;searchButton.textContent="ОЖИДАНИЕ ГОТОВНОСТИ";}
          const head=document.createElement("div");head.className="match-acceptance-head";
          const title=document.createElement("strong");title.textContent="VORTEX MATCH ROOM · #"+offer.match_id;
          const state=document.createElement("span");state.className="match-acceptance-state";
          state.textContent=offer.match_status==="pending"?"МАТЧ ПОДТВЕРЖДЁН":"ПОДТВЕРЖДЕНИЕ";
          head.append(title,state);panel.append(head);
          const sub=document.createElement("p");sub.className="match-acceptance-sub";
          const accepted=(offer.players||[]).filter(p=>p.status==="accepted").length;
          sub.textContent=(offer.mode||"RANKED")+" · ГОТОВЫ "+accepted+"/"+(offer.players||[]).length;
          panel.append(sub);
          const teams=document.createElement("div");teams.className="vortex-live-room-teams";
          [1,2].forEach(team=>{
            const side=document.createElement("section");side.className="vortex-live-room-side";
            const sideTitle=document.createElement("strong");sideTitle.textContent=team===1?"КОМАНДА A":"КОМАНДА B";side.append(sideTitle);
            (offer.players||[]).filter(player=>Number(player.team||1)===team).forEach(player=>{
              const item=document.createElement("div");item.className="match-acceptance-player";
              const avatar=document.createElement("img");avatar.alt="";avatar.loading="lazy";loadProtectedPlayerImage(avatar,player.avatar_url||"",()=>{avatar.removeAttribute("src");});
              const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
              name.textContent=player.nickname||("Игрок #"+player.user_id);
              meta.className=player.status==="accepted"?"ready":player.status==="declined"?"declined":"waiting";
              meta.textContent=(player.status==="accepted"?"✓ ГОТОВ":player.status==="declined"?"✕ ОТКАЗ":"ОЖИДАНИЕ")+" · "+Number(player.elo||0)+" ELO"+(player.captain?" · КАПИТАН":"");
              info.append(name,meta);item.append(avatar,info);side.append(item);
            });
            teams.append(side);
          });
          panel.append(teams);
          if(offer.match_status==="pending"){
            const room=offer.room||null;
            const roomBox=document.createElement("section");
            roomBox.className="active-match-room";
            const roomTitle=document.createElement("strong");
            roomTitle.textContent=room?"ДАННЫЕ ИГРОВОЙ КОМНАТЫ":"МАТЧ ПОДТВЕРЖДЁН · ОЖИДАЕМ КОМНАТУ";
            roomBox.append(roomTitle);
            if(room){
              [["ПАРОЛЬ",room.password]].forEach(([label,value])=>{
                const row=document.createElement("div");row.className="active-match-room-row";
                const caption=document.createElement("span");caption.textContent=label;
                const valueNode=document.createElement("strong");valueNode.textContent=String(value);
                const copy=document.createElement("button");copy.type="button";copy.textContent="КОПИРОВАТЬ";
                copy.addEventListener("click",async()=>{
                  try{await navigator.clipboard.writeText(String(value));copy.textContent="ГОТОВО";}
                  catch(_){copy.textContent="СКОПИРУЙ ВРУЧНУЮ";}
                });
                row.append(caption,valueNode,copy);roomBox.append(row);
              });
            }else{
              const wait=document.createElement("p");wait.className="match-acceptance-sub";
              wait.textContent="Для этого режима комната появится после завершения выбора карты и подготовки матча.";
              roomBox.append(wait);
            }
            panel.append(roomBox);
            await renderSiteMapVeto(offer,panel);
          }

          if(offer.match_status==="pending"){
            const actions=document.createElement("div");actions.className="match-acceptance-actions";
            const leave=document.createElement("button");leave.type="button";leave.className="match-decline-btn";leave.textContent="ПОКИНУТЬ МАТЧ";
            leave.addEventListener("click",async()=>{
              if(matchOfferActionInFlight)return;
              if(!confirm("Покинуть подтверждённый матч? Может примениться штраф за выход."))return;
              matchOfferActionInFlight=true;leave.disabled=true;
              try{
                await api("/api/v1/competitive/matches/"+offer.match_id+"/leave",{method:"POST"});
                status.textContent="Ты покинул матч.";
                matchOfferSnapshot=null;lastMatchOfferRenderKey=null;lastMatchOfferActionKey=null;
                await loadMatchOffer();await loadMatches();
              }catch(e){status.textContent=e.message;leave.disabled=false;}
              finally{matchOfferActionInFlight=false;}
            });
            actions.append(leave);panel.append(actions);
            lastMatchOfferActionKey=String(offer.match_id)+":pending";
          }else if(reusableActions){
            panel.append(reusableActions);
          }else{
            const actions=document.createElement("div");actions.className="match-acceptance-actions";
            const accept=document.createElement("button");accept.type="button";accept.className="match-accept-btn";
            const decline=document.createElement("button");decline.type="button";decline.className="match-decline-btn";
            accept.textContent=offer.my_status==="accepted"?"ТЫ ГОТОВ · ЖДЁМ ОСТАЛЬНЫХ":"ГОТОВ";
            decline.textContent="ОТКАЗАТЬСЯ";
            const locked=offer.my_status!=="waiting";
            accept.disabled=locked;decline.disabled=locked;
            accept.addEventListener("click",async()=>{
              if(matchOfferActionInFlight||offer.my_status!=="waiting")return;
              matchOfferActionInFlight=true;accept.disabled=true;decline.disabled=true;
              try{
                const result=await api("/api/v1/competitive/matches/"+offer.match_id+"/accept",{method:"POST"});
                try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}
                status.textContent=result.all_accepted?"Все участники готовы. Загружаем общую комнату.":"Готовность подтверждена. Ждём остальных.";
              }catch(e){status.textContent=e.message;}
              finally{matchOfferActionInFlight=false;}
              await loadMatchOffer();await loadMatches();
            });
            decline.addEventListener("click",async()=>{
              if(matchOfferActionInFlight||offer.my_status!=="waiting")return;
              matchOfferActionInFlight=true;accept.disabled=true;decline.disabled=true;
              try{
                await api("/api/v1/competitive/matches/"+offer.match_id+"/decline",{method:"POST"});
                status.textContent="Ты отказался от матча. Остальные участники возвращены в подбор.";
                try{tg?.HapticFeedback?.notificationOccurred?.("warning");}catch(_){}
              }catch(e){status.textContent=e.message;}
              finally{matchOfferActionInFlight=false;}
              await loadMatchOffer();await loadMatches();
            });
            actions.append(accept,decline);panel.append(actions);
            lastMatchOfferActionKey=String(offer.match_id)+":"+String(offer.my_status);
          }
        }catch(error){/* transient network failures are retried by the next poll */}
        finally{matchOfferRequestInFlight=false;}
      }

      async function loadProfile() {
        try {
          const data = await api("/api/v1/me");
          const player = data.player || {};
          const avatarVisibilityToggle=$("avatar-visibility-toggle");
          const avatarVisibilityStatus=$("avatar-visibility-status");
          if(avatarVisibilityToggle){
            avatarVisibilityToggle.checked=player.avatar_visible!==false;
            if(avatarVisibilityStatus)avatarVisibilityStatus.textContent=avatarVisibilityToggle.checked?"Аватар виден другим игрокам":"Аватар скрыт от других игроков";
            if(!avatarVisibilityToggle.dataset.bound){
              avatarVisibilityToggle.dataset.bound="1";
              avatarVisibilityToggle.addEventListener("change",async()=>{
                const previous=!avatarVisibilityToggle.checked;
                avatarVisibilityToggle.disabled=true;
                try{
                  const result=await api("/api/v1/players/me/avatar-visibility",{method:"PATCH",body:{visible:avatarVisibilityToggle.checked}});
                  avatarVisibilityToggle.checked=!!result.avatar_visible;
                  if(avatarVisibilityStatus)avatarVisibilityStatus.textContent=avatarVisibilityToggle.checked?"Аватар виден другим игрокам":"Аватар скрыт от других игроков";
                }catch(error){
                  avatarVisibilityToggle.checked=previous;
                  console.error("[VORTEX avatar visibility] Save failed:",error);
                  if(avatarVisibilityStatus){
                    const reason=String(error?.message||"Неизвестная ошибка");
                    avatarVisibilityStatus.textContent="Не сохранено: "+reason;
                  }
                }finally{avatarVisibilityToggle.disabled=false;}
              });
            }
          }
          const rating = data.primary_rating || {};
          renderProfileRatings(data.ratings);
          const statsNode=document.querySelector("#view-profile .stats"),ratingsTitle=document.querySelector("#view-profile .profile-ratings-title"),ratingsNode=$("profile-ratings-list");
          if(statsNode&&ratingsTitle&&ratingsNode){statsNode.parentNode.insertBefore(ratingsTitle,statsNode);statsNode.parentNode.insertBefore(ratingsNode,statsNode);}
          loadProfileEloTrend().catch(()=>{});
          loadCompetitiveOverview().catch(()=>{});
          renderVortexDNA(data.stats || {}, data.primary_rating || {});
          renderProfileExtras(player, data.stats || {}, data.ratings || [], data.recent_matches || []);
          renderProfileQuickStats(data.season || null, data.recent_matches || [], player.bs_id);
          const stats = data.stats || {};
          const rank = rating.rank || {};

          const cosmetics=data.equipped||data.cosmetics||{};
          const p = {
            nickname: player.bs_nickname || "Игрок",
            activeTitle: cosmetics.title?.name || "",
            faceit_id: player.bs_id,
            elo: rating.elo ?? 1000,
            wins: stats.wins ?? 0,
            losses: stats.losses ?? 0,
            matches: stats.games ?? 0,
            win_rate: stats.win_rate ?? 0,
            level: rank.level,
            avatar_visible: player.avatar_visible !== false,
            avatar: player.avatar_visible === false ? null : (player.avatar_url || data.telegram?.photo_url)
          };

          updateVortexCoins(Number(player.coins || 0));
          $("player-name").textContent = p.nickname;
          const activeTitleNode=$("profile-active-title"); activeTitleNode.textContent=p.activeTitle?String(p.activeTitle):""; activeTitleNode.hidden=!p.activeTitle;
          const profileCard=document.querySelector("#view-profile .profile");
          const equippedBackgroundId=player.background_id||cosmetics.background?.item_id||"";
          applyProfileCanvasBackground(profileCard,equippedBackgroundId);
          activeVortexVictoryEffect=cosmetics.victory_effect?.item_id||null;
          const activeBadge=$("profile-active-badge");
          if(activeBadge){
            activeBadge.textContent=(cosmetics.badge?.item_id==="badge_crown"||/👑|♛|crown/i.test(String(cosmetics.title?.icon||cosmetics.badge?.icon||""))?"":(cosmetics.title?.icon||cosmetics.badge?.icon||""));
            activeBadge.title=cosmetics.title?.name||cosmetics.badge?.name||"Значок профиля";
            activeBadge.classList.remove("badge-flame","badge-crown");
            const badgeClass=({"badge_flame":"badge-flame","badge_crown":"badge-crown"})[cosmetics.badge?.item_id];
            if(badgeClass)activeBadge.classList.add(badgeClass);
            const showCrownBadge=cosmetics.badge?.item_id!=="badge_crown";
            activeBadge.hidden=(!cosmetics.title&&!cosmetics.badge)||cosmetics.badge?.item_id==="badge_crown"||/👑|♛|crown/i.test(String(cosmetics.title?.icon||cosmetics.badge?.icon||""));
            if(!showCrownBadge&&!cosmetics.title)activeBadge.textContent="";
          }
          const avatarNode=document.querySelector("#view-profile .avatar");
          avatarNode?.classList.remove("frame-violet","frame-gold","frame-ice","victory-spark","victory-nova");
          const frameClass=({"frame_violet":"frame-violet","frame_gold":"frame-gold","frame_ice":"frame-ice"})[cosmetics.frame?.item_id];
          if(avatarNode){avatarNode.classList.remove("frame-violet","frame-gold","frame-ice");if(frameClass)avatarNode.classList.add(frameClass);avatarNode.dataset.equippedFrame=cosmetics.frame?.item_id||"";}
          const victoryClass=({"victory_spark":"victory-spark","victory_nova":"victory-nova"})[cosmetics.victory_effect?.item_id];
          if(victoryClass)avatarNode?.classList.add(victoryClass);
          const playerNameNode=$("player-name");
          playerNameNode.classList.remove("name-gold","name-neon","name-gradient");
          const nameClass=({"name_gold":"name-gold","name_neon":"name-neon","name_gradient":"name-gradient"})[cosmetics.name_color?.item_id];
          if(nameClass)playerNameNode.classList.add(nameClass);
          $("player-id").textContent = p.faceit_id ? "BS ID: " + p.faceit_id : "Профиль Block Strike не привязан";
          const clanBadge=$("profile-clan-badge"),playerName=$("player-name");
          clanBadge.replaceChildren();
          clanBadge.hidden=!player.clan;
          if(player.clan){
            const clanButton=document.createElement("button");clanButton.type="button";clanButton.className="social-btn";
            clanButton.textContent="["+String(player.clan.tag||"").trim()+"]";
            clanButton.setAttribute("aria-label","Открыть клан "+String(player.clan.name||player.clan.tag||""));
            clanButton.addEventListener("click",()=>openClanCard(player.clan.id));
            clanBadge.append(clanButton);
            // Keep the clan tag beside the nickname inside .profile-name-row; PLAYER stays above it.
          }else playerName.parentNode.insertBefore(playerName,clanBadge);
          $("faceit-id").textContent = isAdminUser ? "ADMIN" : "PLAYER";
          $("wins").textContent = p.wins;
          $("winrate").textContent = p.win_rate + "%";$("winrate").dataset.value=p.win_rate+"%";$("winrate").style.setProperty("--win-rate",String(Math.max(0,Math.min(100,Number(p.win_rate)||0))));
          applyVortexProfile(p);
          const seasonChip=$("profile-season-chip"),seasonWarning=$("profile-season-warning");
          if(data.season){
            const end=Date.parse(data.season.end_at||"");
            const days=Number.isFinite(end)?Math.max(0,Math.ceil((end-Date.now())/86400000)):null;
            seasonChip.textContent=data.season.name+(days===null?"":" · "+days+" д.");
            seasonWarning.hidden=days===null||days>3;
            seasonWarning.textContent=days===0?"СЕЗОН ЗАВЕРШАЕТСЯ СЕГОДНЯ":("СЕЗОН ЗАКАНЧИВАЕТСЯ ЧЕРЕЗ "+days+" ДНЯ · УСПЕЙ ПОДНЯТЬ РАНГ");
          }else{
            seasonChip.textContent="СЕЗОН НЕ АКТИВЕН";
            seasonWarning.hidden=true;
          }

          status.textContent = "Данные синхронизированы с VORTEX FACEIT.";
          setConnectionState(true);
          loadMatchRecap().catch(() => {});
        } catch (error) {
          setConnectionState(false);
          showApiError(error);
        }
      }


      let vortexProfileEloHistory = [];
      let vortexCurrentRatings = [];
      const PROFILE_MODE_LABELS = {
        "1v1":"1×1 COMPACT", "4v4":"4×4 BOMB", "5v5":"5×5 BOMB",
        "melee1v1":"РЕЗНЯ 1×1", "melee2v2":"РЕЗНЯ 2×2"
      };
      function createProfileRatingRow(label, rating) {
        const row=document.createElement("div");row.className="profile-rating-row";
        const info=document.createElement("div");info.className="profile-rating-name";
        const heading=document.createElement("div");heading.className="profile-rating-heading";
        const modeName=document.createElement("span");modeName.textContent=label;
        const brand=document.createElement("span");brand.className="profile-rating-brand";brand.textContent="VORTEX FACEIT";
        heading.append(modeName,brand);
        const games=Math.max(0,Number(rating.games??rating.matches??0)),wins=Math.max(0,Number(rating.wins||0)),losses=Math.max(0,Number(rating.losses||0));
        const rate=games?Math.round(wins*100/games):0,eloNumber=Math.max(0,Number(rating.elo??0));
        const main=document.createElement("div");main.className="profile-rating-main";
        const elo=document.createElement("div");elo.className="profile-rating-elo";elo.textContent=eloNumber.toLocaleString("ru-RU")+" ELO";
        const stats=document.createElement("div");stats.className="profile-rating-stats";
        [["ПОБЕДЫ",wins],["ПОРАЖЕНИЯ",losses],["МАТЧИ",games]].forEach(([caption,value])=>{
          const item=document.createElement("div");item.className="profile-rating-stat";
          const number=document.createElement("b");number.textContent=Number(value).toLocaleString("ru-RU");
          const title=document.createElement("small");title.textContent=caption;item.append(number,title);stats.append(item);
        });
        main.append(elo,stats);info.append(heading,main);
        const side=document.createElement("div");side.className="profile-rating-side";
        const ring=document.createElement("div");ring.className="profile-mode-winring";ring.style.setProperty("--rate","0");requestAnimationFrame(()=>ring.style.setProperty("--rate",String(rate)));
        const ringValue=document.createElement("strong");ringValue.textContent=rate+"%";
        const ringLabel=document.createElement("small");ringLabel.textContent="ПОБЕД";ring.append(ringValue,ringLabel);side.append(ring);
        const history=Array.isArray(rating.elo_history)?rating.elo_history:(Array.isArray(rating.history)?rating.history:vortexProfileEloHistory.filter(item=>item.mode===rating.mode));
        const values=history.map(item=>Number(item.new_elo??item.elo)).filter(Number.isFinite).slice(-8);
        if(values.length>1){
          const spark=document.createElementNS("http://www.w3.org/2000/svg","svg");spark.setAttribute("viewBox","0 0 78 25");spark.setAttribute("class","profile-rating-spark");
          const min=Math.min(...values),max=Math.max(...values),span=Math.max(1,max-min);
          const points=values.map((value,index)=>[2+index*74/(values.length-1),21-(value-min)/span*16]);
          const path=document.createElementNS("http://www.w3.org/2000/svg","path");
          path.setAttribute("d",points.map((point,index)=>(index?"L":"M")+point[0].toFixed(1)+" "+point[1].toFixed(1)).join(" "));
          path.setAttribute("fill","none");path.setAttribute("stroke","#b99cf5");path.setAttribute("stroke-width","2");path.setAttribute("stroke-linecap","round");spark.append(path);side.append(spark);
        }
        row.append(info,side);return row;
      }
      function renderProfileRatingSelector(target, ratings) {
        if (!target) return;
        const byMode = new Map((ratings || []).map(item => [item.mode, item]));
        const modes = Object.entries(PROFILE_MODE_LABELS);
        const selected = modes.some(([mode]) => mode === target.dataset.selectedMode)
          ? target.dataset.selectedMode : modes[0][0];
        target.dataset.selectedMode = selected;
        target.replaceChildren();
        const switcher = document.createElement("div");
        switcher.className = "profile-rating-switcher";
        switcher.setAttribute("role", "group");
        switcher.setAttribute("aria-label", "Выбор рейтингового режима");
        modes.forEach(([mode, label]) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "profile-rating-tab" + (mode === selected ? " active" : "");
          button.textContent = ({ "1v1":"1×1", "4v4":"4×4", "5v5":"5×5", "melee1v1":"РЕЗНЯ 1×1", "melee2v2":"РЕЗНЯ 2×2" })[mode];
          button.setAttribute("aria-pressed", mode === selected ? "true" : "false");
          button.addEventListener("click", () => {
            target.dataset.selectedMode = mode;
            renderProfileRatingSelector(target, ratings);
          });
          switcher.append(button);
        });
        const panel = document.createElement("div");
        panel.className = "profile-rating-panel";
        const label = PROFILE_MODE_LABELS[selected];
        panel.append(createProfileRatingRow(label, byMode.get(selected) || {}));
        target.append(switcher, panel);
      }
      function renderProfileRatings(ratings) {
        vortexCurrentRatings = Array.isArray(ratings) ? ratings : [];
        renderProfileRatingSelector($("profile-ratings-list"), vortexCurrentRatings);
      }


      function renderVortexDNA(stats, rating) {
        const games = Math.max(0, Number(stats.games || 0));
        const wins = Math.max(0, Number(stats.wins || 0));
        const rate = Math.max(0, Math.min(100, Number(stats.win_rate || 0)));
        const elo = Math.max(0, Number(rating.elo ?? 1000));
        let title = "НОВЫЙ СЛЕД";
        let caption = "Твоя история только начинается";
        if (games >= 10) {
          if (rate >= 65) { title = "ДОМИНАТОР"; caption = "Ты задаёшь темп матчу"; }
          else if (rate >= 55) { title = "ХЛАДНОКРОВНЫЙ"; caption = "Стабильно превращаешь шанс в победу"; }
          else if (rate >= 45) { title = "УНИВЕРСАЛ"; caption = "Гибкий стиль и равная борьба"; }
          else { title = "АНДЕРДОГ"; caption = "Твой камбэк ещё впереди"; }
        } else if (games > 0) {
          title = "НАСТРАИВАЮЩИЙСЯ";
          caption = "Собираем твой игровой почерк";
        }
        $("vortex-dna-title").textContent = title;
        $("vortex-dna-caption").textContent = caption;
        $("vortex-dna-winrate").textContent = rate + "%";
        $("vortex-dna-games").textContent = String(games);
        $("vortex-dna-elo").textContent = Math.round(elo).toLocaleString("ru-RU");
        const dna = $("vortex-dna");
        dna.dataset.archetype = title;
        dna.style.setProperty("--dna-win", rate + "%");
        dna.style.setProperty("--dna-experience", Math.min(100, games * 2) + "%");
        dna.style.setProperty("--dna-elo", Math.min(100, elo / 30) + "%");
      }


      function renderProfileQuickStats(season, recentMatches, bsId) {
        const matches=Array.isArray(recentMatches)?recentMatches.slice():[];
        const place=$("profile-season-place"),streakNode=$("profile-win-streak"),dots=$("profile-match-form");
        const rawPlace=season?.position??season?.place??season?.rank_position??season?.leaderboard_position;
        const numericPlace=Number(rawPlace);
        if(place)place.textContent=matches.length&&Number.isFinite(numericPlace)&&numericPlace>0?"#"+numericPlace:"—";
        if(place&&matches.length&&!(Number.isFinite(numericPlace)&&numericPlace>0)){
          const seasonId=season?.id??season?.season_id;
          if(seasonId&&bsId){
            api("/api/v1/seasons/"+encodeURIComponent(seasonId)).then(board=>{
              const rows=Array.isArray(board?.leaderboards?.elo)?board.leaderboards.elo:[];
              const own=rows.find(row=>String(row.bs_id)===String(bsId));
              if(own?.place&&place.isConnected)place.textContent="#"+own.place;
            }).catch(()=>{});
          }
        }
        const ordered=matches.slice();
        ordered.sort((a,b)=>{const da=Date.parse(String(a.played_at||a.date||a.created_at||"")),db=Date.parse(String(b.played_at||b.date||b.created_at||""));return Number.isFinite(db)&&Number.isFinite(da)?db-da:0;});
        const resultOf=item=>{const value=String(item?.result??item?.status??item?.outcome??"").toLowerCase();if(["win","won","victory"].includes(value)||item?.is_win===true||item?.won===true)return "win";if(["loss","lose","lost","defeat"].includes(value)||item?.is_win===false||item?.won===false)return "loss";return "";};
        let streak=0;for(const match of ordered){const result=resultOf(match);if(result==="win")streak++;else break;}
        if(streakNode)streakNode.textContent=ordered.length?"🔥 "+streak:"—";
        const profileCard=document.querySelector("#view-profile .profile");
        if(profileCard){profileCard.classList.toggle("vortex-hot-streak",streak>=5);profileCard.dataset.winStreak=String(streak);}
        if(dots){dots.replaceChildren();for(let i=0;i<5;i++){const dot=document.createElement("i"),match=ordered[i],result=match?resultOf(match):"";dot.className=result==="win"?"is-win":result==="loss"?"is-loss":"is-pending";dot.title=result==="win"?"Победа":result==="loss"?"Поражение":"Матч не сыгран";dots.append(dot);}dots.setAttribute("aria-label",ordered.length?ordered.slice(0,5).map(m=>resultOf(m)==="win"?"Победа":resultOf(m)==="loss"?"Поражение":"Не сыграно").join(", "):"Нет сыгранных матчей");}
      }
      function renderProfileExtras(player, stats, ratings, recentMatches) {
        const games = Math.max(0, Number(stats.games || 0));
        const wins = Math.max(0, Number(stats.wins || 0));
        const losses = Math.max(0, Number(stats.losses || 0));
        const rate = Math.max(0, Number(stats.win_rate || 0));
        const list = [
          {icon:"✦",name:"ПЕРВАЯ ПОБЕДА",desc:"Одержать первую победу",ok:wins>=1},
          {icon:"⚔",name:"БОЕЦ",desc:"Сыграть 10 матчей",ok:games>=10},
          {icon:"♜",name:"ВЕТЕРАН",desc:"Сыграть 25 матчей",ok:games>=25},
          {icon:"◆",name:"СТАЯ МАТЧЕЙ",desc:"Сыграть 100 матчей",ok:games>=100},
          {icon:"♛",name:"МАСТЕР ПОБЕД",desc:"Одержать 25 побед",ok:wins>=25},
          {icon:"✧",name:"ЭЛИТА VORTEX",desc:"Достичь 1700 ELO в основном режиме",ok:Number((ratings||[]).find(x=>x.mode==="1v1")?.elo||0)>=1700}
        ];
        const grid=$("profile-honors-grid"); grid.replaceChildren();
        list.forEach(item=>{
          const card=document.createElement("div"); card.className="profile-honor"+(item.ok?"":" is-locked");
          const icon=document.createElement("span");icon.className="profile-honor-icon";icon.textContent=item.icon;
          const copy=document.createElement("div");copy.className="profile-honor-copy";
          const name=document.createElement("strong");name.textContent=item.name;
          const desc=document.createElement("small");desc.textContent=item.desc;
          copy.append(name,desc);
          const state=document.createElement("span");state.className="profile-honor-state";state.textContent=item.ok?"ОТКРЫТ":"ЗАКРЫТ";
          card.append(icon,copy,state);grid.append(card);
        });
        $("profile-honors-count").textContent=list.filter(x=>x.ok).length+" / "+list.length;
        const primary=(ratings||[]).find(x=>x.mode==="1v1")||(ratings||[])[0]||{};
        const best=[...(ratings||[])].sort((a,b)=>Number(b.elo||0)-Number(a.elo||0))[0]||{};
        const aboutName=$("profile-about-name");
        const aboutTag=$("profile-about-tag");
        const aboutSummary=$("profile-about-summary");
        if(aboutName) aboutName.textContent=player.bs_nickname||player.display_name||"Игрок";
        if(aboutTag) aboutTag.textContent=player.clan?"["+player.clan.tag+"]":"PLAYER CARD";
        const summary=games
          ? "Сыграно "+games+" матчей: "+wins+" побед и "+losses+" поражений. Процент побед — "+rate+"%. "+(rate>=60?"Игрок показывает сильную результативность.":rate>=45?"Стабильный участник с потенциалом роста.":"Карьеру ещё можно переломить серией побед.")
          : "Игрок зарегистрирован в VORTEX. Первые матчи откроют статистику, титулы и игровой профиль.";
        if(aboutSummary) aboutSummary.textContent=summary;
        const facts=[
          ["BLOCK STRIKE ID",player.bs_id||"Не указан"],
          ["КЛАН",player.clan?(player.clan.name||player.clan.tag):"Без клана"],
          ["ОСНОВНОЙ РЕЖИМ",primary.mode?PROFILE_MODE_LABELS[primary.mode]||primary.mode:"Нет матчей"],
          ["ЛУЧШИЙ РЕЙТИНГ",best.mode?(Number(best.elo||1000).toLocaleString("ru-RU")+" ELO"):"1000 ELO"],
          ["ПОБЕДЫ / ПОРАЖЕНИЯ",wins+" / "+losses],
          ["ПРОЦЕНТ ПОБЕД",rate+"%"]
        ];
        const factsEl=$("profile-about-facts");
        if(factsEl){
          factsEl.replaceChildren();
          facts.forEach(([label,value])=>{const box=document.createElement("div");box.className="profile-about-fact";const small=document.createElement("small");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value;box.append(small,strong);factsEl.append(box);});
        }
        const career=$("profile-career-card");
        if(career){
        career.replaceChildren();
        const next=games<10?10:games<25?25:games<100?100:250;
        const prev=games<10?0:games<25?10:games<100?25:100;
        const progress=Math.min(100,Math.max(0,(games-prev)/(next-prev)*100));
        const top=document.createElement("div");top.className="profile-career-top";
        const label=document.createElement("strong");label.textContent="ПРОГРЕСС К СЛЕДУЮЩЕМУ ТИТУЛУ";
        const value=document.createElement("span");value.textContent=games+" / "+next+" МАТЧЕЙ";top.append(label,value);
        const track=document.createElement("div");track.className="profile-career-track";const fill=document.createElement("i");fill.style.width=progress+"%";track.append(fill);
        const stages=document.createElement("div");stages.className="profile-career-stages";
        [[""+games,"СЫГРАНО"],[""+wins,"ПОБЕДЫ"],[rate+"%","WIN RATE"]].forEach(([v,l])=>{const item=document.createElement("div");item.className="profile-career-stage";const strong=document.createElement("strong");strong.textContent=v;const small=document.createElement("small");small.textContent=l;item.append(strong,small);stages.append(item);});
        career.append(top,track,stages);
        }
      }

      let managerProfileLoaded = false;
      let managerProfileBanned = false;
      let managerOriginal = { nickname: "", bs_id: "" };

      function setManagerFieldMode(field, editing) {
        const isNick = field === "nickname";
        const input = $(isNick ? "manage-nickname" : "manage-bs-id");
        const actions = $(isNick ? "manage-nickname-actions" : "manage-bs-id-actions");
        input.disabled = !editing;
        actions.replaceChildren();
        const addButton = (label, kind, handler) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "manage-button" + (kind === "secondary" ? " secondary" : "");
          button.textContent = label;
          if (label === "ИЗМЕНИТЬ") button.id = isNick ? "manage-edit-nickname" : "manage-edit-bs-id";
          button.addEventListener("click", handler);
          actions.append(button);
        };
        if (!editing) {
          addButton("ИЗМЕНИТЬ", "secondary", () => {
            input.disabled = false;
            input.focus();
            input.select();
            setManagerFieldMode(field, true);
          });
        } else {
          addButton("СОХРАНИТЬ", "primary", () => saveManagerField(field));
          addButton("ОТМЕНИТЬ", "secondary", () => {
            input.value = managerOriginal[isNick ? "nickname" : "bs_id"];
            input.setSelectionRange(input.value.length, input.value.length);
            input.blur();
            setManagerFieldMode(field, false);
          });
        }
      }

      async function loadProfileManager() {
        $("manage-profile-note").textContent = "Загрузка профиля…";
        try {
          const data = await api("/api/v1/me");
          const player = data.player || {};
          managerOriginal = {
            nickname: player.bs_nickname || "",
            bs_id: player.bs_id || ""
          };
          $("manage-nickname").value = managerOriginal.nickname;
          $("manage-bs-id").value = managerOriginal.bs_id;
          setManagerFieldMode("nickname", false);
          setManagerFieldMode("bs-id", false);
          managerProfileBanned = Boolean(player.is_banned);
          $("manage-profile-note").textContent = player.is_banned
            ? "Аккаунт заблокирован: редактирование профиля недоступно."
            : "Нажми «Изменить», чтобы отредактировать данные.";
          $("manage-edit-nickname").disabled = managerProfileBanned;
          $("manage-edit-bs-id").disabled = managerProfileBanned;
          $("manage-upload-avatar").disabled = Boolean(player.is_banned);
          $("manage-delete-avatar").disabled = Boolean(player.is_banned);
          managerProfileLoaded = true;
        } catch (error) {
          $("manage-profile-note").textContent = error.message || "Не удалось загрузить профиль.";
          showApiError(error);
        }
      }

      async function saveManagerField(field) {
        const isNick = field === "nickname";
        const input = $(isNick ? "manage-nickname" : "manage-bs-id");
        const actions = $(isNick ? "manage-nickname-actions" : "manage-bs-id-actions");
        const note = $("manage-profile-note");
        const value = input.value.trim();
        if (isNick && !/^[A-Za-z0-9_:.-]+(?: [A-Za-z0-9_:.-]+)*$/.test(value)) {
          note.textContent = "Ник: 2–12 символов, латиница, цифры и один пробел между словами. Без эмодзи и двойных пробелов.";
          return;
        }
        if (isNick && (value.length < 2 || value.length > 12)) {
          note.textContent = "Ник должен содержать от 2 до 12 символов.";
          return;
        }
        const buttons = actions.querySelectorAll("button");
        buttons.forEach(button => button.disabled = true);
        note.textContent = "Сохраняю изменения…";
        try {
          await api(isNick ? "/api/v1/me/nickname" : "/api/v1/me/bs-id", {
            method: "PATCH",
            body: isNick ? { nickname: value } : { bs_id: value }
          });
          managerOriginal[isNick ? "nickname" : "bs_id"] = value;
          setManagerFieldMode(field, false);
          note.textContent = isNick ? "Игровой ник обновлён." : "BS ID обновлён.";
          await loadProfile();
        } catch (error) {
          note.textContent = error.message || "Не удалось сохранить изменения.";
          buttons.forEach(button => button.disabled = false);
        }
      }

      $("manage-avatar-file").addEventListener("change", () => {
        const file = $("manage-avatar-file").files && $("manage-avatar-file").files[0];
        const selected = $("manage-avatar-selected");
        const upload = $("manage-upload-avatar");
        selected.hidden = !file;
        selected.textContent = file ? "Выбран файл: " + file.name : "";
        upload.disabled = !file || managerProfileBanned;
        $("manage-avatar-note").textContent = "";
      });

      async function uploadManagerAvatar() {
        const input = $("manage-avatar-file");
        const file = input.files && input.files[0];
        const note = $("manage-avatar-note");
        if (!file) { note.textContent = "Сначала выбери изображение."; return; }
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          note.textContent = "Поддерживаются PNG, JPG и WEBP.";
          return;
        }
        if (file.size > 5 * 1024 * 1024) { note.textContent = "Файл больше 5 МБ."; return; }
        const button = $("manage-upload-avatar");
        button.disabled = true;
        button.textContent = "ЗАГРУЗКА…";
        try {
          const formData = new FormData();
          formData.append("file", file, file.name);
          const result = await api("/api/v1/me/avatar", { method: "POST", formData: formData });
          input.value = "";
          $("manage-avatar-selected").hidden = true;
          $("manage-avatar-selected").textContent = "";
          note.textContent = "Аватар обновлён.";
          if (result.avatar_url) {
            const avatarUrl = result.avatar_url.startsWith("http") ? result.avatar_url : apiBase + result.avatar_url;
            setAvatar(avatarUrl, $("player-name").textContent, () => {
              note.textContent = "Файл сохранён, но API не смог его отдать (404). Проверь папку avatars на сервере.";
            });
          }
          await loadProfile();
        } catch (error) {
          note.textContent = error.status === 404
            ? "API ответил 404: маршрут загрузки аватара не найден. Перезапусти API с последним кодом из vortex-luks-unification."
            : (error.message || "Не удалось загрузить аватар.");
        } finally {
          button.disabled = true;
          button.textContent = "СОХРАНИТЬ АВАТАР";
        }
      }

      async function deleteManagerAvatar() {
        const note = $("manage-avatar-note");
        const button = $("manage-delete-avatar");
        button.disabled = true;
        try {
          await api("/api/v1/me/avatar", { method: "DELETE" });
          note.textContent = "Пользовательский аватар удалён.";
          await loadProfile();
        } catch (error) {
          note.textContent = error.message || "Не удалось удалить аватар.";
        } finally {
          button.disabled = false;
        }
      }

      $("profile-manage-open").addEventListener("click", async () => {
        $("profile-manage-open").hidden = true;
        $("profile-manage-panel").hidden = false;
        if (!managerProfileLoaded) await loadProfileManager();
      });
      $("profile-manage-back").addEventListener("click", () => {
        $("profile-manage-panel").hidden = true;
        $("profile-manage-open").hidden = false;
      });

      function showMatchesPage(page) {
        $("matches-home").hidden = page !== "home";
        $("matches-lobby-page").hidden = page !== "lobby";
        $("matches-history-page").hidden = page !== "history";
      }
      function renderLobbyCounts(lobbies) {
        if (!Array.isArray(lobbies)) return;
        lobbies.forEach(item => {
          const target = document.querySelector('[data-lobby-count="' + item.mode + '"]');
          if (target) { const count=Math.max(0,Number(item.players||0));target.hidden=count===0;target.textContent="В ОЧЕРЕДИ · "+count; }
        });
      }
      let activeMatchReportDialog = null;
      function openMatchReportDialog(match) {
        const matchId = Number(match?.match_id || 0);
        if (!matchId) return;
        document.querySelector(".match-report-overlay")?.remove();
        const overlay = document.createElement("div");
        overlay.className = "match-detail-backdrop match-report-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Отправка скриншота матча #" + matchId);
        const card = document.createElement("section");
        card.className = "match-detail-card match-report-dialog";
        const head = document.createElement("div");
        head.className = "match-detail-head";
        const brand = document.createElement("div");
        brand.innerHTML = '<span class="match-detail-kicker">VORTEX FACEIT · MATCH REPORT</span><strong>СКРИНШОТ МАТЧА #' + matchId + '</strong>';
        const close = document.createElement("button");
        close.type = "button"; close.className = "match-detail-close"; close.textContent = "×";
        close.setAttribute("aria-label", "Закрыть");
        const note = document.createElement("p");
        note.className = "match-report-note";
        note.textContent = "Капитан отправляет один обычный скриншот итогового табло за команду. Результат вместе со скриншотом поступит администрации на проверку.";
        const statusLine = document.createElement("div");
        statusLine.className = "match-report-status-line";
        statusLine.textContent = "ПРОВЕРЯЕМ ДОСТУП…";
        const picker = document.createElement("input");
        picker.type = "file";
        picker.accept = "image/jpeg,image/png,image/webp";
        picker.hidden = true;
        const choose = document.createElement("button");
        choose.type = "button";
        choose.className = "admin-report-open match-report-choose";
        choose.textContent = "ВЫБРАТЬ СКРИНШОТ";
        const closeDialog = () => { overlay.remove(); if(activeMatchReportDialog===overlay)activeMatchReportDialog=null; document.removeEventListener("keydown",onKey); };
        const onKey = e => { if(e.key==="Escape")closeDialog(); };
        close.addEventListener("click", closeDialog);
        choose.addEventListener("click", () => picker.click());
        overlay.addEventListener("click", e => { if(e.target===overlay)closeDialog(); });
        head.append(brand,close);
        card.append(head,statusLine,note,choose,picker);
        overlay.append(card);
        document.body.append(overlay);
        activeMatchReportDialog=overlay;
        document.addEventListener("keydown",onKey);
      }
      let matchPartyLoaded = false;
      function updatePartySyncTimer(){
        const target=$("party-sync-indicator");if(!target)return;
        const count=Array.isArray(matchPartyState?.party?.members)?matchPartyState.party.members.length:1;
        target.textContent=count>1?"БЫСТРАЯ СИНХРОНИЗАЦИЯ · АКТИВНА":"СИНХРОНИЗАЦИЯ · АКТИВНА";
      }
      function updateMatchSearchStatus(){
        const panel=$("match-search-status");if(!panel)return;
        const queue=typeof matchQueueSnapshot!=="undefined"?matchQueueSnapshot:null;
        const offer=typeof matchOfferSnapshot!=="undefined"?matchOfferSnapshot:null;
        const queued=Boolean(queue),offered=Boolean(offer);
        panel.hidden=!queued&&!offered;
        if(panel.hidden)return;
        const mode=queue?.mode||offer?.mode||selectedMatchMode||"1v1";
        const labels={"1v1":"1×1 · COMPACT","4v4":"4×4 · BOMB","5v5":"5×5 · BOMB","melee1v1":"РЕЗНЯ · 1×1","melee2v2":"РЕЗНЯ · 2×2"};
        const teamSize=({"1v1":1,"4v4":4,"5v5":5,"melee1v1":1,"melee2v2":2})[mode]||1;
        const required=Math.max(2,Number(queue?.required||({"1v1":2,"4v4":8,"5v5":10,"melee1v1":2,"melee2v2":4})[mode]||2));
        const players=Array.isArray(queue?.found_players)?queue.found_players:(Array.isArray(offer?.players)?offer.players:[]);
        const found=Math.max(0,Number(queue?.players||players.length||1));
        const modeNode=$("match-search-mode");if(modeNode)modeNode.textContent=labels[mode]||mode;
        const state=$("match-search-state");if(state)state.textContent=offered?"МАТЧ НАЙДЕН":"ПОИСК СОПЕРНИКОВ";
        const count=$("match-search-count");if(count)count.textContent="Найдено "+Math.min(found,required)+" из "+required+" игроков";
        const note=$("match-search-found");if(note)note.textContent=offered?"СОПЕРНИК НАЙДЕН":"ПОИСК ПРОДОЛЖАЕТСЯ";
        const partyMembers=Array.isArray(matchPartyState?.party?.members)?matchPartyState.party.members:[];
        const myId=Number(tg?.initDataUnsafe?.user?.id||0);
        const ownName=$("player-name")?.textContent?.trim()||"Игрок";
        const ownMembers=partyMembers.length?partyMembers:[{user_id:myId,nickname:ownName}];
        const ownIds=new Set(ownMembers.map(p=>Number(p.user_id)));
        const opponents=players.filter(p=>!ownIds.has(Number(p?.user_id)));
        const fillTeam=(id,items,size,emptyLabel)=>{
          const target=$(id);if(!target)return;
          target.replaceChildren();
          items.slice(0,size).forEach(player=>{
            const row=document.createElement("div");row.className="legacy-match-player";
            const name=document.createElement("span");name.textContent=player?.nickname||"Игрок";
            const status=document.createElement("small");status.textContent=player?.status==="accepted"?"ГОТОВ":"В ОЧЕРЕДИ";
            row.append(name,status);target.append(row);
          });
          for(let i=Math.min(items.length,size);i<size;i++){
            const row=document.createElement("div");row.className="legacy-match-player is-empty";
            row.textContent=emptyLabel;target.append(row);
          }
        };
        fillTeam("match-search-team-a",ownMembers,teamSize,"СВОБОДНОЕ МЕСТО");
        fillTeam("match-search-team-b",opponents,teamSize,"СВОБОДНОЕ МЕСТО");
        const aCount=$("match-team-a-count");if(aCount)aCount.textContent=Math.min(ownMembers.length,teamSize)+"/"+teamSize;
        const bCount=$("match-team-b-count");if(bCount)bCount.textContent=Math.min(opponents.length,teamSize)+"/"+teamSize;
        const wait=$("match-search-wait");if(wait)wait.textContent=offered?"МАТЧ НАЙДЕН · ПОДТВЕРДИ УЧАСТИЕ":"ОЖИДАНИЕ СОПЕРНИКА";
      }
      setInterval(()=>{updateMatchSearchStatus();updatePartySyncTimer();},1000);
      function syncMatchSearchButton(){
        const button=$("match-search-start");if(!button)return;
        const party=matchPartyState?.party;
        const myId=Number(tg?.initDataUnsafe?.user?.id||0);
        const canSearch=matchPartyLoaded&&(!party||Number(party.leader_id)===myId);
        const queued=Boolean(matchQueueSnapshot);
        const offered=Boolean(matchOfferSnapshot);
        const shouldHide=!queued&&!selectedMatchMode;
        const nextText=offered
          ?(matchOfferSnapshot.pending?"МАТЧ НАЙДЕН · ЗАГРУЖАЕМ":"МАТЧ НАЙДЕН · ПОДТВЕРДИ")
          :queued?"ОТМЕНИТЬ ПОИСК":matchActiveSnapshot?"МАТЧ УЖЕ ИДЁТ":"НАЧАТЬ ПОИСК";
        const shouldDisable=!canSearch||matchSearchInFlight||offered||Boolean(matchActiveSnapshot&&!queued)||(!queued&&!selectedMatchMode);
        if(button.hidden!==shouldHide)button.hidden=shouldHide;
        if(button.textContent!==nextText)button.textContent=nextText;
        if(button.disabled!==shouldDisable)button.disabled=shouldDisable;
        button.classList.toggle("is-locked",!canSearch);
        button.title=canSearch?"": "Только лидер лобби может управлять поиском";
        updateMatchSearchStatus();
      }
      let matchTeamRenderBusy = false;
      let matchTeamRenderSignature = "";
      const matchModeLabels = { "1v1":"1×1 · COMPACT", "4v4":"4×4 · BOMB", "5v5":"5×5 · BOMB", "melee1v1":"РЕЗНЯ · 1×1", "melee2v2":"РЕЗНЯ · 2×2" };
      function matchTeamSize() { return ({ "1v1":1, "4v4":4, "5v5":5, "melee1v1":1, "melee2v2":2 })[selectedMatchMode] || 1; }
      let matchModeSaving = false;
      function syncMatchModeTiles(){
        const party=matchPartyState?.party;
        const myId=Number(tg?.initDataUnsafe?.user?.id||0);
        const leaderId=Number(party?.leader_id||0);
         const isLeader=!party||!leaderId||!myId||leaderId===myId;
        $("match-mode-menu")?.querySelectorAll("[data-match-mode]").forEach(tile=>{
          tile.classList.toggle("active",tile.dataset.matchMode===selectedMatchMode);
          tile.disabled=!isLeader||matchModeSaving;
          tile.title=!isLeader?"Режим выбирает создатель лобби":matchModeSaving?"Сохраняем режим…":"";
          tile.setAttribute("aria-pressed",String(tile.dataset.matchMode===selectedMatchMode));
        });
      }
      async function setMatchMode(mode) {
        if (!matchModeLabels[mode] || matchModeSaving) return;
        const party=matchPartyState?.party;
        const myId=Number(tg?.initDataUnsafe?.user?.id||0);
        if(party && Number(party.leader_id||0)>0 && myId>0 && Number(party.leader_id)!==myId) return;
        const previous=selectedMatchMode;
        selectedMatchMode=mode;
        $("match-search-start").hidden=false;
        $("match-side-select")?.setAttribute("hidden","");
        syncMatchModeTiles();
        syncMatchSearchButton();
        if(party){
          matchModeSaving=true;
          syncMatchModeTiles();
          try{
            const saved=await socialCall("/party/mode","POST",{mode});
            if(saved?.mode && matchModeLabels[saved.mode]) selectedMatchMode=saved.mode;
          }catch(error){
            selectedMatchMode=matchPartyState?.party?.mode||previous;
            showApiError(error);
          }finally{
            matchModeSaving=false;
            syncMatchModeTiles();
            syncMatchSearchButton();
          }
        }
        const lobbyTitle = $("match-lobby-title");
        if (lobbyTitle) lobbyTitle.textContent = matchModeLabels[selectedMatchMode] || selectedMatchMode;
        renderMatchTeam(false);
      }
      function makeMatchAvatar(userId, nickname, isSelf = false) {
        const avatar=document.createElement("span"); avatar.className="match-team-avatar"+(isSelf?" is-self":"");
        const initial=document.createElement("span");initial.className="match-avatar-initial";initial.textContent=(String(nickname||"V").trim()[0]||"V").toUpperCase();avatar.append(initial);
        const url=isSelf ? (tg?.initDataUnsafe?.user?.photo_url || $("avatar-inner")?.querySelector("img")?.src || "") : ("/api/v1/players/"+encodeURIComponent(userId)+"/avatar");
        if(url){const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.onload=()=>avatar.classList.add("is-loaded");img.onerror=()=>{img.remove();avatar.classList.remove("is-loaded");};avatar.append(img);if(/^(https?:|blob:|data:)/i.test(url))img.src=url;else loadProtectedPlayerImage(img,url,()=>{img.remove();});}
        return avatar;
      }
      let matchPartyState = null;
      async function renderMatchTeam(refresh=true) {
        const target=$("match-team-slots"); if(!target) return;
        if(matchTeamRenderBusy)return;
        matchTeamRenderBusy=true;
        try {
          const myId=Number(tg?.initDataUnsafe?.user?.id || 0);
          const currentName=$("player-name")?.textContent?.trim() || "Игрок"; const myName=/^(Загрузка профиля|Игрок)$/i.test(currentName)?"Игрок":currentName;
          const fresh=refresh?await socialCall("/party","GET"):(matchPartyState||{party:null}); if(refresh){matchPartyState=fresh;lastPartySyncAt=Date.now();updatePartySyncTimer();} matchPartyLoaded=true;
          const party=fresh?.party, rawMembers=party?.members || [{user_id:myId,nickname:myName,leader:true}];
          const leaveButton=$("match-team-leave");if(leaveButton)leaveButton.hidden=!party;
          const members=[...new Map(rawMembers.map(member=>[Number(member.user_id),member])).values()];
          const leaderId=Number(party?.leader_id||myId), isLeader=leaderId===myId, sharedMode=party?.mode||"";
          members.sort((a,b)=>(Number(b.user_id)===leaderId)-(Number(a.user_id)===leaderId)||Number(a.user_id)-Number(b.user_id));
          if(refresh && sharedMode && matchModeLabels[sharedMode]) selectedMatchMode=sharedMode;
          syncMatchModeTiles();
          const size=matchTeamSize();
          const signature=JSON.stringify({partyId:party?.id||0,leaderId,mode:sharedMode,members:members.map(m=>[m.user_id,m.nickname,m.elo,m.leader,m.active_title,m.frame_id,m.name_color_id,m.badge_icon]),size});
          $("match-team-count").textContent=members.length+" / "+size;
          syncMatchModeTiles();
          syncMatchSearchButton();
          if(signature===matchTeamRenderSignature) return;
          matchTeamRenderSignature=signature; target.replaceChildren();
          members.forEach(member=>{
            if(Number(member.user_id)!==myId)prefetchPlayerActions(member.user_id);
            const slot=document.createElement("div");slot.className="match-team-slot";slot.dataset.playerId=String(member.user_id);
            const avatar=makeMatchAvatar(member.user_id,member.nickname,Number(member.user_id)===myId);
            if(Number(member.user_id)===leaderId){avatar.classList.add("is-leader");const crown=document.createElement("span");crown.className="match-leader-crown";crown.title="Лидер лобби";avatar.append(crown);}
            const frameClass=({"frame_violet":"frame-violet","frame_gold":"frame-gold","frame_ice":"frame-ice"})[member.frame_id];if(frameClass)avatar.classList.add(frameClass);
            slot.append(avatar);
            const label=document.createElement("small");label.textContent=member.nickname||"Игрок";label.style.cssText="display:block;max-width:66px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
            if(member.badge_icon){const badge=document.createElement("span");badge.className="vortex-name-badge "+(member.badge_id==="badge_flame"?"badge-flame":"badge-crown");badge.textContent=member.badge_icon;label.prepend(badge);}
            const nameClass=({"name_gold":"name-gold","name_neon":"name-neon","name_gradient":"name-gradient"})[member.name_color_id];if(nameClass)label.classList.add(nameClass);slot.append(label);
            if(member.active_title){const title=document.createElement("small");title.textContent=member.active_title;title.style.cssText="display:block;max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#c5a6f2;font-size:7px;font-weight:800";slot.append(title);}
            const elo=document.createElement("small");elo.textContent=Math.max(0,Number(member.elo||0)).toLocaleString("ru-RU")+" ELO";elo.style.cssText="display:block;margin-top:-3px;color:#bca6e8;font-size:8px;font-weight:800";slot.append(elo);
            slot.addEventListener("click",event=>{event.stopPropagation();if(Number(member.user_id)===myId)document.querySelector('[data-tab="profile"]')?.click();else openPlayerActions(member.user_id,member.nickname,slot,{x:event.clientX,y:event.clientY});});target.append(slot);
          });
          for(let n=members.length;n<size;n++){
            const slot=document.createElement("div");slot.className="match-team-slot is-empty";
            const avatar=document.createElement("span");avatar.className="match-team-avatar";
            const button=document.createElement("button");button.type="button";button.textContent="+";button.disabled=!isLeader;button.setAttribute("aria-label","Пригласить игрока");button.addEventListener("click",event=>{event.stopPropagation();if(isLeader)openLobbyInvitePicker(button);});
            avatar.append(button);const label=document.createElement("small");label.textContent="СВОБОДНО";slot.append(avatar,label);target.append(slot);
          }

        } catch(error) {
          console.warn("[VORTEX] Не удалось обновить лобби:",error);
        } finally {
          matchTeamRenderBusy=false;
        }
      }

      let partyChatBusy=false;
      let partyChatLastSignature="";
      async function loadPartyChat(){
        const panel=$("match-chat");if(!panel||partyChatBusy||$("view-matches").hidden)return;
        partyChatBusy=true;
        try{
          const data=await socialCall("/party/chat","GET");
          panel.hidden=false;
          const input=$("match-chat-input"),send=$("match-chat-send"),form=$("match-chat-form");
          const closed=Boolean(data.closed);
          $("match-chat-count").textContent=closed?"ЗАКРЫТО":Number(data.members||0)+"/"+Number(data.max_size||0)+" УЧАСТНИКОВ";
          $("match-chat-form").hidden=closed;
          $("match-chat-closed").hidden=!closed;
          if(closed){$("match-chat-messages").replaceChildren();return;}
          const messages=Array.isArray(data.messages)?data.messages:[];
          const signature=String(data.party_id)+":"+messages.map(m=>m.id).join(",");
          if(signature!==partyChatLastSignature){
            const list=$("match-chat-messages"),nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<42;
            list.replaceChildren();
            if(!messages.length){const empty=document.createElement("div");empty.className="match-chat-empty";empty.textContent="Сообщений пока нет. Начни общение.";list.append(empty);}
            messages.forEach(item=>{
              const row=document.createElement("div");row.className="match-chat-message"+(Number(item.user_id)===Number(tg?.initDataUnsafe?.user?.id||0)?" is-self":"");
              const name=document.createElement("b");name.textContent=item.nickname||"Игрок";
              const body=document.createElement("p");body.textContent=item.message||"";
              row.append(name,body);list.append(row);
            });
            if(nearBottom)list.scrollTop=list.scrollHeight;
            partyChatLastSignature=signature;
          }
        }catch(error){
          if(error?.status===404||String(error?.message||"").includes("не состоишь в лобби")){
            panel.hidden=true;partyChatLastSignature="";
          }else console.warn("[VORTEX] Lobby chat:",error);
        }finally{partyChatBusy=false;}
      }
      $("match-chat-form")?.addEventListener("submit",async event=>{
        event.preventDefault();
        const input=$("match-chat-input"),button=$("match-chat-send"),message=input.value.trim();
        if(!message||button.disabled)return;
        button.disabled=true;
        try{
          await socialCall("/party/chat","POST",{message});
          input.value="";partyChatLastSignature="";await loadPartyChat();
        }catch(error){showApiError(error);}
        finally{button.disabled=false;input.focus();}
      });
      setInterval(()=>{if(!document.hidden)loadPartyChat();},2200);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadPartyChat();});

      let invitePicker = null;
      function closeLobbyInvitePicker(){if(invitePicker){invitePicker.remove();invitePicker=null;}}
      async function openLobbyInvitePicker(){
        closeLobbyInvitePicker();
        const overlay=document.createElement("div");overlay.className="lobby-invite-modal";
        const panel=document.createElement("section");panel.className="lobby-invite-window";
        const head=document.createElement("div");head.className="lobby-invite-head";
        const heading=document.createElement("div");heading.className="lobby-invite-heading";
        const eyebrow=document.createElement("small");eyebrow.textContent="VORTEX PARTY";
        const title=document.createElement("h3");title.textContent="ПРИГЛАСИТЬ В ЛОББИ";
        const subtitle=document.createElement("p");subtitle.textContent="Выбери друзей или участников своего клана";
        heading.append(eyebrow,title,subtitle);
        const close=document.createElement("button");close.type="button";close.className="lobby-invite-close";close.setAttribute("aria-label","Закрыть");close.textContent="×";close.addEventListener("click",closeLobbyInvitePicker);
        head.append(heading,close);
        const tabs=document.createElement("div");tabs.className="lobby-invite-tabs";
        const searchWrap=document.createElement("label");searchWrap.className="lobby-invite-search";
        const searchIcon=document.createElement("span");searchIcon.textContent="⌕";
        const search=document.createElement("input");search.type="search";search.placeholder="Найти игрока…";search.autocomplete="off";
        searchWrap.append(searchIcon,search);
        const meta=document.createElement("div");meta.className="lobby-invite-meta";
        const count=document.createElement("span");count.textContent="ЗАГРУЗКА…";
        const hint=document.createElement("span");hint.textContent="НАЖМИ, ЧТОБЫ ПРИГЛАСИТЬ";
        meta.append(count,hint);
        const list=document.createElement("div");list.className="lobby-invite-list";
        panel.append(head,tabs,searchWrap,meta,list);overlay.append(panel);
        overlay.addEventListener("click",e=>{if(e.target===overlay)closeLobbyInvitePicker();});
        document.body.append(overlay);invitePicker=overlay;
        let source="friends",players=[],sent=new Set(),loading=false;
        const selfId=Number(tg?.initDataUnsafe?.user?.id||0);
        async function showSource(next){
          if(loading)return;
          source=next;try{localStorage.setItem("vortex-lobby-invite-source",source);}catch(_){}tabs.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.source===source));
          list.replaceChildren();count.textContent="ЗАГРУЗКА…";loading=true;
          try{
            const data=source==="friends"?await socialCall("/friends","GET"):await socialCall("/clans","GET");
            if(source==="clan"&&!data.mine){players=[];list.replaceChildren();const note=document.createElement("div");note.className="lobby-invite-empty";note.textContent="У тебя пока нет клана. Сначала вступи в клан или создай свой.";list.append(note);count.textContent="НЕТ КЛАНА";return;}
            const raw=source==="friends"?(data.friends||[]):(data.mine?.members||[]);
            const unique=new Map();
            raw.forEach(p=>{const id=Number(p.user_id);if(id>0&&id!==selfId&&!unique.has(id))unique.set(id,p);});
            players=[...unique.values()];renderRows();
          }catch(error){list.replaceChildren();const note=document.createElement("div");note.className="lobby-invite-empty";note.textContent=formatApiError(error);list.append(note);count.textContent="ОШИБКА";}
          finally{loading=false;}
        }
        function renderRows(){
          const q=search.value.trim().toLocaleLowerCase("ru");
          const visible=players.filter(p=>String(p.nickname||p.display_name||"Игрок").toLocaleLowerCase("ru").includes(q));
          list.replaceChildren();count.textContent=visible.length+" ИГРОКОВ";
          if(!visible.length){const empty=document.createElement("div");empty.className="lobby-invite-empty";empty.textContent=players.length?"По запросу ничего не найдено":(source==="friends"?"Здесь пока нет друзей":"В твоём клане пока нет других игроков");list.append(empty);return;}
          visible.forEach(player=>{
            const id=Number(player.user_id),name=player.nickname||player.display_name||"Игрок";
            const row=document.createElement("div");row.className="lobby-invite-row";
            const avatar=createPlayerAvatar(player.avatar_url||("/api/v1/players/"+id+"/avatar"),name,38);avatar.classList.add("lobby-invite-avatar");
            const identity=document.createElement("div");identity.className="lobby-invite-identity";
            const label=document.createElement("strong");label.textContent=name;
            const detail=document.createElement("small");detail.textContent=player.online?"В СЕТИ":"VORTEX PLAYER";
            identity.append(label,detail);
            const action=document.createElement("button");action.type="button";action.className="lobby-invite-send";
            const alreadySent=sent.has(id);action.disabled=alreadySent;action.textContent=alreadySent?"✓ ОТПРАВЛЕНО":"ПРИГЛАСИТЬ";
            action.addEventListener("click",async()=>{
              if(action.disabled)return;
              action.disabled=true;action.textContent="ОТПРАВКА…";
              try{
                const party=(await socialCall("/party","GET")).party;
                if(party && Number(party.leader_id)!==selfId)throw new Error("Приглашать может только лидер лобби.");
                if(party){
                  const members=Array.isArray(party.members)?party.members:[];
                  const freeSlots=Math.max(0,Number(party.max_size||0)-members.length);
                  if(freeSlots<1)throw new Error("Недостаточно свободных слотов в лобби.");
                }
                await socialCall("/party/invites","POST",{target_user_id:id,mode:selectedMatchMode});
                sent.add(id);action.textContent="✓ ОТПРАВЛЕНО";action.classList.add("is-sent");
                status.textContent="Приглашение отправлено: "+name;
                await renderMatchTeam();await loadMatchInvites();
              }catch(error){action.disabled=false;action.textContent="ПРИГЛАСИТЬ";status.textContent=formatApiError(error);}
            });
            row.append(avatar,identity,action);list.append(row);
          });
        }
        const friendTab=makeActionButton("ДРУЗЬЯ",()=>showSource("friends"));friendTab.dataset.source="friends";friendTab.classList.add("active");
        const clanTab=makeActionButton("МОЙ КЛАН",()=>showSource("clan"));clanTab.dataset.source="clan";
        tabs.append(friendTab,clanTab);search.addEventListener("input",renderRows);
        await showSource(localStorage.getItem("vortex-lobby-invite-source")==="clan"?"clan":"friends");
      }
      document.addEventListener("vortex:open-lobby-invites",()=>{
        if(!matchPartyLoaded){status.textContent="Загружаем лобби…";renderMatchTeam().then(()=>openLobbyInvitePicker()).catch(error=>{status.textContent=formatApiError(error);});return;}
        openLobbyInvitePicker();
      });
      let partyShareStartParamHandled=false;
      async function loadPartyShareInvite(target){
        if(partyShareStartParamHandled)return;
        const rawStart=String(tg?.initDataUnsafe?.start_param||new URLSearchParams(location.search).get("tgWebAppStartParam")||"");
        const isQueueInvite=rawStart.startsWith("queue_");
        const isPartyInvite=rawStart.startsWith("party_");
        if(!isQueueInvite&&!isPartyInvite)return;
        const token=rawStart.slice(6);
        if(!token||token.length>64)return;
        partyShareStartParamHandled=true;
        document.querySelector('[data-tab="matches"]')?.click();
        showMatchesPage("lobby");
        const card=document.createElement("div");
        card.className="match-invite-card party-share-invite-card";
        const info=document.createElement("div");
        const title=document.createElement("strong");
        title.textContent="⚔️ ТЕБЯ ПРИГЛАШАЮТ В VORTEX";
        const detail=document.createElement("small");
        detail.textContent="Проверяем приглашение…";
        info.append(title,detail);
        const actions=document.createElement("div");
        actions.className="match-invite-actions";
        card.append(info,actions);
        target.prepend(card);
        const accept=makeActionButton("ПРИНЯТЬ ПРИГЛАШЕНИЕ",async()=>{
          accept.disabled=true;accept.textContent="ПОДКЛЮЧАЕМ…";
          try{
            if(isQueueInvite){
              const result=await api("/api/v1/matches/queue/share/"+encodeURIComponent(token)+"/accept",{method:"POST",body:{}});
              status.textContent=result.message||"Ты присоединился к поиску матча.";
            }else{
              await socialCall("/party/share/"+encodeURIComponent(token)+"/accept","POST",{});
              await renderMatchTeam();await loadPartyChat();
              status.textContent="Ты присоединился к PARTY. Лобби уже открыто.";
            }
            card.remove();
            try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}
          }catch(error){
            accept.disabled=false;accept.textContent="ПОВТОРИТЬ ПРИНЯТИЕ";
            detail.textContent=formatApiError(error);
          }
        });
        const decline=makeActionButton("ОТКЛОНИТЬ",()=>{card.remove();status.textContent="Приглашение отклонено.";});
        actions.append(accept,decline);
        try{
          const preview=isQueueInvite?await api("/api/v1/matches/queue/share/"+encodeURIComponent(token)):await socialCall("/party/share/"+encodeURIComponent(token),"GET");
          const inviter=preview.leader_name||"Игрок VORTEX";
          const mode=matchModeLabels[preview.mode]||preview.mode||"VORTEX PARTY";
          detail.textContent=isQueueInvite?inviter+" · "+mode+" · "+preview.players+"/"+preview.required+" игроков":inviter+" · "+mode+" · "+preview.members+"/"+preview.max_size+" игроков";
        }catch(error){
          detail.textContent=formatApiError(error);
          accept.disabled=true;accept.textContent="ПРИГЛАШЕНИЕ НЕДЕЙСТВИТЕЛЬНО";
        }
      }
      let matchInvitePollBusy=false;
      let matchInvitePollReady=false;
      let matchInviteRenderSignature="";
      let knownPartyInviteIds=new Set();
      async function loadMatchInvites(){
        const target=$("match-invites");if(!target||matchInvitePollBusy)return;
        matchInvitePollBusy=true;
        try{
          await loadPartyShareInvite(target);
          const data=await socialCall("/party","GET");const incoming=Array.isArray(data.incoming)?data.incoming:[];
          const ids=new Set(incoming.map(invite=>Number(invite.id)));
          if(matchInvitePollReady){
            const arrived=incoming.filter(invite=>!knownPartyInviteIds.has(Number(invite.id)));
            if(arrived.length){
              const invite=arrived[0];
              status.textContent="Новое приглашение в лобби от "+(invite.nickname||"игрока")+".";
              try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}
            }
          }
          knownPartyInviteIds=ids;matchInvitePollReady=true;
          const countNode=$("match-invites-count"),countText=String(incoming.length);
          if(countNode&&countNode.textContent!==countText)countNode.textContent=countText;
          const shouldHide=incoming.length===0;
          const inviteHeading=target.previousElementSibling;
          if(inviteHeading&&inviteHeading.hidden!==shouldHide)inviteHeading.hidden=shouldHide;
          if(target.hidden!==shouldHide)target.hidden=shouldHide;
          const signature=JSON.stringify(incoming.map(invite=>[invite.id,invite.nickname,invite.mode_name,invite.members,invite.max_size]));
          if(signature===matchInviteRenderSignature)return;
          matchInviteRenderSignature=signature;
          target.replaceChildren();if(!incoming.length)return;
          incoming.forEach(invite=>{
            const card=document.createElement("div");card.className="match-invite-card";
            const info=document.createElement("div");const name=document.createElement("strong");name.textContent=(invite.nickname||"Игрок")+" приглашает тебя сыграть в "+(invite.mode_name||"лобби")+".";
            const detail=document.createElement("small");detail.textContent="Команда "+invite.members+"/"+invite.max_size+" · VORTEX";info.append(name,detail);
            const actions=document.createElement("div");actions.className="match-invite-actions";
            actions.append(
              makeActionButton("ПРИНЯТЬ",async()=>{await socialCall("/party/invites/"+invite.id+"/accept");await loadMatchInvites();await renderMatchTeam();}),
              makeActionButton("ОТКЛОНИТЬ",async()=>{await socialCall("/party/invites/"+invite.id,"DELETE");await loadMatchInvites();})
            );
            card.append(info,actions);target.append(card);
          });
        }catch(error){
          const message=formatApiError(error);
          if(target.textContent!==message)target.textContent=message;
          matchInviteRenderSignature="";
        }finally{matchInvitePollBusy=false;}
      }
      setInterval(()=>{if(!document.hidden)loadMatchInvites();},6500);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)loadMatchInvites();});
      async function startMatchSearch(){
        prepareMatchAudio();
        if(ownModeration?.kind==="mute" || ownModeration?.kind==="ban"){showPunishmentNotice(ownModeration);return;}
        const button=$("match-search-start");
        if(matchSearchInFlight)return;
        if(matchOfferSnapshot){
          syncMatchSearchButton();
          status.textContent="Матч уже найден. Подтверди участие в лобби.";
          return;
        }
        try{tg?.HapticFeedback?.impactOccurred?.("medium");}catch(_){}
        if(!matchPartyLoaded){showApiError(new Error("Лобби ещё загружается. Подожди секунду и нажми снова."));return;}
        if(matchPartyState?.party && Number(matchPartyState.party.leader_id)!==Number(tg?.initDataUnsafe?.user?.id||0)){
          syncMatchSearchButton();showApiError(new Error("Начать поиск может только лидер лобби."));return;
        }
        const wasQueued=Boolean(matchQueueSnapshot);
        const previousQueue=matchQueueSnapshot;
        if(!wasQueued && matchActiveSnapshot){showApiError(new Error("У тебя уже есть активный матч."));return;}
        matchSearchInFlight=true;
        matchSearchStartedAt=Date.now();
        const queueLobbySlot=(selectedMatchMode==="4v4"||selectedMatchMode==="5v5")?Number(selectedLobbySlot??1):0;
        if(wasQueued){
          matchQueueSnapshot=null;
        }else{
          const myId=Number(tg?.initDataUnsafe?.user?.id||0);
          const currentName=$("player-name")?.textContent?.trim()||"Игрок";const myName=/^(Загрузка профиля|Игрок)$/i.test(currentName)?"Игрок":currentName;
          matchQueueSnapshot={
            mode:selectedMatchMode,
            lobby_slot:queueLobbySlot,
            joined_at:new Date().toISOString(),
            players:1,
            required:({"1v1":2,"4v4":8,"5v5":10,"melee1v1":2,"melee2v2":4})[selectedMatchMode]||2,
            found_players:[{user_id:myId,nickname:myName}]
          };
        }
        syncMatchSearchButton();
        updateMatchSearchStatus();
        if(wasQueued){closeMapVetoTest();}
        try{
          if(wasQueued){
            await api("/api/v1/matches/queue",{method:"DELETE"});
            status.textContent="Поиск отменён.";
            matchQueueSnapshot=null;
          }else{
            const result=await api("/api/v1/matches/queue",{
              method:"POST",
              body:{mode:selectedMatchMode,lobby_slot:queueLobbySlot}
            });
            if(result.matched){
              matchOfferSnapshot={pending:true};
              matchQueueSnapshot=null;
              status.textContent=result.message||"Матч найден. Открываем лобби VORTEX.";
              try{tg?.HapticFeedback?.notificationOccurred?.("success");}catch(_){}
              syncMatchSearchButton();
              await loadMatchOffer();
            }else{
              matchQueueSnapshot={
                mode:result.mode||selectedMatchMode,
                lobby_slot:queueLobbySlot,
                joined_at:new Date().toISOString(),
                players:Number(result.players||1),
                required:Number(result.required||matchQueueSnapshot?.required||2),
                found_players:matchQueueSnapshot?.found_players||[]
              };
              status.textContent=result.message||"Поиск запущен.";
            }
          }
        }catch(error){
          matchQueueSnapshot=previousQueue;
          if(error.status===403){
            try{const restriction=await api("/api/v1/moderation/status");ownModeration=restriction.restricted?restriction.item:null;}catch(_){}
            if(ownModeration)showPunishmentNotice(ownModeration);
            else status.textContent="Поиск матчей недоступен. Обнови приложение и попробуй ещё раз.";
          }else showApiError(error);
        }finally{
          matchSearchInFlight=false;
          syncMatchSearchButton();
          updateMatchSearchStatus();
          loadMatches();
        }
      }
      $("match-mode-menu").querySelectorAll("[data-match-mode]").forEach(button=>button.addEventListener("click",async()=>{
        await setMatchMode(button.dataset.matchMode);
      }));
      $("matches-lobby-back").addEventListener("click", () => showMatchesPage("home"));
      $("match-history-open").addEventListener("click", () => showMatchesPage("history"));
      $("match-history-back").addEventListener("click", () => showMatchesPage("lobby"));
      $("match-search-start").addEventListener("click",()=>{showMatchesPage("lobby");startMatchSearch();});
      syncMatchModeTiles();
      setMatchMode(selectedMatchMode);
      renderMatchTeam();
      loadMatchInvites();

      let ratingLoaded = false;
      let ratingLoading = false;
      let leaderboardPlayers = [];
      let leaderboardMyPlace = null;
      let leaderboardMode = "1v1";
      function renderLeaderboard() {
        const list = $("leaderboard-list");
        const query = $("players-search-input").value.trim().toLocaleLowerCase("ru");
        const filtered = leaderboardPlayers.filter(player =>
          String(player.nickname ?? "").toLocaleLowerCase("ru").includes(query) ||
          String(player.place ?? "").includes(query) ||
          String(player.elo ?? "").includes(query)
        );
        list.replaceChildren();
        filtered.forEach(player => {
          const isMe = Number(player.place) === Number(leaderboardMyPlace);
          const card = document.createElement("div");
          card.className = "rowcard" + (isMe ? " is-me" : "");
          card.style.gridTemplateColumns="36px minmax(0,1fr) auto";
          card.style.alignItems="center";
          if (player.user_id != null) card.dataset.playerId = String(player.user_id);
          const left = document.createElement("div");
          const avatar=createPlayerAvatar("/api/v1/players/"+encodeURIComponent(player.user_id)+"/avatar",player.nickname,34);
          avatar.classList.add("leaderboard-avatar");
          const leaderboardFrame=({"frame_violet":"frame-violet","frame_gold":"frame-gold","frame_ice":"frame-ice"})[player.frame_id];
          if(leaderboardFrame)avatar.classList.add(leaderboardFrame);
          const name = document.createElement("strong");
          name.textContent = "#" + player.place + " · " + player.nickname;
          if(player.badge_icon){const badge=document.createElement("span");badge.className="vortex-name-badge "+(player.badge_id==="badge_flame"?"badge-flame":"badge-crown");badge.textContent=player.badge_icon;name.prepend(badge);}
          const nameClass=({"name_gold":"name-gold","name_neon":"name-neon","name_gradient":"name-gradient"})[player.name_color_id];
          if(nameClass)name.classList.add(nameClass);
          if (isMe) {
            const tag = document.createElement("span");
            tag.className = "you-tag";
            tag.textContent = "ЭТО ВЫ";
            name.append(tag);
          }
          const detail = document.createElement("small");
          detail.textContent = player.wins + " побед · " + player.matches + " матчей" + (player.active_title ? " · "+player.active_title : "");
          left.append(name, detail);
          const elo = document.createElement("div");
          elo.className = "rowvalue";
          elo.textContent = player.elo + " elo";
          card.append(avatar,left,elo);
          list.append(card);
        });
        if(leaderboardMyPlace!=null && !filtered.some(player=>Number(player.place)===Number(leaderboardMyPlace)) && !query){
          const self=document.createElement("div");self.className="rowcard is-me leaderboard-self-place";
          const label=document.createElement("strong");label.textContent="ТЫ НА "+Number(leaderboardMyPlace)+" МЕСТЕ";
          const detail=document.createElement("small");detail.textContent="Твоя позиция в выбранном режиме";
          const value=document.createElement("div");value.className="rowvalue";value.textContent="МЕСТО";
          const copy=document.createElement("div");copy.append(label,detail);self.append(copy,value);list.append(self);
        }
        if (!filtered.length && !list.children.length) {
          if (leaderboardPlayers.length && query) showEmpty(list, "Ничего не найдено", "Попробуй изменить запрос.");
          else showEmpty(list, "Сыграй первый матч", "Лидерборд заполнится после первого подтверждённого матча.");
        }
      }
      async function loadRating(force = false) {
        if (ratingLoading) return;
        if (ratingLoaded && !force) { renderLeaderboard(); return; }
        ratingLoading = true;
        $("leaderboard-list").innerHTML = '<div class="empty"><strong>Загрузка лидерборда…</strong></div>';
        try {
          const data = await api("/api/v1/leaderboard?mode=" + encodeURIComponent(leaderboardMode));
          leaderboardMyPlace = data.my_place ?? null;
          leaderboardPlayers = Array.isArray(data.players) ? data.players : [];
          renderLeaderboard();
          loadClanRating().catch(()=>{});
          ratingLoaded = true;
        } catch (error) {
          showApiError(error);
          showEmpty($("leaderboard-list"), "Не удалось загрузить лидерборд", "Проверь подключение и попробуй ещё раз.");
        } finally {
          ratingLoading = false;
        }
      }

      let seasonStat = "elo";
      let seasonLoadedId = null;
      let seasonLoading = false;
      let seasonBoards = {};
      function renderSeasonBoard(){
        const list=$("season-leaderboard");
        const rows=seasonBoards[seasonStat]||[];
        list.replaceChildren();
        if(!rows.length){showEmpty(list,"Пока нет результатов","Статистика появится после подтверждённых матчей сезона.");return;}
        const fields={elo:["ELO"," elo"],kills:["KILLS"," убийств"],kd:["K/D",""],wins:["WINS"," побед"],matches:["MATCHES"," матчей"]};
        rows.forEach(row=>{
          const card=document.createElement("div");card.className="season-row";
          const left=document.createElement("div");left.className="season-row-main";
          const name=document.createElement("strong");name.textContent=(row.place===1?"🥇":row.place===2?"🥈":row.place===3?"🥉":"#"+row.place)+"  "+row.nickname;
          const meta=document.createElement("small");meta.textContent="BS ID: "+(row.bs_id||"—")+" · "+row.wins+" побед · "+row.matches+" матчей";
          left.append(name,meta);
          const value=document.createElement("div");value.className="season-row-value";
          const v=seasonStat==="kd"?row.kd:row[seasonStat];value.textContent=String(v??0)+fields[seasonStat][1];
          card.append(left,value);list.append(card);
        });
      }
      async function loadSeasonResults(seasonId){
        if(seasonLoading)return;seasonLoading=true;
        $("season-leaderboard").innerHTML='<div class="empty"><strong>Загружаем архив…</strong></div>';
        try{
          const data=await api("/api/v1/seasons/"+encodeURIComponent(seasonId));
          seasonBoards=data.leaderboards||{};seasonLoadedId=Number(seasonId);
          $("season-card-title").textContent=(data.name||"ИТОГИ СЕЗОНА")+(data.status==="active"&&data.days_left!=null?" · "+data.days_left+" ДН. ДО КОНЦА":"");
          const champ=data.champion;const box=$("season-champion");box.replaceChildren();
          if(champ){
            const crown=document.createElement("div");crown.className="crown";crown.textContent="♛";
            const label=document.createElement("span");label.className="champion-label";label.textContent="ЛИДЕР СЕЗОНА · 1×1";
            const name=document.createElement("strong");name.textContent=champ.nickname;
            const stats=document.createElement("small");stats.textContent=champ.kills+" KILLS · "+champ.kd+" K/D · "+champ.wins+" WINS";
            const elo=document.createElement("div");elo.className="champion-elo";elo.textContent=champ.elo+" ELO";
            box.append(crown,label,name,stats,elo);
          }else{box.textContent="Чемпион определится после первых матчей.";}
          const podiumTitle=document.createElement("strong");podiumTitle.textContent="ПЬЕДЕСТАЛЬ · ТОП-3 ПО РЕЖИМАМ";podiumTitle.style.cssText="display:block;margin:12px 0 7px;color:#d8c5ff;font-size:9px;letter-spacing:.1em";box.append(podiumTitle);
          Object.entries(data.champions||{}).forEach(([mode,players])=>{
            if(!players?.length)return;
            const line=document.createElement("div");line.style.cssText="padding:8px;margin:5px 0;border:1px solid rgba(145,119,205,.2);border-radius:9px;background:rgba(12,10,22,.35);font-size:9px;color:#d9d0e9";
            line.textContent=mode+" · "+players.slice(0,3).map((p,i)=>(["🥇","🥈","🥉"][i]||("#"+(i+1)))+" "+p.nickname+" · "+p.elo+" ELO").join("  /  ");
            box.append(line);
          });
          if(data.status==="active"&&data.days_left!=null&&data.days_left<=3){
            const warning=document.createElement("small");warning.textContent="СЕЗОН ЗАКАНЧИВАЕТСЯ · УСПЕЙ ПОДНЯТЬ РАНГ";warning.style.cssText="display:block;margin-top:9px;color:#e9bd85;font-size:9px;font-weight:800";box.append(warning);
          }
          const share=document.createElement("button");share.type="button";share.className="social-btn";share.textContent="ПОДЕЛИТЬСЯ ИТОГАМИ";
          share.addEventListener("click",()=>{
            const summary=(data.name||"Сезон")+" · VORTEX FACEIT\\n"+(champ?("Чемпион: "+champ.nickname+" · "+champ.elo+" ELO"):"Сыграй первый матч");
            const url="https://t.me/share/url?url="+encodeURIComponent("https://t.me/VFaceitBot")+"&text="+encodeURIComponent(summary);
            if(tg?.openTelegramLink)tg.openTelegramLink(url);else window.open(url,"_blank");
          });box.append(share);
          renderSeasonBoard();
        }catch(error){showApiError(error);showEmpty($("season-leaderboard"),"Не удалось загрузить сезон","Попробуй открыть итоги ещё раз.");}
        finally{seasonLoading=false;}
      }
      async function openSeasonResults(){
        $("season-results-panel").hidden=false;
        $("season-results-open").hidden=true;
        if(seasonLoadedId!==null)return;
        try{
          const data=await api("/api/v1/seasons");
          const select=$("season-select");select.replaceChildren();
          (data.seasons||[]).forEach(season=>{
            const option=document.createElement("option");option.value=season.id;
            option.textContent=season.name+(season.status==="active"?" · АКТИВНЫЙ":" · ЗАВЕРШЁН");
            select.append(option);
          });
          if(!select.options.length){showEmpty($("season-leaderboard"),"Сезонов пока нет","");return;}
          select.value=String(data.active_season_id||data.seasons[0].id);
          await loadSeasonResults(select.value);
        }catch(error){showApiError(error);showEmpty($("season-leaderboard"),"Не удалось открыть архив","Проверь подключение и попробуй снова.");}
      }
      $("season-results-open").addEventListener("click",openSeasonResults);
      $("season-results-close").addEventListener("click",()=>{$("season-results-panel").hidden=true;$("season-results-open").hidden=false;});
      $("season-select").addEventListener("change",event=>loadSeasonResults(event.target.value));
      $("season-stat-tabs").querySelectorAll("[data-season-stat]").forEach(button=>button.addEventListener("click",()=>{
        seasonStat=button.dataset.seasonStat;
        $("season-stat-tabs").querySelectorAll("button").forEach(item=>item.classList.toggle("active",item===button));
        renderSeasonBoard();
      }));

      const playersHub = $("players-hub");
      const playersSubpage = $("players-subpage");
      const playersPageTitles = {
        friends: ["ДРУЗЬЯ", "SOCIAL"],
        clans: ["КЛАНЫ", "COMMUNITY"],
        teams: ["КОМАНДЫ", "PARTY"]
      };

      async function socialCall(path, method = "POST", body) {
        return api("/api/v1/social" + path, {
          method,
          ...(body === undefined ? {} : { body })
        });
      }
      const partyShareButton=$("party-share-invite");
      partyShareButton?.addEventListener("click",async()=>{
        if(partyShareButton.disabled)return;
        partyShareButton.disabled=true;
        const oldText=partyShareButton.textContent;
        partyShareButton.textContent="СОЗДАЁМ ПРИГЛАШЕНИЕ…";
        try{
          const result=await socialCall("/party/share-link","POST",{mode:selectedMatchMode||""});
          const inviter=$("player-name")?.textContent?.trim()||tg?.initDataUnsafe?.user?.first_name||"Игрок VORTEX";
          const modeLabel=matchModeLabels[selectedMatchMode]||selectedMatchMode||"СВОБОДНЫЙ РЕЖИМ";
          const rawInviteUrl=String(result.share_url||"");
          const inviteUrl=new URL(rawInviteUrl,"https://t.me");
          const params=new URLSearchParams(inviteUrl.search);
          let startParam=params.get("startapp")||params.get("start")||"";
          if(!startParam){
            const tokenMatch=rawInviteUrl.match(/(?:party_|\/)([A-Za-z0-9_-]{8,64})$/);
            if(tokenMatch)startParam="party_"+tokenMatch[1];
          }
          if(startParam&&!startParam.startsWith("party_"))startParam="party_"+startParam;
          if(!startParam||!/^party_[A-Za-z0-9_-]{8,64}$/.test(startParam))throw new Error("Сервер не вернул корректный токен приглашения.");
          const directInviteUrl="https://t.me/VFaceitBot?startapp="+encodeURIComponent(startParam);
          const message="⚔️ VORTEX FACEIT · ПРИГЛАШЕНИЕ\\n\\n"+inviter+" зовёт тебя в команду.\\nРежим: "+modeLabel+"\\n\\nНажми ссылку, чтобы сразу открыть VORTEX FACEIT в Telegram и принять приглашение:\\n"+directInviteUrl;
          const shareUrl="https://t.me/share/url?url="+encodeURIComponent(directInviteUrl)+"&text="+encodeURIComponent("⚔️ Тебя приглашают в VORTEX FACEIT · "+modeLabel);
          if(tg?.openTelegramLink)tg.openTelegramLink(shareUrl);
          else if(navigator.share)await navigator.share({title:"VORTEX · Приглашение в команду",text:message});
          else if(navigator.clipboard?.writeText){
            await navigator.clipboard.writeText(directInviteUrl);
            status.textContent="Ссылка-приглашение скопирована. Отправь её другу.";
          }else throw new Error("Не удалось открыть отправку приглашения.");
          status.textContent="Приглашение готово · ссылка действует 24 часа.";
        }catch(error){status.textContent=formatApiError(error);}
        finally{partyShareButton.disabled=false;partyShareButton.textContent=oldText;}
      });
      let playerActionsModal = null;
      function closePlayerActions() { if (playerActionsModal) { playerActionsModal.remove(); playerActionsModal = null; } }
      document.addEventListener("pointerdown",event=>{
        if(!playerActionsModal)return;
        const panel=playerActionsModal.querySelector(".player-actions-window");
        if(panel&&!panel.contains(event.target))closePlayerActions();
      },true);
      function makeActionButton(label, handler, danger = false) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = String(label).replace(/^\\s*[\\p{Extended_Pictographic}\\uFE0F\\u200D]+\\s*/u,"").trim();
        if (danger) button.classList.add("danger");
        button.addEventListener("click", async () => { button.disabled = true; try { await handler(); } finally { button.disabled = false; } });
        return button;
      }
      const playerActionCache=new Map();
      function prefetchPlayerActions(playerId){
        const cached=playerActionCache.get(String(playerId));
        if(cached && Date.now()-cached.at<10000)return;
        socialCall("/players/"+encodeURIComponent(playerId)+"/actions","GET")
          .then(value=>playerActionCache.set(String(playerId),{value,at:Date.now()})).catch(()=>{});
      }
      let lastPlayerActionPoint=null;
      document.addEventListener("pointerdown",event=>{
        lastPlayerActionPoint={x:event.clientX,y:event.clientY};
      },true);
      function positionPlayerActions(panel,anchor,point=null){
        if(!panel)return;
        const width=panel.offsetWidth||174,height=panel.offsetHeight||180;
        const vw=document.documentElement.clientWidth||innerWidth;
        const vh=window.visualViewport?.height||document.documentElement.clientHeight||innerHeight;
        // Telegram's mobile WebView may dispatch click with (0,0); use the captured touch point.
        let p=point;
        if((!p||(!p.x&&!p.y))&&lastPlayerActionPoint)p=lastPlayerActionPoint;
        let left,top;
        if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.x!==0||p.y!==0)){
          left=p.x;
          top=p.y;
        }else if(anchor?.getBoundingClientRect){
          const r=anchor.getBoundingClientRect();
          left=r.left;
          top=r.top;
        }else{
          left=(vw-width)/2;
          top=(vh-height)/2;
        }
        left=Math.max(8,Math.min(vw-width-8,left));
        top=Math.max(8,Math.min(vh-height-8,top));
        panel.style.left=left+"px";
        panel.style.top=top+"px";
        panel.style.transform="none";
      }
      let friendChatModal=null,friendChatTimer=null,friendChatBusy=false,friendChatSignature="";
      function closeFriendChat(){
        if(friendChatTimer){clearInterval(friendChatTimer);friendChatTimer=null;}
        if(friendChatModal){friendChatModal.remove();friendChatModal=null;}
        friendChatBusy=false;friendChatSignature="";
      }
      async function openFriendChat(friendId,nickname="Друг"){
        closeFriendChat();
        const overlay=document.createElement("div");overlay.className="friend-chat-modal";
        const panel=document.createElement("section");panel.className="friend-chat-window";
        const head=document.createElement("div");head.className="friend-chat-head";
        const title=document.createElement("strong");title.textContent="💬 "+nickname;
        const close=document.createElement("button");close.type="button";close.textContent="ЗАКРЫТЬ";close.addEventListener("click",closeFriendChat);
        head.append(title,close);
        const messages=document.createElement("div");messages.className="friend-chat-messages";
        const form=document.createElement("form");form.className="friend-chat-form";
        const input=document.createElement("input");input.type="text";input.maxLength=500;input.autocomplete="off";input.placeholder="Написать другу…";
        const send=document.createElement("button");send.type="submit";send.textContent="ОТПРАВИТЬ";
        form.append(input,send);panel.append(head,messages,form);overlay.append(panel);document.body.append(overlay);friendChatModal=overlay;
        overlay.addEventListener("click",event=>{if(event.target===overlay)closeFriendChat();});
        const refresh=async()=>{
          if(friendChatBusy||!friendChatModal)return;friendChatBusy=true;
          try{
            const data=await socialCall("/friends/"+encodeURIComponent(friendId)+"/chat","GET");
            const items=Array.isArray(data.messages)?data.messages:[];
            const signature=items.map(m=>m.id).join(",");
            if(signature!==friendChatSignature){
              const nearBottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<48;
              messages.replaceChildren();
              if(!items.length){const empty=document.createElement("div");empty.className="friend-chat-empty";empty.textContent="Пока нет сообщений. Напиши первым.";messages.append(empty);}
              items.forEach(item=>{
                const row=document.createElement("div");row.className="friend-chat-message"+(Number(item.user_id)===Number(tg?.initDataUnsafe?.user?.id||0)?" is-self":"");
                const name=document.createElement("b");name.textContent=item.nickname||"Игрок";
                const body=document.createElement("p");body.textContent=item.message||"";
                row.append(name,body);messages.append(row);
              });
              if(nearBottom)messages.scrollTop=messages.scrollHeight;
              friendChatSignature=signature;
            }
          }catch(error){if(friendChatModal){const note=document.createElement("div");note.className="friend-chat-empty";note.textContent=formatApiError(error);messages.replaceChildren(note);}}
          finally{friendChatBusy=false;}
        };
        form.addEventListener("submit",async event=>{
          event.preventDefault();const message=input.value.trim();if(!message||send.disabled)return;
          send.disabled=true;
          try{await socialCall("/friends/"+encodeURIComponent(friendId)+"/chat","POST",{message});input.value="";friendChatSignature="";await refresh();}
          catch(error){showApiError(error);}
          finally{send.disabled=false;input.focus();}
        });
        await refresh();friendChatTimer=setInterval(refresh,2500);input.focus();
      }

      async function openPlayerActions(playerId, nickname = "Игрок", anchor = null, point = null) {
        closePlayerActions();
        const overlay = document.createElement("div"); overlay.className = "player-actions-modal";
        const panel = document.createElement("section"); panel.className = "player-actions-window";
        panel.style.left="8px";panel.style.top="8px";
        const title = document.createElement("h3"); title.textContent = nickname;
        const hint = document.createElement("p"); hint.textContent = "ДЕЙСТВИЯ С ИГРОКОМ";
        const list = document.createElement("div"); list.className = "player-actions-list";
        panel.append(title, hint, list);
        const close = document.createElement("button"); close.type = "button"; close.className = "player-actions-close"; close.textContent = "ЗАКРЫТЬ";
        close.addEventListener("click", closePlayerActions); panel.append(close); overlay.append(panel);
        document.body.append(overlay); playerActionsModal = overlay;
        positionPlayerActions(panel,anchor,point);
        const loading=document.createElement("p");loading.textContent="Загрузка…";list.append(loading);
        try {
          const cached=playerActionCache.get(String(playerId));
          let state;
          if(cached) {
            state=cached.value;
            if(Date.now()-cached.at>10000)socialCall("/players/"+encodeURIComponent(playerId)+"/actions","GET").then(value=>playerActionCache.set(String(playerId),{value,at:Date.now()})).catch(()=>{});
          } else {
            state=await socialCall("/players/"+encodeURIComponent(playerId)+"/actions","GET");
            playerActionCache.set(String(playerId),{value:state,at:Date.now()});
            if(playerActionCache.size>100)playerActionCache.delete(playerActionCache.keys().next().value);
          }
          list.replaceChildren();
          const add = (label, fn, danger = false) => list.append(makeActionButton(label, async () => { await fn(); closePlayerActions(); }));
          if (state.is_self) {
            add("ОТКРЫТЬ ПРОФИЛЬ", () => {closePlayerActions();document.querySelector('[data-tab="profile"]')?.click();});
          } else {
            add("ПРОФИЛЬ", () => {closePlayerActions();showPlayerProfile(playerId);});
            if (state.is_friend || isAdminUser) add(isAdminUser ? "НАПИСАТЬ" : "💬 ЛИЧНЫЕ СООБЩЕНИЯ", () => openFriendChat(playerId,nickname));
            if (!state.is_friend && !state.friend_request_sent && !state.friend_request_received) add("ДОБАВИТЬ В ДРУЗЬЯ", () => runSocialAction("/friends/requests", {target_user_id:Number(playerId)}));
            if (state.can_invite_party) add("⚔️ ПРИГЛАСИТЬ В ЛОББИ", () => runSocialAction("/party/invites", {target_user_id:Number(playerId)}));
            if (state.in_party) add("💬 ЧАТ ЛОББИ", async () => { closePlayerActions(); document.querySelector('[data-tab="matches"]')?.click(); await loadPartyChat(); });
            if (state.can_invite_clan) add("ПРИГЛАСИТЬ В КЛАН", async () => { await runSocialAction("/clans/" + state.clan_id + "/invites", {target_user_id:Number(playerId)}); });
            if (state.can_kick_party) add("ВЫГНАТЬ ИЗ ЛОББИ", () => runSocialAction("/party/kick", {target_user_id:Number(playerId)}), true);
            if (state.is_friend) add("УДАЛИТЬ ИЗ ДРУЗЕЙ", () => runSocialAction("/friends/" + playerId, undefined, "DELETE"), true);
          }
          if (!list.children.length) {
            const note = document.createElement("p"); note.textContent = state.friend_request_received ? "Игрок уже отправил тебе заявку — открой раздел «Друзья», чтобы принять её." : state.target_in_party ? "Игрок уже находится в лобби." : state.target_in_clan ? "Игрок уже состоит в клане." : "Нет доступных действий."; list.append(note);
          }
          requestAnimationFrame(()=>{positionPlayerActions(panel,anchor,point);requestAnimationFrame(()=>positionPlayerActions(panel,anchor,point));});
        } catch (error) { const note=document.createElement("p"); note.textContent=formatApiError(error); list.append(note); requestAnimationFrame(()=>positionPlayerActions(panel,anchor,point)); }
      }
      let clanCardModal = null;
      function closeClanCard() { if (clanCardModal) { clanCardModal.remove(); clanCardModal = null; } }
      async function openClanCard(clanId) {
        closeClanCard();
        const overlay=document.createElement("div");overlay.className="clan-card-modal";
        const panel=document.createElement("section");panel.className="clan-card-window";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
        const head=document.createElement("div");head.className="clan-card-head";
        const heading=document.createElement("div");
        const title=document.createElement("h2");title.className="clan-card-name";title.textContent="ЗАГРУЗКА КЛАНА…";
        const tag=document.createElement("span");tag.className="clan-card-tag";tag.textContent="VORTEX CLAN";
        heading.append(title,tag);
        const close=document.createElement("button");close.type="button";close.className="clan-card-close";close.textContent="×";close.setAttribute("aria-label","Закрыть");close.addEventListener("click",closeClanCard);
        head.append(heading,close);
        const description=document.createElement("p");description.className="clan-card-description";description.textContent="Загружаем информацию…";
        const stats=document.createElement("div");stats.className="clan-card-stats";
        const membersTitle=document.createElement("h3");membersTitle.className="clan-card-members-title";membersTitle.textContent="СОСТАВ КЛАНА";
        const members=document.createElement("div");members.className="clan-card-members";
        const footer=document.createElement("div");footer.className="clan-card-footer";
        panel.append(head,description,stats,membersTitle,members,footer);overlay.append(panel);
        overlay.addEventListener("click",e=>{if(e.target===overlay)closeClanCard();});
        document.body.append(overlay);clanCardModal=overlay;
        try{
          const data=await socialCall("/clan/"+encodeURIComponent(clanId),"GET"),clan=data.clan;
          if(!clan)throw new Error("Клан не найден.");
          title.textContent=clan.name||"Клан";
          tag.textContent="["+String(clan.tag||"V")+"]";
          description.textContent=clan.description||"У этого клана пока нет описания.";
          const statData=[
            [String((clan.members||[]).length)+"/"+String(clan.max_members||0),"УЧАСТНИКИ"],
            [String(clan.games||0),"МАТЧИ"],
            [String(clan.wins||0),"ПОБЕДЫ"]
          ];
          statData.forEach(([value,label])=>{const item=document.createElement("div");item.className="clan-card-stat";const b=document.createElement("b");b.textContent=value;const small=document.createElement("small");small.textContent=label;item.append(b,small);stats.append(item);});
          const roleNames={leader:"ЛИДЕР",officer:"ОФИЦЕР",member:"УЧАСТНИК"};
          const sorted=[...(clan.members||[])].sort((x,y)=>({leader:0,officer:1,member:2}[x.role]??3)-({leader:0,officer:1,member:2}[y.role]??3));
          sorted.forEach(member=>{
            const row=document.createElement("button");row.type="button";row.className="clan-card-member";
            const avatar=createPlayerAvatar("/api/v1/players/"+member.user_id+"/avatar",member.nickname,36);
            const identity=document.createElement("span");identity.className="clan-card-member-info";
            const name=document.createElement("strong");name.textContent=member.nickname||"Игрок";
            const elo=document.createElement("small");elo.textContent=Number(member.elo||0).toLocaleString("ru-RU")+" ELO";
            identity.append(name,elo);
            const role=document.createElement("span");role.className="clan-card-role";role.textContent=roleNames[member.role]||"УЧАСТНИК";
            row.append(avatar,identity,role);
            row.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();openPlayerActions(member.user_id,member.nickname,row,{x:event.clientX,y:event.clientY});});
            members.append(row);
          });
          if(!sorted.length){const empty=document.createElement("div");empty.className="lobby-invite-empty";empty.textContent="В клане пока нет участников.";members.append(empty);}
          if(data.can_join){const join=makeActionButton("ПОДАТЬ ЗАЯВКУ",async()=>{await runSocialAction("/clans/"+clan.id+"/join");closeClanCard();});footer.append(join);}
          if(data.is_member){const label=document.createElement("span");label.className="clan-card-role";label.textContent="ТВОЙ КЛАН";footer.append(label);}
        }catch(error){description.textContent=formatApiError(error);}
      }

      async function sendPresenceHeartbeat() {
        if (document.hidden || !tg?.initData) return;
        try { await socialCall("/presence/heartbeat", "POST"); } catch (_) {}
      }
      setInterval(sendPresenceHeartbeat, 30000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) sendPresenceHeartbeat(); });
      function socialButton(label, action, id, kind = "") {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "social-btn " + kind;
        button.textContent = label;
        button.dataset.socialAction = action;
        if (id !== undefined) button.dataset.socialId = String(id);
        return button;
      }
      function socialPanel(title) {
        const panel = document.createElement("section");
        panel.className = "social-panel";
        const heading = document.createElement("h3");
        heading.textContent = title;
        panel.append(heading);
        return panel;
      }
      const protectedAvatarCache = new Map();
      function loadProtectedPlayerImage(img, url, onError) {
        if (!url) { if (onError) onError(); return; }
        if (/^(https?:|blob:|data:)/i.test(url)) { img.src = url; return; }
        let pending=protectedAvatarCache.get(url);
        if(!pending){
          pending=fetch(apiBase+url,{method:"GET",headers:{"X-Telegram-Init-Data":tg?.initData||""},credentials:"omit"})
            .then(response=>{if(!response.ok)throw new Error("AVATAR_HTTP_"+response.status);return response.blob();})
            .then(blob=>URL.createObjectURL(blob))
            .catch(error=>{protectedAvatarCache.delete(url);throw error;});
          protectedAvatarCache.set(url,pending);
        }
        pending.then(objectUrl=>{img.src=objectUrl;}).catch(()=>{if(onError)onError();});
      }
      function createPlayerAvatar(url, name, size = 36) {
        const box = document.createElement("span");
        box.className = "player-list-avatar";
        box.style.width = size + "px";
        box.style.height = size + "px";
        box.style.flex = "0 0 " + size + "px";
        const initial = (String(name || "V").trim()[0] || "V").toUpperCase();
        const fallback = () => {
          box.replaceChildren();
          const letter = document.createElement("span");
          letter.textContent = initial;
          box.append(letter);
        };
        if (!url) { fallback(); return box; }
        const img = document.createElement("img");
        img.alt = "";
        img.loading = "lazy";
        img.referrerPolicy = "no-referrer";
        img.onerror = fallback;
        box.append(img);
        loadProtectedPlayerImage(img, url, fallback);
        return box;
      }

      function socialRow(titleText, detailText, actions = [], playerId) {
        const row = document.createElement("div");
        row.className = "social-row";
        if (playerId != null) row.dataset.playerId = String(playerId);
        const main = document.createElement("div");
        main.className = "social-row-main";
        const title = document.createElement("strong");
        title.textContent = titleText;
        title.title = String(titleText || "");
        const detail = document.createElement("small");
        detail.textContent = detailText || "";
        if (playerId != null) main.append(createPlayerAvatar("/api/v1/players/" + encodeURIComponent(playerId) + "/avatar", titleText, 34));
        const identity = document.createElement("div");
        identity.className = "social-row-identity";
        identity.append(title, detail);
        main.append(identity);
        const controls = document.createElement("div");
        controls.className = "social-actions";
        actions.forEach(button => controls.append(button));
        row.append(main, controls);
        return row;
      }
      function socialMessage(target, text) {
        const note = document.createElement("div");
        note.className = "social-status";
        note.textContent = text;
        target.append(note);
      }
      async function runSocialAction(path, body, method = "POST") {
        try {
          const result = await socialCall(path, method, body);
          status.textContent = result.message || "Изменения сохранены.";
          if (["friends", "teams", "clans"].includes(currentPlayersPage)) void loadSocialPage(currentPlayersPage);
          void loadFriendsPreview();
        } catch (error) {
          const diagnostic = formatApiError(error);
          status.textContent = diagnostic;
          const note = $("players-placeholder").querySelector(".social-status");
          if (note) note.textContent = diagnostic;
        }
      }
      async function loadFriendsPreview() {
        const list = $("players-friends-preview");
        const count = $("players-friends-count");
        if (!list || !count) return;
        try {
          const data = await socialCall("/friends", "GET");
          const friends = Array.isArray(data.friends) ? data.friends : [];
          count.textContent = friends.length + " ИГРОКОВ";
          list.replaceChildren();
          if (!friends.length) {
            const empty = document.createElement("span");
            empty.className = "players-preview-empty";
            empty.textContent = "Пока нет друзей. Найди игрока ниже.";
            list.append(empty);
            return;
          }
          friends.slice(0, 8).forEach(friend => {
            const item = document.createElement("div");
            item.className = "players-preview-person";
            item.dataset.playerId = String(friend.user_id);
            const dot = document.createElement("i");
            dot.className = "players-preview-dot" + (friend.online ? " online" : "");
            dot.title = friend.online ? "В сети" : "Не в сети";
            dot.setAttribute("aria-label", dot.title);
            const friendInfo=document.createElement("div");friendInfo.className="players-preview-copy";
            const name = document.createElement("span");
            name.className = "players-preview-name";
            name.textContent = friend.nickname || "Игрок";
            const friendTitle=document.createElement("small");friendTitle.className="players-preview-title";friendTitle.textContent=friend.active_title||"";friendTitle.hidden=!friend.active_title;
            const actions = document.createElement("span");
            actions.className = "players-preview-actions";
            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "danger";
            remove.textContent = "УДАЛИТЬ";
            remove.addEventListener("click", () => runSocialAction("/friends/" + friend.user_id, undefined, "DELETE"));
            actions.append(remove);
            const friendAvatar=createPlayerAvatar(friend.avatar_url || ("/api/v1/players/" + friend.user_id + "/avatar"), friend.nickname, 32);
            const friendFrame=({"frame_violet":"frame-violet","frame_gold":"frame-gold","frame_ice":"frame-ice"})[friend.frame_id];
            if(friendFrame)friendAvatar.classList.add(friendFrame);
            if(friend.name_color_id){const friendNameClass=({"name_gold":"name-gold","name_neon":"name-neon","name_gradient":"name-gradient"})[friend.name_color_id];if(friendNameClass)name.classList.add(friendNameClass);}
            if(friend.badge_icon){const badge=document.createElement("span");badge.className="vortex-name-badge";badge.textContent=friend.badge_icon;name.prepend(badge);}
            friendInfo.append(name,friendTitle);
            item.append(dot, friendAvatar, friendInfo, actions);
            list.append(item);
          });
        } catch (error) {
          count.textContent = "НЕДОСТУПНО";
          list.textContent = formatApiError(error);
        }
      }
      async function loadClansPreview() {
        const list = $("players-clans-preview"), count = $("players-clans-count");
        if (!list || !count) return;
        try {
          const data = await socialCall("/clans", "GET");
          const mine = data.mine || null;
          const clans = Array.isArray(data.clans) ? data.clans : [];
          count.textContent = mine ? "МОЙ КЛАН · " + (mine.members || []).length + " УЧАСТН." : clans.length + " КЛАНОВ";
          list.replaceChildren();
          const entries = mine ? [mine, ...clans.filter(x => Number(x.id) !== Number(mine.id)).slice(0, 5)] : clans.slice(0, 6);
          if (!entries.length) { const empty=document.createElement("span"); empty.className="players-preview-empty"; empty.textContent="Кланов пока нет. Можно создать свой."; list.append(empty); return; }
          entries.forEach(clan => {
            const item=document.createElement("div"); item.className="players-clan-preview-item";
            const copy=document.createElement("div"); copy.style.minWidth="0";
            const name=document.createElement("strong"); name.textContent="[" + String(clan.tag || "V") + "] " + (clan.name || "Клан");
            const desc=document.createElement("small"); desc.textContent=(clan.description || "Без описания") + " · " + (Array.isArray(clan.members) ? clan.members.length : (clan.members || 0)) + " участников";
            copy.append(name,desc); item.append(copy); item.addEventListener("click",()=>openClanCard(clan.id)); list.append(item);
          });
        } catch(error) { count.textContent="НЕДОСТУПНО"; list.textContent=formatApiError(error); }
      }
      setInterval(() => { if (!document.hidden) { loadFriendsPreview(); loadClansPreview(); } }, 30000);
      let currentPlayersPage = "";
      async function loadSocialPage(page) {
        status.textContent = "";
        currentPlayersPage = page;
        const target = $("players-placeholder");
        target.hidden = false;
        target.className = "social-stack";
        target.replaceChildren();
        socialMessage(target, "Загрузка…");
        try {
          if (page === "friends") {
            const data = await socialCall("/friends", "GET");
            data.friends = Array.isArray(data.friends) ? data.friends : [];
            data.incoming = Array.isArray(data.incoming) ? data.incoming : [];
            data.outgoing = Array.isArray(data.outgoing) ? data.outgoing : [];
            target.replaceChildren();

            const friendsPanel = socialPanel("МОИ ДРУЗЬЯ · " + data.friends.length);
            if (!data.friends.length) socialMessage(friendsPanel, "Пока нет друзей. Найди игрока через поиск.");
            data.friends.forEach(friend => {
              const actions = [
                socialButton("ПРОФИЛЬ", "friend-profile", friend.user_id, "secondary"),
                socialButton("НАПИСАТЬ", "friend-chat", friend.user_id),
                socialButton("УДАЛИТЬ", "friend-remove", friend.user_id, "danger")
              ];
              const presence = friend.online ? "● В СЕТИ" : "○ НЕ В СЕТИ";
              friendsPanel.append(socialRow(friend.nickname, presence + " · " + friend.elo + " ELO", actions, friend.user_id));
            });
            target.append(friendsPanel);

            const requests = document.createElement("div");
            requests.className = "friends-requests-grid";
            const incoming = socialPanel("ВХОДЯЩИЕ · " + data.incoming.length);
            if (!data.incoming.length) socialMessage(incoming, "Новых заявок нет.");
            data.incoming.forEach(p => incoming.append(socialRow(
              p.nickname, p.elo + " ELO",
              [socialButton("ПРИНЯТЬ", "friend-accept", p.id), socialButton("ОТКЛОНИТЬ", "friend-reject", p.id, "danger")], p.user_id
            )));
            const outgoing = socialPanel("ИСХОДЯЩИЕ · " + data.outgoing.length);
            if (!data.outgoing.length) socialMessage(outgoing, "Нет ожидающих заявок.");
            data.outgoing.forEach(p => outgoing.append(socialRow(
              p.nickname, "Ожидает ответа",
              [socialButton("ОТМЕНИТЬ", "friend-cancel", p.id, "secondary")], p.user_id
            )));
            requests.append(incoming, outgoing);
            target.append(requests);
          } else if (page === "teams") {
            const data = await socialCall("/party", "GET");
            target.replaceChildren();
            const partyPanel = socialPanel("МОЯ КОМАНДА");
            if (!data.party) {
              socialMessage(partyPanel, "Ты сейчас не состоишь в пати. Чтобы пригласить игрока, нажми «+» в свободном слоте команды.");
            } else {
              socialMessage(partyPanel, "Пати #" + data.party.id + " · " + (data.party.members || []).length + "/" + data.party.max_size + " игроков");
              (data.party.members || []).forEach(m => {
                const actions = [];
                if (m.user_id !== data.party.leader_id && data.party.leader_id === Number(tg?.initDataUnsafe?.user?.id)) {
                  actions.push(socialButton("ЛИДЕР", "party-transfer", m.user_id, "secondary"));
                  actions.push(socialButton("УБРАТЬ", "party-kick", m.user_id, "danger"));
                }
                partyPanel.append(socialRow((m.leader ? "♛ " : "") + m.nickname, m.elo + " ELO", actions, m.user_id));
              });
              partyPanel.append(socialButton("ПОКИНУТЬ ПАТИ", "party-leave", undefined, "danger"));
            }
            target.append(partyPanel);
            const incoming = socialPanel("ПРИГЛАШЕНИЯ · " + (data.incoming || []).length);
            if (!(data.incoming || []).length) socialMessage(incoming, "Нет новых приглашений.");
            (data.incoming || []).forEach(i => incoming.append(socialRow(i.nickname || ("Игрок #" + i.from_user_id), "Приглашение в команду", [socialButton("ПРИНЯТЬ", "party-accept", i.id)], i.from_user_id)));
            target.append(incoming);
          } else if (page === "clans") {
            const listData = await socialCall("/clans", "GET");
            const mine = listData.mine || null;
            const incoming = Array.isArray(listData.incoming) ? listData.incoming : [];
            const joinRequests = Array.isArray(listData.join_requests) ? listData.join_requests : [];
            const myJoinRequests = Array.isArray(listData.my_join_requests) ? listData.my_join_requests : [];
            const clans = Array.isArray(listData.clans) ? listData.clans : [];

            target.replaceChildren();

            if (!mine) {
              const create = socialPanel("СОЗДАТЬ КЛАН");
              const form = document.createElement("div");
              form.className = "social-form";
              const name = document.createElement("input");
              name.maxLength = 32;
              name.placeholder = "Название клана";
              const tag = document.createElement("input");
              tag.maxLength = 6;
              tag.placeholder = "ТЕГ (2–6 символов)";
              const desc = document.createElement("input");
              desc.maxLength = 200;
              desc.placeholder = "Описание (необязательно)";
              form.append(name, tag, desc, socialButton("СОЗДАТЬ", "clan-create"));
              create.append(form);
              target.append(create);
            } else {
              const panel = socialPanel("МОЙ КЛАН · [" + mine.tag + "] " + mine.name);
              panel.dataset.clanId = String(mine.id);
              socialMessage(
                panel,
                (mine.description || "Без описания") + " · " +
                (mine.members || []).length + "/" + mine.max_members + " участников · " +
                (mine.games || 0) + " матчей · " +
                (mine.wins || 0) + " побед · " +
                (mine.losses || 0) + " поражений · роль: " + mine.role
              );

              (mine.members || []).forEach(m => {
                const actions = [];
                if (m.role !== "leader" && mine.role === "leader") {
                  actions.push(socialButton("ИСКЛЮЧИТЬ", "clan-kick", m.user_id, "danger"));
                }
                panel.append(socialRow(
                  (m.role === "leader" ? "♛ " : m.role === "officer" ? "◆ " : "") + m.nickname,
                  m.role + " · " + m.elo + " ELO",
                  actions,
                  m.user_id
                ));
              });

              if (["leader", "officer"].includes(mine.role)) {
                const inviteForm = document.createElement("div");
                inviteForm.className = "social-form social-form-grid";
                const inviteId = document.createElement("input");
                inviteId.type = "number";
                inviteId.min = "1";
                inviteId.placeholder = "Telegram ID игрока";
                inviteForm.append(inviteId, socialButton("ПРИГЛАСИТЬ", "clan-invite"));
                panel.append(inviteForm);
              }

              panel.append(socialButton("ПОКИНУТЬ КЛАН", "clan-leave", undefined, "danger"));
              target.append(panel);
            }

            const invitesPanel = socialPanel("ПРИГЛАШЕНИЯ · " + incoming.length);
            if (!incoming.length) socialMessage(invitesPanel, "Нет приглашений.");

            incoming.forEach(i => invitesPanel.append(socialRow(
              "[" + i.tag + "] " + i.name,
              "Приглашение в клан",
              [socialButton("ПРИНЯТЬ", "clan-accept", i.id)]
            )));
            target.append(invitesPanel);

            const myRequestsPanel = socialPanel("МОИ ЗАЯВКИ · " + myJoinRequests.length);
            if (!myJoinRequests.length) socialMessage(myRequestsPanel, "Ты пока не отправлял заявки в другие кланы.");
            myJoinRequests.forEach(request => myRequestsPanel.append(socialRow(
              "[" + request.tag + "] " + request.name,
              "Ожидает решения руководства клана",
              [socialButton("ОТМЕНИТЬ ЗАЯВКУ", "clan-join-cancel", request.id, "danger")]
            )));
            target.append(myRequestsPanel);

            if (mine && ["leader", "officer"].includes(mine.role)) {
              const requestsPanel = socialPanel("ЗАЯВКИ НА ВСТУПЛЕНИЕ · " + joinRequests.length);
              if (!joinRequests.length) socialMessage(requestsPanel, "Новых заявок нет.");
              joinRequests.forEach(r => requestsPanel.append(socialRow(
                r.nickname || ("Игрок #" + r.user_id),
                "[" + r.tag + "] " + r.name,
                [
                  socialButton("ПРИНЯТЬ", "clan-join-accept", r.id),
                  socialButton("ОТКЛОНИТЬ", "clan-join-reject", r.id, "danger")
                ],
                r.user_id
              )));
              target.append(requestsPanel);
            }

            const browse = socialPanel("ПОИСК КЛАНОВ");
            const searchForm = document.createElement("div");
            searchForm.className = "social-form social-form-grid";
            const query = document.createElement("input");
            query.placeholder = "Название или тег";
            searchForm.append(query, socialButton("НАЙТИ", "clan-search"));
            browse.append(searchForm);

            if (!clans.length) socialMessage(browse, "Пока нет доступных кланов.");

            clans.forEach(c => {
              const actions = (!mine && c.join_type !== "closed")
                ? [socialButton("ЗАПРОСИТЬ ВСТУПЛЕНИЕ", "clan-join", c.id)]
                : [];
              const clanRow = socialRow(
                "[" + c.tag + "] " + c.name,
                (c.description || "Без описания") + " · " + c.members + "/" + c.max_members + " участников · " + c.games + " матчей",
                actions
              );
              clanRow.style.cursor = "pointer";
              clanRow.addEventListener("click", event => {
                if (event.target.closest("button")) return;
                openClanCard(c.id);
              });
              browse.append(clanRow);
            });
            target.append(browse);
          }
          target.querySelectorAll("button[data-social-action]").forEach(button => {
            button.addEventListener("click", async () => {
              const action = button.dataset.socialAction;
              const id = Number(button.dataset.socialId || 0);
              const input = button.parentElement?.parentElement?.querySelector("input");
              const value = input?.value?.trim();
              if (action === "friend-send") return runSocialAction("/friends/requests/by-bs-id", {target_bs_id:String(value || "").trim()});
              if (action === "friend-accept") return runSocialAction("/friends/requests/" + id + "/accept");
              if (action === "friend-reject") return runSocialAction("/friends/requests/" + id + "/reject");
              if (action === "friend-cancel") return runSocialAction("/friends/requests/" + id + "/cancel");
              if (action === "friend-profile") return showPlayerProfile(id);
              if (action === "friend-chat") {
                const nickname = button.closest(".social-row")?.querySelector("strong")?.textContent || "Друг";
                return openFriendChat(id, nickname);
              }
              if (action === "friend-remove") {
                if (!confirm("Удалить игрока из друзей?")) return;
                return runSocialAction("/friends/" + id, undefined, "DELETE");
              }
              if (action === "party-accept") return runSocialAction("/party/invites/" + id + "/accept");
              if (action === "party-leave") return runSocialAction("/party/leave");
              if (action === "party-kick") return runSocialAction("/party/kick", {target_user_id:id});
              if (action === "party-transfer") return runSocialAction("/party/transfer", {new_leader_id:id});
              if (action === "clan-create") {
                const inputs = button.parentElement.querySelectorAll("input");
                return runSocialAction("/clans", {name:inputs[0].value,tag:inputs[1].value,description:inputs[2].value});
              }
              if (action === "clan-accept") return runSocialAction("/clans/invites/" + id + "/accept");
              if (action === "clan-invite") return runSocialAction("/clans/" + (button.closest(".social-panel")?.dataset.clanId || "") + "/invites", {target_user_id:Number(value)});
              if (action === "clan-join") return runSocialAction("/clans/" + id + "/join");
              if (action === "clan-join-cancel") return runSocialAction("/clans/join-requests/" + id + "/cancel");
              if (action === "clan-join-accept") return runSocialAction("/clans/join-requests/" + id + "/accept");
              if (action === "clan-join-reject") return runSocialAction("/clans/join-requests/" + id + "/reject");
              if (action === "clan-leave") return runSocialAction("/clans/leave");
              if (action === "clan-kick") return runSocialAction("/clans/kick", {target_user_id:id});
              if (action === "clan-search") {
                const q = value || "";
                const found = await socialCall("/clans?q=" + encodeURIComponent(q), "GET");
                const panel = button.closest(".social-panel");
                panel.querySelectorAll(".social-row").forEach(row => row.remove());
                const clans = Array.isArray(found.clans) ? found.clans : [];
                if (!clans.length) socialMessage(panel, "Кланы не найдены.");
                clans.forEach(c => {
                  const actions = c.join_type !== "closed"
                    ? [socialButton("ЗАПРОСИТЬ ВСТУПЛЕНИЕ", "clan-join", c.id)]
                    : [];
                  panel.append(socialRow(
                    "[" + c.tag + "] " + c.name,
                    c.members + "/" + c.max_members + " участников · " + c.games + " матчей",
                    actions
                  ));
                });
              }
            });
          });
        } catch (error) {
          target.replaceChildren();
          showEmpty(target, "Не удалось загрузить раздел", formatApiError(error));
        }
      }

      function openPlayersPage(page) {
        const meta = playersPageTitles[page];
        if (!meta) return;
        currentPlayersPage = page;
        playersHub.hidden = true;
        playersSubpage.hidden = false;
        $("players-page-title").textContent = meta[0];
        $("players-page-meta").textContent = meta[1];
        $("players-page-eyebrow").textContent = "VORTEX FACEIT · " + page.toUpperCase();
        $("players-placeholder").hidden = false;
        loadSocialPage(page);
      }
      let playersSearchTimer = null;
      let playersSearchRequest = 0;
      async function searchPlayers() {
        const query = $("players-search-input").value.trim();
        const list = $("players-search-results");
        const requestId = ++playersSearchRequest;
        if (query.length < 2) {
          list.replaceChildren();
          const profileBox = $("players-profile-preview");
          profileBox.hidden = true;
          profileBox.replaceChildren();
          if (query.length) showEmpty(list, "Нужно минимум 2 символа", "Продолжай вводить ник или Block Strike ID.");
          return;
        }
        list.innerHTML = '<div class="empty"><strong>Ищем игроков…</strong></div>';
        try {
          const data = await api("/api/v1/players/search?q=" + encodeURIComponent(query) + "&mode=" + encodeURIComponent(leaderboardMode));
          if (requestId !== playersSearchRequest || $("players-search-input").value.trim() !== query) return;
          list.replaceChildren();
          (data.players || []).forEach(player => {
            const card = document.createElement("div");
            card.className = "rowcard player-search-card";
            card.dataset.playerId = String(player.user_id);
            const details = document.createElement("div");
            const name = document.createElement("strong");
            name.textContent = player.nickname || "Игрок";
            const meta = document.createElement("small");
            meta.textContent = (player.bs_id ? "BS ID: " + player.bs_id : "Игрок VORTEX") +
              (player.leaderboard_place ? " · #" + player.leaderboard_place + " в топ-50" : "") +
              (player.active_title ? " · " + player.active_title : "");
            details.append(name, meta);
            const searchAvatar=createPlayerAvatar(player.avatar_url || ("/api/v1/players/" + player.user_id + "/avatar"), player.nickname, 38);
            const searchFrame=({"frame_violet":"frame-violet","frame_gold":"frame-gold","frame-ice":"frame-ice"})[player.frame_id];
            if(searchFrame)searchAvatar.classList.add(searchFrame);
            const searchNameClass=({"name_gold":"name-gold","name_neon":"name-neon","name_gradient":"name-gradient"})[player.name_color_id];
            if(searchNameClass)name.classList.add(searchNameClass);
            if(player.badge_icon){const badge=document.createElement("span");badge.className="vortex-name-badge";badge.textContent=player.badge_icon;name.prepend(badge);}
            const actions = document.createElement("div");
            actions.className = "player-search-actions";
            actions.append(socialButton("ДЕЙСТВИЯ", "player-actions", player.user_id));
            card.append(searchAvatar, details, actions);
            list.append(card);
          });
          if (!list.children.length) showEmpty(list, "Игроки не найдены", "Проверь написание ника или Block Strike ID.");
        } catch (error) {
          if (requestId !== playersSearchRequest) return;
          showApiError(error);
          showEmpty(list, "Не удалось выполнить поиск", formatApiError(error));
        }
      }
      let profileModalScrollTop = 0;
      function closePlayerProfile() {
        $("player-profile-modal").hidden = true;
        $("wrap").style.overflowY = "";
        $("wrap").style.touchAction = "";
        document.body.classList.remove("profile-modal-open");
        document.querySelector("nav").style.pointerEvents = "";
        $("wrap").scrollTop = profileModalScrollTop;
      }
      function makePublicProfileClone(data) {
        const content = $("player-profile-content");
        content.replaceChildren();
        const shell = document.createElement("div");
        shell.className = "public-profile-layout";
        [
          document.querySelector("#view-profile > .profile"),
          document.querySelector("#view-profile > .stats"),
          document.querySelector("#view-profile > .profile-ratings-title"),
          document.querySelector("#view-profile > #profile-ratings-list")
        ].forEach(source => {
          if (!source) return;
          const clone = source.cloneNode(true);
          if (clone.id) { clone.dataset.vortexField = clone.id; clone.removeAttribute("id"); }
          clone.querySelectorAll("[id]").forEach(node => { node.dataset.vortexField = node.id; node.removeAttribute("id"); });
          shell.append(clone);
        });
        content.append(shell);
        const field = key => shell.querySelector('[data-vortex-field="' + key + '"]');
        const p = data.player || {}, stats = data.stats || {};
        const cosmetics = data.equipped || data.cosmetics || {};
        const ownClanBadge = field("profile-clan-badge");
        if (ownClanBadge) {
          ownClanBadge.replaceChildren();ownClanBadge.hidden=!p.clan;
          if(p.clan){const clanButton=document.createElement("button");clanButton.type="button";clanButton.className="social-btn";clanButton.textContent="["+p.clan.tag+"]";clanButton.addEventListener("click",()=>openClanCard(p.clan.id));ownClanBadge.append(clanButton);}
          // Keep the public clan tag beside the nickname inside .profile-name-row.
        }
        const ratings = Array.isArray(data.ratings) ? data.ratings : [];
        const primary = ratings.find(x => x.mode === "1v1") || ratings[0] || {};
        const elo = Number(primary.elo ?? 1000), wins = Number(stats.wins || 0);
        const losses = Number(stats.losses || 0), games = Number(stats.games ?? wins + losses);
        const rate = Number(stats.win_rate ?? (games ? Math.round(wins * 100 / games) : 0));
        const nickname = p.nickname || "Игрок";
        const rank = levelInfo({elo}), rgb = LVL_RGB[rank.lvl], color = "rgb(" + rgb.join(",") + ")";
        const avatar = field("avatar-inner");
        if (avatar) {
          avatar.replaceChildren();
          avatar.classList.add("avatar-inner-public");
          const initial = document.createElement("span");
          initial.textContent = nickname.trim().charAt(0).toUpperCase() || "V";
          avatar.append(initial);
          if (p.avatar_visible !== false && p.avatar_url) {
            avatar.replaceChildren();
            const img = document.createElement("img"); img.alt = ""; img.referrerPolicy = "no-referrer";
            avatar.append(img);
            loadProtectedPlayerImage(img, p.avatar_url, () => {
              avatar.replaceChildren();
              const letter = document.createElement("span");
              letter.textContent = nickname.trim().charAt(0).toUpperCase() || "V";
              avatar.append(letter);
            });
          }
        }
        const values = {
          "player-name": nickname,
          "player-id": p.bs_id ? "BS ID: " + p.bs_id : "Профиль Block Strike не привязан",
          "faceit-id": p.is_admin === true ? "ADMIN" : "PLAYER", "rating-text": elo.toLocaleString("ru-RU") + " elo",
          "matches": String(games), "wins": String(wins), "losses": String(losses),
          "winrate": rate + "%", "lvl-num": String(rank.lvl), "lvl-label": "УР. " + rank.lvl,
          "lvl-next": rank.lvl >= 10 ? "NEXT: MAX LEVEL" : "NEXT: LEVEL " + (rank.lvl + 1),
          "prog-label": rank.pct + "% ДО СЛЕДУЮЩЕГО LVL"
        };
        Object.entries(values).forEach(([key,value]) => { if (field(key)) field(key).textContent = value; });
        if (field("prog-fill")) field("prog-fill").style.width = rank.pct + "%";
        const profileCard = shell.querySelector(".profile");
        if (profileCard) {
          profileCard.style.setProperty("--lc",color);
          const equippedBackgroundId=p.background_id||cosmetics.background?.item_id||"";
          applyProfileCanvasBackground(profileCard,equippedBackgroundId);
          profileCard.classList.toggle("vortex-hot-streak",Number(stats.current_win_streak||0)>=5);
          profileCard.dataset.winStreak=String(Number(stats.current_win_streak||0));
        }
        const activeTitle = field("profile-active-title");
        if (activeTitle) {
          activeTitle.textContent = cosmetics.title?.name ? String(cosmetics.title.name) : "";
          activeTitle.hidden = !cosmetics.title;
        }
        const activeBadge = field("profile-active-badge");
        if (activeBadge) {
          activeBadge.textContent = (cosmetics.badge?.item_id === "badge_crown" || /👑|♛|crown/i.test(String(cosmetics.title?.icon || cosmetics.badge?.icon || ""))) ? "" : (cosmetics.title?.icon || cosmetics.badge?.icon || "");
          activeBadge.title = cosmetics.title?.name || cosmetics.badge?.name || "Значок профиля";
          activeBadge.hidden = (!cosmetics.title && !cosmetics.badge) || cosmetics.badge?.item_id === "badge_crown" || /👑|♛|crown/i.test(String(cosmetics.title?.icon || cosmetics.badge?.icon || ""));
          activeBadge.classList.remove("badge-flame","badge-crown");
          const badgeClass = ({badge_flame:"badge-flame",badge_crown:"badge-crown"})[cosmetics.badge?.item_id];
          if (badgeClass) activeBadge.classList.add(badgeClass);
        }
        const avatarOuter = shell.querySelector(".avatar");
        avatarOuter?.classList.remove("frame-violet","frame-gold","frame-ice");
        const frameClass = ({frame_violet:"frame-violet",frame_gold:"frame-gold",frame_ice:"frame-ice"})[cosmetics.frame?.item_id];
        avatarOuter?.classList.remove("victory-spark","victory-nova");
        if (frameClass) avatarOuter?.classList.add(frameClass);
        const victoryClass = ({victory_spark:"victory-spark",victory_nova:"victory-nova"})[cosmetics.victory_effect?.item_id];
        if (victoryClass) avatarOuter?.classList.add(victoryClass);
        const publicName = field("player-name");
        publicName?.classList.remove("name-gold","name-neon","name-gradient");
        const nameClass = ({name_gold:"name-gold",name_neon:"name-neon",name_gradient:"name-gradient"})[cosmetics.name_color?.item_id];
        if (nameClass) publicName?.classList.add(nameClass);
        const ring = shell.querySelector(".ring");
        if (ring) {
          ring.style.setProperty("--lc",color); ring.style.setProperty("--lcr",rgb.join(","));
          ring.style.setProperty("--s","58deg"); ring.style.setProperty("--e","28deg"); ring.style.setProperty("--a","332deg");
        }
        const pill = shell.querySelector(".elo-pill");
        if (pill) pill.style.setProperty("--elo-level-color",color);
        const list = field("profile-ratings-list");
        if (list) renderProfileRatingSelector(list, ratings);
        const title = field("profile-ratings-list")?.previousElementSibling?.querySelector("h2");
        if (title) title.textContent = "РЕЙТИНГИ ИГРОКА";

        if (isAdminUser) {
          const adminCard = document.createElement("section");
          adminCard.className = "admin-profile-actions";
          adminCard.innerHTML = '<h3>VORTEX ADMIN · УПРАВЛЕНИЕ ИГРОКОМ</h3><div class="admin-profile-section"><strong>РЕЙТИНГ И СТАТИСТИКА</strong><label>РЕЖИМ РЕЙТИНГА<select data-admin-profile-mode><option value="1v1">1×1 COMPACT</option><option value="4v4">4×4 BOMB</option><option value="5v5">5×5 BOMB</option><option value="melee1v1">ДУЭЛЬ 1×1</option><option value="melee2v2">ДУЭЛЬ 2×2</option></select></label><label>КОЛИЧЕСТВО ELO<input data-admin-profile-amount type="number" min="1" max="5000" step="1" placeholder="Например: 100"></label><label>ПРИЧИНА ИЗМЕНЕНИЯ<input data-admin-profile-reason type="text" maxlength="300" placeholder="Причина действия"></label><div class="admin-profile-elo-buttons"><button type="button" data-admin-profile-elo="add">＋ ВЫДАТЬ ELO</button><button type="button" data-admin-profile-elo="remove">－ ЗАБРАТЬ ELO</button></div><div class="admin-profile-reset-buttons"><button type="button" data-admin-profile-reset="faceit">СБРОСИТЬ FACEIT</button><button type="button" data-admin-profile-reset="stats">СБРОСИТЬ СТАТИСТИКУ</button></div></div><div class="admin-profile-section admin-profile-coins"><strong>VORTEX COINS · БАЛАНС: <span data-admin-profile-coins-balance></span> VC</strong><label>КОЛИЧЕСТВО КОИНОВ<input data-admin-profile-coins-amount type="number" min="1" max="1000000" step="1" placeholder="Например: 500"></label><label>ПРИЧИНА ОПЕРАЦИИ<input data-admin-profile-coins-reason type="text" maxlength="300" placeholder="Причина выдачи или снятия"></label><div class="admin-profile-elo-buttons"><button type="button" data-admin-profile-coins="grant">＋ ВЫДАТЬ КОИНЫ</button><button type="button" data-admin-profile-coins="remove">－ СНЯТЬ КОИНЫ</button></div></div><div class="admin-profile-section admin-profile-moderation"><strong>НАКАЗАНИЕ ИГРОКА</strong><label>ТИП<select data-admin-profile-mod-kind><option value="ban">БАН · закрыть доступ к Mini App</option><option value="mute">МУТ · запретить чат и поиск</option></select></label><label>СРОК<select data-admin-profile-mod-duration><option value="">Навсегда (только бан)</option><option value="1">1 час</option><option value="6">6 часов</option><option value="24">24 часа</option><option value="168">7 дней</option><option value="720">30 дней</option><option value="2160">90 дней</option></select></label><label>ПРИЧИНА НАКАЗАНИЯ<textarea data-admin-profile-mod-reason maxlength="500" rows="2" placeholder="Укажи причину (минимум 3 символа)"></textarea></label><button type="button" data-admin-profile-mod-submit>ВЫДАТЬ БАН / МУТ</button><div class="admin-profile-sanctions"><div class="admin-profile-sanctions-head"><span>ИСТОРИЯ НАКАЗАНИЙ</span><button type="button" data-admin-profile-mod-refresh>ОБНОВИТЬ</button></div><div data-admin-profile-mod-list class="admin-profile-sanctions-list">Загрузка наказаний…</div></div></div><p class="admin-profile-note" aria-live="polite"></p>';
          adminCard.querySelector("[data-admin-profile-coins-balance]").textContent = Number(p.coins || 0).toLocaleString("ru-RU");
          const adminReason = () => adminCard.querySelector("[data-admin-profile-reason]").value.trim();
          const moderationList = adminCard.querySelector("[data-admin-profile-mod-list]");
          const refreshProfileModeration = async () => {
            moderationList.textContent = "Загрузка наказаний…";
            try {
              const result = await api("/api/v1/admin/moderation?status=all");
              const items = (result.items || []).filter(item => Number(item.user_id) === Number(p.user_id));
              moderationList.replaceChildren();
              if (!items.length) { moderationList.textContent = "Наказаний для этого игрока нет."; return; }
              items.forEach(item => {
                const row = document.createElement("div"); row.className = "admin-profile-sanction-row";
                const title = document.createElement("strong");
                title.textContent = (item.kind === "ban" ? "БАН" : "МУТ") + " · #" + item.id;
                const detail = document.createElement("small");
                detail.textContent = "Причина: " + item.reason + " · Выдал: " + item.created_by;
                const expiry = document.createElement("small");
                expiry.textContent = item.revoked_at ? "Снято: " + item.revoked_at : item.expires_at ? "До: " + item.expires_at : "Бессрочно";
                row.append(title, detail, expiry);
                const active = !item.revoked_at && (!item.expires_at || Date.parse(item.expires_at) > Date.now());
                if (active) {
                  const revoke = document.createElement("button"); revoke.type = "button"; revoke.textContent = "СНЯТЬ НАКАЗАНИЕ";
                  revoke.addEventListener("click", async () => {
                    if (!await askAdminConfirm("Снять наказание #" + item.id + " с игрока " + nickname + "?")) return;
                    revoke.disabled = true;
                    try {
                      await api("/api/v1/admin/moderation/" + item.id, {method:"DELETE"});
                      await refreshProfileModeration();
                      adminCard.querySelector(".admin-profile-note").textContent = "Наказание снято.";
                    } catch(error) { revoke.disabled = false; adminCard.querySelector(".admin-profile-note").textContent = formatApiError(error); }
                  });
                  row.append(revoke);
                }
                moderationList.append(row);
              });
            } catch(error) { moderationList.textContent = "Не удалось загрузить наказания: " + formatApiError(error); }
          };
          const modSubmit = adminCard.querySelector("[data-admin-profile-mod-submit]");
          modSubmit.addEventListener("click", async () => {
            const kind = adminCard.querySelector("[data-admin-profile-mod-kind]").value;
            const durationValue = adminCard.querySelector("[data-admin-profile-mod-duration]").value;
            const reason = adminCard.querySelector("[data-admin-profile-mod-reason]").value.trim();
            if (reason.length < 3) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи причину наказания (минимум 3 символа)."; return; }
            if (kind === "mute" && !durationValue) { adminCard.querySelector(".admin-profile-note").textContent = "Для мута обязательно выбери срок."; return; }
            if (Number(p.user_id) === Number(tg?.initDataUnsafe?.user?.id)) { adminCard.querySelector(".admin-profile-note").textContent = "Нельзя выдать наказание самому себе."; return; }
            const period = durationValue ? " на " + durationValue + " ч." : " бессрочно";
            if (!await askAdminConfirm("Выдать " + (kind === "ban" ? "бан" : "мут") + " игроку " + nickname + period + "?")) return;
            setBusy(true);
            try {
              await api("/api/v1/admin/moderation", {method:"POST",body:{user_id:Number(p.user_id),kind,reason,duration_hours:durationValue ? Number(durationValue) : null}});
              adminCard.querySelector("[data-admin-profile-mod-reason]").value = "";
              adminCard.querySelector(".admin-profile-note").textContent = (kind === "ban" ? "Бан" : "Мут") + " выдан.";
              await refreshProfileModeration();
            } catch(error) { adminCard.querySelector(".admin-profile-note").textContent = formatApiError(error); }
            finally { setBusy(false); }
          });
          adminCard.querySelector("[data-admin-profile-mod-refresh]").addEventListener("click", refreshProfileModeration);
          refreshProfileModeration();
          const askAdminConfirm = async message => {
            if (typeof tg?.showConfirm === "function") return await new Promise(resolve => tg.showConfirm(message, resolve));
            return window.confirm(message);
          };
          const setBusy = busy => adminCard.querySelectorAll("button").forEach(button => button.disabled = busy);
          adminCard.querySelectorAll("[data-admin-profile-coins]").forEach(button => button.addEventListener("click", async () => {
            const amount = Number(adminCard.querySelector("[data-admin-profile-coins-amount]").value);
            const reason = adminCard.querySelector("[data-admin-profile-coins-reason]").value.trim();
            if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи целое количество от 1 до 1 000 000."; return; }
            if (reason.length < 3) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи причину (минимум 3 символа)."; return; }
            const delta = button.dataset.adminProfileCoins === "grant" ? amount : -amount;
            if (!await askAdminConfirm((delta > 0 ? "Выдать " : "Снять ") + amount + " Vortex Coins игроку " + nickname + "?")) return;
            setBusy(true);
            try {
              const result = await api("/api/v1/coins/admin/" + encodeURIComponent(p.user_id) + "/adjust", {method:"POST",body:{amount:delta,reason}});
              adminCard.querySelector(".admin-profile-note").textContent = "Баланс обновлён: " + Number(result.balance || 0).toLocaleString("ru-RU") + " VC.";
              await showPlayerProfile(Number(p.user_id));
            } catch(error) { adminCard.querySelector(".admin-profile-note").textContent = formatApiError(error); }
            finally { setBusy(false); }
          }));
          adminCard.querySelectorAll("[data-admin-profile-elo]").forEach(button => button.addEventListener("click", async () => {
            const amount = Number(adminCard.querySelector("[data-admin-profile-amount]").value);
            const reason = adminReason();
            const mode = adminCard.querySelector("[data-admin-profile-mode]").value;
            if (!Number.isInteger(amount) || amount < 1 || amount > 5000) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи целое количество от 1 до 5000."; return; }
            if (reason.length < 3) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи причину (минимум 3 символа)."; return; }
            const delta = button.dataset.adminProfileElo === "add" ? amount : -amount;
            if (!await askAdminConfirm((delta > 0 ? "Выдать " : "Забрать ") + amount + " ELO игроку " + nickname + "?")) return;
            setBusy(true);
            try {
              const result = await api("/api/v1/admin/elo", {method:"POST",body:{user_id:Number(p.user_id),mode,amount:delta,reason}});
              adminCard.querySelector(".admin-profile-note").textContent = result.old_elo + " → " + result.new_elo + " ELO · сохранено.";
              await showPlayerProfile(Number(p.user_id));
            } catch(error) { adminCard.querySelector(".admin-profile-note").textContent = formatApiError(error); }
            finally { setBusy(false); }
          }));
          adminCard.querySelectorAll("[data-admin-profile-reset]").forEach(button => button.addEventListener("click", async () => {
            const reason = adminReason();
            if (reason.length < 3) { adminCard.querySelector(".admin-profile-note").textContent = "Укажи причину (минимум 3 символа)."; return; }
            const kind = button.dataset.adminProfileReset;
            const description = kind === "faceit" ? "Сбросить ELO игрока до 1000 во всех режимах?" : "Обнулить статистику игрока? История матчей останется, но в профиле статистика начнётся заново.";
            if (!await askAdminConfirm(description + "\nИгрок: " + nickname)) return;
            setBusy(true);
            try {
              const result = await api("/api/v1/admin/players/" + encodeURIComponent(p.user_id) + (kind === "faceit" ? "/reset-faceit" : "/reset-stats"), {method:"POST",body:{reason}});
              adminCard.querySelector(".admin-profile-note").textContent = result.message || "Действие выполнено.";
              await showPlayerProfile(Number(p.user_id));
            } catch(error) { adminCard.querySelector(".admin-profile-note").textContent = formatApiError(error); }
            finally { setBusy(false); }
          }));
          content.append(adminCard);
        }

      }
      async function showPlayerProfile(playerId) {
        closePlayerActions();
        const ownId=Number(tg?.initDataUnsafe?.user?.id||0);
        if(ownId && Number(playerId)===ownId){
          closePlayerProfile();
          const profileTab=document.querySelector('[data-tab="profile"]');
          if(profileTab && !profileTab.classList.contains("active"))profileTab.click();
          return;
        }
        // Move the fixed modal outside .wrap so it sits above the bottom navigation.
        const profileModal = $("player-profile-modal");
        if (profileModal.parentElement !== document.body) document.body.append(profileModal);
        profileModal.style.zIndex="1600";
        profileModalScrollTop = $("wrap").scrollTop;
        $("wrap").style.overflowY = "hidden";
        $("wrap").style.touchAction = "none";
        document.body.classList.add("profile-modal-open");
        document.querySelector("nav").style.pointerEvents = "none";
        $("player-profile-modal").hidden = false;
        $("player-profile-content").innerHTML = '<div class="empty"><strong>Загружаем профиль…</strong></div>';
        try {
          const data = await api("/api/v1/players/" + encodeURIComponent(playerId));
          makePublicProfileClone(data);
        } catch(error) {
          $("player-profile-content").replaceChildren();
          showEmpty($("player-profile-content"),"Не удалось загрузить профиль",formatApiError(error));
        }
      }
      $("player-profile-close").addEventListener("click",closePlayerProfile);
      $("match-team-leave").addEventListener("click",async()=>{
        const button=$("match-team-leave");if(button.disabled||button.hidden)return;button.disabled=true;
        try{
          await socialCall("/party/leave","POST");
          matchTeamRenderSignature="";matchPartyLoaded=false;matchPartyState=null;
          await renderMatchTeam();
          await loadMatches();
        }catch(error){showApiError(error);}
        finally{button.disabled=false;}
      });
      $("player-profile-modal").addEventListener("click",event=>{if(event.target===$("player-profile-modal")) closePlayerProfile();});
      document.addEventListener("keydown",event=>{if(event.key==="Escape" && !$("player-profile-modal").hidden) closePlayerProfile();});
      document.addEventListener("click",event=>{
        if (event.target.closest("button,a,input,select,textarea,[data-no-profile]")) return;
        const card = event.target.closest("[data-player-id]");
        if (card?.dataset.playerId) openPlayerActions(card.dataset.playerId, card.querySelector("strong,.players-preview-name")?.textContent || "Игрок", card, {x:event.clientX,y:event.clientY});
      });
      $("players-search-results").addEventListener("click", event => {
        const button = event.target.closest("button[data-social-action]");
        if (!button) return;
        if (button.dataset.socialAction === "player-profile") return showPlayerProfile(button.dataset.socialId);
        if (button.dataset.socialAction === "player-actions") return openPlayerActions(button.dataset.socialId, button.closest(".rowcard")?.querySelector("strong")?.textContent || "Игрок", button, {x:event.clientX,y:event.clientY});
        if (button.dataset.socialAction === "friend-send-search") return runSocialAction("/friends/requests/by-bs-id", {target_bs_id:String(button.dataset.socialId || "").trim()});
      });
      $("players-search-input").setAttribute("enterkeyhint", "search");
      $("players-search-input").addEventListener("keydown", event => {
        if (event.key === "Enter" || event.keyCode === 13) {
          event.preventDefault();
          const input = $("players-search-input");
          input.blur();
          clearTimeout(playersSearchTimer);
          searchPlayers();
        }
      });
      $("players-search-input").addEventListener("input", () => {
        renderLeaderboard();
        clearTimeout(playersSearchTimer);
        const query = $("players-search-input").value.trim();
        playersSearchRequest++;
        if (query.length < 2) {
          $("players-search-results").replaceChildren();
          $("players-profile-preview").hidden = true;
          $("players-profile-preview").replaceChildren();
          if (query.length) showEmpty($("players-search-results"), "Нужно минимум 2 символа", "Продолжай вводить ник или Block Strike ID.");
          return;
        }
        playersSearchTimer = setTimeout(searchPlayers, 250);
      });

      document.querySelectorAll("[data-players-page]").forEach(button => {
        button.addEventListener("click", () => openPlayersPage(button.dataset.playersPage));
      });
      $("players-friends-open").addEventListener("click", () => openPlayersPage("friends"));
      $("players-clans-open").addEventListener("click", () => openPlayersPage("clans"));
      $("players-friends-collapse").addEventListener("click", () => { const card=$("players-friends-card"); const collapsed=card.classList.toggle("is-collapsed"); $("players-friends-collapse").classList.toggle("is-collapsed-arrow",collapsed); $("players-friends-collapse").setAttribute("aria-label",collapsed?"Развернуть друзей":"Свернуть друзей"); });
      $("players-clans-collapse").addEventListener("click", () => { const card=$("players-clans-card"); const collapsed=card.classList.toggle("is-collapsed"); $("players-clans-collapse").classList.toggle("is-collapsed-arrow",collapsed); $("players-clans-collapse").setAttribute("aria-label",collapsed?"Развернуть кланы":"Свернуть кланы"); });
      $("players-back").addEventListener("click", () => {
        playersSubpage.hidden = true;
        playersHub.hidden = false;
        currentPlayersPage = "";
        loadFriendsPreview();
      });
      document.querySelectorAll("[data-mode]").forEach(button => {
        button.addEventListener("click", () => {
          leaderboardMode = button.dataset.mode;
          document.querySelectorAll("[data-mode]").forEach(item => item.classList.toggle("active", item === button));
          ratingLoaded = false;
          loadRating(true);
        });
      });


      function renderSiteAccess(enabled) {
        siteEnabled = Boolean(enabled);
        const state = $("admin-site-state");
        const label = $("admin-site-label");
        const button = $("admin-site-toggle");
        state?.classList.toggle("is-off", !siteEnabled);
        if (label) label.textContent = siteEnabled ? "Сайт включён · доступ открыт всем" : "Сайт выключен · доступ только админам";
        if (button) {
          button.textContent = siteEnabled ? "ВЫКЛЮЧИТЬ САЙТ" : "ВКЛЮЧИТЬ САЙТ";
          button.disabled = false;
        }
      }

      async function toggleSiteAccess() {
        const button = $("admin-site-toggle");
        const next = !siteEnabled;
        button.disabled = true;
        button.textContent = "СОХРАНЕНИЕ…";
        try {
          const result = await api("/api/v1/admin/site-access", {
            method: "POST",
            body: { enabled: next }
          });
          renderSiteAccess(result.site_enabled);
          status.textContent = result.site_enabled
            ? "Доступ к VORTEX FACEIT открыт."
            : "Сайт выключен. Доступ оставлен администраторам.";
        } catch (error) {
          showApiError(error);
          button.disabled = false;
          button.textContent = siteEnabled ? "ВЫКЛЮЧИТЬ САЙТ" : "ВКЛЮЧИТЬ САЙТ";
        }
      }

      let siteConfirmCode = "";
      function openSiteConfirm() {
        const modal = $("site-confirm-modal");
        const input = $("site-confirm-input");
        const bytes = new Uint32Array(1);
        crypto.getRandomValues(bytes);
        siteConfirmCode = String(bytes[0] % 1000).padStart(3, "0");
        $("site-confirm-code").textContent = siteConfirmCode;
        $("site-confirm-description").textContent = siteEnabled
          ? "Чтобы выключить VORTEX FACEIT и закрыть доступ обычным игрокам, введи этот код."
          : "Чтобы снова открыть доступ к VORTEX FACEIT, введи этот код.";
        $("site-confirm-error").textContent = "";
        input.value = "";
        modal.hidden = false;
        requestAnimationFrame(() => input.focus());
      }

      function closeSiteConfirm() {
        $("site-confirm-modal").hidden = true;
        $("site-confirm-input").value = "";
        $("site-confirm-error").textContent = "";
        siteConfirmCode = "";
      }

      async function submitSiteConfirm() {
        const input = $("site-confirm-input");
        if (input.value !== siteConfirmCode || !siteConfirmCode) {
          $("site-confirm-error").textContent = "Код не совпадает. Попробуй ещё раз.";
          input.value = "";
          input.focus();
          return;
        }
        closeSiteConfirm();
        await toggleSiteAccess();
      }

      $("site-confirm-cancel").addEventListener("click", closeSiteConfirm);
      $("site-confirm-submit").addEventListener("click", submitSiteConfirm);
      $("site-confirm-input").addEventListener("input", event => {
        event.target.value = event.target.value.replace(/\D/g, "").slice(0, 3);
        $("site-confirm-error").textContent = "";
      });
      $("site-confirm-input").addEventListener("keydown", event => {
        if (event.key === "Enter") submitSiteConfirm();
        if (event.key === "Escape") closeSiteConfirm();
      });
      $("site-confirm-modal").addEventListener("click", event => {
        if (event.target === $("site-confirm-modal")) closeSiteConfirm();
      });

      $("admin-site-toggle").addEventListener("click", openSiteConfirm);

      async function loadAdmins() {
        const list = $("admin-list");
        list.textContent = "Загрузка списка…";
        const result = await api("/api/v1/admin/admins");
        list.replaceChildren();
        if (!result.admins || !result.admins.length) {
          list.textContent = "Администраторов пока нет.";
          return;
        }
        result.admins.forEach(admin => {
          const item = document.createElement("div");
          item.className = "admin-list-item";
          const id = document.createElement("span");
          id.textContent = "ID: " + admin.telegram_id;
          const source = document.createElement("small");
          source.textContent = admin.source === "env" ? "Основной админ" : "Добавлен";
          item.append(id, source);
          list.append(item);
        });
      }

      async function addAdmin() {
        const input = $("admin-new-id");
        const button = $("admin-add-button");
        const telegramId = Number(input.value);
        if (!Number.isSafeInteger(telegramId) || telegramId <= 0) {
          status.textContent = "Введите корректный Telegram ID.";
          return;
        }
        button.disabled = true;
        button.textContent = "ДОБАВЛЕНИЕ…";
        try {
          const result = await api("/api/v1/admin/admins", {
            method: "POST",
            body: { telegram_id: telegramId }
          });
          input.value = "";
          status.textContent = result.added ? "Администратор добавлен." : "Этот пользователь уже администратор.";
          await loadAdmins();
        } catch (error) {
          showApiError(error);
        } finally {
          button.disabled = false;
          button.textContent = "ДОБАВИТЬ";
        }
      }

      $("admin-add-button").addEventListener("click", addAdmin);
      $("admin-new-id").addEventListener("keydown", event => {
        if (event.key === "Enter") addAdmin();
      });

      let selectedAdminPlayer = null;
      document.querySelectorAll("[data-admin-tool]").forEach(button => {
        button.addEventListener("click", () => {
          const key = button.dataset.adminTool;
          ["elo", "matches", "audit", "moderation", "reports", "reset", "coins"].forEach(name => {
            $("admin-tool-" + name).hidden = name !== key;
          });
          if (key === "matches") loadAdminMatches().catch(showApiError);
          if (key === "audit") loadAdminAudit().catch(showApiError);
          if (key === "moderation") loadAdminModeration().catch(showApiError);
          if (key === "reports") loadAdminReports().catch(showApiError);
          if (key === "coins") loadAdminCoinsPanel().catch(showApiError);
        });
      });


      let selectedCoinPlayer = null;
      const adminCoinItems = [
        ["title_sniper","Снайпер"],["title_king_1v1","Король 1×1"],["title_cold_blooded","Хладнокровный"],["title_unbreakable","Несокрушимый"],
        ["frame_violet","Аметистовая рамка"],["frame_gold","Золотая рамка"],["frame_ice","Ледяная рамка"],
        ["background_abyss","Тёмная бездна"],["background_violet","Фиолетовый импульс"],["background_nebula","Туманность"],
        ["background_night_city","Ночной город"],["background_emerald_fog","Изумрудный туман"],["background_ice_storm","Ледяной шторм"],
        ["background_synthwave","Синтвейв-закат"],["background_lava","Лавовый разлом"],["background_matrix_rain","Матричный дождь"],
        ["background_thunderstorm","Гроза"],["background_electric_network","Электрическая сеть"],["background_vortex_funnel","Воронка Vortex"],
        ["background_golden_champion","Золотой чемпион"],["background_cyber_glitch","Кибер-глитч"],
        ["achievement_season_champion","Чемпион сезона"],["achievement_streak_10","Серия 10"],["achievement_veteran","Ветеран"],
        ["name_gold","Золотой ник"],["name_neon","Неоновый ник"],["name_gradient","Градиентный ник"],
        ["badge_flame","Пылающий значок"],["badge_crown","Королевский значок"],
        ["victory_spark","Искры победы"],["victory_nova","Вспышка Nova"],["rename_token","Смена игрового ника"],["clan_tag_token","Смена кланового тега"]
      ];
      function fillAdminCoinItems(){
        ["admin-coins-item","admin-coins-price-item"].forEach(selectId=>{
          const select=$(selectId);if(!select||select.options.length)return;
          adminCoinItems.forEach(([id,name])=>{const option=document.createElement("option");option.value=id;option.textContent=name;select.append(option);});
        });
      }
      async function loadAdminCoinsPanel(){
        fillAdminCoinItems();
        const result=await api("/api/v1/coins/admin/config");
        const c=result.config||{};
        $("coins-config-win").value=c.match_win??50;
        $("coins-config-loss").value=c.match_loss??20;
        $("coins-config-streak").value=c.win_streak_step??10;
        $("coins-config-first").value=c.first_win_daily??30;
        $("coins-config-limit").value=c.same_opponent_daily_limit??2;
        $("coins-config-daily").value=c.daily_login_rewards??"20,25,30,35,40,45,60";
        $("coins-task-match-goal").value=c.task_play_match_goal??1;
        $("coins-task-match-reward").value=c.task_play_match_reward??25;
        $("coins-task-wins-goal").value=c.task_win_two_goal??2;
        $("coins-task-wins-reward").value=c.task_win_two_reward??40;
        $("coins-task-kills-goal").value=c.task_ten_kills_goal??10;
        $("coins-task-kills-reward").value=c.task_ten_kills_reward??30;
      }
      async function searchAdminCoinPlayer(){
        const query=$("admin-coins-query").value.trim(),list=$("admin-coins-results");
        if(query.length<2){list.textContent="Введи минимум 2 символа.";return;}
        list.textContent="Поиск игрока…";
        try{
          const data=await api("/api/v1/admin/players?q="+encodeURIComponent(query));
          list.replaceChildren();
          if(!data.players?.length){list.textContent="Игрок не найден.";return;}
          data.players.forEach(player=>{
            const button=document.createElement("button");button.type="button";button.className="admin-list-item";
            button.textContent=player.nickname+" · ID "+player.user_id;
            button.addEventListener("click",()=>{
              selectedCoinPlayer=Number(player.user_id);
              $("admin-coins-selected").hidden=false;
              $("admin-coins-selected").textContent="ВЫБРАН: "+player.nickname+" · "+player.user_id;
              $("admin-coins-adjust").disabled=false;$("admin-coins-grant").disabled=false;$("admin-coins-revoke").disabled=false;$("admin-coins-title-grant").disabled=false;
            });
            list.append(button);
          });
        }catch(error){list.textContent=formatApiError(error);}
      }
      $("admin-coins-search").addEventListener("click",searchAdminCoinPlayer);
      $("admin-coins-query").addEventListener("keydown",e=>{if(e.key==="Enter")searchAdminCoinPlayer();});
      $("admin-coins-adjust").addEventListener("click",async()=>{
        if(!selectedCoinPlayer)return;
        const amount=Number($("admin-coins-amount").value),reason=$("admin-coins-reason").value.trim();
        if(!Number.isInteger(amount)||!amount||reason.length<3){$("admin-coins-note").textContent="Укажи целое ненулевое количество и причину.";return;}
        try{const data=await api("/api/v1/coins/admin/"+selectedCoinPlayer+"/adjust",{method:"POST",body:{amount,reason}});
          $("admin-coins-note").textContent="Баланс обновлён: "+data.balance+" Vortex Coins."; $("admin-coins-amount").value="";
        }catch(error){$("admin-coins-note").textContent=formatApiError(error);}
      });
      $("admin-coins-grant").addEventListener("click",async()=>{
        if(!selectedCoinPlayer)return;
        const itemId=$("admin-coins-item").value,reason=$("admin-coins-reason").value.trim();
        if(reason.length<3){$("admin-coins-note").textContent="Укажи причину выдачи предмета.";return;}
        try{const data=await api("/api/v1/coins/admin/"+selectedCoinPlayer+"/items/"+encodeURIComponent(itemId),{method:"POST",body:{reason}});
          $("admin-coins-note").textContent=data.granted?"Предмет выдан.":"У игрока уже есть этот предмет.";
        }catch(error){$("admin-coins-note").textContent=formatApiError(error);}
      });

      $("admin-coins-title-grant").addEventListener("click",async()=>{
        if(!selectedCoinPlayer)return;
        const name=$("admin-coins-title-name").value.trim(),description=$("admin-coins-title-description").value.trim();
        const reason=$("admin-coins-reason").value.trim(),rarity=$("admin-coins-title-rarity").value;
        if(name.length<2||description.length<3||reason.length<3){$("admin-coins-note").textContent="Заполни название, описание и причину выдачи.";return;}
        try{const result=await api("/api/v1/coins/admin/"+selectedCoinPlayer+"/titles",{method:"POST",body:{name,description,rarity,reason}});
          $("admin-coins-note").textContent="Эксклюзивный титул «"+result.title+"» выдан."; $("admin-coins-title-name").value="";$("admin-coins-title-description").value="";
        }catch(error){$("admin-coins-note").textContent=formatApiError(error);}
      });
      $("admin-coins-revoke").addEventListener("click",async()=>{
        if(!selectedCoinPlayer)return;
        const itemId=$("admin-coins-item").value;
        if(!confirm("Забрать выбранный предмет у игрока?"))return;
        const reason=$("admin-coins-reason").value.trim();
        if(reason.length<3){$("admin-coins-note").textContent="Укажи причину изъятия предмета.";return;}
        try{const data=await api("/api/v1/coins/admin/"+selectedCoinPlayer+"/items/"+encodeURIComponent(itemId),{method:"DELETE",body:{reason}});
          $("admin-coins-note").textContent=data.revoked?"Предмет изъят.":"У игрока нет этого предмета.";
        }catch(error){$("admin-coins-note").textContent=formatApiError(error);}
      });

      $("admin-coins-price-save").addEventListener("click",async()=>{
        const itemId=$("admin-coins-price-item").value,price=Number($("admin-coins-price").value);
        if(!Number.isInteger(price)||price<0){$("admin-coins-price-note").textContent="Укажи корректную цену.";return;}
        try{await api("/api/v1/coins/admin/shop/"+encodeURIComponent(itemId)+"/price",{method:"PUT",body:{price}});
          $("admin-coins-price-note").textContent="Цена обновлена."; $("admin-coins-price").value="";
        }catch(error){$("admin-coins-price-note").textContent=formatApiError(error);}
      });
      $("admin-coins-config-save").addEventListener("click",async()=>{
        const payload={
          match_win:Number($("coins-config-win").value),match_loss:Number($("coins-config-loss").value),
          win_streak_step:Number($("coins-config-streak").value),first_win_daily:Number($("coins-config-first").value),
          same_opponent_daily_limit:Number($("coins-config-limit").value),
          daily_login_rewards:$("coins-config-daily").value.trim(),
          task_play_match_goal:Number($("coins-task-match-goal").value),
          task_play_match_reward:Number($("coins-task-match-reward").value),
          task_win_two_goal:Number($("coins-task-wins-goal").value),
          task_win_two_reward:Number($("coins-task-wins-reward").value),
          task_ten_kills_goal:Number($("coins-task-kills-goal").value),
          task_ten_kills_reward:Number($("coins-task-kills-reward").value)
        };
        try{await api("/api/v1/coins/admin/config",{method:"PUT",body:payload});$("admin-coins-config-note").textContent="Настройки экономики сохранены.";}
        catch(error){$("admin-coins-config-note").textContent=formatApiError(error);}
      });

      let adminResetSelectedMode = "season";
      async function loadAdminResetPreview(mode) {
        adminResetSelectedMode=mode;
        const output=$("admin-reset-preview-result");
        const buttons=[$("admin-season-reset-preview"),$("admin-season-clear-preview"),$("admin-test-reset-preview"),$("admin-full-reset-preview")];
        buttons.forEach(button=>{if(button)button.disabled=true;});
        $("admin-full-reset-options").hidden=mode!=="full";
        $("admin-test-reset-options").hidden=mode!=="test"&&mode!=="season_clear";
        output.textContent="СЧИТАЕМ ЗАПИСИ…";
        try{
          const data=await api("/api/v1/admin/reset/preview?mode="+encodeURIComponent(mode));
          const c=data.counts||{},t=data.table_counts||{};
          const lines=[
            mode==="full"?"ПОЛНЫЙ СБРОС ВСЕГО":mode==="season_clear"?"СБРОС СЕЗОНА · ELO + СТАТИСТИКА + МАТЧИ":mode==="test"?"ТЕСТОВЫЙ СБРОС · ELO + СТАТИСТИКА + МАТЧИ + СЕЗОН":"ЗАВЕРШЕНИЕ ТЕКУЩЕГО СЕЗОНА",
            "Игроков: "+(c.players??0),
            "Матчей всего: "+(c.matches??0),
            "Активных матчей: "+(c.active_matches??0),
            "Сезонов: "+(c.seasons??0),
            "Результатов: "+(t.match_results??0),
            "Записей K/D: "+(t.match_player_stats??0),
            "Скриншот-отчётов: "+(c.reports??0),
            "Архивных сезонных строк: "+(t.season_player_archive??0),
            "Записей ELO: "+(t.player_elo_history??0),
            "Сезонных наград: "+(t.season_champion_rewards??0),
            "Игроков в очереди: "+(c.queue_entries??0),
            "Ready check: "+(c.ready_checks??0),
            "Активный сезон: "+(data.active_season?.name||"не найден"),
            "Тестовые игроки: "+((data.test_players||[]).map(p=>(p.labels||[]).join(" / ")+" · ID "+p.user_id).join("; ")||"не найдены"),
            "",
            mode==="full"?"Будут очищены матчи, результаты, ELO, сезонные архивы и прогресс. Аккаунты и социальные данные сохраняются, если не выбраны дополнительные пункты.":mode==="season_clear"?"Будут удалены все матчи, результаты, отчёты, история ELO и сезонные записи. ELO всех игроков станет 1000, статистика и соревновательный прогресс обнулятся, старые сезоны удалятся и будет создан новый Сезон 1. Аккаунты, ники, друзья, кланы, монеты и купленные предметы сохраняются.":mode==="test"?"Будут удалены все тестовые матчи, результаты, отчёты, история ELO и сезонные записи. ELO всех игроков станет 1000, статистика обнулится, старые сезоны удалятся и будет создан Сезон 1. Аккаунты, ники, друзья, кланы, монеты и купленные предметы сохраняются.":"Матчи останутся в архиве; это обычное завершение сезона без удаления истории.",
            "Удаление ещё не началось."
          ];
          const durable=!!data.execution_enabled;
          $("admin-reset-prepare").disabled=!durable;
          $("admin-reset-confirm").disabled=!durable;
          $("admin-reset-restore-prepare").disabled=!durable;
          $("admin-reset-restore-confirm").disabled=!durable;
          lines.push("",data.execution_note||"");
          output.textContent=lines.join("\n");
        }catch(error){
          output.textContent="Не удалось получить предпросмотр: "+formatApiError(error);
        }finally{
          buttons.forEach(button=>{if(button)button.disabled=false;});
        }
      }
      $("admin-season-reset-preview")?.addEventListener("click",()=>loadAdminResetPreview("season"));
      $("admin-season-clear-preview")?.addEventListener("click",()=>loadAdminResetPreview("season_clear"));
      $("admin-test-reset-preview")?.addEventListener("click",()=>loadAdminResetPreview("test"));
      $("admin-full-reset-preview")?.addEventListener("click",()=>loadAdminResetPreview("full"));

      $("admin-reset-prepare")?.addEventListener("click",async()=>{
        const word=$("admin-reset-confirm-word").value.trim();
        const expected=adminResetSelectedMode==="full"?"УДАЛИТЬ":adminResetSelectedMode==="season_clear"?"СБРОС СЕЗОНА":adminResetSelectedMode==="test"?"ТЕСТ":"СБРОС";
        if(word!==expected){$("admin-reset-preview-result").textContent="Неверное слово. Введи "+expected+".";return;}
        const options={
          skip_backup:(adminResetSelectedMode==="test"||adminResetSelectedMode==="season_clear")&&$("reset-skip-backup").checked,
          delete_test_players:$("reset-delete-test-players").checked,
          delete_accounts:$("reset-delete-accounts").checked,
          delete_friends:$("reset-delete-friends").checked,
          delete_clans:$("reset-delete-clans").checked,
          reset_coins:$("reset-coins").checked,
          delete_purchased_items:$("reset-delete-items").checked,
          delete_complaints:$("reset-delete-complaints").checked,
          reset_settings:$("reset-settings").checked
        };
        if(adminResetSelectedMode==="full"&&options.delete_accounts&&(!options.delete_friends||!options.delete_clans)){
          $("admin-reset-preview-result").textContent="При удалении аккаунтов отметь также удаление друзей и кланов, чтобы не оставить пустые связи.";
          return;
        }
        const button=$("admin-reset-prepare");button.disabled=true;
        try{
          const data=await api("/api/v1/admin/reset/prepare",{method:"POST",body:{
            mode:adminResetSelectedMode,confirmation_word:word,options
          }});
          $("admin-reset-operation-id").value=data.operation_id;
          $("admin-reset-preview-result").textContent="ЗАПРОС СОЗДАН\nID: "+data.operation_id+"\nСрок действия: 10 минут\n"+
            (data.requires_second_admin?"Нужен второй администратор. Он должен вставить этот ID и нажать подтверждение со своего Telegram-аккаунта.":"Нажми подтверждение ещё раз для запуска.");
        }catch(error){$("admin-reset-preview-result").textContent="Ошибка: "+formatApiError(error);}
        finally{button.disabled=false;}
      });

      $("admin-reset-confirm")?.addEventListener("click",async()=>{
        const operationId=$("admin-reset-operation-id").value.trim();
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(operationId)){
          $("admin-reset-preview-result").textContent="Неверный ID операции. Сначала нажми «СОЗДАТЬ ЗАПРОС НА СБРОС» и используй выданный сервером UUID (36 символов). Значение вроде 123 не подходит.";
          return;
        }
        const noBackup=(adminResetSelectedMode==="test"||adminResetSelectedMode==="season_clear")&&$("reset-skip-backup").checked;
        if(!confirm("Подтвердить подготовленный запрос? Режим и настройки, включая резервное копирование, зафиксированы при создании запроса. Тестовый/полный сброс удаляет соревновательную историю и матчи."))return;
        const button=$("admin-reset-confirm");button.disabled=true;
        try{
          const data=await api("/api/v1/admin/reset/confirm",{method:"POST",body:{operation_id:operationId}});
          const removed=Object.entries(data.removed_by_table||{}).map(([name,count])=>name+": "+count).join("\n");
          $("admin-reset-preview-result").textContent="ОПЕРАЦИЯ ВЫПОЛНЕНА\n"+
            "Новый сезон: "+data.new_season_name+" · ID "+data.new_season_id+"\n"+
            "Резервная копия: "+(data.backup_id?"#"+data.backup_id:"НЕ СОЗДАВАЛАСЬ · СБРОС НЕВОЗВРАТЕН ИЗ ЭТОЙ ОПЕРАЦИИ")+"\n"+
            "Затронуто игроков: "+(data.affected_players||0)+"\n"+
            "Матчей до операции: "+(data.affected_matches||0)+"\n"+
            "Записей очищено/сброшено: "+(data.records_removed||0)+"\n"+
            "Удалено тестовых аккаунтов: "+(data.deleted_test_players||0)+"\n"+
            "Удалено аккаунтов: "+(data.deleted_accounts||0)+"\n"+
            (removed?"\nПо таблицам:\n"+removed:"");
          $("admin-reset-operation-id").value="";
          await loadAdminResetBackups();
        }catch(error){$("admin-reset-preview-result").textContent="Операция не выполнена: "+formatApiError(error);}
        finally{button.disabled=false;}
      });

      async function loadAdminResetBackups(){
        const list=$("admin-reset-backups-list");list.textContent="ЗАГРУЗКА…";
        try{
          const data=await api("/api/v1/admin/reset/backups");
          list.replaceChildren();
          if(!data.backups?.length){list.textContent="Резервных копий пока нет.";return;}
          data.backups.forEach(item=>{
            const row=document.createElement("div");row.className="admin-list-item";
            row.textContent="#"+item.id+" · "+item.mode+" · "+item.created_at+" · до "+item.expires_at;
            row.addEventListener("click",()=>{$("admin-reset-restore-backup-id").value=String(item.id);});
            list.append(row);
          });
        }catch(error){list.textContent="Ошибка: "+formatApiError(error);}
      }
      $("admin-reset-backups-refresh")?.addEventListener("click",loadAdminResetBackups);

      $("admin-reset-restore-prepare")?.addEventListener("click",async()=>{
        const backupId=Number($("admin-reset-restore-backup-id").value);
        const word=$("admin-reset-restore-word").value.trim();
        if(!backupId||word!=="ВОССТАНОВИТЬ"){$("admin-reset-preview-result").textContent="Укажи ID копии и введи ВОССТАНОВИТЬ.";return;}
        try{
          const data=await api("/api/v1/admin/reset/restore/prepare",{method:"POST",body:{backup_id:backupId,confirmation_word:word}});
          $("admin-reset-restore-operation-id").value=data.operation_id;
          $("admin-reset-preview-result").textContent="ЗАПРОС ВОССТАНОВЛЕНИЯ СОЗДАН\nID: "+data.operation_id+"\nНужен второй администратор для подтверждения.";
        }catch(error){$("admin-reset-preview-result").textContent="Ошибка: "+formatApiError(error);}
      });
      $("admin-reset-restore-confirm")?.addEventListener("click",async()=>{
        const operationId=$("admin-reset-restore-operation-id").value.trim();
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(operationId)){
          $("admin-reset-preview-result").textContent="Неверный ID восстановления. Создай запрос заново и вставь полный UUID, выданный сервером.";
          return;
        }
        if(!confirm("Восстановить данные из резервной копии? Текущая база будет дополнительно сохранена."))return;
        try{
          const data=await api("/api/v1/admin/reset/restore/confirm",{method:"POST",body:{operation_id:operationId}});
          $("admin-reset-preview-result").textContent="ВОССТАНОВЛЕНИЕ ВЫПОЛНЕНО\nКопия: #"+data.backup_id+"\nСтраховочная копия: #"+data.safety_backup_id+"\nТаблиц: "+data.restored_tables;
          await loadAdminResetBackups();
        }catch(error){$("admin-reset-preview-result").textContent="Ошибка восстановления: "+formatApiError(error);}
      });

      async function searchAdminPlayers() {
        const query = $("admin-player-query").value.trim();
        const list = $("admin-player-results");
        if (query.length < 2) {
          list.textContent = "Введи минимум 2 символа.";
          return;
        }
        list.textContent = "Поиск игроков…";
        try {
          const result = await api("/api/v1/admin/players?q=" + encodeURIComponent(query));
          list.replaceChildren();
          if (!result.players || !result.players.length) {
            list.textContent = "Игроки не найдены.";
            return;
          }
          result.players.forEach(player => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "admin-list-item";
            const name = document.createElement("span");
            name.textContent = player.nickname + " · " + player.elo_1v1 + " ELO";
            const meta = document.createElement("small");
            meta.textContent = "BS ID: " + (player.bs_id || "—") + " · ID: " + player.user_id;
            item.append(name, meta);
            item.addEventListener("click", () => {
              selectedAdminPlayer = player;
              $("admin-selected-player").hidden = false;
              $("admin-selected-player").textContent = "Выбран игрок: " + player.nickname + " · Telegram ID " + player.user_id;
              $("admin-elo-submit").disabled = false;
            });
            list.append(item);
          });
        } catch (error) {
          list.textContent = "Не удалось загрузить игроков.";
          showApiError(error);
        }
      }

      async function submitAdminElo() {
        if (!selectedAdminPlayer) return;
        const amount = Number($("admin-elo-amount").value);
        const reason = $("admin-elo-reason").value.trim();
        if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 5000) {
          $("admin-elo-note").textContent = "Укажи целое значение от -5000 до 5000, кроме нуля.";
          return;
        }
        if (reason.length < 3) {
          $("admin-elo-note").textContent = "Укажи причину изменения рейтинга.";
          return;
        }
        const confirmText = "Изменить ELO игрока " + selectedAdminPlayer.nickname + " на " + amount + " в режиме " + $("admin-elo-mode").value + "?";
        const send = async () => {
          const button = $("admin-elo-submit");
          button.disabled = true;
          button.textContent = "СОХРАНЕНИЕ…";
          try {
            const result = await api("/api/v1/admin/elo", {
              method: "POST",
              body: {
                user_id: selectedAdminPlayer.user_id,
                mode: $("admin-elo-mode").value,
                amount,
                reason
              }
            });
            $("admin-elo-note").textContent = result.nickname + ": " + result.old_elo + " → " + result.new_elo + " ELO (" + (result.delta > 0 ? "+" : "") + result.delta + ").";
            $("admin-elo-amount").value = "";
            $("admin-elo-reason").value = "";
            await searchAdminPlayers();
          } catch (error) {
            showApiError(error);
            $("admin-elo-note").textContent = "Изменение не выполнено.";
          } finally {
            button.disabled = false;
            button.textContent = "ПОДТВЕРДИТЬ ИЗМЕНЕНИЕ";
          }
        };
        if (typeof tg?.showConfirm === "function") tg.showConfirm(confirmText, confirmed => { if (confirmed) send(); });
        else if (window.confirm(confirmText)) await send();
      }

      let adminMatchFilter = "pending";
      async function loadAdminMatches() {
        const list = $("admin-matches-list");
        list.textContent = "Загрузка матчей…";
        const result = await api("/api/v1/admin/matches?limit=50&status=" + encodeURIComponent(adminMatchFilter));
        list.replaceChildren();
        if (!result.matches || !result.matches.length) {
          list.textContent = "Матчи не найдены.";
          return;
        }
        result.matches.forEach(match => {
          const row = document.createElement("div");
          row.className = "admin-tool-row";
          const title = document.createElement("strong");
          title.textContent = "MATCH #" + match.match_id + " · " + (match.mode || "—");
          const players = (match.players || []).map(player => player.nickname + " [" + (player.team || "—") + "]").join(", ");
          const statusText = match.winner == null ? "Результат не указан" : "Победитель: команда " + match.winner + " · " + (match.score || "счёт не указан");
          row.append(title, document.createTextNode((match.status || "—") + " · " + (match.map || "карта не выбрана") + "\n" + statusText + "\n" + players));
          if (match.room) {
            const roomInfo = document.createElement("div");
            roomInfo.className = "admin-room-info";
            const roomTitle = document.createElement("strong");
            roomTitle.textContent = "КОМНАТА ГОТОВА";
            const roomDetails = document.createElement("div");
            roomDetails.textContent = "ПАРОЛЬ: " + (match.room.password || "—") + " · HOST: " + (match.room.host || "—") + " · КАРТА: " + (match.room.map || match.map || "—");
            const hostHint = document.createElement("small");
            hostHint.textContent = "Host создаёт комнату в игре. Остальные игроки подключаются по этим данным.";
            roomInfo.append(roomTitle, roomDetails, hostHint);
            row.append(roomInfo);
          } else {
            const roomPending = document.createElement("small");
            roomPending.textContent = "ДАННЫЕ КОМНАТЫ ПОЯВЯТСЯ ПОСЛЕ ЗАВЕРШЕНИЯ MAP VETO";
            row.append(roomPending);
          }
          const reportsButton = document.createElement("button");
          reportsButton.type = "button";
          reportsButton.className = "admin-report-open";
          reportsButton.textContent = "СКРИНШОТЫ · " + Number(match.reports_count || 0);
          const reportsBox = document.createElement("div");
          reportsBox.hidden = true;
          reportsButton.addEventListener("click", async () => {
            reportsBox.hidden = !reportsBox.hidden;
            if (!reportsBox.hidden) {
              try { await loadAdminMatchReports(match.match_id, reportsBox); }
              catch (error) { reportsBox.textContent = formatApiError(error); }
            }
          });
          row.append(reportsButton, reportsBox);
          if (match.status === "pending" && !match.winner) {
            const resultButton = document.createElement("button");
            resultButton.type = "button";
            resultButton.className = "admin-report-open";
            resultButton.textContent = "ВВЕСТИ K/D И СЧЁТ";
            const resultBox = document.createElement("div");
            resultBox.hidden = true;
            resultButton.addEventListener("click", async () => {
              resultBox.hidden = !resultBox.hidden;
              if (!resultBox.hidden) await openAdminResultEditor(match, resultBox);
            });
            row.append(resultButton,resultBox);
          }
          list.append(row);
        });
      }

      async function openAdminResultEditor(match, target) {
        target.replaceChildren();
        const editor = document.createElement("div");
        editor.className = "admin-result-editor";
        const heading = document.createElement("strong");
        heading.textContent = "ВВОД РЕЗУЛЬТАТА · MATCH #" + match.match_id;
        editor.append(heading);
        const score = document.createElement("div");
        score.className = "admin-result-score";
        const score1 = document.createElement("input");
        score1.type = "number"; score1.min = "0"; score1.max = "99"; score1.placeholder = "СЧЁТ CT";
        const score2 = document.createElement("input");
        score2.type = "number"; score2.min = "0"; score2.max = "99"; score2.placeholder = "СЧЁТ T";
        score.append(score1, score2); editor.append(score);
        const teamNames = ["CT · КОМАНДА 1", "T · КОМАНДА 2"];
        const statInputs = [];
        [1,2].forEach(team => {
          const teamTitle = document.createElement("div");
          teamTitle.className = "admin-result-team";
          teamTitle.textContent = teamNames[team-1];
          editor.append(teamTitle);
          (match.players || []).filter(player => Number(player.team) === team).forEach(player => {
            const row = document.createElement("div");
            row.className = "admin-result-player";
            const name = document.createElement("strong");
            name.textContent = player.nickname || ("ID " + player.user_id);
            const kills = document.createElement("input");
            kills.type = "number"; kills.min = "0"; kills.max = "5000"; kills.placeholder = "K"; kills.inputMode = "numeric";
            kills.setAttribute("aria-label", "Убийства · " + name.textContent);
            const deaths = document.createElement("input");
            deaths.type = "number"; deaths.min = "0"; deaths.max = "5000"; deaths.placeholder = "D"; deaths.inputMode = "numeric";
            deaths.setAttribute("aria-label", "Смерти · " + name.textContent);
            row.append(name, kills, deaths); editor.append(row);
            statInputs.push({user_id:Number(player.user_id),kills,deaths});
          });
        });
        const submit = document.createElement("button");
        submit.type = "button"; submit.className = "admin-report-open"; submit.textContent = "ПРОВЕРИТЬ И ПОДТВЕРДИТЬ РЕЗУЛЬТАТ";
        const note = document.createElement("div");
        note.className = "admin-tool-note"; note.setAttribute("role","status");
        submit.addEventListener("click", async () => {
          const a = Number(score1.value), b = Number(score2.value);
          if (score1.value === "" || score2.value === "" || a === b || statInputs.some(x => x.kills.value === "" || x.deaths.value === "")) {
            note.textContent = "Заполни счёт и K/D каждого игрока. Счёт не должен быть равным.";
            return;
          }
          submit.disabled = true; submit.textContent = "СОХРАНЕНИЕ…"; note.textContent = "";
          try {
            const result = await api("/api/v1/admin/matches/" + match.match_id + "/result", {
              method:"POST",
              body:{
                score_team1:a,
                score_team2:b,
                stats:statInputs.map(x=>({user_id:x.user_id,kills:Number(x.kills.value),deaths:Number(x.deaths.value)}))
              }
            });
            const playerNames=new Map((match.players||[]).map(player=>[Number(player.user_id),player.nickname||("ID "+player.user_id)]));
            const coinLines=(result.coin_awards||[]).map(award=>{
              const parts=[];
              if(Number(award.base)>0)parts.push("база +"+Number(award.base));
              if(Number(award.streak_bonus)>0)parts.push("серия +"+Number(award.streak_bonus));
              if(Number(award.first_win_bonus)>0)parts.push("первая победа дня +"+Number(award.first_win_bonus));
              if(award.capped)parts.push("лимит повторных матчей");
              return (playerNames.get(Number(award.user_id))||("ID "+award.user_id))+": +"+Number(award.amount||0)+" ◈"+(parts.length?" ("+parts.join(", ")+")":"");
            });
            note.textContent = "МАТЧ ЗАВЕРШЁН · ПОБЕДИТЕЛЬ: " + (result.winner === 1 ? "CT" : "T") + " · СЧЁТ " + result.score + ". ELO и статистика обновлены." +
              (coinLines.length?"\n\nVORTEX COINS:\n"+coinLines.join("\n"):"");
            submit.textContent = "РЕЗУЛЬТАТ СОХРАНЁН";
            try {
              const wallet=await api("/api/v1/coins/me");
              updateVortexCoins(Number(wallet.balance||0));
              const storeBalance=$("store-balance");if(storeBalance)storeBalance.textContent=Number(wallet.balance||0).toLocaleString("ru-RU");
            } catch (_) {}
            await loadAdminMatches();
            loadAdminAudit().catch(()=>{});
          } catch (error) {
            note.textContent = formatApiError(error);
            submit.disabled = false; submit.textContent = "ПРОВЕРИТЬ И ПОДТВЕРДИТЬ РЕЗУЛЬТАТ";
          }
        });
        editor.append(submit,note);
        target.append(editor);
      }

      function openAdminReportLightbox(src, alt) {
        if (!src) return;
        const overlay = document.createElement("div");
        overlay.className = "admin-report-lightbox";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", alt || "Скриншот матча");
        const image = document.createElement("img");
        image.src = src;
        image.alt = alt || "Скриншот матча";
        const close = document.createElement("button");
        close.type = "button";
        close.className = "admin-report-lightbox-close";
        close.textContent = "×";
        close.setAttribute("aria-label", "Закрыть скриншот");
        const closeViewer = () => {
          overlay.remove();
          document.removeEventListener("keydown", onKeyDown);
        };
        const onKeyDown = event => { if (event.key === "Escape") closeViewer(); };
        close.addEventListener("click", closeViewer);
        overlay.addEventListener("click", event => { if (event.target === overlay) closeViewer(); });
        image.addEventListener("click", event => event.stopPropagation());
        overlay.append(image, close);
        document.body.append(overlay);
        document.addEventListener("keydown", onKeyDown);
      }

      async function loadAdminMatchReports(matchId, target) {
        target.textContent = "Загрузка скриншотов…";
        const result = await api("/api/v1/admin/matches/" + encodeURIComponent(matchId) + "/reports");
        target.replaceChildren();
        const reports = result.reports || [];
        if (!reports.length) {
          target.textContent = "Игроки ещё не отправили скриншоты.";
          return;
        }
        const gallery = document.createElement("div");
        gallery.className = "admin-report-gallery";
        reports.forEach(report => {
          const item = document.createElement("div");
          item.className = "admin-report-item";
          const img = document.createElement("img");
          img.alt = "TAB матча #" + matchId + " · " + report.nickname;
          img.loading = "lazy";
          loadProtectedPlayerImage(img, report.image_url, () => { img.alt = "Не удалось загрузить скриншот"; });
          const caption = document.createElement("small");
          const kdText = report.kills != null && report.deaths != null ? " · K/D " + report.kills + "/" + report.deaths : "";
          const scoreText = report.score_team1 != null && report.score_team2 != null ? " · СЧЁТ " + report.score_team1 + ":" + report.score_team2 : "";
          caption.textContent = report.nickname + " · " + (report.created_at || "") + kdText + scoreText + " · " + (report.status || "получен");
          const preview = document.createElement("button");
          preview.type = "button";
          preview.className = "admin-report-preview";
          preview.title = "Открыть скриншот";
          preview.setAttribute("aria-label", "Открыть скриншот: " + report.nickname);
          preview.append(img);
          preview.addEventListener("click", () => openAdminReportLightbox(img.currentSrc || img.src, img.alt));
          item.append(preview, caption);
          gallery.append(item);
        });
        target.append(gallery);
      }

      let supportReportType = "bug";
      let selectedSupportTarget = null;
      let adminReportFilter = "all";

      function setSupportReportType(type) {
        supportReportType = type;
        selectedSupportTarget = null;
        document.querySelectorAll("[data-support-type]").forEach(button => button.classList.toggle("active", button.dataset.supportType === type));
        $("support-target-wrap").hidden = type !== "player";
        $("support-target-selected").hidden = true;
        $("support-target-results").replaceChildren();
      }
      document.querySelectorAll("[data-support-type]").forEach(button => button.addEventListener("click", () => setSupportReportType(button.dataset.supportType)));

      async function searchSupportTarget() {
        const query = $("support-target-query").value.trim();
        const box = $("support-target-results");
        if (query.length < 2) { box.textContent = "Введи минимум 2 символа."; return; }
        box.textContent = "Поиск игрока…";
        try {
          const data = await api("/api/v1/players/search?q=" + encodeURIComponent(query));
          box.replaceChildren();
          (data.players || []).forEach(player => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = player.nickname + " · BS ID " + (player.bs_id || "—");
            button.addEventListener("click", () => {
              selectedSupportTarget = player;
              $("support-target-selected").hidden = false;
              $("support-target-selected").textContent = "Выбрана жалоба на: " + player.nickname + " · " + (player.bs_id || player.user_id);
            });
            box.append(button);
          });
          if (!box.children.length) box.textContent = "Игрок не найден.";
        } catch (error) { box.textContent = formatApiError(error); }
      }

      function supportStatusLabel(status) {
        return ({open:"НОВОЕ",in_progress:"В РАБОТЕ",resolved:"ЗАКРЫТО"})[status] || status;
      }
      async function loadMySupportReports() {
        const box = $("support-my-list");
        box.textContent = "Загрузка…";
        try {
          const data = await api("/api/v1/support/reports");
          box.replaceChildren();
          if (!data.items?.length) { box.textContent = "У тебя пока нет обращений."; return; }
          data.items.forEach(ticket => {
            const card = document.createElement("article"); card.className = "support-ticket";
            const title = document.createElement("strong");
            title.textContent = "#" + ticket.id + " · " + (ticket.report_type === "bug" ? "ОШИБКА" : "ЖАЛОБА НА ИГРОКА") + " · " + ticket.subject;
            const meta = document.createElement("small");
            meta.textContent = supportStatusLabel(ticket.status) + " · " + ticket.created_at + (ticket.target_nickname ? " · Игрок: " + ticket.target_nickname : "");
            const desc = document.createElement("p"); desc.textContent = ticket.description;
            const thread = document.createElement("div"); thread.className = "support-thread";
            (ticket.messages || []).forEach(message => {
              const item = document.createElement("article");
              const who = document.createElement("small"); who.textContent = Number(message.sender_id) === Number(tg?.initDataUnsafe?.user?.id) ? "ТЫ" : "ОТ АДМИНИСТРАЦИИ";
              const body = document.createElement("p"); body.textContent = message.message;
              item.append(who, body); thread.append(item);
            });
            card.append(title, meta, desc, thread);
            if (ticket.status !== "resolved") {
              const reply = document.createElement("textarea"); reply.className = "admin-report-reply"; reply.rows = 2; reply.maxLength = 2000; reply.placeholder = "Ответить администрации…";
              const send = document.createElement("button"); send.type = "button"; send.textContent = "ОТПРАВИТЬ ОТВЕТ";
              send.addEventListener("click", async () => {
                if (!reply.value.trim()) return;
                send.disabled = true;
                try { await api("/api/v1/support/reports/" + ticket.id + "/reply", {method:"POST",body:{message:reply.value.trim()}}); await loadMySupportReports(); }
                catch(error){ showApiError(error); send.disabled=false; }
              });
              card.append(reply, send);
            }
            box.append(card);
          });
        } catch(error) { box.textContent = formatApiError(error); }
      }

      async function submitSupportReport() {
        const subject = $("support-subject").value.trim();
        const description = $("support-description").value.trim();
        if (subject.length < 3 || description.length < 10) { $("support-note").textContent = "Заполни тему и подробности (минимум 10 символов)."; return; }
        if (supportReportType === "player" && !selectedSupportTarget) { $("support-note").textContent = "Сначала найди и выбери игрока."; return; }
        const button = $("support-submit"); button.disabled = true; button.textContent = "ОТПРАВКА…";
        try {
          const page = document.querySelector(".view:not([hidden])")?.id?.replace("view-","") || "support";
          await api("/api/v1/support/reports", {method:"POST",body:{
            report_type:supportReportType,subject,description,
            target_user_id:supportReportType === "player" ? selectedSupportTarget.user_id : null,
            page_context:(window.location.pathname + " · вкладка " + page)
          }});
          $("support-note").textContent = "Обращение отправлено. Ответ администрации появится здесь.";
          $("support-subject").value = ""; $("support-description").value = "";
          selectedSupportTarget = null; $("support-target-selected").hidden = true;
          await loadMySupportReports();
        } catch(error) { $("support-note").textContent = formatApiError(error); }
        finally { button.disabled=false; button.textContent="ОТПРАВИТЬ ОБРАЩЕНИЕ"; }
      }
      $("support-target-search").addEventListener("click", searchSupportTarget);
      $("support-target-query").addEventListener("keydown", event => { if(event.key==="Enter"){event.preventDefault();searchSupportTarget();} });
      $("support-submit").addEventListener("click", submitSupportReport);
      $("support-refresh").addEventListener("click", () => loadMySupportReports());

      async function loadAdminReports() {
        const box = $("admin-reports-list"); box.textContent = "Загрузка обращений…";
        const data = await api("/api/v1/admin/reports?status=" + adminReportFilter);
        box.replaceChildren();
        if (!data.items?.length) { box.textContent = "Обращений в этой категории нет."; return; }
        data.items.forEach(ticket => {
          const card = document.createElement("div"); card.className="admin-tool-row admin-mod-row";
          const title = document.createElement("strong");
          title.textContent="#" + ticket.id + " · " + (ticket.report_type==="bug"?"БАГ":"ЖАЛОБА") + " · " + ticket.subject;
          const meta = document.createElement("small");
          meta.textContent="Кто: "+ticket.reporter_nickname+" (#"+ticket.reporter_id+") · Когда: "+ticket.created_at;
          const target = document.createElement("small");
          target.textContent="Кому: "+(ticket.target_nickname ? ticket.target_nickname+" (#"+ticket.target_user_id+")" : "—")+" · Где: "+(ticket.page_context||"не указано");
          const status = document.createElement("small"); status.textContent="Статус: "+supportStatusLabel(ticket.status);
          const open = document.createElement("button"); open.type="button"; open.className="admin-report-open"; open.textContent="ОТКРЫТЬ И ОТВЕТИТЬ";
          open.addEventListener("click",()=>openAdminReport(ticket.id));
          card.append(title,meta,target,status,open); box.append(card);
        });
      }
      async function openAdminReport(reportId) {
        const panel=$("admin-report-detail"); panel.hidden=false; panel.textContent="Загрузка переписки…";
        try {
          const data=await api("/api/v1/admin/reports/"+reportId);
          const ticket=data.report; panel.replaceChildren();
          const title=document.createElement("h4"); title.textContent="#"+ticket.id+" · "+ticket.subject;
          const info=document.createElement("p"); info.textContent="Отправитель: "+ticket.reporter_id+" · Тип: "+ticket.report_type+" · Где: "+(ticket.page_context||"не указано")+" · Создано: "+ticket.created_at;
          const thread=document.createElement("div"); thread.className="support-thread";
          (data.messages||[]).forEach(message=>{
            const item=document.createElement("article");const who=document.createElement("small");who.textContent=(message.nickname||message.sender_id)+" · "+message.created_at;
            const body=document.createElement("p");body.textContent=message.message;item.append(who,body);thread.append(item);
          });
          const reply=document.createElement("textarea");reply.className="admin-report-reply";reply.rows=3;reply.maxLength=2000;reply.placeholder="Ответ игроку…";
          const actions=document.createElement("div");actions.className="admin-report-actions";
          const send=document.createElement("button");send.type="button";send.textContent="ОТПРАВИТЬ ОТВЕТ";
          send.addEventListener("click",async()=>{if(!reply.value.trim())return;send.disabled=true;try{await api("/api/v1/admin/reports/"+reportId+"/reply",{method:"POST",body:{message:reply.value.trim()}});await openAdminReport(reportId);await loadAdminReports();}catch(error){showApiError(error);send.disabled=false;}});
          const dm=document.createElement("button");dm.type="button";dm.textContent="НАПИСАТЬ В ЛИЧНЫЙ ЧАТ";
          dm.addEventListener("click",()=>openFriendChat(Number(ticket.reporter_id),ticket.reporter_nickname||String(ticket.reporter_id)));
          const status=document.createElement("select");
          [["open","НОВОЕ"],["in_progress","В РАБОТЕ"],["resolved","ЗАКРЫТЬ"]].forEach(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;status.append(o);});
          status.value=ticket.status;
          const save=document.createElement("button");save.type="button";save.textContent="СОХРАНИТЬ СТАТУС";
          save.addEventListener("click",async()=>{save.disabled=true;try{await api("/api/v1/admin/reports/"+reportId,{method:"PATCH",body:{status:status.value}});await loadAdminReports();await openAdminReport(reportId);}catch(error){showApiError(error);}finally{save.disabled=false;}});
          actions.append(send,dm,status,save);panel.append(title,info,thread,reply,actions);
        }catch(error){panel.textContent=formatApiError(error);}
      }
      document.querySelectorAll("[data-report-filter]").forEach(button=>button.addEventListener("click",()=>{
        adminReportFilter=button.dataset.reportFilter;loadAdminReports().catch(showApiError);
      }));
      $("admin-reports-refresh").addEventListener("click",()=>loadAdminReports().catch(showApiError));

      let selectedModerationPlayer = null;
      let adminModerationStatus = "active";

      async function searchModerationPlayers() {
        const query = $("admin-mod-query").value.trim();
        const list = $("admin-mod-results");
        if (query.length < 2) {
          list.textContent = "Введи минимум 2 символа.";
          return;
        }
        list.textContent = "Поиск игроков…";
        try {
          const result = await api("/api/v1/admin/players?q=" + encodeURIComponent(query));
          list.replaceChildren();
          if (!result.players?.length) {
            list.textContent = "Игроки не найдены.";
            return;
          }
          result.players.forEach(player => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "admin-list-item";
            const name = document.createElement("span");
            name.textContent = player.nickname;
            const meta = document.createElement("small");
            meta.textContent = "BS ID: " + (player.bs_id || "—") + " · ID: " + player.user_id;
            item.append(name, meta);
            item.addEventListener("click", () => {
              selectedModerationPlayer = player;
              $("admin-mod-selected").hidden = false;
              $("admin-mod-selected").textContent = "Выбран игрок: " + player.nickname + " · BS ID " + (player.bs_id || "—");
              $("admin-mod-submit").disabled = false;
            });
            list.append(item);
          });
        } catch (error) {
          list.textContent = "Не удалось найти игрока.";
          showApiError(error);
        }
      }

      async function loadAdminModeration() {
        const list = $("admin-mod-list");
        list.textContent = "Загрузка наказаний…";
        const result = await api("/api/v1/admin/moderation?status=" + adminModerationStatus);
        list.replaceChildren();
        if (!result.items?.length) {
          list.textContent = adminModerationStatus === "active" ? "Активных наказаний нет." : "История наказаний пуста.";
          return;
        }
        result.items.forEach(entry => {
          const row = document.createElement("div");
          row.className = "admin-tool-row admin-mod-row";
          const title = document.createElement("strong");
          const kindLabel = entry.kind === "ban" ? "БАН" : "МУТ";
          title.textContent = kindLabel + " · " + entry.nickname + " · #" + entry.id;
          const meta = document.createElement("small");
          meta.textContent = "BS ID: " + (entry.bs_id || "—") + " · Администратор: " + entry.created_by;
          const reason = document.createElement("p");
          reason.textContent = "Причина: " + entry.reason;
          const expiry = document.createElement("small");
          expiry.textContent = entry.revoked_at
            ? "Снято: " + entry.revoked_at
            : entry.expires_at ? "До: " + entry.expires_at : "Срок: навсегда";
          row.append(title, meta, reason, expiry);
          if (!entry.revoked_at && (adminModerationStatus === "all" || !entry.expires_at || Date.parse(entry.expires_at) > Date.now())) {
            const revoke = document.createElement("button");
            revoke.type = "button";
            revoke.className = "admin-report-open";
            revoke.textContent = "СНЯТЬ НАКАЗАНИЕ";
            revoke.addEventListener("click", async () => {
              if (!window.confirm("Снять наказание с игрока " + entry.nickname + "?")) return;
              revoke.disabled = true;
              try {
                await api("/api/v1/admin/moderation/" + entry.id, { method: "DELETE" });
                await loadAdminModeration();
                $("admin-mod-note").textContent = "Наказание снято.";
              } catch (error) {
                revoke.disabled = false;
                showApiError(error);
              }
            });
            row.append(revoke);
          }
          list.append(row);
        });
      }

      async function submitAdminModeration() {
        if (!selectedModerationPlayer) return;
        const kind = $("admin-mod-kind").value;
        const durationValue = $("admin-mod-duration").value;
        const reason = $("admin-mod-reason").value.trim();
        if (reason.length < 3) {
          $("admin-mod-note").textContent = "Укажи причину наказания (минимум 3 символа).";
          return;
        }
        if (kind === "mute" && !durationValue) {
          $("admin-mod-note").textContent = "Для мута обязательно выбери срок.";
          return;
        }
        const duration_hours = durationValue ? Number(durationValue) : null;
        const actionLabel = kind === "ban" ? "заблокировать" : "выдать мут";
        const period = duration_hours ? " на " + duration_hours + " ч." : " навсегда";
        const confirmText = "Подтвердить: " + actionLabel + " игрока " + selectedModerationPlayer.nickname + period + "?\nПричина: " + reason;
        if (!window.confirm(confirmText)) return;
        const button = $("admin-mod-submit");
        button.disabled = true;
        button.textContent = "ПРИМЕНЕНИЕ…";
        try {
          await api("/api/v1/admin/moderation", {
            method: "POST",
            body: {
              user_id: selectedModerationPlayer.user_id,
              kind,
              reason,
              duration_hours
            }
          });
          $("admin-mod-note").textContent = (kind === "ban" ? "Бан" : "Мут") + " выдан игроку " + selectedModerationPlayer.nickname + ".";
          $("admin-mod-reason").value = "";
          await loadAdminModeration();
        } catch (error) {
          $("admin-mod-note").textContent = "Не удалось применить наказание.";
          showApiError(error);
        } finally {
          button.disabled = !selectedModerationPlayer;
          button.textContent = "ВЫДАТЬ НАКАЗАНИЕ";
        }
      }

      $("admin-mod-search").addEventListener("click", searchModerationPlayers);
      $("admin-mod-query").addEventListener("keydown", event => {
        if (event.key === "Enter") searchModerationPlayers();
      });
      $("admin-mod-submit").addEventListener("click", submitAdminModeration);
      $("admin-mod-kind").addEventListener("change", () => {
        if ($("admin-mod-kind").value === "mute" && !$("admin-mod-duration").value) {
          $("admin-mod-duration").value = "24";
        }
      });
      $("admin-mod-filter").addEventListener("click", () => {
        adminModerationStatus = adminModerationStatus === "active" ? "all" : "active";
        $("admin-mod-filter").textContent = adminModerationStatus === "active" ? "АКТИВНЫЕ" : "ВСЯ ИСТОРИЯ";
        loadAdminModeration().catch(showApiError);
      });
      $("admin-mod-refresh").addEventListener("click", () => loadAdminModeration().catch(showApiError));

      async function loadAdminAudit() {
        const list = $("admin-audit-list");
        list.textContent = "Загрузка журнала…";
        const result = await api("/api/v1/admin/audit?limit=50");
        list.replaceChildren();
        if (!result.items || !result.items.length) {
          list.textContent = "Административных действий пока нет.";
          return;
        }
        result.items.forEach(entry => {
          const row = document.createElement("div");
          row.className = "admin-tool-row";
          const title = document.createElement("strong");
          title.textContent = entry.action + " · " + (entry.created_at || "");
          row.append(title, document.createTextNode("Администратор: " + entry.actor_id + " · Игрок: " + (entry.target_user_id || "—") + "\n" + entry.details));
          list.append(row);
        });
      }

      $("admin-player-search").addEventListener("click", searchAdminPlayers);
      $("admin-player-query").addEventListener("keydown", event => {
        if (event.key === "Enter") searchAdminPlayers();
      });
      $("admin-elo-submit").addEventListener("click", submitAdminElo);
      document.querySelectorAll("[data-admin-match-filter]").forEach(button => {
        button.addEventListener("click", () => {
          adminMatchFilter = button.dataset.adminMatchFilter || "all";
          loadAdminMatches().catch(showApiError);
        });
      });
      $("admin-matches-refresh").addEventListener("click", () => loadAdminMatches().catch(showApiError));
      $("admin-audit-refresh").addEventListener("click", () => loadAdminAudit().catch(showApiError));

      function showRegistration(data = {}) {
        $("registration-view").hidden = false;
        $("site-lock").hidden = true;
        $("registration-nickname").value = data.nickname || "";
        $("registration-bs-id").value = data.bs_id || "";
        $("registration-error").textContent = "";
        document.querySelectorAll(".view, nav").forEach(element => { element.hidden = true; });
        setConnectionState(false);
        status.textContent = "Заверши регистрацию, чтобы открыть профиль VORTEX FACEIT.";
      }

      $("registration-form").addEventListener("submit", async event => {
        event.preventDefault();
        const button = $("registration-submit");
        const errorBox = $("registration-error");
        const nickname = $("registration-nickname").value.trim();
        const bs_id = $("registration-bs-id").value.trim();
        errorBox.textContent = "";
        button.disabled = true;
        button.textContent = "СОХРАНЕНИЕ…";
        try {
          await api("/api/v1/registration/register", {
            method: "POST",
            body: { nickname, bs_id }
          });
          // The first bootstrap already ran to display the registration form.
          // Re-arm it so it can load the authenticated profile and reveal the bottom nav.
          bootstrapStarted = false;
          button.textContent = "ПРОФИЛЬ СОЗДАН";
          await bootstrap();
        } catch (error) {
          const messages = {
            NICKNAME_TAKEN: "Этот игровой ник уже занят.",
            BS_ID_TAKEN: "Этот BS ID уже привязан к другому аккаунту.",
            NICKNAME_ALREADY_LINKED: "К твоему аккаунту уже привязан другой ник. Обратись к администрации.",
            BS_ID_ALREADY_LINKED: "К твоему аккаунту уже привязан другой BS ID. Обратись к администрации.",
            REGISTRATION_CONFLICT: "Не удалось сохранить данные: они конфликтуют с существующим профилем.",
            ACCOUNT_BANNED: "Этот аккаунт ограничен в доступе.",
            DATABASE_UNAVAILABLE: "База данных временно недоступна. Попробуй позже."
          };
          errorBox.textContent = messages[error.message] || error.message || "Не удалось завершить регистрацию.";
        } finally {
          button.disabled = false;
          if (button.textContent !== "ГОТОВО") button.textContent = "СОЗДАТЬ ПРОФИЛЬ";
        }
      });

      async function bootstrap() {
        if (bootstrapStarted) return;
        bootstrapStarted = true;
        try {
          const access = await api("/api/v1/admin/status");
          isAdminUser = access.is_admin === true;
          const adminPanel = $("admin-panel");
          if (adminPanel) adminPanel.hidden = true;
          if (adminModeButton) adminModeButton.hidden = !isAdminUser;
          if (isAdminUser) {
            let savedAdminTheme = false;
            try { savedAdminTheme = localStorage.getItem(adminModeStorageKey) === "1"; } catch (_) {}
            setAdminTheme(savedAdminTheme, false);
          }
          renderSiteAccess(access.site_enabled);
          if (access.is_admin) loadAdmins().catch(showApiError);

          // Older cached API responses may omit access_allowed; derive it safely
          // from the two authoritative fields instead of freezing startup.
          const accessAllowed = access.access_allowed ?? (access.site_enabled === true || access.is_admin === true);
          if (!accessAllowed) {
            $("site-lock").hidden = false;
            document.querySelectorAll(".view, nav").forEach(element => {
              element.hidden = true;
            });
            setConnectionState(false);
            status.textContent = "VORTEX FACEIT временно недоступен.";
            return;
          }

          const registration = await api("/api/v1/registration/status");
          if (!registration.registered) {
            showRegistration(registration);
            return;
          }

          $("registration-view").hidden = true;
          $("site-lock").hidden = true;
          document.querySelectorAll(".view").forEach(element => {
            element.hidden = element.id !== "view-" + (navButtons[activeNavIndex]?.dataset.tab || "profile");
          });
          nav.hidden = false;
          nav.style.setProperty("display", "grid", "important");
          nav.setAttribute("aria-hidden", "false");
          requestAnimationFrame(() => syncNavIndicator(activeNavIndex));
          sendPresenceHeartbeat();
          loadProfile();
          loadOwnModerationNotice();
          loadMatches();
          loadRating();
          loadFriendsPreview();
          loadClansPreview();
          if(navButtons[activeNavIndex]?.dataset.tab==="settings") {
            loadVortexStore();
          }
          // Лидерборд загружается по кнопке внутри раздела «Игроки».
        } catch (error) {
          bootstrapStarted = false;
          document.querySelectorAll(".view, nav").forEach(element => {
            element.hidden = true;
          });
          $("registration-view").hidden = true;
          $("site-lock").hidden = false;
          const restriction = error.detail && typeof error.detail === "object" ? error.detail : null;
          if (restriction?.code === "PLAYER_BANNED" || error.message === "PLAYER_BANNED" || error.message === "ACCOUNT_BANNED") {
            $("site-lock").querySelector("h2").textContent = "ДОСТУП ОГРАНИЧЕН";
            const reason = restriction?.reason ? "\\nПричина: " + restriction.reason : "";
            const until = restriction?.expires_at ? "\\nСрок окончания: " + new Date(restriction.expires_at).toLocaleString("ru-RU") : "\\nСрок: бессрочно";
            $("site-lock").querySelector("p").textContent = "Доступ к VORTEX FACEIT заблокирован администрацией." + reason + until + "\\nЕсли считаешь это ошибкой — обратись к администрации.";
          } else if (error.message === "OPEN_IN_TELEGRAM") {
            $("site-lock").querySelector("h2").textContent = "ОТКРОЙТЕ В TELEGRAM";
            $("site-lock").querySelector("p").textContent = "Для авторизации нужен Telegram WebApp. Открой VORTEX FACEIT через кнопку Mini App в боте, а не обычной ссылкой в браузере.";
          } else {
            const heading = $("site-lock").querySelector("h2");
            const message = $("site-lock").querySelector("p");
            const code = String(error.message || "UNKNOWN_ERROR");
            heading.textContent = code === "API_TIMEOUT" ? "API НЕ ОТВЕЧАЕТ" : "ОШИБКА ПОДКЛЮЧЕНИЯ";
            const endpoint = error.path ? " Запрос: " + error.path + "." : "";
            const statusCode = error.status ? " HTTP " + error.status + "." : "";
            const detail = code === "API_TIMEOUT"
              ? "Сервер не ответил за " + Math.round((error.timeoutMs || 15000) / 1000) + " сек."
              : code === "API_NETWORK_ERROR"
                ? "Не удалось установить сетевое соединение с API."
                : code + ".";
            message.textContent = detail + statusCode + endpoint + " Обнови Mini App для повторной проверки.";
          }
          showApiError(error);
        }
      }

      // Touch devices do not reliably display :active feedback; mirror it with pointer events.
      document.querySelectorAll("button:not(.navitem):not(:disabled)").forEach(button => {
        button.addEventListener("pointerdown", () => button.classList.add("tap-pressed"));
        const release = () => button.classList.remove("tap-pressed");
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("pointerleave", release);
        button.addEventListener("blur", release);
      });

      const nav = document.querySelector("nav");
      const storeNav=document.querySelector("nav");
      const storeSettings=document.getElementById("view-settings");
      let storeButton=storeNav?.querySelector('[data-tab="shop"]');
      if(storeNav&&!storeButton){
        storeButton=document.createElement("button");storeButton.className="navitem store-navitem";storeButton.type="button";storeButton.dataset.tab="shop";
        storeButton.innerHTML='<i aria-hidden="true">◈</i><span class="nav-label">Магазин</span>';
        const settingsButton=storeNav.querySelector('[data-tab="settings"]');
        storeNav.insertBefore(storeButton,settingsButton||null);
      }
      if(storeNav&&storeSettings&&!document.getElementById("view-shop")){
        const storeView=document.createElement("section");storeView.id="view-shop";storeView.className="view";storeView.hidden=true;
        storeView.innerHTML='<div class="eyebrow">VORTEX ECONOMY</div><div class="section-title"><h2>МАГАЗИН</h2><span>КОСМЕТИКА И КОЛЛЕКЦИЯ</span></div>';
        storeSettings.parentNode.insertBefore(storeView,storeSettings);
        const dailyCard=document.getElementById("vortex-daily-accordion");
        const historyCard=document.getElementById("vortex-history-accordion");
        const panel=document.getElementById("vortex-store-panel");
        if(dailyCard)storeView.append(dailyCard);
        if(panel)storeView.append(panel);
        if(historyCard)storeView.append(historyCard);
      }
      // Daily tasks and coin history are independent, collapsed panels below the shop.
      document.querySelectorAll(".vortex-accordion-card").forEach((card) => {
        const head=card.querySelector(".vortex-daily-tasks-head");
        const content=head?.nextElementSibling;
        if(!head||!content)return;
        const toggle=document.createElement("button");
        toggle.type="button";toggle.className="vortex-accordion-toggle";
        toggle.innerHTML=head.innerHTML+'<span class="vortex-accordion-chevron" aria-hidden="true">⌄</span>';
        toggle.setAttribute("aria-expanded","false");
        head.replaceWith(toggle);
        content.classList.add("vortex-accordion-content");
        content.hidden=true;
        toggle.addEventListener("click",()=>{
          const open=toggle.getAttribute("aria-expanded")==="true";
          toggle.setAttribute("aria-expanded",String(!open));
          content.hidden=open;
          card.classList.toggle("is-open",!open);
        });
      });
      navButtons = [...document.querySelectorAll("[data-tab]")];
      const validTabs = navButtons.map(button => button.dataset.tab);
      let savedTab = "profile";
      try {
        const candidate = localStorage.getItem("vortex-active-tab");
        if (validTabs.includes(candidate)) savedTab = candidate;
      } catch (_) {}
      activeNavIndex = Math.max(0, validTabs.indexOf(savedTab));
      navButtons.forEach((button, index) => {
        button.removeAttribute("title");
        const textNodes=[...button.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE&&node.textContent.trim());
        if(textNodes.length&&!button.querySelector(".nav-label")){
          const label=document.createElement("span");label.className="nav-label";label.textContent=textNodes.map(node=>node.textContent.trim()).join(" ");
          textNodes.forEach(node=>node.remove());button.append(label);
        }
        let navHoldTimer=null;
        const showNavTip=()=>{button.dataset.navTip=button.querySelector(".nav-label")?.textContent||"";};
        const clearNavTip=()=>{if(navHoldTimer)clearTimeout(navHoldTimer);navHoldTimer=null;delete button.dataset.navTip;};
        button.addEventListener("pointerdown",()=>{clearNavTip();navHoldTimer=setTimeout(showNavTip,550);});
        ["pointerup","pointercancel","pointerleave","blur"].forEach(eventName=>button.addEventListener(eventName,clearNavTip));
        const active = index === activeNavIndex;
        button.classList.toggle("active", active);
        const view = $("view-" + button.dataset.tab);
        if (view) view.hidden = !active;
      });
      function syncNavIndicator(index = activeNavIndex) {
        activeNavIndex = index;
        const button = navButtons[index];
        if (!button) return;
        const navRect = nav.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();
        const offset = buttonRect.left - navRect.left - nav.clientLeft - 8;
        nav.style.setProperty("--indicator-offset", offset + "px");
        nav.style.setProperty("--indicator-width", buttonRect.width + "px");
      }

      let vortexStoreItems = [];
      let vortexStoreMode = "shop";
      const vortexStoreCategories = new Set();
      const vortexStoreRarities = new Set();
      const vortexSkinCategories = new Set(["frame","background","name_color","badge","victory_effect"]);
      const rarityNames = {common:"ОБЫЧНЫЙ",rare:"РЕДКИЙ",epic:"ЭПИЧЕСКИЙ",legendary:"ЛЕГЕНДАРНЫЙ"};
      const categoryNames = {title:"ТИТУЛ",frame:"РАМКА",background:"ФОН ПРОФИЛЯ",name_color:"ЦВЕТ НИКА",badge:"ЗНАЧОК",victory_effect:"ЭФФЕКТ ПОБЕДЫ",nickname_change:"СМЕНА НИКА",clan_tag_change:"СМЕНА ТЕГА"};
      async function loadVortexStore() {
        const list=$("vortex-store-list"), note=$("vortex-store-note");
        if(!list)return;
        list.textContent="Загружаем витрину…";
        try {
          const data=await api(vortexStoreMode==="shop"?"/api/v1/coins/shop":"/api/v1/coins/collection");
          if(data.balance!==undefined)updateVortexCoins(Number(data.balance));
          $("store-balance").textContent=Number(data.balance ?? vortexCoinBalance ?? 0).toLocaleString("ru-RU");
          vortexStoreItems=data.items||[];
          renderVortexStore();
          loadVortexDailyTasks();
          loadVortexCoinHistory();
          if(note)note.textContent=vortexStoreMode==="shop"?"Покупки навсегда остаются в коллекции аккаунта.":"Серым отмечены предметы, которые ещё можно открыть.";
        } catch(error) {list.textContent="Не удалось загрузить раздел: "+formatApiError(error);}
      }

      async function loadVortexCoinHistory(){
        const list=$("vortex-coin-history-list");if(!list)return;
        const labels={
          match_win:"Победа в матче",match_loss:"Поражение в матче",
          daily_login:"Ежедневный вход",daily_task:"Ежедневное задание",
          shop_purchase:"Покупка в магазине",season_reward:"Сезонная награда",
          admin_adjust:"Корректировка администратора"
        };
        try{
          const data=await api("/api/v1/coins/me");
          if(data.balance!==undefined){
            updateVortexCoins(Number(data.balance));
            $("store-balance").textContent=Number(data.balance).toLocaleString("ru-RU");
          }
          list.replaceChildren();
          (data.transactions||[]).forEach(tx=>{
            const row=document.createElement("div");row.className="vortex-coin-history-row";
            const copy=document.createElement("div");copy.className="vortex-coin-history-copy";
            const title=document.createElement("strong");
            const reason=String(tx.reason||"");
            title.textContent=reason.startsWith("admin_adjustment:")?"Администратор: "+reason.slice("admin_adjustment:".length).trim():
              reason.startsWith("daily_task:")?"Задание: "+reason.slice("daily_task:".length).replaceAll("_"," "):
              reason==="shop_purchase"?"Покупка: "+(tx.reference_value||"предмет"):
              labels[reason]||reason.replaceAll("_"," ")||"Операция";
            const meta=document.createElement("small");meta.textContent=String(tx.created_at||"").slice(0,16)+(tx.balance_after!==undefined?" · баланс "+Number(tx.balance_after).toLocaleString("ru-RU"):"");
            copy.append(title,meta);
            const amount=document.createElement("b");const value=Number(tx.amount||0);
            amount.className=value<0?"debit":"credit";
            amount.textContent=(value>0?"+":"")+value.toLocaleString("ru-RU")+" ◈";
            row.append(copy,amount);list.append(row);
          });
          if(!data.transactions?.length)list.textContent="Операций пока нет.";
        }catch(error){list.textContent="Не удалось загрузить историю: "+formatApiError(error);}
      }

      async function loadVortexDailyTasks(){
        const list=$("vortex-daily-tasks-list");if(!list)return;
        try{
          const data=await api("/api/v1/coins/tasks");
          list.replaceChildren();
          (data.tasks||[]).forEach(task=>{
            const card=document.createElement("div");card.className="vortex-daily-task";
            const top=document.createElement("div");top.className="vortex-daily-task-top";
            const title=document.createElement("strong");title.textContent=task.title;
            const reward=document.createElement("small");reward.textContent="+"+task.reward+" ◈";top.append(title,reward);
            const track=document.createElement("div");track.className="vortex-daily-task-track";
            const fill=document.createElement("i");fill.style.width=Math.min(100,task.progress/task.goal*100)+"%";track.append(fill);
            const bottom=document.createElement("div");bottom.className="vortex-daily-task-bottom";
            const progress=document.createElement("span");progress.textContent=task.progress+"/"+task.goal;
            const claim=document.createElement("button");claim.type="button";
            claim.textContent=task.claimed?"ПОЛУЧЕНО":task.completed?"ЗАБРАТЬ":"В ПРОЦЕССЕ";
            claim.disabled=!task.completed||task.claimed;
            if(task.completed&&!task.claimed)claim.addEventListener("click",async()=>{
              claim.disabled=true;claim.textContent="…";
              try{
                const result=await api("/api/v1/coins/tasks/"+encodeURIComponent(task.key)+"/claim",{method:"POST"});
                updateVortexCoins(Number(result.balance||0));
                $("store-balance").textContent=Number(result.balance||0).toLocaleString("ru-RU");
                await loadVortexDailyTasks();
                await loadVortexCoinHistory();
              }catch(error){claim.disabled=false;claim.textContent="ЗАБРАТЬ";$("vortex-store-note").textContent=formatApiError(error);}
            });
            bottom.append(progress,claim);card.append(top,track,bottom);list.append(card);
          });
          if(!data.tasks?.length)list.textContent="Заданий пока нет.";
        }catch(error){list.textContent="Не удалось загрузить задания: "+formatApiError(error);}
      }

      function renderVortexStore() {
        const list=$("vortex-store-list");if(!list)return;
        list.replaceChildren();
        const categoriesMatch = item => {
          if(!vortexStoreCategories.size)return true;
          for(const category of vortexStoreCategories){
            if(category==="skins" && vortexSkinCategories.has(item.category))return true;
            if(category===item.category)return true;
          }
          return false;
        };
        let visible=vortexStoreItems.filter(item=>categoriesMatch(item)&&(vortexStoreMode!=="purchased"||!!Number(item.owned))&&(!vortexStoreRarities.size||vortexStoreRarities.has(item.rarity)));
        if($("store-applied-only")?.getAttribute("aria-pressed")==="true")visible=visible.filter(item=>!!Number(item.equipped));
        const sort=window.vortexStorePriceSort||"default";
        if(sort==="price-desc")visible=[...visible].sort((a,b)=>Number(b.price||0)-Number(a.price||0));
        else if(sort==="price-asc")visible=[...visible].sort((a,b)=>Number(a.price||0)-Number(b.price||0));
        else if(vortexStoreRarities.size){
          const rarityOrder={common:0,rare:1,epic:2,legendary:3};
          visible=visible.map((item,index)=>({item,index})).sort((a,b)=>(rarityOrder[a.item.rarity]??99)-(rarityOrder[b.item.rarity]??99)||a.index-b.index).map(entry=>entry.item);
        }
        if(!visible.length){list.textContent="В этой категории пока нет предметов.";return;}
        visible.forEach(item=>{
          const owned=!!Number(item.owned),equipped=!!Number(item.equipped);
          const card=document.createElement("article");card.className="vortex-store-item rarity-"+item.rarity+(vortexStoreMode==="collection"&&!owned?" vortex-store-locked":"");
          const top=document.createElement("div");top.className="vortex-store-item-top";
          const icon=document.createElement("span");icon.className="vortex-store-icon";icon.textContent=item.icon||"✦";
          const rarity=document.createElement("small");rarity.className="vortex-store-rarity";rarity.textContent=rarityNames[item.rarity]||"ОБЫЧНЫЙ";top.append(icon,rarity);
          const name=document.createElement("strong");name.textContent=item.name;
          const desc=document.createElement("p");desc.textContent=(categoryNames[item.category]||"ПРЕДМЕТ")+" · "+(item.description||"Косметический предмет.");
          const price=document.createElement("div");price.className="vortex-store-price";
          const priceValue=document.createElement("span");priceValue.textContent=Number(item.price)===0?"БЕСПЛАТНО":Number(item.price).toLocaleString("ru-RU")+" ◈";
          const status=document.createElement("small");
          if(owned){priceValue.textContent=equipped?"НАДЕТО":"КУПЛЕНО";status.textContent="";price.classList.add("vortex-store-owned");}
          else if(vortexStoreMode==="collection")status.textContent="ЗАКРЫТО";
          else if(item.featured_until){const days=Math.max(0,Math.ceil((Date.parse(item.featured_until+"T00:00:00")-Date.now())/86400000));status.textContent="ЕЩЁ "+days+" ДН.";}
          else status.textContent="VORTEX COINS";
          price.append(priceValue,status);
          const action=document.createElement("button");action.type="button";action.className="vortex-store-action";
          if(owned && item.category==="nickname_change"){action.textContent="ИЗМЕНИТЬ НИК";action.addEventListener("click",()=>useVortexRenameToken(action));}
          else if(owned && item.category==="clan_tag_change"){action.textContent="ИЗМЕНИТЬ ТЕГ";action.addEventListener("click",()=>useVortexClanTagToken(action));}
          else if(owned){action.textContent=equipped?"СНЯТЬ":"НАДЕТЬ";action.classList.toggle("equipped",equipped);action.addEventListener("click",()=>equipped?unequipVortexItem(item.item_id,action):equipVortexItem(item.item_id,action));}
          else if(vortexStoreMode==="collection"){action.textContent="ЗАКРЫТО";action.disabled=true;}
          else {const balance=Number(vortexCoinBalance||0);const deficit=Math.max(0,Number(item.price)-balance);action.textContent=deficit?"НЕ ХВАТАЕТ "+deficit.toLocaleString("ru-RU"):"КУПИТЬ";action.disabled=deficit>0;action.addEventListener("click",()=>buyVortexItem(item,action));}
          if(item.category==="background"){
            const preview=document.createElement("button");preview.type="button";preview.className="vortex-store-preview";preview.textContent="ПРЕДПРОСМОТР";preview.addEventListener("click",()=>previewVortexBackground(item.item_id));
            const actions=document.createElement("div");actions.className="vortex-store-actions";actions.append(preview,action);card.append(top,name,desc,price,actions);
          }else {const actions=document.createElement("div");actions.className="vortex-store-actions";actions.append(action);card.append(top,name,desc,price,actions);}
          list.append(card);
        });
      }
      function showVortexPurchaseWindow(state,title,message) {
        let overlay=document.getElementById("vortex-purchase-overlay");
        if(!overlay){
          const style=document.createElement("style");style.id="vortex-purchase-window-style";
          style.textContent=`
            #vortex-purchase-overlay{position:fixed;z-index:10050;inset:0;display:grid;place-items:center;padding:22px;background:rgba(7,5,16,.78);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);opacity:0;animation:vortex-purchase-in .2s ease forwards}
            #vortex-purchase-overlay .vortex-purchase-card{width:min(100%,330px);padding:26px 22px 22px;border:1px solid rgba(164,128,224,.42);border-radius:22px;background:linear-gradient(145deg,rgba(42,34,66,.98),rgba(20,17,34,.99));box-shadow:0 18px 70px rgba(0,0,0,.55),0 0 35px rgba(130,88,210,.17);text-align:center}
            #vortex-purchase-overlay .vortex-purchase-spinner{display:block!important;box-sizing:border-box!important;width:48px!important;height:48px!important;min-width:48px!important;min-height:48px!important;margin:0 auto 17px!important;border:4px solid transparent!important;border-radius:50%!important;background:linear-gradient(rgba(27,22,43,.98),rgba(27,22,43,.98)) padding-box,conic-gradient(from 0deg,#e1d0ff 0deg,#b68bea 75deg,#8960ca 155deg,#65439f 225deg,rgba(177,145,231,.18) 300deg,#e1d0ff 360deg) border-box!important;animation:vortex-purchase-spin 1.15s linear infinite!important;will-change:transform!important;transform-origin:50% 50%!important;}
            #vortex-purchase-overlay .vortex-purchase-mark{width:46px;height:46px;margin:0 auto 17px;display:grid;place-items:center;border-radius:50%;background:rgba(77,205,151,.13);border:1px solid rgba(77,205,151,.45);color:#72e0ae;font-size:25px;font-weight:900}
            #vortex-purchase-overlay .vortex-purchase-title{margin:0 0 8px;color:#f1eaff;font-size:15px;font-weight:900;letter-spacing:.06em}
            #vortex-purchase-overlay .vortex-purchase-message{margin:0;color:#aaa1c1;font-size:11px;line-height:1.55;overflow-wrap:anywhere}
            #vortex-purchase-overlay .vortex-purchase-close{display:block;width:100%;height:40px;margin-top:19px;border:1px solid rgba(169,137,224,.4);border-radius:12px;background:rgba(126,91,185,.2);color:#eee4ff;font:800 10px Inter,sans-serif;letter-spacing:.08em}
            @keyframes vortex-purchase-spin{to{transform:rotate(360deg)}}@keyframes vortex-purchase-in{to{opacity:1}}
            @media(prefers-reduced-motion:reduce){#vortex-purchase-overlay{animation:none;opacity:1}}
          `;document.head.append(style);
          overlay=document.createElement("div");overlay.id="vortex-purchase-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
          const card=document.createElement("section");card.className="vortex-purchase-card";
          const visual=document.createElement("div");visual.className="vortex-purchase-spinner";
          const heading=document.createElement("h2");heading.className="vortex-purchase-title";
          const detail=document.createElement("p");detail.className="vortex-purchase-message";
          const close=document.createElement("button");close.type="button";close.className="vortex-purchase-close";close.textContent="ЗАКРЫТЬ";close.hidden=true;
          close.addEventListener("click",()=>overlay.remove());
          card.append(visual,heading,detail,close);overlay.append(card);document.body.append(overlay);
        }
        const visual=overlay.querySelector(".vortex-purchase-spinner,.vortex-purchase-mark");
        if(visual)visual.remove();
        const card=overlay.querySelector(".vortex-purchase-card");
        const mark=document.createElement("div");
        if(state==="loading"){mark.className="vortex-purchase-spinner";}
        else{mark.className="vortex-purchase-mark";mark.textContent=state==="success"?"✓":"!";}
        card.prepend(mark);
        overlay.querySelector(".vortex-purchase-title").textContent=title;
        overlay.querySelector(".vortex-purchase-message").textContent=message;
        const close=overlay.querySelector(".vortex-purchase-close");
        close.hidden=state==="loading";
        return overlay;
      }
      async function buyVortexItem(item,button) {
        if(!confirm("Купить «"+item.name+"» за "+Number(item.price).toLocaleString("ru-RU")+" Vortex Coins?"))return;
        button.disabled=true;button.textContent="ПОКУПКА…";
        showVortexPurchaseWindow("loading","ОФОРМЛЯЕМ ПОКУПКУ","Проверяем оплату и добавляем предмет в твою коллекцию…");
        try{
          const result=await api("/api/v1/coins/shop/buy",{method:"POST",body:{item_id:item.item_id}});
          updateVortexCoins(Number(result.balance||0));
          $("vortex-store-note").textContent="Предмет добавлен в коллекцию.";
          showVortexPurchaseWindow("success","ПОКУПКА УСПЕШНА","«"+item.name+"» добавлен в твою коллекцию.");
          loadVortexStore().catch(()=>{});
        }catch(error){
          const message=String(error.message||"");
          const friendly=message.includes("NOT_ENOUGH_COINS")?"Недостаточно Vortex Coins для покупки.":
            message.includes("SHOP_ITEM_ALREADY_OWNED")?"Этот предмет уже находится в твоей коллекции.":
            message.includes("SHOP_ITEM_NOT_FOUND")?"Предмет больше недоступен в магазине.":
            formatApiError(error);
          $("vortex-store-note").textContent=friendly;button.disabled=false;button.textContent="КУПИТЬ";
          showVortexPurchaseWindow("error","НЕ УДАЛОСЬ КУПИТЬ",friendly);
        }
      }

      async function useVortexRenameToken(button){
        const nickname=prompt("Введи новый игровой ник (2–12 символов, латиница и цифры):");
        if(nickname===null)return;
        button.disabled=true;
        try{const result=await api("/api/v1/coins/use/nickname",{method:"POST",body:{nickname}});
          $("vortex-store-note").textContent="Игровой ник изменён: "+result.nickname;
          await loadProfile();await loadVortexStore();
        }catch(error){$("vortex-store-note").textContent=formatApiError(error);button.disabled=false;}
      }
      async function useVortexClanTagToken(button){
        const tag=prompt("Введи новый клановый тег (2–6 латинских букв или цифр):");
        if(tag===null)return;
        button.disabled=true;
        try{const result=await api("/api/v1/coins/use/clan-tag",{method:"POST",body:{tag}});
          $("vortex-store-note").textContent="Клановый тег изменён: ["+result.tag+"]";
          await loadProfile();await loadVortexStore();
        }catch(error){$("vortex-store-note").textContent=formatApiError(error);button.disabled=false;}
      }

      async function equipVortexItem(itemId,button) {
        button.disabled=true;
        try{
          const selected=vortexStoreItems.find(item=>String(item.item_id)===String(itemId));
          if(!selected)throw new Error("Предмет не найден в коллекции. Обнови магазин.");
          const sameTypeEquipped=vortexStoreItems.filter(item=>
            String(item.item_id)!==String(itemId) &&
            item.category===selected.category &&
            !!Number(item.equipped)
          );
          // Clear all legacy duplicates of this type, then equip exactly one selected item.
          for(const previous of sameTypeEquipped){
            await api("/api/v1/coins/unequip",{method:"POST",body:{item_id:previous.item_id}});
          }
          await api("/api/v1/coins/equip",{method:"POST",body:{item_id:itemId}});
          await loadProfile();
          await loadVortexStore();
          $("vortex-store-note").textContent="Предмет надет. Другие предметы этого типа автоматически сняты.";
        }catch(error){$("vortex-store-note").textContent=formatApiError(error);button.disabled=false;await loadVortexStore();}
      }
      async function unequipVortexItem(itemId,button) {
        button.disabled=true;
        try{await api("/api/v1/coins/unequip",{method:"POST",body:{item_id:itemId}});await loadProfile();await loadVortexStore();$("vortex-store-note").textContent="Предмет снят.";}
        catch(error){$("vortex-store-note").textContent=formatApiError(error);button.disabled=false;}
      }
      document.querySelectorAll("[data-store-mode]").forEach(button=>button.addEventListener("click",()=>{
        vortexStoreMode=button.dataset.storeMode;
        document.querySelectorAll("[data-store-mode]").forEach(x=>x.classList.toggle("active",x===button));
        $("store-filters").hidden=false;
        $("store-controls")?.removeAttribute("hidden");
        if(vortexStoreMode==="purchased"){ const applied=$("store-applied-only"); applied.setAttribute("aria-pressed","false"); applied.classList.remove("active"); applied.querySelector("span:first-child").textContent="○"; }
        renderVortexStore();
        loadVortexStore();
      }));
      document.querySelectorAll("[data-store-category]").forEach(button=>button.addEventListener("click",()=>{
        const value=button.dataset.storeCategory;
        if(value==="all")vortexStoreCategories.clear();
        else if(vortexStoreCategories.has(value))vortexStoreCategories.delete(value);
        else vortexStoreCategories.add(value);
        document.querySelectorAll("[data-store-category]").forEach(x=>x.classList.toggle("active",x.dataset.storeCategory==="all"?!vortexStoreCategories.size:vortexStoreCategories.has(x.dataset.storeCategory)));
        renderVortexStore();
      }));
      document.querySelectorAll("[data-store-rarity]").forEach(button=>button.addEventListener("click",()=>{
        const value=button.dataset.storeRarity;
        if(value==="all")vortexStoreRarities.clear();
        else if(vortexStoreRarities.has(value))vortexStoreRarities.delete(value);
        else vortexStoreRarities.add(value);
        document.querySelectorAll("[data-store-rarity]").forEach(x=>x.classList.toggle("active",x.dataset.storeRarity==="all"?!vortexStoreRarities.size:vortexStoreRarities.has(x.dataset.storeRarity)));
        renderVortexStore();
      }));
      document.querySelectorAll("[data-store-price]").forEach(button=>button.addEventListener("click",()=>{
        const value=button.dataset.storePrice;
        document.querySelectorAll("[data-store-price]").forEach(x=>x.classList.toggle("active",x===button));
        window.vortexStorePriceSort=value;
        renderVortexStore();
      }));
      $("store-applied-only")?.addEventListener("click",()=>{
        const button=$("store-applied-only");
        const enabled=button.getAttribute("aria-pressed")!=="true";
        button.setAttribute("aria-pressed",enabled?"true":"false");
        button.classList.toggle("active",enabled);
        button.querySelector("span:first-child").textContent=enabled?"✓":"○";
        renderVortexStore();
      });
      $("store-sort")?.addEventListener("change",renderVortexStore);

      // Перелистывание основных разделов свайпом/горизонтальным жестом.
      const pageSwipeSurface = document.querySelector(".wrap");
      if (pageSwipeSurface) pageSwipeSurface.style.touchAction = "pan-y";
      let pageSwipeStart = null;
      pageSwipeSurface?.addEventListener("pointerdown", event => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        if (event.target.closest("button,a,input,textarea,select,[contenteditable='true'],[role='dialog'],.modal,.player-profile-modal,[data-no-page-swipe]")) return;
        pageSwipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
      }, { passive: true });
      pageSwipeSurface?.addEventListener("pointerup", event => {
        if (!pageSwipeStart || event.pointerId !== pageSwipeStart.pointerId) return;
        const dx = event.clientX - pageSwipeStart.x;
        const dy = event.clientY - pageSwipeStart.y;
        pageSwipeStart = null;
        if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
        const nextIndex = Math.max(0, Math.min(navButtons.length - 1, activeNavIndex + (dx < 0 ? 1 : -1)));
        if (nextIndex !== activeNavIndex) navButtons[nextIndex]?.click();
      }, { passive: true });
      pageSwipeSurface?.addEventListener("pointercancel", () => { pageSwipeStart = null; }, { passive: true });

      navButtons.forEach((button, index) => {
        button.addEventListener("click", () => {
          // Переключаем содержимое синхронно по нажатию; анимация индикатора идёт отдельно.
          document.querySelectorAll("[data-tab]").forEach(item => item.classList.toggle("active", item === button));
          document.querySelectorAll(".view").forEach(view => view.hidden = view.id !== "view-" + button.dataset.tab);
          try { localStorage.setItem("vortex-active-tab", button.dataset.tab); } catch (_) {}
          if (button.dataset.tab === "matches") {
            showMatchesPage((matchQueueSnapshot || matchOfferSnapshot) ? "lobby" : "home");
            loadMatches();
          }
          if (button.dataset.tab === "rating") { playersHub.hidden = false; playersSubpage.hidden = true; }
          if (button.dataset.tab === "support") loadMySupportReports();
          if (button.dataset.tab === "shop" || button.dataset.tab === "settings") { loadVortexStore(); }
          syncNavIndicator(index);
        });
      });

      if (navButtons[activeNavIndex]?.dataset.tab === "shop") loadVortexStore();
      requestAnimationFrame(() => {
        syncNavIndicator(activeNavIndex);
        requestAnimationFrame(() => nav.classList.add("indicator-ready"));
      });
      window.addEventListener("resize", () => requestAnimationFrame(() => syncNavIndicator()));
      window.addEventListener("orientationchange", () => setTimeout(() => syncNavIndicator(), 120));
      setAvatar(tg?.initDataUnsafe?.user?.photo_url, $("player-name").textContent);
      // Сначала проверяем права и режим доступа, затем загружаем данные.
      bootstrap();
    })();
  
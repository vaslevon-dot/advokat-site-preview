/**
 * Основная клиентская логика юридического сайта
 * - Фильтрация судебных дел по категориям
 * - Автовыбор направления в форме при клике из карточек практик
 * - Drag & Drop прикрепление документов (PDF, JPG, PNG, DOC/DOCX) с проверкой размера
 * - Умное форматирование телефона (+7) с поддержкой ввода @username для Telegram/MAX
 * - Модальные окна (видеообращение, просмотр регалий/документов, политика 152-ФЗ)
 * - Мобильное меню и подсветка активного раздела при прокрутке
 */

(function () {
  'use strict';

  const SITE_CONFIG = {
    // Для боевой отправки заявок и файлов в Telegram / на почту загрузите сайт на хостинг с PHP,
    // заполните токены в send.php и укажите здесь: formEndpoint: 'send.php'
    formEndpoint: '',
    telegramUsername: 'voronov_advokat_demo',
    maxFiles: 5,
    maxTotalBytes: 25 * 1024 * 1024, // 25 МБ
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx']
  };

  /* -----------------------------------------------------------------------
     1. ФИКСИРОВАННАЯ ШАПКА И АКТИВНЫЕ ПУНКТЫ НАВИГАЦИИ
     ----------------------------------------------------------------------- */
  const header = document.getElementById('header');
  const navLinks = Array.from(document.querySelectorAll('.nav__link'));

  function updateHeaderOnScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    if (window.scrollY < 320 && navLinks.length) {
      navLinks.forEach((link) => link.classList.remove('is-active'));
    }
  }

  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  if ('IntersectionObserver' in window && navLinks.length) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));
  }

  /* -----------------------------------------------------------------------
     2. МОБИЛЬНОЕ МЕНЮ (DRAWER)
     ----------------------------------------------------------------------- */
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function setDrawerOpen(isOpen) {
    if (!mobileDrawer || !burgerBtn) return;
    mobileDrawer.classList.toggle('is-open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (burgerBtn && mobileDrawer) {
    burgerBtn.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.contains('is-open');
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('[data-close-drawer], .mobile-drawer__link, .btn').forEach((el) => {
      el.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  /* -----------------------------------------------------------------------
     3. ПЕРЕХОД ИЗ КАРТОЧКИ СПЕЦИАЛИЗАЦИИ В ФОРМУ С ПРЕДВЫБОРОМ ТЕМЫ
     ----------------------------------------------------------------------- */
  const topicSelect = document.getElementById('clientTopic');
  const nameInput = document.getElementById('clientName');

  document.querySelectorAll('[data-select-topic]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetTopic = trigger.getAttribute('data-select-topic');
      if (topicSelect && targetTopic) {
        Array.from(topicSelect.options).forEach((opt) => {
          if (opt.value === targetTopic) {
            topicSelect.value = targetTopic;
          }
        });
      }
      setTimeout(() => {
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 450);
    });
  });

  /* -----------------------------------------------------------------------
     4. ФИЛЬТРАЦИЯ СУДЕБНЫХ КЕЙСОВ ПО КАТЕГОРИЯМ (Раздел 04)
     ----------------------------------------------------------------------- */
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');

      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      caseCards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        const visible = filter === 'all' || cat === filter;
        card.hidden = !visible;
      });
    });
  });

  /* -----------------------------------------------------------------------
     5. УМНОЕ ПОЛЕ КОНТАКТА (ТЕЛЕФОН +7 ИЛИ @USERNAME В МЕССЕНДЖЕРЕ)
     ----------------------------------------------------------------------- */
  const contactInput = document.getElementById('clientContact');
  const channelRadios = Array.from(document.querySelectorAll('input[name="channel"]'));

  function formatRussianPhone(raw) {
    let digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits[0] === '9') digits = '7' + digits;
    if (digits[0] !== '7') return '+' + digits.slice(0, 15);

    digits = digits.slice(0, 11);
    let formatted = '+7';
    if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
    if (digits.length >= 5) formatted += ') ' + digits.slice(4, 7);
    if (digits.length >= 8) formatted += '-' + digits.slice(7, 9);
    if (digits.length >= 10) formatted += '-' + digits.slice(9, 11);
    return formatted;
  }

  if (contactInput) {
    contactInput.addEventListener('input', () => {
      const val = contactInput.value.trim();
      // Если пользователь вводит @никнейм или буквы для Telegram/MAX — не мешаем маской телефона
      if (val.startsWith('@') || /[a-zA-Zа-яА-Я]/.test(val)) {
        return;
      }
      if (/^[+\d\s()-]+$/.test(val)) {
        contactInput.value = formatRussianPhone(val);
      }
    });
  }

  channelRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!contactInput) return;
      if (radio.value === 'Telegram' || radio.value === 'MAX') {
        contactInput.placeholder = '+7 (___) ___-__-__ или @username';
      } else {
        contactInput.placeholder = '+7 (___) ___-__-__';
      }
    });
  });

  /* -----------------------------------------------------------------------
     6. DRAG & DROP ЗАГРУЗКА ДОКУМЕНТОВ (П. 14 ОПРОСНИКА)
     ----------------------------------------------------------------------- */
  const dropzone = document.getElementById('fileDropzone');
  const fileInput = document.getElementById('clientFiles');
  const fileListEl = document.getElementById('fileList');
  const fileErrorEl = document.getElementById('fileError');
  let selectedFiles = [];

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' КБ';
    return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
  }

  function syncInputFiles() {
    if (!fileInput || typeof DataTransfer === 'undefined') return;
    const dt = new DataTransfer();
    selectedFiles.forEach((f) => dt.items.add(f));
    fileInput.files = dt.files;
  }

  function renderFileList() {
    if (!fileListEl) return;
    fileListEl.innerHTML = '';

    selectedFiles.forEach((file, index) => {
      const li = document.createElement('li');
      li.className = 'file-item';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'file-item__name';
      nameSpan.textContent = file.name;

      const metaDiv = document.createElement('div');
      metaDiv.className = 'file-item__meta';

      const sizeSpan = document.createElement('span');
      sizeSpan.textContent = formatBytes(file.size);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'file-item__remove';
      removeBtn.setAttribute('aria-label', 'Удалить файл ' + file.name);
      removeBtn.innerHTML = '&times;';
      removeBtn.addEventListener('click', () => {
        selectedFiles.splice(index, 1);
        if (fileErrorEl) fileErrorEl.textContent = '';
        syncInputFiles();
        renderFileList();
      });

      metaDiv.appendChild(sizeSpan);
      metaDiv.appendChild(removeBtn);
      li.appendChild(nameSpan);
      li.appendChild(metaDiv);
      fileListEl.appendChild(li);
    });
  }

  function addFiles(incomingList) {
    if (!incomingList || !incomingList.length) return;
    if (fileErrorEl) fileErrorEl.textContent = '';

    const incoming = Array.from(incomingList);

    for (const file of incoming) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!SITE_CONFIG.allowedExtensions.includes(ext)) {
        if (fileErrorEl) {
          fileErrorEl.textContent = 'Допустимые форматы документов: PDF, JPG, PNG, WEBP, DOC, DOCX.';
        }
        continue;
      }

      if (selectedFiles.length >= SITE_CONFIG.maxFiles) {
        if (fileErrorEl) {
          fileErrorEl.textContent = 'Можно прикрепить не более ' + SITE_CONFIG.maxFiles + ' файлов к одному обращению.';
        }
        break;
      }

      const duplicate = selectedFiles.some((f) => f.name === file.name && f.size === file.size);
      if (duplicate) continue;

      const currentTotal = selectedFiles.reduce((sum, f) => sum + f.size, 0);
      if (currentTotal + file.size > SITE_CONFIG.maxTotalBytes) {
        if (fileErrorEl) {
          fileErrorEl.textContent = 'Суммарный объём файлов превышает 25 МБ.';
        }
        break;
      }

      selectedFiles.push(file);
    }

    syncInputFiles();
    renderFileList();
  }

  if (fileInput && dropzone) {
    fileInput.addEventListener('change', () => {
      addFiles(fileInput.files);
    });

    ['dragenter', 'dragover'].forEach((evtName) => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evtName) => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        addFiles(e.dataTransfer.files);
      }
    });
  }

  /* -----------------------------------------------------------------------
     7. ВАЛИДАЦИЯ И ОТПРАВКА ФОРМЫ ОБРАЩЕНИЯ
     ----------------------------------------------------------------------- */
  const consultForm = document.getElementById('consultForm');
  const formSuccess = document.getElementById('formSuccess');
  const formSuccessSummary = document.getElementById('formSuccessSummary');
  const resetFormBtn = document.getElementById('resetFormBtn');
  const submitBtn = document.getElementById('submitBtn');

  if (consultForm) {
    consultForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nameErr = document.getElementById('nameError');
      const contactErr = document.getElementById('contactError');
      const consentErr = document.getElementById('consentError');
      const consentBox = document.getElementById('clientConsent');
      const messageInput = document.getElementById('clientMessage');

      if (nameErr) nameErr.textContent = '';
      if (contactErr) contactErr.textContent = '';
      if (consentErr) consentErr.textContent = '';

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const contactVal = contactInput ? contactInput.value.trim() : '';
      const topicVal = topicSelect ? topicSelect.value : '';
      const channelEl = document.querySelector('input[name="channel"]:checked');
      const channelVal = channelEl ? channelEl.value : 'Звонок';

      let hasError = false;

      if (nameVal.length < 2) {
        if (nameErr) nameErr.textContent = 'Укажите, пожалуйста, как к вам обращаться.';
        hasError = true;
      }

      const digitsCount = contactVal.replace(/\D/g, '').length;
      const isHandle = contactVal.startsWith('@') && contactVal.length >= 4;
      if (digitsCount < 10 && !isHandle) {
        if (contactErr) contactErr.textContent = 'Укажите корректный номер телефона или @username в мессенджере.';
        hasError = true;
      }

      if (consentBox && !consentBox.checked) {
        if (consentErr) consentErr.textContent = 'Необходимо подтвердить согласие на обработку обращения.';
        hasError = true;
      }

      if (hasError) return;

      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Передача защищённого обращения...</span>';
      }

      try {
        if (SITE_CONFIG.formEndpoint) {
          const formData = new FormData(consultForm);
          const response = await fetch(SITE_CONFIG.formEndpoint, {
            method: 'POST',
            body: formData
          });
          if (!response.ok) {
            throw new Error('Ошибка сервера при отправке');
          }
        } else {
          // Автономный режим прототипа (имитация сетевой задержки)
          await new Promise((resolve) => setTimeout(resolve, 450));
        }

        const filesNote = selectedFiles.length
          ? ' Прикреплено файлов: ' + selectedFiles.length + ' (' + selectedFiles.map((f) => f.name).join(', ') + ').'
          : '';

        if (formSuccessSummary) {
          formSuccessSummary.textContent =
            nameVal +
            ', ваш запрос по теме «' +
            topicVal +
            '» принят. Адвокат свяжется с вами выбранным способом (' +
            channelVal +
            ': ' +
            contactVal +
            ').' +
            filesNote;
        }

        const tgBtn = document.getElementById('continueTelegramBtn');
        if (tgBtn && SITE_CONFIG.telegramUsername) {
          const draft = encodeURIComponent(
            'Здравствуйте! Оставил(а) обращение на сайте. Имя: ' +
              nameVal +
              '. Тема: ' +
              topicVal +
              (messageInput && messageInput.value.trim() ? '. Кратко: ' + messageInput.value.trim() : '')
          );
          tgBtn.href = 'https://t.me/' + SITE_CONFIG.telegramUsername + '?text=' + draft;
        }

        consultForm.hidden = true;
        if (formSuccess) formSuccess.hidden = false;
      } catch (err) {
        if (fileErrorEl) {
          fileErrorEl.textContent = 'Не удалось отправить форму автоматически. Пожалуйста, свяжитесь по телефону или в Telegram.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHTML;
        }
      }
    });
  }

  if (resetFormBtn && consultForm && formSuccess) {
    resetFormBtn.addEventListener('click', () => {
      consultForm.reset();
      selectedFiles = [];
      syncInputFiles();
      renderFileList();
      formSuccess.hidden = true;
      consultForm.hidden = false;
    });
  }

  /* -----------------------------------------------------------------------
     8. МОДАЛЬНЫЕ ОКНА (ВИДЕООБРАЩЕНИЕ, ДОКУМЕНТЫ/РЕГАЛИИ, ПОЛИТИКА 152-ФЗ)
     ----------------------------------------------------------------------- */
  const DOC_PREVIEWS = {
    'id-card': {
      tag: 'Минюст Российской Федерации',
      title: 'Удостоверение адвоката',
      header: 'Главное управление Министерства юстиции РФ по г. Москве',
      main: 'Воронов Алексей Дмитриевич — регистрационный № 77/14829 в реестре адвокатов г. Москвы',
      body: 'Статус адвоката действующий. Форма адвокатского образования: Адвокатский кабинет (учреждён в соответствии со ст. 21 ФЗ № 63-ФЗ). Проверить статус любого адвоката можно в открытом государственном реестре Минюста РФ.',
      note: 'В рабочей версии сюда подставляется скан или фотография реального удостоверения клиента (п. 16 опросника).'
    },
    diploma: {
      tag: 'Высшее юридическое образование',
      title: 'Диплом МГУ им. М. В. Ломоносова',
      header: 'Московский государственный университет имени М. В. Ломоносова • 2009 г.',
      main: 'Диплом с отличием • Квалификация «Юрист» по специальности «Юриспруденция»',
      body: 'Специализация по уголовному процессу и гражданско-правовым дисциплинам. Ежегодное прохождение программ повышения квалификации Федеральной палаты адвокатов РФ.',
      note: 'В рабочей версии сюда помещается скан диплома о высшем юридическом образовании / учёной степени (п. 10 и п. 16 опросника).'
    },
    award: {
      tag: 'Профессиональное признание',
      title: 'Почётная грамота Адвокатской палаты г. Москвы',
      header: 'Совет Адвокатской палаты города Москвы',
      main: '«За высокое профессиональное мастерство при защите прав, свобод и законных интересов доверителей»',
      body: 'Отмечен решением Совета палаты за принципиальную процессуальную позицию и успешную защиту по сложным экономическим и арбитражным делам.',
      note: 'В рабочей версии сюда добавляются сканы наград палаты, благодарственных писем бизнеса и грамот (п. 10 и п. 16 опросника).'
    },
    insurance: {
      tag: 'Финансовая гарантия для доверителя',
      title: 'Полис страхования профессиональной ответственности',
      header: 'Страхование риска профессиональной имущественной ответственности адвоката',
      main: 'Страховая сумма покрытия: 15 000 000 (пятнадцать миллионов) рублей',
      body: 'Дополнительная финансовая гарантия добросовестного исполнения обязательств по соглашениям об оказании юридической помощи (ст. 19 ФЗ № 63-ФЗ).',
      note: 'При наличии страховки у клиента сюда загружается титульный лист действующего полиса (п. 10 опросника).'
    }
  };

  let activeModal = null;
  let lastFocusedEl = null;

  function openModal(modalEl) {
    if (!modalEl) return;
    lastFocusedEl = document.activeElement;
    modalEl.hidden = false;
    activeModal = modalEl;
    document.body.style.overflow = 'hidden';
    const closeBtn = modalEl.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!activeModal) return;
    activeModal.hidden = true;
    document.body.style.overflow = '';
    const toRestore = lastFocusedEl;
    activeModal = null;
    if (toRestore && typeof toRestore.focus === 'function') {
      toRestore.focus();
    }
  }

  const videoModal = document.getElementById('videoModal');
  const docModal = document.getElementById('docModal');
  const privacyModal = document.getElementById('privacyModal');

  const openVideoBtn = document.getElementById('openVideoModal');
  if (openVideoBtn) {
    openVideoBtn.addEventListener('click', () => openModal(videoModal));
  }

  ['openPrivacyModal', 'openPrivacyFooter'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => openModal(privacyModal));
  });

  document.querySelectorAll('.doc-card[data-doc]').forEach((card) => {
    card.addEventListener('click', () => {
      const key = card.getAttribute('data-doc');
      const item = DOC_PREVIEWS[key];
      if (!item || !docModal) return;

      const tagEl = document.getElementById('docModalTag');
      const titleEl = document.getElementById('docModalTitle');
      const bodyEl = document.getElementById('docModalBody');

      if (tagEl) tagEl.textContent = item.tag;
      if (titleEl) titleEl.textContent = item.title;
      if (bodyEl) {
        bodyEl.innerHTML =
          '<div class="doc-preview__sheet">' +
          '<div class="doc-preview__header">' + item.header + '</div>' +
          '<div class="doc-preview__main">' + item.main + '</div>' +
          '<p>' + item.body + '</p>' +
          '<div class="doc-preview__note">' + item.note + '</div>' +
          '</div>';
      }
      openModal(docModal);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activeModal) closeModal();
      if (mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    }
  });
})();

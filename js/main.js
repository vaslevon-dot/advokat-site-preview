/**
 * Клиентская логика сайта «ВАСИЛЬЕВ — Юридическая практика»
 * - Два отдельных входа («Защита бизнеса» и «Военное право») с синхронной фильтрацией направлений и кейсов
 * - Навигация, мобильное меню, предвыбор направления в форме
 * - Модальное окно архивного выпуска телепередачи «Юридический советник» (РЕН ТВ, 2013)
 * - Валидация формы с обязательной ручной отметкой согласия на обработку персональных данных (152-ФЗ)
 */

(function () {
  'use strict';

  const SITE_CONFIG = {
    formEndpoint: '',
    telegramUsername: 'uristsudRussia'
  };

  /* 1. Шапка и активные пункты меню */
  const header = document.getElementById('header');
  const navLinks = Array.from(document.querySelectorAll('.nav__link'));

  function updateHeaderOnScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 20);
    if (window.scrollY < 280 && navLinks.length) {
      navLinks.forEach((link) => link.classList.remove('is-active'));
    }
  }

  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  if ('IntersectionObserver' in window && navLinks.length) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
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

    sections.forEach((sec) => observer.observe(sec));
  }

  /* 2. Мобильное меню */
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
      setDrawerOpen(!mobileDrawer.classList.contains('is-open'));
    });

    mobileDrawer.querySelectorAll('[data-close-drawer], .mobile-drawer__link, .btn').forEach((el) => {
      el.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  /* 3. Разделение потоков: «Защита бизнеса» / «Военное право» / «Все направления» */
  const trackTabs = Array.from(document.querySelectorAll('.track-tab'));
  const practiceCards = Array.from(document.querySelectorAll('.practice-card[data-segment]'));
  const overviewPanels = Array.from(document.querySelectorAll('.overview-panel[data-overview-group]'));
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));
  const topicSelect = document.getElementById('clientTopic');

  function applyCaseFilter(filter) {
    filterButtons.forEach((btn) => {
      const active = btn.getAttribute('data-filter') === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    caseCards.forEach((card) => {
      const cat = card.getAttribute('data-category');
      card.hidden = !(filter === 'all' || cat === filter);
    });
  }

  function applyTrack(track) {
    trackTabs.forEach((tab) => {
      const active = tab.getAttribute('data-track') === track;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    practiceCards.forEach((card) => {
      const seg = card.getAttribute('data-segment');
      card.hidden = !(track === 'all' || seg === track);
    });

    overviewPanels.forEach((panel) => {
      const grp = panel.getAttribute('data-overview-group');
      panel.hidden = !(track === 'all' || grp === track);
    });

    const overviewSplit = document.getElementById('overviewSplit');
    if (overviewSplit) {
      overviewSplit.style.gridTemplateColumns = track === 'all' ? '' : '1fr';
    }

    // Синхронизируем фильтр кейсов и тему в форме
    applyCaseFilter(track);
    if (track === 'military' && topicSelect) {
      topicSelect.value = 'Защита прав военнослужащих';
    }
  }

  trackTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      applyTrack(tab.getAttribute('data-track') || 'all');
    });
  });

  document.querySelectorAll('[data-entry-track]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetTrack = trigger.getAttribute('data-entry-track') || 'all';
      applyTrack(targetTrack);
    });
  });

  // Если кликнули по якорю конкретной карточки из навигатора — убеждаемся, что она видима
  document.querySelectorAll('.overview-panel a[href^="#dir-"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      const targetEl = document.querySelector(anchor.getAttribute('href'));
      if (targetEl && targetEl.hidden) {
        applyTrack('all');
      }
    });
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyCaseFilter(btn.getAttribute('data-filter') || 'all');
    });
  });

  /* 4. Предвыбор направления в форме из карточки услуги */
  const nameInput = document.getElementById('clientName');

  document.querySelectorAll('[data-select-topic]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetTopic = link.getAttribute('data-select-topic');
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

  /* 5. Умное форматирование телефона (+7) с поддержкой ввода @никнейма */
  const contactInput = document.getElementById('clientContact');
  const channelRadios = Array.from(document.querySelectorAll('input[name="channel"]'));

  function formatRussianPhone(raw) {
    let digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits[0] === '9') digits = '7' + digits;
    if (digits[0] !== '7') return '+' + digits.slice(0, 15);

    digits = digits.slice(0, 11);
    let out = '+7';
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
    if (digits.length >= 8) out += '-' + digits.slice(7, 9);
    if (digits.length >= 10) out += '-' + digits.slice(9, 11);
    return out;
  }

  if (contactInput) {
    contactInput.addEventListener('input', () => {
      const val = contactInput.value.trim();
      if (val.startsWith('@') || /[a-zA-Zа-яА-Я]/.test(val)) return;
      if (/^[+\d\s()-]+$/.test(val)) {
        contactInput.value = formatRussianPhone(val);
      }
    });
  }

  channelRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!contactInput) return;
      contactInput.placeholder =
        radio.value === 'Звонок' ? '+7 (___) ___-__-__' : 'Телефон или никнейм';
    });
  });

  /* 6. Валидация и отправка формы обращения */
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
      const regionInput = document.getElementById('clientRegion');
      const messageInput = document.getElementById('clientMessage');

      if (nameErr) nameErr.textContent = '';
      if (contactErr) contactErr.textContent = '';
      if (consentErr) consentErr.textContent = '';

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const contactVal = contactInput ? contactInput.value.trim() : '';
      const topicVal = topicSelect && topicSelect.value ? topicSelect.value : 'Общий вопрос';
      const regionVal = regionInput ? regionInput.value.trim() : '';
      const msgVal = messageInput ? messageInput.value.trim() : '';
      const channelEl = document.querySelector('input[name="channel"]:checked');
      const channelVal = channelEl ? channelEl.value : 'Telegram';

      let hasError = false;

      if (nameVal.length < 2) {
        if (nameErr) nameErr.textContent = 'Укажите, пожалуйста, как к вам обращаться.';
        hasError = true;
      }

      const digitsCount = contactVal.replace(/\D/g, '').length;
      const isHandle = contactVal.length >= 3 && (contactVal.startsWith('@') || /[a-zA-Z]/.test(contactVal));
      if (digitsCount < 10 && !isHandle) {
        if (contactErr) contactErr.textContent = 'Укажите корректный номер телефона или никнейм.';
        hasError = true;
      }

      if (!consentBox || !consentBox.checked) {
        if (consentErr) consentErr.textContent = 'Для отправки обращения необходимо отметить согласие на обработку персональных данных.';
        hasError = true;
      }

      if (hasError) return;

      const originalHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Отправка обращения...</span>';
      }

      try {
        if (SITE_CONFIG.formEndpoint) {
          const formData = new FormData(consultForm);
          const res = await fetch(SITE_CONFIG.formEndpoint, { method: 'POST', body: formData });
          if (!res.ok) throw new Error('Request failed');
        } else {
          await new Promise((r) => setTimeout(r, 300));
        }

        if (formSuccessSummary) {
          formSuccessSummary.textContent =
            nameVal +
            ', ваше обращение по направлению «' +
            topicVal +
            '»' +
            (regionVal ? ' (' + regionVal + ')' : '') +
            ' зарегистрировано. Способ связи: ' +
            channelVal +
            ' (' +
            contactVal +
            ').';
        }

        const tgBtn = document.getElementById('sendToTelegramBtn');
        if (tgBtn && SITE_CONFIG.telegramUsername) {
          const draft = encodeURIComponent(
            'Здравствуйте, Дмитрий Александрович! Обращение с сайта.\n' +
              'Имя: ' + nameVal + '\n' +
              'Контакт (' + channelVal + '): ' + contactVal + '\n' +
              'Направление: ' + topicVal +
              (regionVal ? '\nРегион: ' + regionVal : '') +
              (msgVal ? '\nСитуация: ' + msgVal : '')
          );
          tgBtn.href = 'https://t.me/' + SITE_CONFIG.telegramUsername + '?text=' + draft;
        }

        consultForm.hidden = true;
        if (formSuccess) formSuccess.hidden = false;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHTML;
        }
      }
    });
  }

  if (resetFormBtn && consultForm && formSuccess) {
    resetFormBtn.addEventListener('click', () => {
      consultForm.reset();
      formSuccess.hidden = true;
      consultForm.hidden = false;
    });
  }

  /* 7. Модальное окно телепередачи «Юридический советник» */
  const broadcastModal = document.getElementById('broadcastModal');
  let lastFocused = null;

  function openModal(modal) {
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!broadcastModal || broadcastModal.hidden) return;
    broadcastModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  ['openBroadcastMedia', 'openBroadcastBtn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => openModal(broadcastModal));
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      if (mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    }
  });
})();

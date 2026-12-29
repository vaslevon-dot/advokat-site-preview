/**
 * Клиентская логика сайта юридической практики (по ответам брифа клиента):
 * - Фиксация шапки и подсветка активного раздела при прокрутке
 * - Мобильное меню
 * - Предвыбор одного из 5 направлений в форме по клику из карточки специализации
 * - Фильтрация кейсов по направлениям (Энергетика, Военное право, Налоги/Субсидиарка/Отмена актов)
 * - Умное форматирование телефона (+7) с поддержкой ввода @username для Telegram и MAX
 * - Отправка лаконичной формы без загрузки файлов (согласно п. 14 брифа)
 */

(function () {
  'use strict';

  const SITE_CONFIG = {
    formEndpoint: ''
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

  /* 3. Переход из карточки направления с предвыбором темы */
  const topicSelect = document.getElementById('clientTopic');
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

  /* 4. Фильтрация кейсов */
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
        card.hidden = !(filter === 'all' || cat === filter);
      });
    });
  });

  /* 5. Умное поле телефона / @username */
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
        radio.value === 'Звонок' ? '+7 (___) ___-__-__' : '+7 (___) ___-__-__ или @username';
    });
  });

  /* 6. Отправка формы */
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

      if (nameErr) nameErr.textContent = '';
      if (contactErr) contactErr.textContent = '';
      if (consentErr) consentErr.textContent = '';

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const contactVal = contactInput ? contactInput.value.trim() : '';
      const topicVal = topicSelect ? topicSelect.value : '';
      const regionVal = regionInput ? regionInput.value.trim() : '';
      const channelEl = document.querySelector('input[name="channel"]:checked');
      const channelVal = channelEl ? channelEl.value : 'Telegram';

      let hasError = false;

      if (nameVal.length < 2) {
        if (nameErr) nameErr.textContent = 'Укажите, пожалуйста, как к вам обращаться.';
        hasError = true;
      }

      const digitsCount = contactVal.replace(/\D/g, '').length;
      const isHandle = contactVal.startsWith('@') && contactVal.length >= 3;
      if (digitsCount < 10 && !isHandle) {
        if (contactErr) contactErr.textContent = 'Укажите номер телефона или @никнейм в Telegram / MAX.';
        hasError = true;
      }

      if (consentBox && !consentBox.checked) {
        if (consentErr) consentErr.textContent = 'Необходимо согласие на обработку данных.';
        hasError = true;
      }

      if (hasError) return;

      const originalHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Отправка запроса...</span>';
      }

      try {
        if (SITE_CONFIG.formEndpoint) {
          const formData = new FormData(consultForm);
          const res = await fetch(SITE_CONFIG.formEndpoint, { method: 'POST', body: formData });
          if (!res.ok) throw new Error('Request failed');
        } else {
          await new Promise((r) => setTimeout(r, 350));
        }

        if (formSuccessSummary) {
          formSuccessSummary.textContent =
            nameVal +
            ', ваш запрос по направлению «' +
            topicVal +
            '»' +
            (regionVal ? ' (регион: ' + regionVal + ')' : '') +
            ' принят. Свяжемся с вами через ' +
            channelVal +
            ' (' +
            contactVal +
            ').';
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

  /* 7. Модальное окно Политики конфиденциальности */
  const privacyModal = document.getElementById('privacyModal');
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
    if (!privacyModal || privacyModal.hidden) return;
    privacyModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  ['openPrivacyModal', 'openPrivacyFooter'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => openModal(privacyModal));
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

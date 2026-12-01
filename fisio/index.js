/* ==========================================================================
   Fisioterapia Exemplo - Lógica do Site (JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // 1. Efeito Scroll no Header
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // 2. Menu Mobile Hambúrguer
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      nav.classList.toggle('active');
      // Transforma o hambúrguer em X
      const spans = menuToggle.querySelectorAll('span');
      spans[0].style.transform = nav.classList.contains('active') ? 'rotate(45deg) translate(6px, 6px)' : 'none';
      spans[1].style.opacity = nav.classList.contains('active') ? '0' : '1';
      spans[2].style.transform = nav.classList.contains('active') ? 'rotate(-45deg) translate(5px, -5px)' : 'none';
    });

    // Fechar menu ao clicar em qualquer link
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('active');
        const spans = menuToggle.querySelectorAll('span');
        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';
      });
    });
  }

  // 3. Carrossel de Depoimentos
  const carouselInner = document.querySelector('.carousel-inner');
  const carouselItems = document.querySelectorAll('.carousel-item');
  const prevBtn = document.querySelector('.carousel-control.prev');
  const nextBtn = document.querySelector('.carousel-control.next');
  const indicatorsContainer = document.querySelector('.carousel-indicators');
  
  if (carouselInner && carouselItems.length > 0) {
    let currentIndex = 0;
    const totalItems = carouselItems.length;
    let autoPlayInterval;

    // Criar indicadores (dots) dinamicamente
    carouselItems.forEach((_, index) => {
      const indicator = document.createElement('div');
      indicator.classList.add('indicator');
      if (index === 0) indicator.classList.add('active');
      indicator.addEventListener('click', () => {
        goToSlide(index);
        resetAutoPlay();
      });
      indicatorsContainer.appendChild(indicator);
    });

    const indicators = document.querySelectorAll('.indicator');

    function updateSlide() {
      carouselInner.style.transform = `translateX(-${currentIndex * 100}%)`;
      
      // Atualizar indicadores
      indicators.forEach((indicator, index) => {
        if (index === currentIndex) {
          indicator.classList.add('active');
        } else {
          indicator.classList.remove('active');
        }
      });
    }

    function goToSlide(index) {
      currentIndex = index;
      updateSlide();
    }

    function nextSlide() {
      currentIndex = (currentIndex + 1) % totalItems;
      updateSlide();
    }

    function prevSlide() {
      currentIndex = (currentIndex - 1 + totalItems) % totalItems;
      updateSlide();
    }

    // Event Listeners dos botões
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        nextSlide();
        resetAutoPlay();
      });
    }
    
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        prevSlide();
        resetAutoPlay();
      });
    }

    // Auto Play a cada 7 segundos
    function startAutoPlay() {
      autoPlayInterval = setInterval(nextSlide, 7000);
    }

    function resetAutoPlay() {
      clearInterval(autoPlayInterval);
      startAutoPlay();
    }

    // Suporte a Swipe no Mobile (arrastar)
    let startX = 0;
    let endX = 0;

    carouselInner.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
    });

    carouselInner.addEventListener('touchend', (e) => {
      endX = e.changedTouches[0].clientX;
      handleSwipe();
    });

    function handleSwipe() {
      const threshold = 50; // distância mínima
      if (startX - endX > threshold) {
        // swipe para a esquerda (próximo)
        nextSlide();
        resetAutoPlay();
      } else if (endX - startX > threshold) {
        // swipe para a direita (anterior)
        prevSlide();
        resetAutoPlay();
      }
    }

    startAutoPlay();
  }

  // 4. FAQ Acordeão (Abertura e Fechamento Suave)
  const faqQuestions = document.querySelectorAll('.faq-question');
  
  faqQuestions.forEach(question => {
    question.addEventListener('click', () => {
      const item = question.parentElement;
      const isActive = item.classList.contains('active');
      
      // Fechar todos os outros FAQs antes
      document.querySelectorAll('.faq-item').forEach(otherItem => {
        otherItem.classList.remove('active');
        const otherAnswer = otherItem.querySelector('.faq-answer');
        if (otherAnswer) {
          otherAnswer.style.maxHeight = null;
        }
      });

      // Abre o FAQ atual se ele não estava ativo
      if (!isActive) {
        item.classList.add('active');
        const answer = item.querySelector('.faq-answer');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  // 5. Timeline Interativa de Tratamento
  const timelineSteps = document.querySelectorAll('.timeline-step');
  const progressLine = document.querySelector('.timeline-progress');

  if (timelineSteps.length > 0 && progressLine) {
    // Função para atualizar o progresso da linha com base no passo visível ou ativo
    function updateTimelineProgress(activeIndex) {
      const percent = (activeIndex / (timelineSteps.length - 1)) * 100;
      progressLine.style.width = `${percent}%`;
    }

    timelineSteps.forEach((step, index) => {
      step.addEventListener('mouseenter', () => {
        // Ativar passos anteriores e o atual
        timelineSteps.forEach((s, idx) => {
          if (idx <= index) {
            s.classList.add('active');
          } else {
            s.classList.remove('active');
          }
        });
        updateTimelineProgress(index);
      });
    });
  }

  // 6. Rastreamento de Conversão Simples
  // Adiciona logs console para testar cliques nos botões de conversão principais
  const conversionButtons = document.querySelectorAll('.btn-primary, .whatsapp-float, .sticky-footer-btn');
  conversionButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const text = btn.innerText || btn.getAttribute('aria-label') || 'WhatsApp Flutuante';
      console.log(`[CRO Event] Botão clicado: "${text.trim()}"`);
    });
  });
});

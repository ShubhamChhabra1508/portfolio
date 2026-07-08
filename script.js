document.addEventListener('DOMContentLoaded', () => {
  // --- TYPEWRITER EFFECT ---
  const typewriter = document.getElementById('typewriter');
  const words = ["BCA Student.", "AI Enthusiast.", "Prompt Engineer.", "Lifelong Learner."];
  let wordIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let typingSpeed = 100;

  function type() {
    const currentWord = words[wordIndex];
    if (isDeleting) {
      typewriter.textContent = currentWord.substring(0, charIndex - 1);
      charIndex--;
      typingSpeed = 50;
    } else {
      typewriter.textContent = currentWord.substring(0, charIndex + 1);
      charIndex++;
      typingSpeed = 100;
    }

    if (!isDeleting && charIndex === currentWord.length) {
      isDeleting = true;
      typingSpeed = 1500; // Pause at full word
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      typingSpeed = 500; // Pause before starting new word
    }

    setTimeout(type, typingSpeed);
  }
  
  if (typewriter) {
    type();
  }


  // --- THEME SWITCHER ---
  const themeToggle = document.getElementById('theme-toggle');
  const icon = themeToggle.querySelector('i');

  // Load saved theme or fall back to system preference (default: dark)
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.body.className = savedTheme === 'dark' ? 'dark-theme' : 'light-theme';
  updateThemeIcon(savedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.body.className = newTheme === 'dark' ? 'dark-theme' : 'light-theme';
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
  });

  function updateThemeIcon(theme) {
    if (theme === 'dark') {
      icon.className = 'fa-solid fa-moon';
    } else {
      icon.className = 'fa-solid fa-sun';
    }
  }


  // --- MOBILE NAV TOGGLE ---
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  const toggleIcon = mobileToggle.querySelector('i');

  mobileToggle.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    const isOpen = navMenu.classList.contains('open');
    toggleIcon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars-staggered';
  });

  // Close mobile menu when clicking nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      toggleIcon.className = 'fa-solid fa-bars-staggered';
    });
  });


  // --- SCROLL PROGRESS BAR ---
  window.addEventListener('scroll', () => {
    const progressBar = document.getElementById('scroll-progress');
    const scrollTotal = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollTotal > 0) {
      const scrollPercent = (window.scrollY / scrollTotal) * 100;
      progressBar.style.width = scrollPercent + '%';
    }
  });


  // --- ACTIVE NAV LINK ON SCROLL & REVEAL SECTIONS ---
  const sections = document.querySelectorAll('section');
  const navLinks = document.querySelectorAll('.nav-link');
  const revealElements = document.querySelectorAll('.scroll-reveal');
  const skillBars = document.querySelectorAll('.skill-bar');

  // Trigger skill bars animation
  function animateSkills() {
    skillBars.forEach(bar => {
      const targetPercent = bar.getAttribute('data-percent');
      bar.style.width = targetPercent + '%';
    });
  }

  const observerOptions = {
    root: null,
    threshold: 0.15,
    rootMargin: '0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Reveal items on scroll
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal');
        
        // Custom trigger for skills animation
        if (entry.target.id === 'skills') {
          animateSkills();
        }
      }

      // Highlight active nav link
      if (entry.isIntersecting) {
        let currentSectionId = entry.target.id;
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${currentSectionId}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach(section => {
    observer.observe(section);
  });

  // Also observe general elements that have scroll-reveal class
  revealElements.forEach(el => {
    observer.observe(el);
  });


  // --- CONTACT FORM SUBMISSION ---
  const contactForm = document.getElementById('contact-form');
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  const toastIcon = toast.querySelector('i');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('form-name').value;
      const email = document.getElementById('form-email').value;
      const subject = document.getElementById('form-subject').value;
      const message = document.getElementById('form-message').value;
      
      const submitBtn = contactForm.querySelector('.submit-btn');
      const originalText = submitBtn.innerHTML;
      
      submitBtn.innerHTML = 'Sending... <i class="fa-solid fa-spinner fa-spin"></i>';
      submitBtn.disabled = true;

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, email, subject, message })
        });

        const data = await response.json();

        // Reset submit button
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;

        toast.classList.remove('error');
        toastIcon.className = 'fa-solid fa-circle-check';

        if (response.ok && data.success) {
          // Success
          toastMessage.textContent = `Thanks, ${name}! Your message has been sent.`;
          contactForm.reset();
        } else {
          // Validation Error / Backend business error
          toast.classList.add('error');
          toastIcon.className = 'fa-solid fa-triangle-exclamation';
          toastMessage.textContent = data.error || 'Failed to send message. Please check input.';
        }
      } catch (err) {
        console.warn('Backend server unreachable. Falling back to browser database...', err);
        
        try {
          // Attempt to save to local IndexedDB
          await saveToIndexedDB({ name, email, subject, message });
          
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          toast.classList.remove('error');
          toastIcon.className = 'fa-solid fa-circle-check';
          toastMessage.textContent = `Offline: Message saved in local browser database!`;
          contactForm.reset();
        } catch (dbErr) {
          console.error('Failed to save to browser database:', dbErr);
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          
          toast.classList.add('error');
          toastIcon.className = 'fa-solid fa-circle-exclamation';
          toastMessage.textContent = 'Database error. Failed to save submission.';
        }
      }

      // Display toast
      toast.classList.add('show');

      // Hide toast after 4 seconds
      setTimeout(() => {
        toast.classList.remove('show');
      }, 4000);
    });
  }

  // --- INDEXEDDB IMPLEMENTATION ---
  const DB_NAME = 'ShubhamProfileDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'contact_submissions';

  function initIndexedDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = (e) => reject(e.target.error);
      request.onsuccess = (e) => resolve(e.target.result);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
        }
      };
    });
  }

  function saveToIndexedDB(submission) {
    return initIndexedDB().then(db => {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.add({
          ...submission,
          timestamp: new Date().toLocaleString()
        });
        request.onsuccess = () => resolve(true);
        request.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function getIndexedDBSubmissions() {
    return initIndexedDB().then(db => {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = (e) => reject(e.target.error);
      });
    });
  }

  function clearIndexedDB() {
    return initIndexedDB().then(db => {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();
        request.onsuccess = () => resolve(true);
        request.onerror = (e) => reject(e.target.error);
      });
    });
  }

  // Initialize DB immediately to ensure object store is created
  initIndexedDB().catch(err => console.error('Error initializing IndexedDB:', err));

  // --- ADMIN PANEL TOGGLE (Click copyright 5 times) ---
  const copyrightText = document.querySelector('.copyright');
  const adminModal = document.getElementById('admin-modal');
  const closeModal = document.getElementById('close-modal');
  const submissionsBody = document.getElementById('submissions-body');
  const clearDbBtn = document.getElementById('clear-db');
  const exportCsvBtn = document.getElementById('export-csv');
  let clickCount = 0;

  if (copyrightText) {
    copyrightText.style.cursor = 'help'; // visual indicator for admin
    copyrightText.addEventListener('click', () => {
      clickCount++;
      if (clickCount === 5) {
        clickCount = 0;
        openAdminDashboard();
      }
    });
  }

  if (closeModal) {
    closeModal.addEventListener('click', () => {
      adminModal.classList.remove('open');
    });
  }

  // Close modal when clicking outside card
  if (adminModal) {
    adminModal.addEventListener('click', (e) => {
      if (e.target === adminModal) {
        adminModal.classList.remove('open');
      }
    });
  }

  async function openAdminDashboard() {
    adminModal.classList.add('open');
    await loadSubmissions();
  }

  async function loadSubmissions() {
    try {
      const submissions = await getIndexedDBSubmissions();
      submissionsBody.innerHTML = '';

      if (submissions.length === 0) {
        submissionsBody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center;">No submissions found.</td>
          </tr>
        `;
        return;
      }

      // Populate table in descending chronological order
      submissions.reverse().forEach(sub => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${sub.timestamp}</td>
          <td style="font-weight: 600;">${escapeHtml(sub.name)}</td>
          <td><a href="mailto:${escapeHtml(sub.email)}" style="color: var(--accent-color); text-decoration: none;">${escapeHtml(sub.email)}</a></td>
          <td style="font-weight: 500;">${escapeHtml(sub.subject)}</td>
          <td>${escapeHtml(sub.message)}</td>
        `;
        submissionsBody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error loading submissions:', err);
      submissionsBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; color: var(--anthropic-color);">Error loading database submissions.</td>
        </tr>
      `;
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Clear Database
  if (clearDbBtn) {
    clearDbBtn.addEventListener('click', async () => {
      if (confirm('Are you sure you want to clear all submissions from the browser database?')) {
        try {
          await clearIndexedDB();
          await loadSubmissions();
        } catch (err) {
          alert('Failed to clear database: ' + err.message);
        }
      }
    });
  }

  // Export to CSV
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', async () => {
      try {
        const submissions = await getIndexedDBSubmissions();
        if (submissions.length === 0) {
          alert('No submissions available to export.');
          return;
        }

        // CSV Header
        let csvContent = "Date,Name,Email,Subject,Message\n";

        // CSV rows
        submissions.forEach(sub => {
          const row = [
            `"${sub.timestamp.replace(/"/g, '""')}"`,
            `"${sub.name.replace(/"/g, '""')}"`,
            `"${sub.email.replace(/"/g, '""')}"`,
            `"${sub.subject.replace(/"/g, '""')}"`,
            `"${sub.message.replace(/"/g, '""')}"`
          ].join(",");
          csvContent += row + "\n";
        });

        // Use proper Blob creation for full characters support
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "shubham_contacts_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        alert('Failed to export CSV: ' + err.message);
      }
    });
  }
});

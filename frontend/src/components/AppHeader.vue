<template>
  <header class="header">
    <div class="header-inner">
      <!-- BD Emblem + Title -->
      <RouterLink to="/" class="logo">
        <div class="emblem">
          <!-- Bangladesh emblem: stylized water lily + stars circle -->
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="22" cy="22" r="20" fill="#006A4E"/>
            <!-- Simplified water lily / shapla -->
            <ellipse cx="22" cy="24" rx="5" ry="8" fill="#fff" opacity=".95"/>
            <ellipse cx="22" cy="24" rx="8" ry="5" fill="#fff" opacity=".95"/>
            <ellipse cx="22" cy="24" rx="3.5" ry="6" fill="#006A4E" opacity=".8"/>
            <!-- Small stars around -->
            <circle cx="22" cy="8"  r="1.2" fill="#fff"/>
            <circle cx="33" cy="14" r="1.2" fill="#fff"/>
            <circle cx="36" cy="26" r="1.2" fill="#fff"/>
            <circle cx="30" cy="36" r="1.2" fill="#fff"/>
            <circle cx="14" cy="36" r="1.2" fill="#fff"/>
            <circle cx="8"  cy="26" r="1.2" fill="#fff"/>
            <circle cx="11" cy="14" r="1.2" fill="#fff"/>
          </svg>
        </div>
        <div class="logo-text">
          <span class="logo-bn">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</span>
          <span class="logo-en">Job Application Biometric System</span>
        </div>
      </RouterLink>

      <nav class="nav">
        <RouterLink to="/" class="nav-link">Home</RouterLink>
        <RouterLink to="/register" class="nav-link">Apply</RouterLink>
        <RouterLink to="/verify" class="nav-link">Verify</RouterLink>
        <RouterLink to="/admin" class="nav-link nav-admin">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          Admin
        </RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky; top: 0; z-index: 100;
  border-bottom: 2px solid var(--primary-dark);
  background: rgba(9,16,11,.94);
  backdrop-filter: blur(12px);
  padding: 0 20px;
  height: 64px;
  display: flex; align-items: center;
}
.header-inner {
  width: 100%; max-width: 900px; margin: 0 auto;
  display: flex; align-items: center; justify-content: space-between;
}

.logo {
  display: flex; align-items: center; gap: 12px;
  text-decoration: none;
}
.emblem {
  width: 42px; height: 42px; flex-shrink: 0;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 0 0 2px var(--primary-dark);
}
.emblem svg { width: 100%; height: 100%; }

.logo-text { display: flex; flex-direction: column; gap: 1px; }
.logo-bn {
  font-size: 13px; font-weight: 700;
  color: var(--primary-light);
  line-height: 1.2;
  letter-spacing: .01em;
}
.logo-en {
  font-size: 11px; color: var(--text-muted);
  line-height: 1.2;
  letter-spacing: .02em;
}

@media (max-width: 600px) { .logo-text { display: none; } }

.nav { display: flex; align-items: center; gap: 2px; }
.nav-link {
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: 13px; font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  transition: all .18s;
  display: flex; align-items: center; gap: 5px;
}
.nav-link:hover { color: var(--text); background: var(--surface2); }
.nav-link.router-link-active { color: var(--primary-light); background: #00200f; }
.nav-admin { border: 1px solid transparent; }
.nav-admin:hover { border-color: var(--border); }
</style>

/**
 * i18n - Çoklu Dil Desteği (Türkçe / İngilizce)
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import tr from './locales/tr.json';
import en from './locales/en.json';

const resources = {
  tr: { translation: tr },
  en: { translation: en }
};

// localStorage'dan tercih edilen dili oku (Profile'dan kaydedilir)
const savedLang = localStorage.getItem('flowmate-language') || 'tr';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLang,
    fallbackLng: 'tr',
    interpolation: {
      escapeValue: false
    }
  });

// Dil değiştiğinde localStorage'a kaydet
i18n.on('languageChanged', (lng) => {
  localStorage.setItem('flowmate-language', lng);
});

export default i18n;

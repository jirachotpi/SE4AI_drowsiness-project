import React from "react";
import { useLanguage } from "../i18n/LanguageContext";

function Footer({ hidden = false }) {
  const { t } = useLanguage();
  if (hidden) return null;

  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="text-center sm:text-left">
          <p className="font-semibold text-slate-700">{t.footer.copyright}</p>
          <p className="text-slate-500 mt-0.5">{t.footer.subtext}</p>
        </div>

        <div className="flex items-center gap-4 font-semibold">
          <a
            href="https://github.com/jirachotpi/SE4AI_drowsiness-project"
            target="_blank"
            rel="noreferrer"
            className="text-slate-600 hover:text-blue-600 transition-colors"
          >
            {t.footer.repoLink} ↗
          </a>
          <span className="text-slate-300">|</span>
          <a
            href="https://github.com/jirachotpi"
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 hover:text-blue-700 transition-colors"
          >
            {t.footer.moreProjects} ↗
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

import React from 'react';
import { DEFAULT_LANDING_CONFIG, DEFAULT_PAYMENT_GATEWAYS } from '../../lib/landingContent';
import bkashLogo from '../../assets/bkash.png';
import bkashDarkLogo from '../../assets/bkash-dark.png';
import nagadLogo from '../../assets/nagad.png';
import rocketLogo from '../../assets/rocket.png';

function SslcommerzLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 250 80"
      fill="none"
      aria-label="SSLCOMMERZ"
      className="h-7 sm:h-11 md:h-14 w-auto max-w-full drop-shadow-sm dark:drop-shadow-lg"
    >
      <g transform="translate(12, 14)">
        <path d="M24 3L6 10v16c0 12 7.7 23 18 26.5 10.3-3.5 18-14.5 18-26.5V10L24 3z" fill="#0284C7" />
        <path d="M24 17c-2.7 0-4.8 2.2-4.8 4.9V26h-1.8v10h13.2V26h-1.8v-4.1c0-2.7-2.1-4.9-4.8-4.9zm2.4 9h-4.8v-4.1c0-1.3 1.1-2.4 2.4-2.4s2.4 1.1 2.4 2.4V26z" fill="#FFFFFF" />
        <text x="50" y="29" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" fontWeight="900" fontSize="19" letterSpacing="-0.5">
          <tspan fill="#0284C7" className="dark:fill-[#38BDF8]">SSL</tspan>
          <tspan className="fill-slate-900 dark:fill-white">COMMERZ</tspan>
        </text>
        <text x="51" y="43" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" fontWeight="700" fontSize="7.5" letterSpacing="1.8" className="fill-slate-500 dark:fill-slate-400">
          PAYMENT GATEWAY
        </text>
      </g>
    </svg>
  );
}

export default function PaymentGatewaysSection({
  paymentSectionConfig = DEFAULT_LANDING_CONFIG.paymentSection,
  paymentGateways = DEFAULT_PAYMENT_GATEWAYS
}) {
  const payCfg = { ...DEFAULT_LANDING_CONFIG.paymentSection, ...(paymentSectionConfig || {}) };
  const gateways = paymentGateways || DEFAULT_PAYMENT_GATEWAYS;

  const paymentLogoItems = [
    { id: 'bkash', label: 'bKash', logo: bkashLogo, darkLogo: bkashDarkLogo },
    { id: 'nagad', label: 'Nagad', logo: nagadLogo },
    { id: 'rocket', label: 'Rocket', logo: rocketLogo },
    { id: 'sslcommerz', label: 'SSLCOMMERZ', logo: null }
  ].filter((item) => gateways[item.id]?.is_active !== false);

  if (payCfg.visible === false || paymentLogoItems.length === 0) {
    return null;
  }

  return (
    <section id="payments" className="w-full border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 py-14 sm:py-24 text-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto mb-8 sm:mb-10">
          <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400 mb-3">
            {payCfg.eyebrow}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {payCfg.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
            {payCfg.subtitle}
          </p>
        </div>

        {/* Prominent Active Payment Logos (Side-by-Side Single Row on Mobile & Desktop) */}
        <div className="flex flex-nowrap items-center justify-between sm:justify-center gap-2.5 sm:gap-12 md:gap-16 pt-2">
          {paymentLogoItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-center min-w-0 transition-transform duration-300 hover:scale-110 cursor-pointer"
            >
              {item.id === 'sslcommerz' ? (
                <SslcommerzLogo />
              ) : item.id === 'bkash' ? (
                <>
                  <img
                    src={item.logo}
                    alt={item.label}
                    className="dark:hidden h-7 sm:h-11 md:h-14 w-auto max-w-full object-contain drop-shadow-sm"
                  />
                  <img
                    src={item.darkLogo}
                    alt={item.label}
                    className="hidden dark:block h-7 sm:h-11 md:h-14 w-auto max-w-full object-contain drop-shadow-lg"
                  />
                </>
              ) : (
                <img
                  src={item.logo}
                  alt={item.label}
                  className="h-7 sm:h-11 md:h-14 w-auto max-w-full object-contain drop-shadow-sm dark:drop-shadow-lg"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

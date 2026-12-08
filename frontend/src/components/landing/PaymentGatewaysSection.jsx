import React from 'react';
import { DEFAULT_LANDING_CONFIG, DEFAULT_PAYMENT_GATEWAYS } from '../../lib/landingContent';
import bkashLogo from '../../assets/bkash.png';
import nagadLogo from '../../assets/nagad.png';
import rocketLogo from '../../assets/rocket.png';
import sslcommerzLogo from '../../assets/sslcommerz.svg';

export default function PaymentGatewaysSection({
  paymentSectionConfig = DEFAULT_LANDING_CONFIG.paymentSection,
  paymentGateways = DEFAULT_PAYMENT_GATEWAYS
}) {
  const payCfg = { ...DEFAULT_LANDING_CONFIG.paymentSection, ...(paymentSectionConfig || {}) };
  const gateways = paymentGateways || DEFAULT_PAYMENT_GATEWAYS;

  const paymentLogoItems = [
    { id: 'bkash', label: 'bKash', logo: bkashLogo },
    { id: 'nagad', label: 'Nagad', logo: nagadLogo },
    { id: 'rocket', label: 'Rocket', logo: rocketLogo },
    { id: 'sslcommerz', label: 'SSLCOMMERZ', logo: sslcommerzLogo }
  ].filter((item) => gateways[item.id]?.is_active !== false);

  if (payCfg.visible === false || paymentLogoItems.length === 0) {
    return null;
  }

  return (
    <section id="payments" className="w-full border-t border-slate-800/80 bg-slate-950 py-24 text-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto mb-10">
          <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400 mb-3">
            {payCfg.eyebrow}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {payCfg.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-3 leading-relaxed">
            {payCfg.subtitle}
          </p>
        </div>

        {/* Prominent Active Payment Logos */}
        <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-14 md:gap-16 pt-2">
          {paymentLogoItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-center transition-transform duration-300 hover:scale-110 cursor-pointer"
            >
              <img
                src={item.logo}
                alt={item.label}
                className="h-10 sm:h-12 md:h-14 w-auto object-contain drop-shadow-lg"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}


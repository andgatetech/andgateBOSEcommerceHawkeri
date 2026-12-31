import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { FaStoreAlt, FaMoneyBillWave, FaReceipt } from 'react-icons/fa';
import Container from "@/components/shared/Container";
import { SITE_URL } from "@/lib/site";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: 'Become a Vendor in Bangladesh',
  description:
    'Become a Hawkeri vendor and sell online in Bangladesh with a marketplace storefront for fashion, beauty, electronics, grocery and local products.',
  alternates: {
    canonical: `${SITE_URL}/become-vendor`,
  },
  openGraph: {
    type: 'website',
    locale: 'en_BD',
    url: `${SITE_URL}/become-vendor`,
    siteName: 'Hawkeri',
    title: 'Become a Vendor in Bangladesh',
    description: 'Open a marketplace storefront on Hawkeri and start selling products online in Bangladesh.',
  },
};

export default function BecomeVendorPage() {
  return (
    <div className="bg-(--color-bg) min-h-screen py-16">
      <Container>
        
        {/* Hero */}
        <div className="bg-(--color-primary-900) rounded-3xl p-10 md:p-16 text-center text-white mb-16 relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-(--color-cta) font-bold tracking-widest uppercase text-sm mb-4 block">Marketplace</span>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">Become a Hawkeri Vendor</h1>
            <p className="text-lg text-(--color-primary-200) max-w-2xl mx-auto mb-10">
              Tap into our massive ecosystem of digital shoppers. Open your digital storefront in minutes and reach customers across the country with low commission rates.
            </p>
            <Link
              href={`${ROUTES.REGISTER}?callbackUrl=${encodeURIComponent(ROUTES.MERCHANT_ONBOARDING)}`}
              className="inline-block bg-(--color-cta) hover:bg-(--color-cta-hover) text-white font-bold py-4 px-10 rounded-xl transition-all shadow-lg text-lg"
            >
              Create your store
            </Link>
          </div>
          {/* Backer decoration */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-(--color-primary) blur-3xl opacity-50 rounded-full"></div>
        </div>

        {/* Benefits */}
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Why sell on Hawkeri?</h2>
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
            <div className="w-16 h-16 bg-blue-50 text-(--color-primary) rounded-2xl flex items-center justify-center mx-auto mb-6 transform rotate-3">
              <FaStoreAlt size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Custom Storefront</h3>
            <p className="text-gray-600 text-sm">Personalize your brand experience with custom banners, categories, and dedicated profiles.</p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
            <div className="w-16 h-16 bg-blue-50 text-(--color-primary) rounded-2xl flex items-center justify-center mx-auto mb-6 -rotate-3">
              <FaMoneyBillWave size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Payout terms</h3>
            <p className="text-gray-600 text-sm">Your merchant agreement sets your payout terms. Contact merchant support about a specific settlement.</p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
            <div className="w-16 h-16 bg-blue-50 text-(--color-primary) rounded-2xl flex items-center justify-center mx-auto mb-6 rotate-3">
              <FaReceipt size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Cash-on-delivery records</h3>
            <p className="text-gray-600 text-sm">Check delivery status and recorded collections in Merchant Center. Use your bank statement to confirm a payout.</p>
          </div>
        </div>

      </Container>
    </div>
  );
}

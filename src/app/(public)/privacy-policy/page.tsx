import React from 'react';
import { Metadata } from 'next';
import Container from "@/components/shared/Container";

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How we manage your data.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-(--color-primary-100) min-h-screen py-16">
      <Container>
        <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 lg:p-16 border-t-8 border-(--color-cta)">
          <h1 className="text-4xl md:text-5xl font-bold text-(--color-primary-900) mb-8 pb-8 border-b border-(--color-border)">Privacy Policy</h1>
          
          <div className="prose prose-lg max-w-none text-(--color-text-muted)">
            <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-8 mb-4">Information We Collect</h2>
            <p>When you visit our store, register an account, or make a purchase, we collect certain personal information directly from you. This includes your name, email address, shipping address, billing address, and phone number.</p>

            <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-8 mb-4">How We Use Your Information</h2>
            <p>We use the order information that we collect generally to fulfill any orders placed through the Site (including arranging for shipping, recording cash-on-delivery collections, and providing invoices and order confirmations).</p>
            <ul>
              <li>Communicate with you regarding your order status.</li>
              <li>Screen our orders for potential risk or fraud.</li>
              <li>When in line with the preferences you have shared with us, provide you with tracking details and targeted product advertisements.</li>
            </ul>

            <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-8 mb-4">Cash-on-delivery records</h2>
            <p>Checkout uses cash on delivery. Order records include the payment method, payment status and amounts recorded against the order.</p>
          </div>
        </div>
      </Container>
    </div>
  );
}

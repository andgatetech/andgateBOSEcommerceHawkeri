import React from 'react';
import { Metadata } from 'next';
import { FaBoxOpen, FaUndoAlt, FaCreditCard } from 'react-icons/fa';
import Container from "@/components/shared/Container";

export const metadata: Metadata = {
  title: 'Return & Refund Policies',
  description: 'Our return and refund policies for products purchased.',
};

export default function ReturnPoliciesPage() {
  return (
    <div className="bg-(--color-primary-100) min-h-screen py-16">
      <Container>
        <div className="text-center mb-16 px-6 py-12 bg-gradient-to-r from-(--color-primary-900) to-(--color-primary-dark) rounded-3xl shadow-xl text-white">
          <span className="text-(--color-cta) font-bold tracking-widest uppercase text-sm mb-4 block">Satisfaction Guaranteed</span>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Return & Refund Policy</h1>
          <p className="text-lg text-(--color-primary-200)">
            We want you to be absolutely satisfied with your purchases from our store.
          </p>
        </div>

        <div className="prose prose-lg max-w-none text-(--color-text)">
          <div className="bg-white p-6 md:p-10 rounded-3xl shadow-md border-l-8 border-(--color-primary) mb-8 flex flex-col md:flex-row gap-8 items-start hover:-translate-y-1 transition-transform">
            <div className="bg-(--color-primary-100) p-5 rounded-2xl text-(--color-primary) shrink-0 shadow-inner">
              <FaBoxOpen size={30} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-0 mb-3">Product Returns</h2>
              <p className="mb-4 text-(--color-text-muted)">
                You have 7 calendar days to return an item from the date you received it. To be eligible for a return, your item must be unused, unwashed, and in the same condition that you received it. It must also be in the original packaging with all tags attached.
              </p>
              <p className="mb-0 text-(--color-text-muted)">
                You will be responsible for paying for your own shipping costs for returning your item unless the product arrived damaged or defective. Certain items like perishables and personal care goods are exempt from being returned.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 md:p-10 rounded-3xl shadow-md border-l-8 border-(--color-cta) mb-8 flex flex-col md:flex-row gap-8 items-start hover:-translate-y-1 transition-transform">
            <div className="bg-orange-50 p-5 rounded-2xl text-(--color-cta) shrink-0 shadow-inner">
              <FaUndoAlt size={30} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-0 mb-3">Exchanges</h2>
              <p className="mb-4 text-(--color-text-muted)">
                We only replace items if they are defective or damaged upon arrival, or if you received the wrong size. If you need to exchange an item for the same product, please contact our support team within 48 hours of delivery.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 md:p-10 rounded-3xl shadow-md border-l-8 border-(--color-primary-dark) flex flex-col md:flex-row gap-8 items-start hover:-translate-y-1 transition-transform">
            <div className="bg-(--color-primary-100) p-5 rounded-2xl text-(--color-primary-dark) shrink-0 shadow-inner">
              <FaCreditCard size={30} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-(--color-primary-dark) mt-0 mb-3">Refund Processing</h2>
              <p className="mb-0 text-(--color-text-muted)">
                Paid cash on delivery? Contact the seller with your order number and the item you want to return. If you need help reaching the seller or following up, email Hawkeri support at <a href="mailto:support@andgatetech.net">support@andgatetech.net</a> or call <a href="tel:+8801577303608">01577 303608</a>. Ask how to return the item and how an approved refund will be paid.
              </p>
              <p lang="bn" className="mt-3 text-(--color-text-muted)">পণ্য হাতে পেয়ে নগদে দাম দিয়েছেন? অর্ডার নম্বর আর কোন পণ্যটি ফেরত দিতে চান, তা বিক্রেতাকে জানান। বিক্রেতার সঙ্গে যোগাযোগ করতে না পারলে বা আবেদনের খবর জানতে হাওকেরির সহায়তা নম্বরে ফোন করুন। পণ্য কীভাবে ফেরত দেবেন আর আবেদন অনুমোদন হলে কীভাবে টাকা পাবেন, তা জেনে নিন।
              </p>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Mic, ShieldCheck, Store } from 'lucide-react';
import { BrandLogo, Button, Card } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';

export const AuthPage: React.FC = () => {
  const { setActiveView, signInDemo, signInWithProfile, state } = useShop();
  const [ownerName, setOwnerName] = useState(state.settings.ownerName || 'Shop Owner');
  const [shopName, setShopName] = useState(state.settings.shopName || 'Sri Lakshmi Stores');
  const [phoneOrEmail, setPhoneOrEmail] = useState(state.settings.phone || '+91 98401 23456');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !ownerName.trim()) {
      setError('Please enter both your name and shop name.');
      return;
    }
    setError('');
    signInWithProfile(ownerName, shopName, phoneOrEmail);
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] paper-grain flex flex-col justify-between p-4 sm:p-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveView('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#777467] hover:text-[#292821] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>
        <BrandLogo size="sm" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto my-10 grid w-full max-w-4xl gap-6 md:grid-cols-[1fr_1.1fr] items-stretch"
      >
        <div className="flex flex-col justify-between rounded-3xl bg-[#253A2E] p-7 sm:p-9 text-[#FAF8F3]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#354B3B] px-3 py-1 text-xs font-medium text-[#EDE5D7]">
              <Store className="h-3.5 w-3.5 text-[#D8874A]" />
              Local-First Shop Workspace
            </div>
            <h1 className="mt-5 font-serif text-4xl leading-tight">
              Your digital shop manager is ready.
            </h1>
            <p className="mt-3 text-sm text-[#EDE5D7]/80 leading-relaxed">
              Every sale, udhaar credit, stock alert, and reminder stays safely stored in your
              browser—even without external credentials.
            </p>
          </div>

          <div className="mt-8 rounded-2xl border border-[#FAF8F3]/15 bg-[#354B3B]/60 p-4">
            <p className="text-xs font-semibold tracking-wider text-[#D8874A] uppercase">
              Quick Hackathon Judge Access
            </p>
            <p className="mt-1 text-xs text-[#EDE5D7]/90">
              Jump straight into Sri Lakshmi Stores with realistic Indian kirana demo data.
            </p>
            <Button variant="accent" className="mt-3 w-full" onClick={signInDemo}>
              <Mic className="h-4 w-4" />
              Enter Demo Mode Instantly
            </Button>
          </div>
        </div>

        <Card className="p-7 sm:p-9 rounded-3xl flex flex-col justify-center">
          <h2 className="font-serif text-3xl text-[#292821]">Open Your Shop</h2>
          <p className="mt-1 text-sm text-[#777467]">
            Personalize your shop name or keep the Sri Lakshmi Stores preset.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase tracking-wider">
                Shop Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g., Sri Lakshmi Stores"
                className="mt-1.5 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase tracking-wider">
                Owner Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g., Shop Owner"
                className="mt-1.5 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase tracking-wider">
                Mobile or Email
              </label>
              <input
                type="text"
                value={phoneOrEmail}
                onChange={(e) => setPhoneOrEmail(e.target.value)}
                placeholder="+91 98401 23456"
                className="mt-1.5 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
              />
            </div>

            {error && <p className="text-xs font-medium text-[#C76B5D]">{error}</p>}

            <Button type="submit" variant="primary" size="lg" className="w-full mt-2">
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 flex items-center gap-2 text-xs text-[#777467]">
            <ShieldCheck className="h-4 w-4 text-[#354B3B] shrink-0" />
            <span>Data persists locally across browser refreshes. Export anytime in Settings.</span>
          </div>
        </Card>
      </motion.div>

      <div className="text-center text-xs text-[#777467]">
        KadaiKural • One Voice. Your Entire Shop.
      </div>
    </div>
  );
};

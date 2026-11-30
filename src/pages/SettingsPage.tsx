import React, { useState } from 'react';
import { Download, Mic, RotateCcw, Save, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { useWisprFlow } from '../hooks/useWisprFlow';
import { useShop } from '../store/ShopContext';
import { LanguageMode } from '../types';

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, resetDemoData, exportShopData, addToast } = useShop();
  const wispr = useWisprFlow();

  const [shopName, setShopName] = useState(state.settings.shopName);
  const [ownerName, setOwnerName] = useState(state.settings.ownerName);
  const [phone, setPhone] = useState(state.settings.phone);
  const [location, setLocation] = useState(state.settings.location);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageMode>(
    state.settings.preferredLanguage,
  );
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState(state.settings.voiceAutoSpeak);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      shopName: shopName.trim() || 'Sri Lakshmi Stores',
      ownerName: ownerName.trim() || 'Shop Owner',
      phone: phone.trim(),
      location: location.trim(),
      preferredLanguage,
      voiceAutoSpeak,
    });
    addToast({
      type: 'success',
      title: 'Shop settings saved',
      description: 'Updated preferences persisted locally.',
    });
  };

  const handleExport = () => {
    const json = exportShopData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kadaikural-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'Shop backup downloaded' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">Shop Settings</h1>
        <p className="mt-1 text-sm text-[#777467]">
          Configure Sri Lakshmi Stores, voice language preferences, and local-first backups.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Shop Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Owner Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Voice Recognition Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageMode)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
              >
                <option value="tanglish">Tanglish (Tamil + English)</option>
                <option value="en">English (India)</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-3 rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-4 py-2.5 w-full cursor-pointer">
                <input
                  type="checkbox"
                  checked={voiceAutoSpeak}
                  onChange={(e) => setVoiceAutoSpeak(e.target.checked)}
                  className="h-4 w-4 accent-[#253A2E]"
                />
                <span className="text-sm font-medium text-[#292821]">
                  Speak AI responses aloud
                </span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary">
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#D8874A]" />
            <h2 className="font-serif text-2xl text-[#292821]">Local-First Data &amp; Demo Mode</h2>
          </div>
          <Badge variant="orange">LOCALSTORAGE PERSISTENCE</Badge>
        </div>
        <p className="text-sm text-[#777467]">
          All sales, expenses, customer udhaar balances, inventory, suppliers, and reminders are
          saved automatically in your browser. Reset demo data anytime for a fresh hackathon
          walkthrough.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export Shop Backup (JSON)
          </Button>
          <Button variant="secondary" onClick={resetDemoData}>
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-[#354B3B]" />
            <h2 className="font-serif text-2xl text-[#292821]">Wispr Flow Voice Engine</h2>
          </div>
          <Badge variant={wispr.serverConfigured ? 'green' : 'orange'}>
            {wispr.serverConfigured ? 'CONNECTED VIA BACKEND' : 'FALLBACK ACTIVE'}
          </Badge>
        </div>
        <p className="text-sm text-[#777467]">
          {wispr.serverConfigured
            ? 'Wispr Flow 16kHz WAV transcription is active through the secure /api/wispr/transcribe server proxy with your shop customer and product dictionary context.'
            : 'Set WISPR_FLOW_API_KEY in .env or Docker environment variables to enable Wispr Flow server-side transcription. Until then, Web Speech API and manual text input remain active.'}
        </p>
      </Card>
    </div>
  );
};

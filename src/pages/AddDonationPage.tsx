import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { FOOD_CATEGORIES, GENERATED_FOOD_ASSETS } from '../data/sampleData';
import { recognizeFoodImage } from '../services/apiService';
import { estimateKgFromQuantity } from '../services/matchingEngine';
import { LeafletMapView } from '../components/LeafletMapView';
import { FoodImage } from '../components/FoodImage';
import type { AppRoute, DonationListing, DonationUnit, FoodCategory } from '../types';

interface AddDonationPageProps {
  onNavigate: (route: AppRoute) => void;
  onDonationCreated: (donation: DonationListing) => void;
}

async function compressImageToDataUrl(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const rawBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error('Could not read uploaded image.'));
    reader.readAsDataURL(file);
  });

  // Resize thumbnail to keep Firestore document compact
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = `data:${file.type};base64,${rawBase64}`;
  });

  const maxW = 640;
  const scale = img.width > maxW ? maxW / img.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
  return {
    dataUrl: compressedDataUrl,
    base64: rawBase64,
    mimeType: file.type || 'image/jpeg',
  };
}

export const AddDonationPage: React.FC<AddDonationPageProps> = ({
  onNavigate,
  onDonationCreated,
}) => {
  const { profile } = useAuth();
  const { publishDonation } = useFoodBridge();
  const { showToast } = useToast();

  const defaultDeadline = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 16);
  const defaultPrep = new Date(Date.now() - 1 * 3600_000).toISOString().slice(0, 16);

  const [imagePreview, setImagePreview] = useState<string>(GENERATED_FOOD_ASSETS[0].path);
  const [uploadedBase64, setUploadedBase64] = useState<string>('');
  const [uploadedMime, setUploadedMime] = useState<string>('');
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiSuggested, setAiSuggested] = useState(false);
  const [aiDisclaimer, setAiDisclaimer] = useState('');
  const [aiVerifiedByDonor, setAiVerifiedByDonor] = useState(false);

  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('Prepared Meals');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [quantity, setQuantity] = useState<number>(20);
  const [unit, setUnit] = useState<DonationUnit>('meals');
  const [preparedAt, setPreparedAt] = useState(defaultPrep);
  const [pickupDeadline, setPickupDeadline] = useState(defaultDeadline);
  const [storageCondition, setStorageCondition] = useState('Refrigerated below 4°C or hot-held above 63°C');
  const [handlingNotes, setHandlingNotes] = useState('');
  const [pickupAddress, setPickupAddress] = useState(
    profile?.address || '450 Embarcadero Way, San Francisco, CA'
  );
  const [lat, setLat] = useState<number>(profile?.lat ?? 37.7955);
  const [lng, setLng] = useState<number>(profile?.lng ?? -122.3937);

  // Mandatory Food Safety & Handling Checklist
  const [checkFreshlyPrepared, setCheckFreshlyPrepared] = useState(false);
  const [checkProperStorage, setCheckProperStorage] = useState(false);
  const [checkSealedContainers, setCheckSealedContainers] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPEG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image must be 4 MB or smaller.', 'error');
      return;
    }
    try {
      const processed = await compressImageToDataUrl(file);
      setImagePreview(processed.dataUrl);
      setUploadedBase64(processed.base64);
      setUploadedMime(processed.mimeType);
      setAiSuggested(false);
      setAiVerifiedByDonor(false);
      showToast('Image ready. Click "Run AI Food Recognition" to draft fields.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load image.', 'error');
    }
  };

  const handleRunAiRecognition = async () => {
    setAnalyzingAi(true);
    try {
      const result = await recognizeFoodImage(
        uploadedBase64
          ? { imageBase64: uploadedBase64, mimeType: uploadedMime }
          : { imageAssetPath: imagePreview }
      );
      setFoodName(result.foodName);
      setCategory(result.category);
      setDescription(result.description);
      setTagsText(result.tags.join(', '));
      setStorageCondition(result.suggestedStorage);
      setAiDisclaimer(result.safetyDisclaimer);
      setAiSuggested(true);
      setAiVerifiedByDonor(false);
      showToast('AI suggestions populated. Please review and verify all details.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI food recognition failed.', 'error');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation unavailable. Click on the map below to pin pickup coordinates.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        showToast('Updated pickup pin from browser GPS.', 'success');
      },
      () => {
        showToast('Location permission denied. Click anywhere on the map to set pickup pin manually.', 'info');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim() || !description.trim() || !pickupAddress.trim()) {
      showToast('Please fill in food name, description, and pickup address.', 'error');
      return;
    }
    if (aiSuggested && !aiVerifiedByDonor) {
      showToast('Please confirm that you have verified the AI-generated food details.', 'error');
      return;
    }
    if (!checkFreshlyPrepared || !checkProperStorage || !checkSealedContainers) {
      showToast('Please complete all three donor food safety & handling checks.', 'error');
      return;
    }
    if (new Date(pickupDeadline).getTime() <= Date.now()) {
      showToast('Pickup deadline must be in the future.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const estimatedKg = estimateKgFromQuantity(quantity, unit);
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8);

      const created = await publishDonation({
        donorName: profile?.organisationName || profile?.fullName || 'Verified Food Donor',
        foodName: foodName.trim(),
        category,
        description: description.trim(),
        tags,
        imageUrl: imagePreview,
        quantity: Number(quantity),
        unit,
        estimatedKg,
        preparedAt: new Date(preparedAt).toISOString(),
        pickupDeadline: new Date(pickupDeadline).toISOString(),
        storageCondition: storageCondition.trim(),
        handlingNotes: handlingNotes.trim(),
        safetyConfirmed: true,
        pickupAddress: pickupAddress.trim(),
        lat,
        lng,
      });
      onDonationCreated(created);
      onNavigate('donation-details');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish donation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto">
      {/* Step 1: Image & Gemini AI Recognition */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F2937]">
              01. Food Photo & Gemini AI Recognition
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Upload a surplus food photo (or pick a sample food photo) and let Gemini suggest food
              type, category, description, and tags.
            </p>
          </div>
          <button
            type="button"
            disabled={analyzingAi}
            onClick={handleRunAiRecognition}
            className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {analyzingAi ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FACC15]" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#FACC15]" />
            )}
            <span>{analyzingAi ? 'Analyzing Image...' : 'Run AI Food Recognition'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-56">
              <FoodImage
                src={imagePreview}
                alt="Surplus food upload preview"
                className="w-full h-full object-cover"
              />
            </div>

            <label className="w-full cursor-pointer flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-slate-300 hover:border-[#166534] bg-[#F8FAF8] text-xs font-semibold text-[#1F2937] transition-colors">
              <Upload className="w-4 h-4 text-[#166534]" />
              <span>Upload Food Photo (JPEG / PNG / WebP, max 4 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                <span>Or test with a sample kitchen photo:</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {GENERATED_FOOD_ASSETS.map((asset) => (
                  <button
                    type="button"
                    key={asset.path}
                    onClick={() => {
                      setImagePreview(asset.path);
                      setUploadedBase64('');
                      setUploadedMime('');
                      setAiSuggested(false);
                      setAiVerifiedByDonor(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium border text-left truncate transition-colors ${
                      imagePreview === asset.path
                        ? 'border-[#166534] bg-[#166534]/10 text-[#166534]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {asset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {aiSuggested && (
              <div className="p-3.5 rounded-xl bg-[#FACC15]/20 border border-[#FACC15]/60 space-y-2">
                <div className="flex items-start gap-2 text-xs text-[#1F2937]">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>AI Draft Notice:</strong>{' '}
                    {aiDisclaimer ||
                      'Visual recognition cannot determine food safety or freshness. Please verify every field below.'}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#166534] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={aiVerifiedByDonor}
                    onChange={(e) => setAiVerifiedByDonor(e.target.checked)}
                    className="rounded border-slate-400 text-[#166534] focus:ring-[#10B981]"
                  />
                  <span>I have inspected and verified all AI-suggested food details below.</span>
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Food Name *
                </label>
                <input
                  type="text"
                  required
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="e.g., Herb-Roasted Chicken, Rice & Vegetables"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FoodCategory)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                >
                  {FOOD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Listing Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="vegetarian, sealed trays, catering"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description & Contents *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe ingredients, packaging, and dietary/allergen notes..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Quantity, Timing & Donor Safety Verification */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#1F2937]">
          02. Quantity, Deadlines & Donor Safety Checks
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
            <input
              type="number"
              required
              min={1}
              max={10000}
              step="0.5"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as DonationUnit)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            >
              <option value="meals">Meals (~0.5 kg each)</option>
              <option value="kg">Kilograms (kg)</option>
              <option value="trays">Catering Trays (~3.5 kg)</option>
              <option value="boxes">Boxes (~7 kg)</option>
              <option value="liters">Liters (~1 kg)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preparation Time *
            </label>
            <input
              type="datetime-local"
              required
              value={preparedAt}
              onChange={(e) => setPreparedAt(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup Deadline *
            </label>
            <input
              type="datetime-local"
              required
              value={pickupDeadline}
              onChange={(e) => setPickupDeadline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Storage Condition *
            </label>
            <input
              type="text"
              required
              value={storageCondition}
              onChange={(e) => setStorageCondition(e.target.value)}
              placeholder="e.g., Refrigerated below 4°C / Hot held above 63°C"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Handling & Pickup Instructions
            </label>
            <input
              type="text"
              value={handlingNotes}
              onChange={(e) => setHandlingNotes(e.target.value)}
              placeholder="e.g., Loading dock on Steuart St, bring thermal crates"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#F8FAF8] border border-slate-200 space-y-2.5">
          <div className="text-xs font-bold text-[#166534]">
            Mandatory Donor Food Safety & Handling Confirmation
          </div>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={checkFreshlyPrepared}
              onChange={(e) => setCheckFreshlyPrepared(e.target.checked)}
              className="mt-0.5 rounded border-slate-400 text-[#166534]"
            />
            <span>
              Food was prepared/handled in a clean commercial kitchen, has not been served to
              patrons, and is within safe consumption timelines.
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={checkProperStorage}
              onChange={(e) => setCheckProperStorage(e.target.checked)}
              className="mt-0.5 rounded border-slate-400 text-[#166534]"
            />
            <span>
              Food has been held at verified safe temperatures (chilled &lt; 4°C, hot &gt; 63°C, or
              dry ambient as applicable).
            </span>
          </label>
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={checkSealedContainers}
              onChange={(e) => setCheckSealedContainers(e.target.checked)}
              className="mt-0.5 rounded border-slate-400 text-[#166534]"
            />
            <span>
              Items are packed in clean, sealed, food-grade containers with accurate allergen/content
              notes.
            </span>
          </label>
        </div>
      </div>

      {/* Step 3: Pickup Location & Map Pin */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F2937]">
              03. Pickup Address & Map Pin
            </h2>
            <p className="text-xs text-slate-600">
              Use GPS or click directly on the OpenStreetMap canvas to set the exact pickup pin.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseBrowserGps}
            className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4 text-[#166534]" />
            <span>Use Current GPS Location</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup Street Address *
            </label>
            <input
              type="text"
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="0.00001"
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="0.00001"
                value={lng}
                onChange={(e) => setLng(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 font-mono tabular-nums"
              />
            </div>
          </div>
        </div>

        <LeafletMapView
          center={[lat, lng]}
          zoom={13}
          heightClass="h-64"
          onMapClick={(clickedLat, clickedLng) => {
            setLat(clickedLat);
            setLng(clickedLng);
          }}
          markers={[
            {
              id: 'pickup_pin',
              lat,
              lng,
              type: 'donor',
              title: 'Selected Pickup Pin',
              subtitle: pickupAddress,
            },
          ]}
        />

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onNavigate('donations')}
            className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#FACC15]" />
            )}
            <span>{submitting ? 'Publishing...' : 'Publish Food Donation'}</span>
          </button>
        </div>
      </div>
    </form>
  );
};

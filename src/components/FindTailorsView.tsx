import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Star, 
  Phone, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  Sparkles, 
  SlidersHorizontal, 
  Navigation, 
  ExternalLink,
  Store,
  Scissors,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  X,
  Share2,
  Calendar,
  Layers,
  Map as MapIcon,
  Grid,
  User,
  PackageSearch,
} from 'lucide-react';
import { PublicTailor, TailorReview } from '../types';
import { INITIAL_TAILORS } from '../data/initialTailors';
import { fetchPublicTailors, submitBusinessReview } from '../lib/darzzyDb';
import { PublicTrackOrderView } from './PublicTrackOrderView';

export const getTailorShopSlug = (tailor: { id?: string; shopName?: string }): string => {
  if (!tailor) return '';
  const name = String(tailor.shopName || '').trim();
  const latin = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (latin) return latin;
  const unicode = name.toLowerCase().replace(/[\s\-_.,/]+/g, '-').replace(/[^\p{L}\p{N}\-]+/gu, '').replace(/(^-|-$)/g, '');
  if (unicode) return encodeURIComponent(unicode);
  return tailor.id || 'shop';
};

export const isTailorMatch = (tailor: any, target: string): boolean => {
  if (!tailor || !target) return false;
  const clean = decodeURIComponent(target).toLowerCase().trim();
  if (!clean) return false;
  if (tailor.id && tailor.id.toLowerCase().trim() === clean) return true;
  const slug = getTailorShopSlug(tailor).toLowerCase();
  if (slug && (slug === clean || decodeURIComponent(slug) === clean)) return true;
  const name = String(tailor.shopName || '').toLowerCase().trim();
  if (name && (name === clean || name.replace(/[\s\-_]+/g, '-') === clean.replace(/[\s\-_]+/g, '-'))) return true;
  const digits = clean.replace(/\D/g, '');
  if (digits.length >= 7 && tailor.mobile) {
    const mDigits = tailor.mobile.replace(/\D/g, '');
    if (mDigits && mDigits.endsWith(digits)) return true;
  }
  return false;
};

interface FindTailorsViewProps {
  onBackToHome?: () => void;
  onSelectTailorOrder?: (tailor: PublicTailor) => void;
}

export const FindTailorsView: React.FC<FindTailorsViewProps> = ({
  onBackToHome,
  onSelectTailorOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [userCoordinates, setUserCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedService, setSelectedService] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedTailor, setSelectedTailor] = useState<PublicTailor | null>(null);
  const [trackTailor, setTrackTailor] = useState<PublicTailor | null>(null);
  const [userLocationName, setUserLocationName] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'reviews' | 'name'>('rating');
  const [registeredTailors, setRegisteredTailors] = useState<PublicTailor[]>([]);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchPublicTailors().then((rows) => { 
      if (mounted) {
        setRegisteredTailors(rows);

        // Check for direct shop slug from URL
        if (typeof window !== 'undefined') {
          const pathname = window.location.pathname.toLowerCase();
          const searchParams = new URLSearchParams(window.location.search);
          let targetSlug = '';
          if (pathname.startsWith('/shop/')) {
            targetSlug = pathname.replace(/^\/shop\//, '').split('/')[0].split('?')[0].trim();
          } else if (pathname.startsWith('/tailor/')) {
            targetSlug = pathname.replace(/^\/tailor\//, '').split('/')[0].split('?')[0].trim();
          } else {
            targetSlug = searchParams.get('shop') || searchParams.get('tailor') || '';
          }

          if (targetSlug) {
            const pool = [...rows, ...INITIAL_TAILORS];
            const matched = pool.find(t => isTailorMatch(t, targetSlug));
            if (matched) {
              setSelectedTailor(matched);
            }
          }
        }
      } 
    }).catch((error) => console.error('Unable to load registered Digital Shops:', error));
    return () => { mounted = false; };
  }, []);

  const allTailors = useMemo(() => [...registeredTailors, ...INITIAL_TAILORS.filter((demo) => !registeredTailors.some((live) => live.id === demo.id))], [registeredTailors]);

  // Available cities from dataset
  const cities = useMemo(() => {
    const set = new Set<string>();
    allTailors.forEach(t => set.add(t.city));
    return ['All', ...Array.from(set)];
  }, [allTailors]);

  const serviceOptions = [
    'All',
    'Shalwar Kameez',
    "Men's Suits",
    'Waistcoat',
    'Kurta Pajama',
    'Sherwani & Prince Coat',
    'Alterations',
    'Boutiques'
  ];

  // Use the customer's real device location. No city is assumed or selected automatically.
  const handleDetectLocation = () => {
    setIsLocating(true);
    if (!('geolocation' in navigator)) {
      setIsLocating(false);
      setUserLocationName('Location is not available in this browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserCoordinates(coords);
        setSelectedCity('All');
        setUserLocationName('Showing tailors closest to your location');
        setSortBy('name');
        setIsLocating(false);
      },
      (error) => {
        console.error('Unable to detect customer location:', error);
        setIsLocating(false);
        setUserLocationName('Please allow location access to use Near Me');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const distanceKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return Number.POSITIVE_INFINITY;
    if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90 || Math.abs(lng1) > 180 || Math.abs(lng2) > 180) return Number.POSITIVE_INFINITY;
    const toRad = (value: number) => (value * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // Filter and sort tailors. When Near Me is active, distance is the primary sort.
  const filteredTailors = useMemo(() => {
    const results = allTailors.filter((tailor) => {
      const matchesCity = selectedCity === 'All' || String(tailor.city || '').toLowerCase() === selectedCity.toLowerCase();
      const matchesService = selectedService === 'All' || 
        (tailor.services || []).some(s => String(s).toLowerCase().includes(selectedService.toLowerCase())) ||
        (tailor.specialties || []).some(sp => String(sp).toLowerCase().includes(selectedService.toLowerCase()));
      
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery = !q || 
        String(tailor.shopName || '').toLowerCase().includes(q) ||
        String(tailor.ownerName || '').toLowerCase().includes(q) ||
        String(tailor.area || '').toLowerCase().includes(q) ||
        String(tailor.city || '').toLowerCase().includes(q) ||
        (tailor.specialties || []).some(sp => String(sp).toLowerCase().includes(q)) ||
        (tailor.services || []).some(s => String(s).toLowerCase().includes(q));

      return matchesCity && matchesService && matchesQuery;
    });

    return results.map((tailor) => ({
      ...tailor,
      distanceKm: userCoordinates
        ? distanceKm(userCoordinates.lat, userCoordinates.lng, Number(tailor.lat), Number(tailor.lng))
        : undefined,
    })).sort((a, b) => {
      if (userCoordinates) {
        const aDistance = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const bDistance = b.distanceKm ?? Number.POSITIVE_INFINITY;
        if (aDistance !== bDistance) return aDistance - bDistance;
      }
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'reviews') return b.reviewCount - a.reviewCount;
      return a.shopName.localeCompare(b.shopName);
    });
  }, [allTailors, searchQuery, selectedCity, selectedService, sortBy, userCoordinates]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (selectedCity !== 'All') {
      setUserCoordinates(null);
    }
    const el = document.getElementById('tailors-directory-results');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isLiveTailor = selectedTailor ? /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(selectedTailor.id) : false;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTailor || !isLiveTailor || reviewSubmitting) return;
    setReviewSubmitting(true);
    setReviewMessage('');
    try {
      await submitBusinessReview(selectedTailor.id, reviewName, reviewRating, reviewComment);
      const refreshed = await fetchPublicTailors();
      const updated = refreshed.find((tailor) => tailor.id === selectedTailor.id);
      if (updated) {
        setRegisteredTailors((current) => current.map((tailor) => tailor.id === updated.id ? updated : tailor));
        setSelectedTailor(updated);
      }
      setReviewName('');
      setReviewRating(5);
      setReviewComment('');
      setReviewMessage('Thank you! Your review has been added.');
    } catch (error) {
      setReviewMessage(error instanceof Error ? error.message : 'Unable to submit review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (trackTailor) {
    return (
      <PublicTrackOrderView
        initialTailor={trackTailor}
        onBack={() => setTrackTailor(null)}
      />
    );
  }

  return (
    <div className="premium-page min-h-screen bg-[#F8F7F2] text-[#172033] select-none pb-16" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
      {/* Hero Banner with Search */}
      <div className="bg-gradient-to-br from-[#073B28] via-[#064E31] to-[#0A1A12] text-white py-12 px-4 sm:px-6 lg:px-8 shadow-md relative overflow-hidden">
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 75% 25%, #25D366 0%, transparent 60%)`,
          }}
        />

        <div className="max-w-6xl mx-auto relative z-10">
          <h1 className="text-lg sm:text-xl lg:text-[26px] font-bold tracking-tight leading-tight">
            Find Tailors & Boutiques Near Me
          </h1>
          <p className="mt-2 text-sm sm:text-base text-emerald-100/90 max-w-2xl font-medium leading-relaxed">
            Discover nearby tailors and boutiques, explore their services and work, and connect with the right business for your needs.
          </p>

          {/* Search Card Form */}
          <form 
            onSubmit={handleSearchSubmit}
            className="mt-8 bg-white rounded-2xl p-3 sm:p-4 shadow-xl border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 text-slate-900"
          >
            {/* Search query input */}
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tailor name, area, or fabric..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#075B3A] rounded-xl text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>

            {/* City Selector */}
            <div className="md:col-span-3">
              <select
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  if (e.target.value !== 'All') {
                    setUserCoordinates(null);
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#075B3A] rounded-xl text-sm font-bold text-slate-700 focus:outline-hidden"
              >
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city === 'All' ? 'All Cities in Pakistan' : `City: ${city}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Service selector */}
            <div className="md:col-span-2">
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#075B3A] rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden"
              >
                {serviceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'All' ? 'All Garments' : opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Search and Near Me Buttons */}
            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-full py-2.5 px-3 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-98 cursor-pointer"
                title="Search tailors by name, city, or garment"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={isLocating}
                className="flex-1 h-full py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#075B3A] border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-98 cursor-pointer disabled:opacity-75"
                title="Find tailors nearest to your live location"
              >
                <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                <span>{isLocating ? 'Locating...' : 'Near Me'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Main Content Area */}
      <div id="tailors-directory-results" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        
        {/* Top Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <span className="text-sm font-bold text-slate-800">
              Showing <span className="text-[#075B3A] font-bold">{filteredTailors.length}</span> Verified Tailors
            </span>
            {userCoordinates && (
              <span className="text-xs text-slate-500 ml-1.5">near your location</span>
            )}
            {!userCoordinates && selectedCity !== 'All' && (
              <span className="text-xs text-slate-500 ml-1.5">
                in <strong className="text-slate-700">{selectedCity}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800"
              >
                <option value="rating">Top Rated (Stars)</option>
                <option value="reviews">Most Reviews</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'grid' 
                    ? 'bg-[#075B3A] text-white shadow-2xs' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'map' 
                    ? 'bg-[#075B3A] text-white shadow-2xs' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map View</span>
              </button>
            </div>
          </div>
        </div>

        {/* MAP VIEW MODE */}
        {viewMode === 'map' && (
          <div className="mt-6 bg-white rounded-3xl border-2 border-slate-200 overflow-hidden shadow-sm">
            {/* Interactive Vector Map of Pakistan with Tailor Pins */}
            <div className="relative bg-gradient-to-b from-[#EBF5EF] to-emerald-50/40 p-6 sm:p-10 min-h-[440px] flex flex-col items-center justify-center border-b border-slate-200">
              <div className="max-w-md text-center space-y-2 mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#075B3A] text-white text-[11px] font-bold">
                  <MapPin className="w-3 h-3 text-[#EA580C]" />
                  <span>Interactive Workshop Map</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 ">
                  Ateliers Geotagged Across Pakistan
                </h3>
                <p className="text-xs text-slate-600">
                  Click on any tailoring workshop below to view phone, WhatsApp helpline, and pricing specs.
                </p>
              </div>

              {/* Vector City Pins Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 w-full max-w-3xl">
                {filteredTailors.map((tailor) => {
                  const isSelected = selectedTailor?.id === tailor.id;
                  return (
                    <button
                      key={tailor.id}
                      onClick={() => setSelectedTailor(tailor)}
                      className={`p-3 rounded-2xl text-left border-2 transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-[#075B3A] text-white border-[#075B3A] shadow-md scale-105' 
                          : 'bg-white hover:bg-emerald-50/60 text-slate-800 border-slate-200 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {tailor.city}
                        </span>
                        <div className="flex items-center gap-0.5 text-amber-500 font-bold text-[11px]">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{tailor.rating}</span>
                        </div>
                      </div>
                      <div className="font-bold text-xs truncate">{tailor.shopName}</div>
                      <div className={`text-[11px] truncate ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {tailor.area}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* GRID VIEW MODE */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTailors.map((tailor) => {
            const whatsappDirect = `https://wa.me/${tailor.whatsapp}?text=${encodeURIComponent(
              `Assalam-o-Alaikum ${tailor.shopName}, I found your workshop on DARZZY Tailors & Boutiques Directory. I would like to inquire about stitching and fittings.`
            )}`;

            return (
              <div
                key={tailor.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  {/* Cover Header Image */}
                  <div className="relative h-40 bg-slate-800 overflow-hidden">
                    <img
                      src={tailor.coverUrl || 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80'}
                      alt={tailor.shopName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    
                    {/* Verified & Featured Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      {tailor.isVerified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Verified</span>
                        </span>
                      )}
                      {tailor.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EA580C] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          <Sparkles className="w-3 h-3" />
                          <span>Top Pick</span>
                        </span>
                      )}
                    </div>

                    {/* Open Status */}
                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-slate-900 text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Open Now</span>
                      </span>
                    </div>

                    {/* Bottom overlay: Shop name */}
                    <div className="absolute bottom-3 left-3 right-3 text-white pr-12">
                      <h3 className="text-base font-bold tracking-tight drop-shadow-sm truncate">
                        {tailor.shopName}
                      </h3>
                      <p className="text-[11px] text-white/90 font-medium flex items-center gap-1">
                        <User className="w-3 h-3 text-emerald-300" />
                        <span>Master {tailor.ownerName}</span>
                      </p>
                    </div>
                    {tailor.logoUrl ? (
                      <img
                        src={tailor.logoUrl}
                        alt={`${tailor.ownerName} profile`}
                        className="absolute bottom-3 right-3 w-11 h-11 rounded-full object-cover border-2 border-white shadow-lg bg-white"
                      />
                    ) : (
                      <div className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-white/90 border-2 border-white shadow-lg flex items-center justify-center text-[#075B3A] font-bold text-sm">
                        {tailor.ownerName?.charAt(0)?.toUpperCase() || 'M'}
                      </div>
                    )}
                  </div>

                  {/* Body Info */}
                  <div className="p-4 sm:p-5 space-y-3">
                    {/* Location & Rating */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1 text-slate-600 font-semibold truncate max-w-[200px]">
                        <MapPin className="w-3.5 h-3.5 text-[#075B3A] shrink-0" />
                        <span className="truncate">{tailor.area}{tailor.area && tailor.city ? ', ' : ''}{tailor.city}</span>
                      </div>
                      {userCoordinates && Number.isFinite(tailor.distanceKm) && (tailor.distanceKm ?? Infinity) !== Infinity && (
                        <span className="ml-2 shrink-0 text-[10px] font-bold text-[#075B3A] bg-[#EAF7EE] px-2 py-0.5 rounded-lg">
                          {(tailor.distanceKm ?? 0) < 1 ? `${Math.round((tailor.distanceKm ?? 0) * 1000)} m` : `${(tailor.distanceKm ?? 0).toFixed(1)} km`}
                        </span>
                      )}
                      <div className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200/80">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{tailor.rating}</span>
                        <span className="text-[10px] text-slate-400 font-normal">({tailor.reviewCount})</span>
                      </div>
                    </div>

                    {/* Price Range */}
                    {tailor.priceRange && (
                      <div className="text-[11px] font-bold text-[#075B3A] bg-[#EAF7EE] px-2.5 py-1 rounded-lg">
                        Pricing: {tailor.priceRange}
                      </div>
                    )}

                    {/* Specialties / Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(tailor.services || []).slice(0, 3).map((srv) => (
                        <span
                          key={srv}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold"
                        >
                          {srv}
                        </span>
                      ))}
                      {tailor.services.length > 3 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold">
                          +{tailor.services.length - 3}
                        </span>
                      )}
                    </div>

                    {/* Description excerpt */}
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {tailor.description}
                    </p>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="p-4 pt-0 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => setSelectedTailor(tailor)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer text-center"
                  >
                    View Details
                  </button>

                  {tailor.canTrackOrder && (
                    <button
                      type="button"
                      onClick={() => setTrackTailor(tailor)}
                      className="py-2.5 px-3.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] border border-[#075B3A] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                      title={`Track an order from ${tailor.shopName}`}
                    >
                      <PackageSearch className="w-3.5 h-3.5" />
                      <span>Track Order</span>
                    </button>
                  )}

                  <a
                    href={whatsappDirect}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#075B3A]/30 hover:border-[#075B3A]/50 text-[#075B3A] font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    title="Direct WhatsApp with Master Tailor"
                  >
                    <MessageSquare className="w-3.5 h-3.5 fill-white" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {filteredTailors.length === 0 && (
          <div className="py-16 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 p-8 space-y-3">
            <Store className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-lg font-bold text-slate-800 ">
              No tailors match your search filter
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try choosing "All Cities in Pakistan" or reset the garment filters to explore all registered master tailors.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCity('All');
                setSelectedService('All');
              }}
              className="px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs shadow-xs cursor-pointer hover:bg-[#064E31]"
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* TAILOR DETAIL MODAL / DRAWER */}
      {selectedTailor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            {/* Header with Full Cover Image */}
            <div className="relative bg-slate-950 rounded-t-3xl overflow-hidden">
              <button
                onClick={() => setSelectedTailor(null)}
                className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-black/70 hover:bg-black text-white transition-colors cursor-pointer shadow-lg backdrop-blur-xs"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Full Uncropped Cover Image */}
              <div className="w-full bg-slate-900 flex items-center justify-center min-h-[200px] max-h-[400px] overflow-hidden">
                <img
                  src={selectedTailor.coverUrl || 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=80'}
                  alt={selectedTailor.shopName}
                  className="w-full h-auto max-h-[400px] object-contain select-none"
                />
              </div>

              {/* Shop Header Bar (Cleanly placed below the image so nothing gets covered) */}
              <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between gap-4 border-b border-slate-700/60">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#EA580C] text-white text-[10px] font-bold uppercase mb-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified DARZZY Atelier
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                    {selectedTailor.shopName}
                  </h2>
                  <p className="text-xs text-emerald-300 font-semibold mt-0.5 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Master Tailor: {selectedTailor.ownerName}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-300 truncate">{selectedTailor.area ? `${selectedTailor.area}, ` : ''}{selectedTailor.city}</span>
                  </p>
                </div>

                {selectedTailor.logoUrl ? (
                  <img
                    src={selectedTailor.logoUrl}
                    alt={`${selectedTailor.ownerName} profile`}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-emerald-500 shadow-xl bg-white shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-emerald-700 border-2 border-emerald-400 shadow-xl flex items-center justify-center text-white font-bold text-lg shrink-0">
                    {selectedTailor.ownerName?.charAt(0)?.toUpperCase() || 'M'}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Address & Timings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#075B3A] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 font-bold block">Workshop Address:</strong>
                    <span className="text-slate-600 leading-relaxed">{selectedTailor.address || selectedTailor.area || selectedTailor.city}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#075B3A] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 font-bold block">Operating Hours:</strong>
                    <span className="text-slate-600">{selectedTailor.openingHours || '10:00 AM - 10:00 PM'}</span>
                  </div>
                </div>
              </div>

              {/* Digital Shop Shareable Link & Track Order */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[#075B3A]">
                    <Store className="w-4 h-4" />
                    <span>Digital Shop Link:</span>
                  </div>
                  <p className="font-mono text-slate-600 mt-0.5 truncate select-all">
                    {`https://www.darzzy.com/shop/${getTailorShopSlug(selectedTailor)}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const slug = getTailorShopSlug(selectedTailor);
                      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.darzzy.com';
                      navigator.clipboard?.writeText(`${origin}/shop/${slug}`);
                      setReviewMessage('Shop link copied to clipboard!');
                      setTimeout(() => setReviewMessage(''), 2500);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-[#075B3A] font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectTailorOrder) {
                        onSelectTailorOrder(selectedTailor);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <PackageSearch className="w-3.5 h-3.5" />
                    <span>Track Order</span>
                  </button>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Workshop Overview & Craft
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {selectedTailor.description}
                </p>
              </div>

              {/* Specialties & Price Range */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Specialties & Key Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedTailor.specialties.map((spec) => (
                    <span
                      key={spec}
                      className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-[#075B3A] text-xs font-bold"
                    >
                      ✓ {spec}
                    </span>
                  ))}
                </div>
                {selectedTailor.priceRange && (
                  <p className="text-xs font-bold text-slate-700 mt-2">
                    Standard Stitching Rates: <span className="text-[#075B3A] font-bold">{selectedTailor.priceRange}</span>
                  </p>
                )}
              </div>

              {/* Verified Customer Reviews */}
              {selectedTailor.reviews && selectedTailor.reviews.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Customer Reviews & Feedback ({selectedTailor.reviews.length})
                    </h4>
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{selectedTailor.rating} out of 5</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {selectedTailor.reviews.map((rev) => (
                      <div key={rev.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <strong className="text-slate-900 font-bold truncate">{rev.authorName}</strong>
                            {rev.isSample && <span className="shrink-0 px-1.5 py-0.5 rounded bg-slate-200 text-slate-500 text-[9px] font-bold uppercase">Sample</span>}
                          </div>
                          <div className="flex items-center text-amber-500">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-slate-600 italic">"{rev.comment}"</p>
                        <span className="text-[10px] text-slate-400 block pt-0.5">{rev.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Customer Review Form */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Share Your Experience</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Customers can leave a rating and review for this shop.</p>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <button key={index} type="button" disabled={!isLiveTailor} onClick={() => setReviewRating(index + 1)} className="disabled:opacity-40" title={`${index + 1} star${index ? 's' : ''}`}>
                        <Star className={`w-4 h-4 ${index < reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                {isLiveTailor ? (
                  <form onSubmit={handleSubmitReview} className="space-y-2.5">
                    <input value={reviewName} onChange={(e) => setReviewName(e.target.value)} placeholder="Your name" maxLength={80} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:ring-2 focus:ring-[#075B3A]/15" required />
                    <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Write your review..." maxLength={500} rows={3} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:ring-2 focus:ring-[#075B3A]/15 resize-none" required />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] text-slate-500">Rating: {reviewRating}/5</span>
                      <button disabled={reviewSubmitting} type="submit" className="px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold disabled:opacity-50">{reviewSubmitting ? 'Submitting...' : 'Submit Review'}</button>
                    </div>
                  </form>
                ) : (
                  <p className="text-[11px] text-slate-500">Customer reviews are enabled for registered shops. This listing is a demo shop.</p>
                )}
                {reviewMessage && <p className={`text-[11px] font-semibold mt-2 ${reviewMessage.includes('added') ? 'text-[#075B3A]' : 'text-red-600'}`}>{reviewMessage}</p>}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                <a
                  href={`tel:${selectedTailor.mobile}`}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Phone className="w-4 h-4 text-[#075B3A]" />
                  <span>Call: {selectedTailor.mobile}</span>
                </a>

                <a
                  href={`https://wa.me/${selectedTailor.whatsapp}?text=${encodeURIComponent(
                    `Assalam-o-Alaikum ${selectedTailor.shopName}, I want to book an appointment for bespoke tailoring through DARZZY.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-[#075B3A]/30 hover:border-[#075B3A]/50 text-[#075B3A] font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

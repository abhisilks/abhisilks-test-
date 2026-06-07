// OwnerGrowth.jsx — /owner/growth: loyalty, referrals, reviews, flash sales
import React, { useState, useEffect } from 'react';
import { Sprout, Star, Users, Gift, Zap, RefreshCw } from 'lucide-react';
import api from '../../api/axios';

const LOYALTY_ENABLED    = import.meta.env.VITE_ENABLE_LOYALTY     === 'true';
const REFERRAL_ENABLED   = import.meta.env.VITE_ENABLE_REFERRAL    === 'true';
const FLASH_SALES_ENABLED= import.meta.env.VITE_ENABLE_FLASH_SALES === 'true';

export default function OwnerGrowth() {
  const [loyalty,  setLoyalty]  = useState(null);
  const [referral, setReferral] = useState(null);
  const [reviews,  setReviews]  = useState(null);
  const [flashes,  setFlashes]  = useState([]);
  const [loading,  setLoading]  = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [loyRes, refRes, revRes, flashRes] = await Promise.all([
        LOYALTY_ENABLED  ? api.get('/api/v1/family/loyalty-stats').catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        REFERRAL_ENABLED ? api.get('/api/v1/family/referral-stats').catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        api.get('/api/v1/family/review-stats').catch(() => ({ data: null })),
        FLASH_SALES_ENABLED ? api.get('/api/automaton/flash-sales').catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      setLoyalty(loyRes.data);
      setReferral(refRes.data);
      setReviews(revRes.data);
      setFlashes(Array.isArray(flashRes.data) ? flashRes.data : []);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const avgRating    = reviews?.avgRating || 0;
  const fullStars    = Math.floor(avgRating);
  const hasHalf      = avgRating % 1 >= 0.5;
  const ratingDist   = reviews?.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const maxDist      = Math.max(...Object.values(ratingDist), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Sprout className="w-5 h-5 text-green-400" /> Growth
        </h1>
        <button onClick={load} className="p-2 text-gray-400 hover:text-white"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {loading && <div className="text-gray-400 text-sm">Loading…</div>}

      {/* Loyalty */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Gift className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-semibold text-white">Loyalty Program</span>
          {!LOYALTY_ENABLED && <span className="ml-auto text-xs text-gray-500">ENABLE_LOYALTY=true to activate</span>}
        </div>
        {LOYALTY_ENABLED && loyalty ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatMini label="Active members"       value={loyalty.activeMembers || 0} />
              <StatMini label="Points issued (month)" value={(loyalty.pointsIssuedMonth || 0).toLocaleString()} />
              <StatMini label="Points redeemed"      value={(loyalty.pointsRedeemed || 0).toLocaleString()} />
              <StatMini label="Avg points/member"    value={loyalty.avgPoints || 0} />
            </div>
            {loyalty.tierBreakdown && (
              <div>
                <div className="text-xs text-gray-500 mb-2">Tier distribution</div>
                {['platinum', 'gold', 'silver', 'bronze'].map(t => {
                  const count = loyalty.tierBreakdown[t] || 0;
                  const total = loyalty.activeMembers || 1;
                  return (
                    <div key={t} className="flex items-center gap-3 mb-1">
                      <span className="text-xs capitalize text-gray-400 w-16 shrink-0">{t}</span>
                      <div className="flex-1 bg-gray-700 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full ${
                            t === 'platinum' ? 'bg-purple-400'
                            : t === 'gold' ? 'bg-yellow-400'
                            : t === 'silver' ? 'bg-gray-300'
                            : 'bg-amber-700'
                          }`}
                          style={{ width: `${(count / total) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-white shrink-0">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {loyalty.topCustomers?.length > 0 && (
              <div>
                <div className="text-xs text-gray-500 mb-2">Top loyalty customers</div>
                {loyalty.topCustomers.slice(0, 5).map((c, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-1">
                    <span className="text-gray-300">{c.name}</span>
                    <span className="text-yellow-400 font-semibold">{c.points.toLocaleString()} pts</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : LOYALTY_ENABLED ? (
          <div className="text-gray-500 text-sm">Loading loyalty data…</div>
        ) : (
          <div className="text-gray-600 text-sm">Enable loyalty program from System settings to see data here.</div>
        )}
      </div>

      {/* Referral */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-semibold text-white">Referral System</span>
          {!REFERRAL_ENABLED && <span className="ml-auto text-xs text-gray-500">ENABLE_REFERRAL=true to activate</span>}
        </div>
        {REFERRAL_ENABLED && referral ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <StatMini label="Active codes"     value={referral.activeCodes || 0} />
              <StatMini label="Referrals (month)" value={referral.successfulReferrals || 0} />
              <StatMini label="Revenue"          value={`₹${(referral.revenueFromReferrals || 0).toLocaleString('en-IN')}`} />
            </div>
            {referral.topReferrers?.length > 0 && (
              <div>
                <div className="text-xs text-gray-500 mb-2">Top referrers</div>
                {referral.topReferrers.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs py-1">
                    <span className="text-gray-300">{r.name}</span>
                    <span className="text-blue-400 font-semibold">{r.count} referrals</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : REFERRAL_ENABLED ? (
          <div className="text-gray-500 text-sm">Loading referral data…</div>
        ) : (
          <div className="text-gray-600 text-sm">Enable referral system from System settings to see data here.</div>
        )}
      </div>

      {/* Reviews */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Star className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-semibold text-white">Reviews & Ratings</span>
        </div>
        {reviews ? (
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div>
                <div className="text-3xl font-bold text-white">{avgRating.toFixed(1)}</div>
                <div className="flex gap-0.5 mt-1">
                  {[1,2,3,4,5].map(s => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${s <= fullStars ? 'text-yellow-400 fill-yellow-400' : s === fullStars + 1 && hasHalf ? 'text-yellow-400' : 'text-gray-600'}`}
                    />
                  ))}
                </div>
                <div className="text-xs text-gray-500 mt-1">{reviews.totalReviews || 0} reviews</div>
              </div>
              <div className="flex-1 space-y-1">
                {[5,4,3,2,1].map(n => (
                  <div key={n} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-3">{n}</span>
                    <div className="flex-1 bg-gray-700 rounded-full h-1.5">
                      <div
                        className="bg-yellow-400 h-1.5 rounded-full"
                        style={{ width: `${((ratingDist[n] || 0) / maxDist) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-600 w-6 text-right">{ratingDist[n] || 0}</span>
                  </div>
                ))}
              </div>
            </div>
            {reviews.sentiment && (
              <div className="text-xs text-gray-400 bg-gray-700 rounded-lg p-3">
                <span className="text-gray-500">AI sentiment (this month): </span>{reviews.sentiment}
              </div>
            )}
            {reviews.needsResponse?.length > 0 && (
              <div>
                <div className="text-xs text-red-400 mb-2">Needs response ({reviews.needsResponse.length})</div>
                {reviews.needsResponse.slice(0, 3).map((r, i) => (
                  <div key={i} className="text-xs text-gray-400 bg-gray-700 rounded-lg p-2 mb-1">
                    <span className="text-white">{r.author}: </span>{r.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-500 text-sm">Loading review data…</div>
        )}
      </div>

      {/* Flash sales */}
      <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-semibold text-white">Flash Sales</span>
          {!FLASH_SALES_ENABLED && <span className="ml-auto text-xs text-gray-500">ENABLE_FLASH_SALES=true to activate</span>}
        </div>
        {FLASH_SALES_ENABLED ? (
          <div className="space-y-3">
            {flashes.length === 0 ? (
              <div className="text-gray-500 text-sm">No active flash sales</div>
            ) : (
              flashes.map((f, i) => {
                const end = new Date(f.endsAt);
                const remaining = Math.max(0, end - Date.now());
                const hrs = Math.floor(remaining / 3600000);
                const mins = Math.floor((remaining % 3600000) / 60000);
                return (
                  <div key={i} className="bg-orange-900/20 border border-orange-800 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-white">{f.name}</div>
                      <div className="text-sm font-bold text-orange-400">{hrs}h {mins}m left</div>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">{f.discount}% off · {f.orderCount || 0} orders</div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="text-gray-600 text-sm">Enable flash sales from System settings to manage them here.</div>
        )}
      </div>
    </div>
  );
}

function StatMini({ label, value }) {
  return (
    <div className="bg-gray-700 rounded-xl p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-lg font-bold text-white">{value}</div>
    </div>
  );
}

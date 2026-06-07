'use client';
import React, { useState, useEffect } from 'react';
import { Star, User, Calendar, Wrench, MessageSquare, Eye, EyeOff, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Rating {
  _id: string;
  rating: number;
  review: string;
  service: string;
  createdAt: string;
  customer: { name: string; email: string };
  technician?: { name: string; specialty: string };
  booking?: { service: string; date: string; amount: number };
  order?: { totalAmount: number };
  product?: { name: string };
  isVisible: boolean;
}

const RatingsPanel: React.FC = () => {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchRatings();
  }, []);

  const fetchRatings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        console.error('No admin token found');
        return;
      }
      const rawApi = process.env.NEXT_PUBLIC_API_URL || '';
      const API_URL = rawApi ? rawApi.replace(/\/$/, '') : '';
      const endpoint = API_URL ? `${API_URL}/admin/ratings` : `/admin/ratings`;
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Ratings data:', data);
        setRatings(data.ratings || []);
      } else {
        console.error('Failed to fetch ratings:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching ratings:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleVisibility = async (id: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('adminToken');
      const rawApi = process.env.NEXT_PUBLIC_API_URL || '';
      const API_URL = rawApi ? rawApi.replace(/\/$/, '') : '';
      const endpoint = `${API_URL}/admin/ratings/${id}/visibility`;
      
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ isVisible: !currentStatus })
      });

      if (response.ok) {
        setRatings(prev => prev.map(r => r._id === id ? { ...r, isVisible: !currentStatus } : r));
        toast.success(`Review ${!currentStatus ? 'approved' : 'hidden'} successfully`);
      } else {
        toast.error('Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling visibility:', error);
      toast.error('An error occurred');
    }
  };

  const deleteRating = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this review? This action cannot be undone.')) return;

    try {
      const token = localStorage.getItem('adminToken');
      const rawApi = process.env.NEXT_PUBLIC_API_URL || '';
      const API_URL = rawApi ? rawApi.replace(/\/$/, '') : '';
      const endpoint = `${API_URL}/admin/ratings/${id}`;
      
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        setRatings(prev => prev.filter(r => r._id !== id));
        toast.success('Review deleted successfully');
      } else {
        toast.error('Failed to delete review');
      }
    } catch (error) {
      console.error('Error deleting rating:', error);
      toast.error('An error occurred');
    }
  };

  const filteredRatings = ratings.filter(rating => {
    if (filter === 'all') return true;
    if (filter === 'high') return rating.rating >= 4;
    if (filter === 'low') return rating.rating <= 2;
    return true;
  });

  const averageRating = ratings.length > 0 
    ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
    : '0';

  const ratingCounts = [1,2,3,4,5].map(star => 
    ratings.filter(r => r.rating === star).length
  );

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
            <Star className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />
            <span className="text-xs sm:text-sm font-medium text-slate-700 truncate">Avg Rating</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{averageRating}</div>
          <div className="flex items-center gap-0.5 sm:gap-1 mt-1">
            {[1,2,3,4,5].map(star => (
              <Star 
                key={star} 
                className={`w-3 h-3 sm:w-4 sm:h-4 ${star <= Math.round(parseFloat(averageRating)) ? 'text-yellow-500 fill-current' : 'text-gray-300'}`} 
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
            <span className="text-xs sm:text-sm font-medium text-slate-700 truncate">Total Reviews</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{ratings.length}</div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
            <Star className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
            <span className="text-xs sm:text-sm font-medium text-slate-700 truncate">5-Star</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{ratingCounts[4]}</div>
          <div className="text-xs sm:text-sm text-slate-600">
            {ratings.length > 0 ? Math.round((ratingCounts[4] / ratings.length) * 100) : 0}%
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 shadow-sm">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2">
            <Star className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
            <span className="text-xs sm:text-sm font-medium text-slate-700 truncate">Low Ratings</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">{ratingCounts[0] + ratingCounts[1]}</div>
          <div className="text-xs sm:text-sm text-slate-600">1-2 stars</div>
        </div>
      </div>

      {/* Rating Distribution */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 shadow-sm">
        <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-3 sm:mb-4">Rating Distribution</h3>
        <div className="space-y-1.5 sm:space-y-2">
          {[5,4,3,2,1].map(star => (
            <div key={star} className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs sm:text-sm font-medium text-slate-700 w-6 sm:w-8">{star}★</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-yellow-500 h-2 rounded-full transition-all"
                  style={{ 
                    width: ratings.length > 0 ? `${(ratingCounts[star-1] / ratings.length) * 100}%` : '0%' 
                  }}
                />
              </div>
              <span className="text-xs sm:text-sm text-slate-700 w-8 sm:w-12">{ratingCounts[star-1]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span className="hidden sm:inline">All Reviews ({ratings.length})</span>
            <span className="sm:hidden">All ({ratings.length})</span>
          </button>
          <button
            onClick={() => setFilter('high')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'high' ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span className="hidden sm:inline">High Ratings (4-5★)</span>
            <span className="sm:hidden">High (4-5★)</span>
          </button>
          <button
            onClick={() => setFilter('low')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'low' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span className="hidden sm:inline">Low Ratings (1-2★)</span>
            <span className="sm:hidden">Low (1-2★)</span>
          </button>
        </div>
      </div>

      {/* Reviews List */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="p-3 sm:p-4 border-b border-gray-200">
          <h3 className="text-base sm:text-lg font-semibold text-slate-900">Customer Reviews</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {filteredRatings.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-slate-500 text-sm sm:text-base">
              No reviews found for the selected filter.
            </div>
          ) : (
            filteredRatings.map((rating) => (
              <div key={rating._id} className="p-4 sm:p-6 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-medium text-sm sm:text-base text-slate-900 truncate">{rating.customer?.name || 'Unknown'}</h4>
                      <p className="text-xs sm:text-sm text-slate-600 truncate">{rating.customer?.email || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right flex-shrink-0">
                    <div className="flex items-center gap-0.5 sm:gap-1 mb-1">
                      {[1,2,3,4,5].map(star => (
                        <Star 
                          key={star} 
                          className={`w-3 h-3 sm:w-4 sm:h-4 ${star <= rating.rating ? 'text-yellow-500 fill-current' : 'text-gray-300'}`} 
                        />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500">{formatDate(rating.createdAt)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 mb-3">
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-700">
                    <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 flex-shrink-0" />
                    <span className="truncate">{rating.service || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-700">
                    {rating.technician ? (
                      <>
                        <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 flex-shrink-0" />
                        <span className="truncate">Technician: {rating.technician.name || 'N/A'}</span>
                      </>
                    ) : (
                      <>
                        <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 flex-shrink-0" />
                        <span className="truncate">Product Purchase</span>
                      </>
                    )}
                  </div>
                </div>

                {rating.review && rating.review.trim() && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 sm:p-4 mt-3">
                    <div className="flex items-start gap-1.5 sm:gap-2">
                      <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                      <p className="text-xs sm:text-sm text-slate-800 italic leading-relaxed">"{rating.review}"</p>
                    </div>
                  </div>
                )}

                {/* Moderation Actions */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    {rating.isVisible ? (
                      <span className="flex items-center gap-1.5 px-2 py-1 bg-green-50 text-green-700 rounded-md text-xs font-medium border border-green-100">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Live on Site
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 px-2 py-1 bg-gray-50 text-gray-600 rounded-md text-xs font-medium border border-gray-100">
                        <EyeOff className="w-3.5 h-3.5" />
                        Hidden
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleVisibility(rating._id, rating.isVisible)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        rating.isVisible 
                          ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' 
                          : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                      }`}
                    >
                      {rating.isVisible ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          Hide from Site
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          Approve Review
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={() => deleteRating(rating._id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                      title="Delete Review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default RatingsPanel;
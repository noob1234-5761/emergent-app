import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CreateGoal = ({ user }) => {
  const navigate = useNavigate();
  const [goalType, setGoalType] = useState('custom');
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    description: '',
    product_url: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.target_amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (parseFloat(formData.target_amount) <= 0) {
      toast.error('Target amount must be greater than 0');
      return;
    }

    if (goalType === 'product' && !formData.product_url) {
      toast.error('Please enter a product URL');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        target_amount: parseFloat(formData.target_amount),
        type: goalType,
        description: formData.description || null,
        product_url: goalType === 'product' ? formData.product_url : null
      };

      const response = await axios.post(`${API}/goals`, payload, { withCredentials: true });
      toast.success('Goal created successfully!');
      navigate(`/goal/${response.data.id}`);
    } catch (error) {
      console.error('Error creating goal:', error);
      toast.error('Failed to create goal');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
      {/* Header */}
      <div className="bg-white/70 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              data-testid="back-to-dashboard-button"
              onClick={() => navigate('/dashboard')}
              variant="ghost"
              className="rounded-full"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Button>
            <h1 className="text-xl font-bold text-gray-800">Create New Goal</h1>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Set Your Savings Goal</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Goal Type */}
                <div>
                  <Label className="text-base font-semibold mb-3 block">Goal Type</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      data-testid="custom-goal-type-button"
                      onClick={() => setGoalType('custom')}
                      className={`p-6 rounded-xl border-2 transition-all ${
                        goalType === 'custom'
                          ? 'border-teal-600 bg-teal-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <div className="font-semibold text-gray-800">Custom Goal</div>
                      <div className="text-sm text-gray-600 mt-1">Save for anything</div>
                    </button>

                    <button
                      type="button"
                      data-testid="product-goal-type-button"
                      onClick={() => setGoalType('product')}
                      className={`p-6 rounded-xl border-2 transition-all ${
                        goalType === 'product'
                          ? 'border-teal-600 bg-teal-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-cyan-100 flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                      </div>
                      <div className="font-semibold text-gray-800">Product</div>
                      <div className="text-sm text-gray-600 mt-1">Track price changes</div>
                    </button>
                  </div>
                </div>

                {/* Goal Name */}
                <div>
                  <Label htmlFor="name" className="text-base font-semibold">Goal Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    data-testid="goal-name-input"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g., New Laptop, Vacation Fund"
                    className="mt-2"
                    required
                  />
                </div>

                {/* Target Amount */}
                <div>
                  <Label htmlFor="target_amount" className="text-base font-semibold">Target Amount ($) *</Label>
                  <Input
                    id="target_amount"
                    name="target_amount"
                    data-testid="target-amount-input"
                    type="number"
                    step="0.01"
                    value={formData.target_amount}
                    onChange={handleChange}
                    placeholder="0.00"
                    className="mt-2"
                    required
                  />
                </div>

                {/* Product URL (only for product type) */}
                {goalType === 'product' && (
                  <div>
                    <Label htmlFor="product_url" className="text-base font-semibold">Product URL *</Label>
                    <Input
                      id="product_url"
                      name="product_url"
                      data-testid="product-url-input"
                      value={formData.product_url}
                      onChange={handleChange}
                      placeholder="https://example.com/product"
                      className="mt-2"
                      type="url"
                    />
                    <p className="text-sm text-gray-600 mt-2">
                      We'll automatically track the price and notify you of changes
                    </p>
                  </div>
                )}

                {/* Description */}
                <div>
                  <Label htmlFor="description" className="text-base font-semibold">Description (optional)</Label>
                  <Textarea
                    id="description"
                    name="description"
                    data-testid="goal-description-input"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Add some details about your goal..."
                    className="mt-2"
                    rows={4}
                  />
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate('/dashboard')}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    data-testid="create-goal-submit-button"
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white"
                  >
                    {loading ? 'Creating...' : 'Create Goal'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateGoal;
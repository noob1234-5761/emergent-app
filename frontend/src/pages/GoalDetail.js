import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const GoalDetail = ({ user }) => {
  const { goalId } = useParams();
  const navigate = useNavigate();
  const [goal, setGoal] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositType, setDepositType] = useState('deposit');
  const [depositNote, setDepositNote] = useState('');
  const [checkingPrice, setCheckingPrice] = useState(false);

  useEffect(() => {
    fetchGoalData();
  }, [goalId]);

  const fetchGoalData = async () => {
    try {
      const [goalRes, depositsRes] = await Promise.all([
        axios.get(`${API}/goals/${goalId}`, { withCredentials: true }),
        axios.get(`${API}/deposits/${goalId}`, { withCredentials: true })
      ]);
      
      setGoal(goalRes.data);
      setDeposits(depositsRes.data);

      // Fetch price history if product URL exists
      if (goalRes.data.product_url) {
        const priceRes = await axios.get(`${API}/price-history/${goalId}`, { withCredentials: true });
        setPriceHistory(priceRes.data);
      }
    } catch (error) {
      console.error('Error fetching goal:', error);
      toast.error('Failed to load goal');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      await axios.post(
        `${API}/deposits`,
        {
          goal_id: goalId,
          amount: parseFloat(depositAmount),
          type: depositType,
          note: depositNote || null
        },
        { withCredentials: true }
      );

      toast.success(`${depositType === 'deposit' ? 'Deposit' : 'Withdrawal'} added successfully`);
      setShowDepositModal(false);
      setDepositAmount('');
      setDepositNote('');
      
      // Refetch data
      await fetchGoalData();
      
      // Check if goal just completed
      const updatedGoal = await axios.get(`${API}/goals/${goalId}`, { withCredentials: true });
      if (updatedGoal.data.completed && !goal.completed) {
        setShowCelebration(true);
      }
    } catch (error) {
      console.error('Error adding deposit:', error);
      toast.error('Failed to add deposit');
    }
  };

  const handleDeleteDeposit = async (depositId) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) return;

    try {
      await axios.delete(`${API}/deposits/${depositId}`, { withCredentials: true });
      toast.success('Transaction deleted');
      fetchGoalData();
    } catch (error) {
      console.error('Error deleting deposit:', error);
      toast.error('Failed to delete transaction');
    }
  };

  const handleCheckPrice = async () => {
    setCheckingPrice(true);
    try {
      const response = await axios.post(`${API}/price-check/${goalId}`, {}, { withCredentials: true });
      toast.success(`Price updated: $${response.data.price.toFixed(2)}`);
      await fetchGoalData();
    } catch (error) {
      console.error('Error checking price:', error);
      toast.error('Failed to check price');
    } finally {
      setCheckingPrice(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-teal-600"></div>
      </div>
    );
  }

  if (!goal) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Goal not found</h2>
          <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  const progress = Math.min((goal.current_amount / goal.target_amount) * 100, 100);
  const remaining = Math.max(goal.target_amount - goal.current_amount, 0);

  // Prepare chart data
  const chartData = priceHistory.map(item => ({
    date: new Date(item.checked_at).toLocaleDateString(),
    price: item.price
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100">
      {/* Header */}
      <div className="bg-white/70 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              data-testid="back-button"
              onClick={() => navigate('/dashboard')}
              variant="ghost"
              className="rounded-full"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Button>
            <h1 className="text-xl font-bold text-gray-800">Goal Details</h1>
          </div>
        </div>
      </div>

      {/* Celebration Modal */}
      <Dialog open={showCelebration} onOpenChange={setShowCelebration}>
        <DialogContent className="max-w-md" aria-describedby="celebration-description">
          <div className="text-center py-8">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">Congratulations!</h2>
            <p id="celebration-description" className="text-lg text-gray-600 mb-6">
              You've reached your savings goal for <strong>{goal.name}</strong>!
            </p>
            <Button
              onClick={() => setShowCelebration(false)}
              className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-full px-8"
            >
              Awesome!
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Goal Header */}
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg mb-8">
            <CardContent className="p-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  {goal.image_url && (
                    <img
                      src={goal.image_url}
                      alt={goal.name}
                      className="w-full h-64 object-cover rounded-lg mb-6 shadow-md"
                    />
                  )}
                  <h1 className="text-4xl font-bold text-gray-800 mb-4">{goal.name}</h1>
                  {goal.description && (
                    <p className="text-gray-600 mb-4">{goal.description}</p>
                  )}
                  {goal.product_url && (
                    <div className="flex gap-2">
                      <a
                        href={goal.product_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-600 hover:text-teal-700 text-sm flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        View Product
                      </a>
                      <Button
                        data-testid="check-price-button"
                        onClick={handleCheckPrice}
                        disabled={checkingPrice}
                        size="sm"
                        variant="outline"
                        className="ml-2"
                      >
                        {checkingPrice ? 'Checking...' : 'Check Price'}
                      </Button>
                    </div>
                  )}
                </div>

                <div>
                  <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl p-6 mb-6">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-gray-600 font-medium">Progress</span>
                      <span className="text-2xl font-bold text-teal-700">{progress.toFixed(0)}%</span>
                    </div>
                    <Progress value={progress} className="h-3 mb-4" />
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600 mb-1">Saved</div>
                        <div className="text-2xl font-bold text-teal-700">${goal.current_amount.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600 mb-1">Target</div>
                        <div className="text-2xl font-bold text-gray-800">${goal.target_amount.toFixed(2)}</div>
                      </div>
                    </div>
                    <div className="p-3 bg-white rounded-lg">
                      <div className="text-sm text-gray-600 mb-1">Remaining</div>
                      <div className="text-xl font-bold text-emerald-600">${remaining.toFixed(2)}</div>
                    </div>
                  </div>

                  {goal.current_price && (
                    <div className="bg-cyan-50 rounded-2xl p-6 mb-6">
                      <div className="text-sm text-gray-600 mb-1">Current Product Price</div>
                      <div className="text-3xl font-bold text-cyan-700">${goal.current_price.toFixed(2)}</div>
                      {goal.current_amount >= goal.current_price && (
                        <div className="mt-2 text-sm text-emerald-600 font-semibold flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          You can afford it now!
                        </div>
                      )}
                    </div>
                  )}

                  <Button
                    data-testid="add-deposit-button"
                    onClick={() => setShowDepositModal(true)}
                    className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-full py-6 text-lg shadow-lg button-hover"
                  >
                    <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Transaction
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Price History Chart */}
          {chartData.length > 0 && (
            <Card className="bg-white/80 backdrop-blur-sm shadow-lg mb-8">
              <CardHeader>
                <CardTitle>Price History</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="date" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }}
                    />
                    <Line type="monotone" dataKey="price" stroke="#0d9488" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Transaction History */}
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              {deposits.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  </div>
                  <p className="text-gray-600">No transactions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {deposits.map((deposit) => (
                    <div
                      key={deposit.id}
                      data-testid={`deposit-item-${deposit.id}`}
                      className="flex justify-between items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          deposit.type === 'deposit' ? 'bg-teal-100' : 'bg-red-100'
                        }`}>
                          <svg
                            className={`w-5 h-5 ${
                              deposit.type === 'deposit' ? 'text-teal-600' : 'text-red-600'
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            {deposit.type === 'deposit' ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                            )}
                          </svg>
                        </div>
                        <div>
                          <div className="font-semibold text-gray-800">
                            {deposit.type === 'deposit' ? '+' : '-'}${deposit.amount.toFixed(2)}
                          </div>
                          {deposit.note && (
                            <div className="text-sm text-gray-600">{deposit.note}</div>
                          )}
                          <div className="text-xs text-gray-500">
                            {new Date(deposit.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <Button
                        data-testid={`delete-deposit-button-${deposit.id}`}
                        onClick={() => handleDeleteDeposit(deposit.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Deposit Modal */}
      <Dialog open={showDepositModal} onOpenChange={setShowDepositModal}>
        <DialogContent aria-describedby="deposit-modal-description">
          <DialogHeader>
            <DialogTitle>Add Transaction</DialogTitle>
          </DialogHeader>
          <p id="deposit-modal-description" className="sr-only">Add a deposit or withdrawal to your savings goal</p>
          <div className="space-y-4 py-4">
            <div>
              <Label>Transaction Type</Label>
              <div className="flex gap-2 mt-2">
                <Button
                  data-testid="deposit-type-button"
                  onClick={() => setDepositType('deposit')}
                  variant={depositType === 'deposit' ? 'default' : 'outline'}
                  className={depositType === 'deposit' ? 'bg-teal-600 hover:bg-teal-700' : ''}
                >
                  Deposit
                </Button>
                <Button
                  data-testid="withdrawal-type-button"
                  onClick={() => setDepositType('withdrawal')}
                  variant={depositType === 'withdrawal' ? 'default' : 'outline'}
                  className={depositType === 'withdrawal' ? 'bg-red-600 hover:bg-red-700' : ''}
                >
                  Withdrawal
                </Button>
              </div>
            </div>
            <div>
              <Label htmlFor="amount">Amount ($)</Label>
              <Input
                id="amount"
                data-testid="deposit-amount-input"
                type="number"
                step="0.01"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="0.00"
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="note">Note (optional)</Label>
              <Textarea
                id="note"
                data-testid="deposit-note-input"
                value={depositNote}
                onChange={(e) => setDepositNote(e.target.value)}
                placeholder="Add a note..."
                className="mt-2"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDepositModal(false)}>
              Cancel
            </Button>
            <Button
              data-testid="confirm-deposit-button"
              onClick={handleAddDeposit}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              Add Transaction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GoalDetail;